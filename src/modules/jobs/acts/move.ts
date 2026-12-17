// jobs.handBack / proposeHandOn / decideHandOn / respondToHandOn / withdrawHandOn / deliver / confirm / dispute — SPEC §A job · 6, 7, U5, U6; design/04 §Job
import { notifyCompany } from "@/core/notify";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { within } from "@/core/rate";
import { takeFile, prepareFile } from "@/core/files";
import { whyCannotHold, otherSideOf } from "../hold-gate";
import { canReach } from "../reach";
import type { Tx } from "@/core/db/client";
import { waitsOnPoster } from "@/core/trust";
import { fmtDate } from "@/core/when";
import { fmt } from "@/core/money";
import { ReasonInput, ProposeHandOnInput, DecideHandOnInput, RespondHandOnInput, WithdrawHandOnInput, DeliverInput, DELIVERY_TYPES, TickCriterionInput, ConfirmInput, STATE_LABEL, HAND_ON_DAYS, handOnLapsed, takeBackRefusal, takeBackIsFailure, CANNOT_TAKE_WORK, THIS_CANNOT_TAKE_WORK } from "../schema";

/** A hand-on waits on a job its holder still holds; when the job moves (handed back, delivered, disputed, expired, withdrawn) every open one
 *  closes as withdrawn, and a receiver already asked hears it no longer applies (review 23 R-2). Returns how many closed. */
/** A job that ends while open (withdrawn or expired) or is taken: its open invitations and proposed counter-offers close, and each company
 *  that was invited or waiting on its offer is told it is gone, once (26 N-13; taken, 27 S-8). */
export async function closeWaiting(tx: Tx, job: { id: string; code: string; title?: string | null }, n: { kind: string; title: string; body: string; eventId?: string | null }, except: string | null = null) {
  const invited = await tx.updateTable("job_invitations").set({ state: "withdrawn" }).where("job_id", "=", job.id).where("state", "=", "sent").returning("company_id").execute();
  const offered = await tx.updateTable("counter_offers").set({ state: "superseded" }).where("job_id", "=", job.id).where("state", "=", "proposed").returning("by_company_id").execute();
  // `except`: the company that just took it is not told it is gone (27 S-8)
  for (const c of new Set([...invited.map((r) => r.company_id), ...offered.map((r) => r.by_company_id)])) if (c !== except) {
    await notifyCompany(tx, c, { category: "jobs", kind: n.kind, title: n.title, body: n.body, href: `/jobs/${job.code}`, eventId: n.eventId ?? null });
  }
}

export async function closeHandOns(tx: Tx, job: { id: string; code: string }, why: string) {
  const open = await tx.updateTable("hand_ons").set({ state: "withdrawn" }).where("job_id", "=", job.id).where("state", "in", ["proposed", "poster_agreed"]).returning(["to_company_id", "decided_at"]).execute();
  for (const h of open) if (h.decided_at) await notifyCompany(tx, h.to_company_id, { category: "jobs", kind: "job.hand_on_withdrawn", title: `${job.code} is no longer being handed on to you`, body: why, href: `/jobs/${job.code}` });
  return open.length;
}

export const handBack = defineAct({
  name: "jobs.handBack",
  input: ReasonInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const job = await tx.selectFrom("jobs").selectAll().where("id", "=", input.jobId).forUpdate().executeTakeFirst();
    if (!job) throw new Refused("No such job.", "not-found");
    may(actor, "job.holder", { holderCompanyId: job.holder_company_id });
    if (job.state !== "accepted") throw new Refused(job.state === "delivered" ? "It is delivered; it can no longer be handed back. Talk to the poster in the job room." : `A ${STATE_LABEL[job.state] ?? job.state} job cannot be handed back.`, "not-held");
    // before any delivery this is not a failure for the score (SPEC §A job · 6); the row ends here and a re-post copies it
    await tx.updateTable("jobs").set({ state: "handed_back", withdrawn_reason: input.reason }).where("id", "=", job.id).execute();
    await tx.deleteFrom("criterion_ticks").where("job_id", "=", job.id).where("by_company_id", "=", job.holder_company_id!).execute(); // a holder who leaves takes its ticks with it (review C4)
    await closeHandOns(tx, job, "The holder handed the job back to the poster.");
    const ev = await emit({ name: "job.handed_back", subjectType: "job", subjectId: job.id, data: { code: job.code, reason: input.reason, holderCompanyId: job.holder_company_id, posterCompanyId: job.company_id, beforeDelivery: true } });
    await notifyCompany(tx, job.company_id, { names: [actor.companyName], category: "jobs", kind: "job.handed_back", title: `${actor.companyName ?? "The holder"} handed ${job.code} back`, body: input.reason, href: `/jobs/${job.code}`, eventId: ev.id });
    return did("Handed back with your reason. The poster can re-post it.", { href: "/work" });
  },
});

/** The poster ends a taken job that was never delivered (27 S-2). It ends handed back, as the holder's own hand-back does, so a re-post copies it
 *  and the existing job.handed_back refund returns any held money. Past the deadline it counts as a failure for the holder (score β, design/08
 *  §score; SPEC §A job · 6 frees only a hand-back before starting); a take-back from a suspended or removed holder before the deadline does not. */
export const takeBack = defineAct({
  name: "jobs.takeBack",
  input: ReasonInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const job = await tx.selectFrom("jobs").selectAll().where("id", "=", input.jobId).forUpdate().executeTakeFirst();
    if (!job) throw new Refused("No such job.", "not-found");
    may(actor, "job.poster", { companyId: job.company_id });
    const holder = job.holder_company_id ? await tx.selectFrom("companies").select(["name", "state"]).where("id", "=", job.holder_company_id).executeTakeFirst() : null;
    const no = takeBackRefusal(job, holder?.state ?? null);
    if (no) throw new Refused(no.from ? `${no.says} That is from ${fmtDate(no.from, actor.settings)}.` : no.says, no.code);
    const overdue = takeBackIsFailure(job); // a holder that took it over within the grace is not marked for it (28 K-6)
    await tx.updateTable("jobs").set({ state: "handed_back", withdrawn_reason: input.reason }).where("id", "=", job.id).execute();
    await tx.deleteFrom("criterion_ticks").where("job_id", "=", job.id).where("by_company_id", "=", job.holder_company_id!).execute();
    await closeHandOns(tx, job, "The poster took the job back.");
    // beforeDelivery false is what the score counts as a failure (records/score.ts); takenBack tells the history and the refund why
    const ev = await emit({ name: "job.handed_back", subjectType: "job", subjectId: job.id, data: { code: job.code, reason: input.reason, holderCompanyId: job.holder_company_id, posterCompanyId: job.company_id, beforeDelivery: !overdue, takenBack: true, overdue } });
    await notifyCompany(tx, job.holder_company_id!, { names: [actor.companyName], category: "jobs", kind: "job.taken_back", title: `${actor.companyName ?? "The poster"} took ${job.code} back · ${job.title.slice(0, 40)}`, body: `${overdue ? "It was not delivered by its deadline, so it counts as not delivered on your record. " : ""}The reason given: ${input.reason.replace(/[.!?]+$/, "")}.`, href: `/jobs/${job.code}`, quoted: true, eventId: ev.id });
    const hold = await tx.selectFrom("holds").select(["state", "rail"]).where("job_id", "=", job.id).executeTakeFirst();
    return did(`Taken back${overdue ? "; it counts as not delivered on the holder's record" : ""}.${hold?.state === "refunded" ? (hold.rail === "stripe" ? " The held money goes back to your card: Stripe returns it and you are told." : " The held money is returned to you; an operator sends it and you are told.") : ""} Re-post it if you still need the work.`, { href: `/jobs/${job.code}` });
  },
});

export const proposeHandOn = defineAct({
  name: "jobs.proposeHandOn",
  input: ProposeHandOnInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const job = await tx.selectFrom("jobs").selectAll().where("id", "=", input.jobId).forUpdate().executeTakeFirst();
    if (!job) throw new Refused("No such job.", "not-found");
    may(actor, "job.holder", { holderCompanyId: job.holder_company_id });
    if (job.state !== "accepted") throw new Refused(`A ${STATE_LABEL[job.state] ?? job.state} job cannot be handed on.`, "not-held");
    if (input.toCompanyId === actor.companyId || input.toCompanyId === job.company_id) throw new Refused("Hand it on to a third company.", "bad-company");
    // money in the USDC escrow is fixed to the holder's wallet for the life of the deal (ADR-016): handing back returns it to the poster
    const inEscrow = await tx.selectFrom("holds").select("id").where("job_id", "=", job.id).where("state", "in", ["held", "frozen"]).where("rail_ref", "like", "escrow:%").executeTakeFirst();
    if (inEscrow) throw new Refused("This job's USDC is held in the escrow for your wallet, so it cannot follow the job to another company. Hand it back instead: the money returns to the poster, who can offer it again.", "escrow-held");
    const target = await tx.selectFrom("companies").select(["id", "name", "state"]).where("id", "=", input.toCompanyId).executeTakeFirst();
    if (!target || target.state !== "active") throw new Refused(job.holder_company_id ? CANNOT_TAKE_WORK : THIS_CANNOT_TAKE_WORK, "bad-company");
    // a society-only or direct job goes only to a company that may see it; the holder learns no more than that (gap P2-11)
    if (!(await canReach(tx, target.id, { ...job, holder_company_id: null }))) throw new Refused(`${target.name} cannot see this job: it is ${job.field_id === "CP" ? "a raise, read only by companies that passed the investor check" : job.visibility === "society" ? "posted only in a room they are not in" : "offered directly to named companies"}. Hand it on to a company that can see it, or ask the poster to offer it to them.`, "cannot-see");
    // an agreement the receiver left unanswered past its time lapses here too, not only on the hourly sweep (review 23 R-2)
    await tx.updateTable("hand_ons").set({ state: "withdrawn" }).where("job_id", "=", job.id).where("state", "=", "poster_agreed").where("decided_at", "<", new Date(Date.now() - HAND_ON_DAYS * 86400_000)).execute();
    const open = await tx.selectFrom("hand_ons").select("state").where("job_id", "=", job.id).where("state", "in", ["proposed", "poster_agreed"]).executeTakeFirst();
    if (open) throw new Refused(open.state === "proposed" ? "A hand-on is already waiting for the poster's answer." : "A hand-on the poster agreed is waiting for the receiving company's answer.", "already-proposed");
    const id = uuidv7();
    await tx.insertInto("hand_ons").values({ id, job_id: job.id, from_company_id: actor.companyId!, to_company_id: target.id, proposed_by: actor.personId, reason: input.reason }).execute();
    const ev = await emit({ name: "job.hand_on_proposed", subjectType: "job", subjectId: job.id, data: { code: job.code, handOnId: id, toCompanyId: target.id, reason: input.reason } });
    await notifyCompany(tx, job.company_id, { names: [actor.companyName], category: "jobs", kind: "job.hand_on_proposed", title: `${actor.companyName ?? "The holder"} asks to hand ${job.code} on to ${target.name}`, body: input.reason, href: `/jobs/${job.code}`, eventId: ev.id });
    return did(`Proposed. ${job.code} stays yours until the poster agrees and ${target.name} accepts.`, { href: `/jobs/${job.code}`, shows: { handOnId: id } });
  },
});

export const decideHandOn = defineAct({
  name: "jobs.decideHandOn",
  input: DecideHandOnInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const h = await tx.selectFrom("hand_ons").selectAll().where("id", "=", input.handOnId).forUpdate().executeTakeFirst();
    if (!h) throw new Refused("No such hand-on.", "not-found");
    const job = await tx.selectFrom("jobs").innerJoin("fields as f", "f.id", "jobs.field_id").selectAll("jobs").select("f.requires_licence_kind").where("jobs.id", "=", h.job_id).forUpdate("jobs").executeTakeFirstOrThrow();
    may(actor, "job.poster", { companyId: job.company_id });
    if (h.state !== "proposed") throw new Refused(`That hand-on was already ${h.state}.`, "already-decided");
    const now = new Date();
    if (input.decision === "refuse") {
      await tx.updateTable("hand_ons").set({ state: "refused", decided_by: actor.personId, decided_at: now }).where("id", "=", h.id).execute();
      const ev = await emit({ name: "job.hand_on_decided", subjectType: "job", subjectId: job.id, data: { code: job.code, handOnId: h.id, decision: "refused" } });
      await notifyCompany(tx, h.from_company_id, { category: "jobs", kind: "job.hand_on_refused", title: `The poster kept ${job.code} with you`, href: `/jobs/${job.code}`, eventId: ev.id });
      return did("Refused. The job stays with its holder.", { href: `/jobs/${job.code}` });
    }
    if (job.state !== "accepted" || job.holder_company_id !== h.from_company_id) throw new Refused("The job moved on; this hand-on no longer applies.", "stale");
    // the receiver is judged now, not when the hand-on was proposed: state, a passed identity check, the field's checks and licence
    const why = await whyCannotHold(tx, { companyId: h.to_company_id, personId: null }, job);
    if (why) throw new Refused(`${why} Refuse this hand-on, or wait and decide later.`, "not-allowed");
    const to = await tx.selectFrom("companies").select("name").where("id", "=", h.to_company_id).executeTakeFirstOrThrow();
    if (!(await canReach(tx, h.to_company_id, { ...job, holder_company_id: null }))) throw new Refused(`${to.name} can no longer see this job, so it cannot be handed on to them. Refuse this hand-on.`, "cannot-see");
    // the poster's yes is not the receiver's: the job moves only when the receiving company accepts it (gap P2-11)
    await tx.updateTable("hand_ons").set({ state: "poster_agreed", decided_by: actor.personId, decided_at: now }).where("id", "=", h.id).execute();
    const ev = await emit({ name: "job.hand_on_decided", subjectType: "job", subjectId: job.id, data: { code: job.code, handOnId: h.id, decision: "agreed", toCompanyId: h.to_company_id } });
    await notifyCompany(tx, h.to_company_id, { category: "jobs", kind: "job.hand_on_offered", title: `You are asked to take over ${job.code}`, body: `${job.title}. The poster agreed; it is yours when you accept.`, href: `/jobs/${job.code}`, eventId: ev.id });
    await notifyCompany(tx, h.from_company_id, { category: "jobs", kind: "job.hand_on_agreed", title: `The poster agreed to hand ${job.code} on`, body: `It stays yours until ${to.name} accepts.`, href: `/jobs/${job.code}`, eventId: ev.id });
    return did(`Agreed. ${to.name} is asked to accept; the job stays with its holder until they do.`, { href: `/jobs/${job.code}` });
  },
});

/** The receiving company answers a hand-on the poster agreed. Accepting makes it the holder; declining leaves the job where it is. */
export const respondToHandOn = defineAct({
  name: "jobs.respondToHandOn",
  input: RespondHandOnInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.act", null);
    const h = await tx.selectFrom("hand_ons").selectAll().where("id", "=", input.handOnId).forUpdate().executeTakeFirst();
    if (!h || h.to_company_id !== actor.companyId) throw new Refused("No such hand-on for your company.", "not-found");
    const job = await tx.selectFrom("jobs").innerJoin("fields as f", "f.id", "jobs.field_id").selectAll("jobs").select("f.requires_licence_kind").where("jobs.id", "=", h.job_id).forUpdate("jobs").executeTakeFirstOrThrow();
    if (h.state !== "poster_agreed") throw new Refused(h.state === "proposed" ? "The poster has not agreed to this hand-on yet." : `That hand-on was already ${h.state}.`, "already-decided");
    if (handOnLapsed(h.decided_at)) throw new Refused(`That hand-on lapsed: it waited more than ${HAND_ON_DAYS} days for your answer. The holder can propose it again.`, "lapsed");
    const now = new Date();
    if (input.decision === "decline") {
      await tx.updateTable("hand_ons").set({ state: "declined", answered_by: actor.personId, answered_at: now }).where("id", "=", h.id).execute();
      const ev = await emit({ name: "job.hand_on_answered", subjectType: "job", subjectId: job.id, data: { code: job.code, handOnId: h.id, decision: "declined" } });
      for (const c of [h.from_company_id, job.company_id]) await notifyCompany(tx, c, { names: [actor.companyName], category: "jobs", kind: "job.hand_on_declined", title: `${actor.companyName ?? "The company"} declined to take over ${job.code}`, body: "The job stays with its holder.", href: `/jobs/${job.code}`, eventId: ev.id });
      return did("Declined. The job stays with its holder.", { href: `/jobs/${job.code}` });
    }
    if (job.state !== "accepted" || job.holder_company_id !== h.from_company_id) throw new Refused("The job moved on; this hand-on no longer applies.", "stale");
    if (!(await canReach(tx, actor.companyId!, { ...job, holder_company_id: null }))) throw new Refused("No such hand-on for your company.", "not-found");
    const why = await whyCannotHold(tx, { companyId: actor.companyId!, personId: actor.personId }, job);
    if (why) throw new Refused(why, "not-allowed");
    await handOver(tx, job.id, h, now);
    await tx.updateTable("hand_ons").set({ state: "agreed", answered_by: actor.personId, answered_at: now }).where("id", "=", h.id).execute();
    const ev = await emit({ name: "job.handed_on", subjectType: "job", subjectId: job.id, data: { code: job.code, handOnId: h.id, fromCompanyId: h.from_company_id, toCompanyId: h.to_company_id, reason: h.reason } });
    await notifyCompany(tx, h.to_company_id, { category: "jobs", kind: "job.handed_on", title: `${job.code} was handed on to you`, body: job.title, href: `/jobs/${job.code}`, eventId: ev.id }); // everyone at the receiver hears, not only who clicked
    await notifyCompany(tx, h.from_company_id, { names: [actor.companyName], category: "jobs", kind: "job.handed_on", title: `${job.code} is no longer yours`, body: `${actor.companyName ?? "The new company"} holds it from now.`, href: `/jobs/${job.code}`, eventId: ev.id });
    await notifyCompany(tx, job.company_id, { names: [actor.companyName], category: "jobs", kind: "job.handed_on", title: `${job.code} was handed on to ${actor.companyName ?? "a new company"}`, body: job.title, href: `/jobs/${job.code}`, eventId: ev.id });
    return did(`${job.code} is yours. It is on your work list now.`, { href: "/work", shows: { code: job.code } });
  },
});

/** The holder takes back its proposal while it waits (on the poster or the receiver); the poster takes back an agreement the receiver has
 *  not answered. Either way the hand-on is withdrawn and the job stays with its holder (review 23 R-2). */
export const withdrawHandOn = defineAct({
  name: "jobs.withdrawHandOn",
  input: WithdrawHandOnInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.act", null);
    const h = await tx.selectFrom("hand_ons").selectAll().where("id", "=", input.handOnId).forUpdate().executeTakeFirst();
    if (!h) throw new Refused("No such hand-on.", "not-found");
    const job = await tx.selectFrom("jobs").select(["id", "code", "company_id", "holder_company_id"]).where("id", "=", h.job_id).forUpdate().executeTakeFirstOrThrow();
    const holder = actor.companyId === h.from_company_id, poster = actor.companyId === job.company_id;
    if (!holder && !poster) throw new Refused("No such hand-on for your company.", "not-found");
    if (holder && !["proposed", "poster_agreed"].includes(h.state)) throw new Refused(`That hand-on was already ${h.state}.`, "already-decided");
    if (!holder && h.state !== "poster_agreed") throw new Refused(h.state === "proposed" ? "You have not agreed to this hand-on; refuse it instead." : `That hand-on was already ${h.state}.`, "already-decided");
    await tx.updateTable("hand_ons").set({ state: "withdrawn" }).where("id", "=", h.id).execute();
    const ev = await emit({ name: "job.hand_on_withdrawn", subjectType: "job", subjectId: job.id, data: { code: job.code, handOnId: h.id, by: holder ? "holder" : "poster" } });
    const who = holder ? (actor.companyName ?? "The holder") : "The poster";
    const tell = [holder ? job.company_id : h.from_company_id, ...(h.state === "poster_agreed" ? [h.to_company_id] : [])];
    for (const c of tell) await notifyCompany(tx, c, { category: "jobs", kind: "job.hand_on_withdrawn", title: `${who} withdrew the hand-on of ${job.code}`, body: "The job stays with its holder.", href: `/jobs/${job.code}`, eventId: ev.id });
    return did(holder ? "Withdrawn. The job stays yours; you can propose another hand-on." : "Your agreement is withdrawn. The job stays with its holder.", { href: `/jobs/${job.code}` });
  },
});

/** The holder changes: the job room follows it, and the previous holder's ticks go with it (review C4). The new holder reads the room
 *  only from now: the earlier talk between the poster and the previous holder, and its attachments, stay theirs (24 E-4). */
async function handOver(tx: Tx, jobId: string, h: { from_company_id: string; to_company_id: string }, now: Date) {
  await tx.updateTable("jobs").set({ holder_company_id: h.to_company_id, accepted_at: now, handed_on_at: now, cancel_asked_by: null, cancel_asked_at: null }) /* an ask to cancel was put to the old holder, not the new one (review of #67) */.where("id", "=", jobId).execute(); // the take-back clock starts again (28 K-6)
  const room = await tx.selectFrom("conversations").select("id").where("kind", "=", "job").where("job_id", "=", jobId).executeTakeFirst();
  if (room) {
    await tx.updateTable("conversation_members").set({ left_at: now }).where("conversation_id", "=", room.id).where("company_id", "=", h.from_company_id).execute();
    await tx.insertInto("conversation_members").values({ conversation_id: room.id, company_id: h.to_company_id, joined_at: now }).onConflict((oc) => oc.columns(["conversation_id", "company_id"]).doUpdateSet({ left_at: null, archived: false, joined_at: now })).execute();
  }
  await tx.deleteFrom("criterion_ticks").where("job_id", "=", jobId).where("by_company_id", "=", h.from_company_id).execute();
}

export const deliver = defineAct({
  name: "jobs.deliver",
  input: DeliverInput,
  requires: "company",
  async prepare(input, actor) {
    if (!input.file) return input;
    may(actor, "company.act", null);
    const ok = await within("files.upload", actor.personId);
    if (!ok.ok) throw new Refused(ok.says, "rate-limited");
    return { ...input, file: await prepareFile(input.file, DELIVERY_TYPES) };
  },
  async run({ input, actor, tx, emit }) {
    const job = await tx.selectFrom("jobs").selectAll().where("id", "=", input.jobId).forUpdate().executeTakeFirst();
    if (!job) throw new Refused("No such job.", "not-found");
    may(actor, "job.holder", { holderCompanyId: job.holder_company_id });
    if (job.state !== "accepted") throw new Refused(`A ${STATE_LABEL[job.state] ?? job.state} job cannot be delivered.`, "not-held");
    // a higher price both sides agreed on held money is paid in before the work is handed in (Checklist 14.2; money/acts/extras.ts)
    const due = await tx.selectFrom("hold_extras").select(["amount", "currency"]).where("job_id", "=", job.id).where("kind", "=", "rise").where("state", "=", "pending").executeTakeFirst();
    if (due) throw new Refused(`The higher price both sides agreed is not paid in yet (${fmt(due.amount, due.currency)} with Pantara's fee). The work is handed in once it is.`, "extra-due");
    const now = new Date();
    await tx.updateTable("jobs").set({ state: "delivered", delivered_at: now }).where("id", "=", job.id).execute();
    await closeHandOns(tx, job, "The holder delivered the job.");
    if (input.note || input.link || input.file) {
      const f = input.file ? await takeFile(tx, input.file, { kind: "job_delivery", ownerCompanyId: actor.companyId, allow: DELIVERY_TYPES }) : null;
      await tx.insertInto("job_deliveries").values({ id: uuidv7(), job_id: job.id, by_company_id: actor.companyId!, by_person_id: actor.personId, note: input.note || null, link: input.link ?? null, file_id: f?.id ?? null }).execute();
    }
    const came = input.file && input.link ? "a file and a link" : input.file ? "a file" : input.link ? "a link" : null;
    const ev = await emit({ name: "job.delivered", subjectType: "job", subjectId: job.id, data: { code: job.code, note: input.note ?? null, link: !!input.link, file: !!input.file } });
    await notifyCompany(tx, job.company_id, { names: [actor.companyName], category: "jobs", kind: "job.delivered", title: `${actor.companyName ?? "The holder"} delivered ${job.code}`, body: input.note || `${came ? `It came with ${came}. ` : ""}Confirm it against the criteria, or raise what is missing.`, href: `/jobs/${job.code}`, eventId: ev.id });
    return did("Delivered. Both sides now confirm it against the criteria.", { href: `/jobs/${job.code}` });
  },
});

/** One side ticks (or unticks) one criterion before it confirms. The holder may tick as the work goes once the job is taken; the poster
 *  checks after delivery. A confirmation fixes that side's ticks. Ticks alone never move money. */
export const tickCriterion = defineAct({
  name: "jobs.tickCriterion",
  input: TickCriterionInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const job = await tx.selectFrom("jobs").selectAll().where("id", "=", input.jobId).forUpdate().executeTakeFirst();
    if (!job) throw new Refused("No such job.", "not-found");
    may(actor, "job.party", { companyId: job.company_id, holderCompanyId: job.holder_company_id });
    const holder = actor.companyId === job.holder_company_id;
    const criteria = (job.criteria as { text: string }[]) ?? [];
    if (input.criterion >= criteria.length) throw new Refused("That job has no such criterion.", "no-criterion");
    if (!(job.state === "delivered" || (holder && job.state === "accepted"))) throw new Refused(holder ? `Criteria are ticked while the job is taken or delivered; this one is ${STATE_LABEL[job.state] ?? job.state}.` : `The poster ticks criteria once the work is delivered; this job is ${STATE_LABEL[job.state] ?? job.state}.`, "not-tickable");
    const confirmed = await tx.selectFrom("confirmations").select("at").where("job_id", "=", job.id).where("by_company_id", "=", actor.companyId!).executeTakeFirst();
    if (confirmed) throw new Refused("You confirmed it already, which ticked every criterion on your side; the ticks stand with the confirmation.", "confirmed");
    const n = input.criterion + 1;
    if (input.on) await tx.insertInto("criterion_ticks").values({ job_id: job.id, criterion: input.criterion, by_company_id: actor.companyId!, by_person_id: actor.personId }).onConflict((oc) => oc.doNothing()).execute();
    else await tx.deleteFrom("criterion_ticks").where("job_id", "=", job.id).where("criterion", "=", input.criterion).where("by_company_id", "=", actor.companyId!).execute();
    await emit({ name: input.on ? "job.criterion_ticked" : "job.criterion_unticked", subjectType: "job", subjectId: job.id, data: { code: job.code, criterion: n, byCompanyId: actor.companyId } });
    return did(input.on ? `Criterion ${n} ticked on your side. Nothing moves until both sides confirm.` : `Criterion ${n} unticked on your side.`, { href: `/jobs/${job.code}` });
  },
});

export const confirm = defineAct({
  name: "jobs.confirm",
  input: ConfirmInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const job = await tx.selectFrom("jobs").selectAll().where("id", "=", input.jobId).forUpdate().executeTakeFirst();
    if (!job) throw new Refused("No such job.", "not-found");
    may(actor, "job.party", { companyId: job.company_id, holderCompanyId: job.holder_company_id });
    if (job.state !== "delivered") throw new Refused(job.state === "confirmed" || job.state === "paid" ? "Both sides already confirmed it." : `Only a delivered job can be confirmed; this one is ${STATE_LABEL[job.state] ?? job.state}.`, "not-delivered");
    const mine = await tx.selectFrom("confirmations").select("at").where("job_id", "=", job.id).where("by_company_id", "=", actor.companyId!).executeTakeFirst();
    if (mine) return did("You already confirmed it; waiting on the other side.", { href: `/jobs/${job.code}` });
    // one person never confirms both sides: not as a member of the other side, nor after confirming for it (27 S-4; the DB says so too, 0039)
    const otherCo = actor.companyId === job.company_id ? job.holder_company_id : job.company_id;
    const otherSide = await otherSideOf(tx, actor.personId, otherCo);
    const theirs = await tx.selectFrom("confirmations").select("by_person_id").where("job_id", "=", job.id).where("by_company_id", "=", otherCo!).executeTakeFirst();
    if (otherSide || theirs?.by_person_id === actor.personId) throw new Refused(`You ${otherSide ? `also run ${otherSide}` : "confirmed it for the other side"}. One person cannot confirm both sides of the same job; somebody else has to.`, "both-sides");
    // confirming is ticking every criterion on this side: the ones not ticked one by one are ticked now, with this person and time
    const criteria = (job.criteria as unknown[]) ?? [];
    if (criteria.length) await tx.insertInto("criterion_ticks").values(criteria.map((_, i) => ({ job_id: job.id, criterion: i, by_company_id: actor.companyId!, by_person_id: actor.personId }))).onConflict((oc) => oc.doNothing()).execute();
    await tx.insertInto("confirmations").values({ job_id: job.id, by_company_id: actor.companyId!, by_person_id: actor.personId, note: input.note ?? null, automatic: input.__auto ?? null }).execute();
    await emit({ name: "job.confirmed_by", subjectType: "job", subjectId: job.id, data: { code: job.code, byCompanyId: actor.companyId, ...(input.__auto && { automatic: input.__auto }) } });
    const both = await tx.selectFrom("confirmations").select((eb) => eb.fn.countAll<number>().as("n")).where("job_id", "=", job.id).executeTakeFirstOrThrow();
    const other = actor.companyId === job.company_id ? job.holder_company_id! : job.company_id;
    if (Number(both.n) < 2) {
      await notifyCompany(tx, other, { names: [actor.companyName], category: "jobs", kind: "job.confirmed_by", title: `${actor.companyName ?? "The other side"} confirmed ${job.code}`, body: "Your confirmation settles it.", href: `/jobs/${job.code}` });
      const h = await tx.selectFrom("holds").select(["state", "rail"]).where("job_id", "=", job.id).executeTakeFirst();
      return did(h && h.state === "held" && h.rail !== "stripe" ? "Confirmed on your side. When the other side confirms, the held money is released and an operator confirms it into the holder's Pantara balance." : "Confirmed on your side. It settles when the other side confirms too.", { href: `/jobs/${job.code}` });
    }
    const now = new Date();
    await tx.updateTable("jobs").set({ state: "confirmed", confirmed_at: now }).where("id", "=", job.id).execute();
    const ev = await emit({ name: "job.confirmed", subjectType: "job", subjectId: job.id, data: { code: job.code, posterCompanyId: job.company_id, holderCompanyId: job.holder_company_id, price: job.price.toString(), currency: job.currency } });
    // a builder is told why their score stays where it is, the moment it would have moved (client call 2026-12-07)
    const unscored = (await waitsOnPoster(tx, job.id)) ? `It counts in your score once ${(await tx.selectFrom("companies").select("name").where("id", "=", job.company_id).executeTakeFirstOrThrow()).name} is verified.` : "";
    await notifyCompany(tx, other, { category: "jobs", kind: "job.confirmed", title: `${job.code} is confirmed by both sides`, body: `It is on both records now.${other === job.holder_company_id && unscored ? ` ${unscored}` : ""}`, href: `/jobs/${job.code}`, eventId: ev.id });
    const held = await tx.selectFrom("holds").select(["state", "rail"]).where("job_id", "=", job.id).executeTakeFirst();
    const says = held?.state === "released" ? `Both sides confirmed. It is on both records, and the held money is released ${held.rail === "stripe" ? "to the holder" : "to the holder's Pantara balance; an operator confirms it"}.`
      : held?.state === "pending" ? "Both sides confirmed. It is on both records; the money was never paid in, so nothing is released yet. Once the poster pays it in, it goes straight to the holder."
      : "Both sides confirmed. It is on both records.";
    return did(actor.companyId === job.holder_company_id && unscored ? `${says} ${unscored}` : says, { href: `/jobs/${job.code}`, shows: { milestone: "settled" } });
  },
});

export const dispute = defineAct({
  name: "jobs.dispute",
  input: ReasonInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const job = await tx.selectFrom("jobs").selectAll().where("id", "=", input.jobId).forUpdate().executeTakeFirst();
    if (!job) throw new Refused("No such job.", "not-found");
    may(actor, "job.poster", { companyId: job.company_id });
    if (job.state !== "delivered") throw new Refused(job.state === "confirmed" || job.state === "paid" ? "It is already confirmed; raise a report instead." : `Only a delivered job can be disputed; this one is ${STATE_LABEL[job.state] ?? job.state}.`, "not-delivered");
    // the poster's confirmation stands: once given it is not taken back by a dispute (walkthrough 2026-10-23)
    const confirmed = await tx.selectFrom("confirmations").select("at").where("job_id", "=", job.id).where("by_company_id", "=", job.company_id).executeTakeFirst();
    if (confirmed) throw new Refused("You confirmed it already, so it can no longer be disputed; raise a report instead.", "already-confirmed");
    await tx.updateTable("jobs").set({ state: "disputed" }).where("id", "=", job.id).execute();
    await closeHandOns(tx, job, "The job is disputed.");
    const ev = await emit({ name: "job.disputed", subjectType: "job", subjectId: job.id, data: { code: job.code, reason: input.reason, posterCompanyId: job.company_id, holderCompanyId: job.holder_company_id } });
    await notifyCompany(tx, job.holder_company_id!, { category: "jobs", kind: "job.disputed", title: `${job.code} is disputed · ${job.title.slice(0, 40)}`, body: input.reason, href: `/jobs/${job.code}`, names: [job.title], quoted: true, eventId: ev.id }); // 26 N-26
    // frozen money is said only when money is held: with nothing held the operator decides whose account stands (27 S-1)
    const held = await tx.selectFrom("holds").select("state").where("job_id", "=", job.id).where("state", "=", "frozen").executeTakeFirst();
    return did(held ? "Disputed with your reason. The held money stays frozen until an operator decides." : "Disputed with your reason. Nothing is held on this job; an operator reads both sides and decides whose account of the work stands.", { href: `/jobs/${job.code}` });
  },
});
