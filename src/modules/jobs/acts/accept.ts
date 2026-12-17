// jobs.accept / counterOffer / decideCounterOffer / withdrawCounterOffer / invite / respondToInvitation — SPEC §A job · 4, 5, 9, U1, U2, U4; §Posting · 5, U3
import { refuseWhileOwed } from "@/modules/money/owed";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { notifyCompany } from "@/core/notify";
import { emitEvent } from "@/core/events";
import { trustOf } from "@/core/trust";
import { licenceNote } from "./post";
import { whyCannotHold, otherSideOf, bothSidesWords } from "../hold-gate";
import { notReadyWhy } from "../ready-gate";
import { closeWaiting } from "./move";
import { canReach, pastDeadline, PAST_DEADLINE } from "../reach";
import { stepNote, stepWords } from "@/modules/projects/queries";
import { mayWrite, offerRefusal } from "@/modules/messages/contact";
import type { Tx } from "@/core/db/client";
import { refuseWhileClosing, closingPlan } from "@/modules/accounts/closing";
import type { Actor } from "@/core/session";
import { AcceptInput, CounterOfferInput, DecideCounterOfferInput, WithdrawCounterOfferInput, InviteInput, RespondInvitationInput, STATE_LABEL, CANNOT_TAKE_WORK } from "../schema";

/** A competition is entered, never accepted or bargained over: its winner is the poster's pick (0081). */
export const COMPETITION_NOT_TAKEN = "This is a competition: send an entry before the deadline, and the poster picks the winner.";

type Emit = (e: { name: string; subjectType: string; subjectId: string; data?: Record<string, unknown> }) => Promise<{ id: string }>;

/** What a company invited to a job, or waiting on its counter-offer, is told when somebody else takes it (27 S-8). Who took it is not said. */
const TAKEN = (job: { code: string; title: string }, eventId: string) => ({ kind: "job.taken", title: `${job.code} was taken · ${job.title.slice(0, 40)}`, body: "Another company holds it now. Your invitation or offer on it is closed.", eventId });

/** Lock the job, check every reason the actor may not hold it, then write the holder (SPEC §A job · U1, U2). */
export async function takeJob(tx: Tx, actor: Actor, jobId: string, emit: Emit, via: Record<string, unknown> = {}) {
  const job = await tx.selectFrom("jobs").innerJoin("fields as f", "f.id", "jobs.field_id").selectAll("jobs").select("f.requires_licence_kind").where("jobs.id", "=", jobId).forUpdate("jobs").executeTakeFirst();
  // outside a society's room, or a direct offer made to somebody else, the address stays unknown
  if (!job || !(await canReach(tx, actor.companyId!, job))) throw new Refused("No such job.", "not-found");
  if (job.kind === "competition") throw new Refused(COMPETITION_NOT_TAKEN, "competition");
  if (job.state !== "open" || job.holder_company_id) throw new Refused(job.holder_company_id ? "Somebody already holds this job." : `This job is ${STATE_LABEL[job.state] ?? job.state}, not open.`, "already-held");
  if (pastDeadline(job.deadline)) throw new Refused(PAST_DEADLINE, "past-deadline");
  // the poster's bank took the payment back: nothing is held and nothing can be, so nobody starts work on it (live check 2026-12-11)
  if (await tx.selectFrom("holds").select("id").where("job_id", "=", job.id).where("state", "=", "refunded").executeTakeFirst()) throw new Refused("The money paid in for this job went back to the poster, so it cannot be taken. They can post it again.", "money-returned");
  await refuseWhileClosing(tx, actor); // taking work during a close's grace would cancel the close unseen (27 P-11)
  const step = await stepNote(job.id, actor, tx); // a project step that waits on unconfirmed work cannot be taken yet (26 C-12; SPEC L287, L297)
  if (step) throw new Refused(stepWords(step), "blocked-step");
  // a poster who can no longer act could never fund, confirm or pay it (review 2026-10-17 M3)
  const poster = await tx.selectFrom("companies").select("state").where("id", "=", job.company_id).executeTakeFirst();
  if (!poster || !["active", "restricted"].includes(poster.state)) throw new Refused("The company that posted this job can no longer act on Pantara, so it cannot be taken.", "poster-inactive");
  const trust = await trustOf(tx, actor.personId, actor.companyId);
  may(actor, "job.accept", { companyId: job.company_id, fieldId: job.field_id, identityPassed: trust.identityPassed, investorPassed: trust.investorPassed, requiresLicence: job.requires_licence_kind, hasLicence: job.requires_licence_kind ? trust.licences.includes(job.requires_licence_kind) : true });
  const posterSide = await otherSideOf(tx, actor.personId, job.company_id); // one person never on both sides of a job (27 S-4)
  if (posterSide) throw new Refused(bothSidesWords(posterSide), "both-sides");
  if (via.check) return job; // every reason it could not be taken is checked; a request stops here and writes nothing of the job's
  const notReady = await notReadyWhy(tx, job.id); // a job posted from confirmed terms reaches a person only once it is ready (Checklist 52)
  if (notReady) throw new Refused(notReady, "not-ready");
  const now = new Date();
  await tx.updateTable("jobs").set({ holder_company_id: actor.companyId!, state: "accepted", accepted_at: now }).where("id", "=", job.id).execute();
  await tx.updateTable("job_invitations").set({ state: "accepted" }).where("job_id", "=", job.id).where("state", "=", "sent").where("company_id", "=", actor.companyId!).execute(); // taken with Accept rather than "Accept the offer": the offer is answered all the same
  // the job room: poster and holder, from the moment of acceptance (SPEC §Messages · 2)
  const roomId = uuidv7();
  await tx.insertInto("conversations").values({ id: roomId, kind: "job", job_id: job.id, title: `${job.code} · ${job.title}`, created_at: now }).execute();
  await tx.insertInto("conversation_members").values([{ conversation_id: roomId, company_id: job.company_id }, { conversation_id: roomId, company_id: actor.companyId! }]).execute();
  const ev = await emit({ name: "job.accepted", subjectType: "job", subjectId: job.id, data: { code: job.code, holderCompanyId: actor.companyId, posterCompanyId: job.company_id, price: job.price.toString(), currency: job.currency, hold: (job.payment_terms as { hold?: string }).hold ?? "on_accept", ...via } });
  await notifyCompany(tx, job.company_id, { names: [actor.companyName], category: "jobs", kind: "job.accepted", title: `${actor.companyName ?? "A company"} accepted ${job.code}`, body: job.title, href: `/jobs/${job.code}`, eventId: ev.id });
  await closeWaiting(tx, job, TAKEN(job, ev.id), actor.companyId); // the others invited or waiting on their offer are told it is gone (27 S-8)
  return job;
}

/** Why the price of a job may not move now, or null. Money already held fixes the price it was paid against, and a payer holding a
 *  reference for the old amount may have money on its way: the same rule jobs.edit applies (design/22 E1, verify N2), here for the
 *  counter-offer path, which would otherwise leave a held hold at a different amount or void a reference quietly (gap P2-10). */
export async function priceLocked(tx: Tx, jobId: string, poster: boolean): Promise<{ says: string; code: string } | null> {
  const hold = await tx.selectFrom("holds").select(["state", "rail_ref"]).where("job_id", "=", jobId).where("state", "in", ["pending", "held", "frozen"]).executeTakeFirst();
  if (hold && hold.state !== "pending") return { code: "funded", says: poster ? "The money for this job is already held at its price, so an offer at another price cannot be accepted. Refuse it, or withdraw and re-post at the new price; the held money is returned." : "The money for this job is already held at its price, so the price stays as it is. Propose a new deadline only, or accept it as posted." };
  if (hold?.rail_ref) return { code: "instructions-given", says: poster ? "You already have payment instructions for this job at its price, and money may be on its way, so an offer at another price cannot be accepted. Refuse it, or withdraw and re-post at the new price." : "The poster already has payment instructions for this job at its price, so the price stays as it is. Propose a new deadline only, or accept it as posted." };
  return null;
}


/** Taking a job posted for approval is a request (Take-Rate §5.2; 0082): an offer at the posted terms on the poster's offer board, after
 *  every check Accept makes. An invitation the poster sent is their choice already, so it takes the job at once. */
async function requestTake(tx: Tx, actor: Actor, jobId: string, note: string | undefined, emit: Emit) {
  const job = await takeJob(tx, actor, jobId, emit, { check: true });
  const prior = await tx.selectFrom("counter_offers").select(["id", "price", "deadline"]).where("job_id", "=", job.id).where("by_company_id", "=", actor.companyId!).where("state", "=", "proposed").executeTakeFirst();
  if (prior && prior.price === null && prior.deadline === null) return { job, again: true };
  if (prior) await tx.updateTable("counter_offers").set({ state: "superseded" }).where("id", "=", prior.id).execute(); // one standing ask per company
  const id = uuidv7();
  await tx.insertInto("counter_offers").values({ id, job_id: job.id, by_company_id: actor.companyId!, by_person_id: actor.personId, price: null, currency: job.currency, deadline: null, note: note ?? null }).execute();
  const ev = await emit({ name: "job.take_requested", subjectType: "job", subjectId: job.id, data: { code: job.code, offerId: id } });
  await notifyCompany(tx, job.company_id, { names: [actor.companyName], category: "jobs", kind: "job.take_requested", title: `${actor.companyName ?? "A company"} asks to take ${job.code}`, body: "Approve one company on the job's offer board; the others are told.", href: `/jobs/${job.code}#offers`, eventId: ev.id });
  return { job, again: false };
}

export const accept = defineAct({
  name: "jobs.accept",
  input: AcceptInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const ask = await tx.selectFrom("jobs").select(["approval", "code"]).where("id", "=", input.jobId).executeTakeFirst();
    await refuseWhileOwed(tx, actor.companyId!, "Taking work"); // an overdue fee to Pantara pauses the account's work acts (Take-Rate §5.5)
    const invited = ask?.approval ? await tx.selectFrom("job_invitations").select("id").where("job_id", "=", input.jobId).where("company_id", "=", actor.companyId!).where("state", "=", "sent").executeTakeFirst() : null;
    if (ask?.approval && !invited) {
      const r = await requestTake(tx, actor, input.jobId, input.note, emit);
      return did(r.again ? "You already asked to take it. The poster approves one company; you hear either way." : `Asked to take ${r.job.code}. The poster approves one company, and you hear either way; withdraw the ask on the job any time before.`, { href: `/jobs/${r.job.code}`, shows: { code: r.job.code, requested: true } });
    }
    const job = await takeJob(tx, actor, input.jobId, emit, input.note ? { note: input.note } : {});
    const step = await stepNote(job.id, actor, tx); // a blocked step is said again once it is taken, not only on the page before (QA D8)
    return did(`${job.code} is yours. It is on your work list now.${step ? ` ${stepWords(step, true)}` : ""}`, { href: `/work`, shows: { code: job.code } });
  },
});

export const counterOffer = defineAct({
  name: "jobs.counterOffer",
  input: CounterOfferInput,
  requires: "company",
  rate: { gate: "messages.send.hour", subject: (_, a) => a.personId }, // each one notifies the poster with a free-text note (gap P4-6)
  async run({ input, actor, tx, emit }) {
    const job = await tx.selectFrom("jobs").innerJoin("fields as f", "f.id", "jobs.field_id").selectAll("jobs").select("f.requires_licence_kind").where("jobs.id", "=", input.jobId).forUpdate("jobs").executeTakeFirst();
    // outside the room or the direct offer the address stays unknown, as for taking, asking and looking
    if (!job || !(await canReach(tx, actor.companyId!, job))) throw new Refused("No such job.", "not-found");
    if (job.kind === "competition") throw new Refused(COMPETITION_NOT_TAKEN, "competition");
    if (job.state !== "open" || job.holder_company_id) throw new Refused("This job is no longer open to offers.", "already-held");
    await refuseWhileOwed(tx, actor.companyId!, "Offering terms");
    if (pastDeadline(job.deadline)) throw new Refused("Its deadline has passed, so it takes no more offers. The poster can re-post it with a new deadline.", "past-deadline");
    const trust = await trustOf(tx, actor.personId, actor.companyId);
    may(actor, "job.accept", { companyId: job.company_id, fieldId: job.field_id, identityPassed: trust.identityPassed, investorPassed: trust.investorPassed, requiresLicence: job.requires_licence_kind, hasLicence: job.requires_licence_kind ? trust.licences.includes(job.requires_licence_kind) : true });
    const posterSide = await otherSideOf(tx, actor.personId, job.company_id); // 27 S-4
    if (posterSide) throw new Refused(bothSidesWords(posterSide), "both-sides");
    await refuseWhileClosing(tx, actor); // an offer is a way to take the job, so the close's grace refuses it as taking does (27 P-11)
    const step = await stepNote(job.id, actor, tx); // terms on a step that cannot be taken yet could only make a holder of work that cannot start (27 S-7; 26 C-12)
    if (step) throw new Refused(stepWords(step), "blocked-step");
    if (input.price !== undefined && input.price !== BigInt(job.price)) { const locked = await priceLocked(tx, job.id, false); if (locked) throw new Refused(locked.says, locked.code); } // gap P2-10
    // the same terms are no offer, whichever of the two was typed: a deadline-only offer on the job's own date passed (walkthrough 2026-10-23 J4)
    const samePrice = input.price === undefined || input.price === BigInt(job.price);
    const sameDeadline = !input.deadline || (!!job.deadline && input.deadline.getTime() === new Date(job.deadline).getTime());
    if (samePrice && sameDeadline) throw new Refused("That is the same price and deadline; accept the job instead.", "same-terms");
    await tx.updateTable("counter_offers").set({ state: "superseded" }).where("job_id", "=", job.id).where("by_company_id", "=", actor.companyId!).where("state", "=", "proposed").execute();
    const id = uuidv7();
    await tx.insertInto("counter_offers").values({ id, job_id: job.id, by_company_id: actor.companyId!, by_person_id: actor.personId, price: input.price ?? null, currency: job.currency, deadline: input.deadline ?? null, note: input.note ?? null }).execute();
    const ev = await emit({ name: "job.counter_offered", subjectType: "job", subjectId: job.id, data: { code: job.code, offerId: id, price: input.price?.toString() ?? null, deadline: input.deadline?.toISOString() ?? null } });
    await notifyCompany(tx, job.company_id, { names: [actor.companyName], category: "jobs", kind: "job.counter_offered", title: `${actor.companyName ?? "A company"} proposed different terms on ${job.code}`, body: input.note ?? null, href: `/jobs/${job.code}`, eventId: ev.id });
    return did("Proposed. The poster accepts or refuses it; the job stays open to others meanwhile.", { href: `/jobs/${job.code}`, shows: { offerId: id } });
  },
});

export const decideCounterOffer = defineAct({
  name: "jobs.decideCounterOffer",
  input: DecideCounterOfferInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const offer = await tx.selectFrom("counter_offers").selectAll().where("id", "=", input.offerId).forUpdate().executeTakeFirst();
    if (!offer) throw new Refused("No such offer.", "not-found");
    const job = await tx.selectFrom("jobs").selectAll().where("id", "=", offer.job_id).forUpdate().executeTakeFirstOrThrow();
    may(actor, "job.poster", { companyId: job.company_id });
    if (offer.state !== "proposed") throw new Refused(`That offer was already ${offer.state}.`, "already-decided");
    const now = new Date();
    const asked = offer.price === null && offer.deadline === null; // an ask to take it as posted (0082), not other terms
    if (input.decision === "refuse") {
      await tx.updateTable("counter_offers").set({ state: "refused", decided_by: actor.personId, decided_at: now }).where("id", "=", offer.id).execute();
      const ev = await emit({ name: "job.counter_decided", subjectType: "job", subjectId: job.id, data: { code: job.code, offerId: offer.id, decision: "refused" } });
      await notifyCompany(tx, offer.by_company_id, { category: "jobs", kind: "job.counter_refused", title: asked ? `The poster of ${job.code} chose not to approve your ask` : `Your offer on ${job.code} was refused`, href: `/jobs/${job.code}`, eventId: ev.id });
      return did(asked ? "Declined. They are told; the job stays open for others to ask." : "Refused. They can accept the job as posted or propose again.", { href: `/jobs/${job.code}` });
    }
    await refuseWhileOwed(tx, actor.companyId!, "Approving a taker"); // refusing an offer stays open; approving one waits (Take-Rate §5.5)
    if (job.state !== "open" || job.holder_company_id) throw new Refused("Somebody already holds this job; the offer can no longer be accepted.", "already-held");
    // the poster may agree a new deadline in the offer; what may not be agreed is work already past the date it would be held to
    if (pastDeadline(offer.deadline ?? job.deadline)) throw new Refused(offer.deadline ? "The deadline in that offer has passed; refuse it and ask for a new one." : "The job's deadline has passed, so the offer can no longer be accepted. Re-post the job with a new deadline.", "past-deadline");
    // the offerer is judged again now: a check, licence or company state may have changed since they proposed
    const field = await tx.selectFrom("fields").select("requires_licence_kind").where("id", "=", job.field_id).executeTakeFirstOrThrow();
    const why = await whyCannotHold(tx, { companyId: offer.by_company_id, personId: offer.by_person_id }, { company_id: job.company_id, field_id: job.field_id, requires_licence_kind: field.requires_licence_kind });
    if (why) throw new Refused(`The offer can no longer be accepted. ${why}`, "not-allowed");
    const closing = await tx.selectFrom("deletion_requests").select("id").where("person_id", "=", offer.by_person_id).where("state", "=", "scheduled").executeTakeFirst();
    if (closing && (await closingPlan(tx, offer.by_person_id)).closes.some((c) => c.id === offer.by_company_id)) throw new Refused("The offer can no longer be accepted. The company that made it is closing, so it takes on no new work.", "closing"); // 27 P-11
    const offerSide = await otherSideOf(tx, actor.personId, offer.by_company_id); // the poster deciding also runs the company that offered (27 S-4)
    if (offerSide) throw new Refused(`You also run ${offerSide}, which made that offer. One person cannot act on both sides of the same job, so it cannot be accepted.`, "both-sides");
    const step = await stepNote(job.id, actor, tx); // a step still waiting on unconfirmed work cannot be handed to anyone yet (27 S-7; 26 C-12)
    if (step) throw new Refused(`The offer cannot be accepted yet. ${stepWords(step).replace("It can be taken once", "It can be accepted once").replace("; save it to find it again", "")}`, "blocked-step");
    // a new price never lands on money already held or on a reference already issued; the poster refuses or re-posts instead (gap P2-10)
    if (offer.price !== null && BigInt(offer.price) !== BigInt(job.price)) { const locked = await priceLocked(tx, job.id, true); if (locked) throw new Refused(locked.says, locked.code); }
    const notReady = await notReadyWhy(tx, job.id); // nobody is approved onto a job that is not ready (Checklist 52)
    if (notReady) throw new Refused(notReady, "not-ready");
    // accepting their terms writes the new price and deadline and makes them the holder, in one transaction (design/04 §Counter-offer)
    await tx.updateTable("jobs").set({ price: offer.price ?? job.price, deadline: offer.deadline ?? job.deadline }).where("id", "=", job.id).execute();
    await tx.updateTable("counter_offers").set({ state: "accepted", decided_by: actor.personId, decided_at: now }).where("id", "=", offer.id).execute();
    const roomId = uuidv7();
    await tx.updateTable("jobs").set({ holder_company_id: offer.by_company_id, state: "accepted", accepted_at: now }).where("id", "=", job.id).execute();
    await tx.insertInto("conversations").values({ id: roomId, kind: "job", job_id: job.id, title: `${job.code} · ${job.title}`, created_at: now }).execute();
    await tx.insertInto("conversation_members").values([{ conversation_id: roomId, company_id: job.company_id }, { conversation_id: roomId, company_id: offer.by_company_id }]).execute();
    await emit({ name: "job.counter_decided", subjectType: "job", subjectId: job.id, data: { code: job.code, offerId: offer.id, decision: "accepted", price: (offer.price ?? job.price).toString(), deadline: (offer.deadline ?? job.deadline)?.toISOString() ?? null } });
    // the poster's yes is the counter_decided row above; the job is accepted by the company that made the offer, so history and
    // each company's trail name them, not the poster (C.md C10 read "Accepted · TC Poster Works")
    const ev = await emitEvent(tx, { personId: offer.by_person_id, companyId: offer.by_company_id }, { name: "job.accepted", subjectType: "job", subjectId: job.id, data: { code: job.code, holderCompanyId: offer.by_company_id, posterCompanyId: job.company_id, price: (offer.price ?? job.price).toString(), currency: job.currency, hold: (job.payment_terms as { hold?: string }).hold ?? "on_accept", viaOffer: offer.id, decidedBy: actor.companyId } });
    await notifyCompany(tx, offer.by_company_id, { category: "jobs", kind: "job.counter_accepted", title: asked ? `Approved: ${job.code} is yours` : `${job.code} is yours at your terms`, body: job.title, href: `/jobs/${job.code}`, eventId: ev.id });
    await closeWaiting(tx, job, TAKEN(job, ev.id), offer.by_company_id); // 27 S-8
    return did(asked ? "Approved. They hold the job now, and the others who asked are told." : "Accepted at their terms. They hold the job now.", { href: `/jobs/${job.code}` });
  },
});

export const withdrawCounterOffer = defineAct({
  name: "jobs.withdrawCounterOffer",
  input: WithdrawCounterOfferInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.act", null);
    const offer = await tx.selectFrom("counter_offers").selectAll().where("id", "=", input.offerId).forUpdate().executeTakeFirst();
    if (!offer || offer.by_company_id !== actor.companyId) throw new Refused("No such offer of yours.", "not-found");
    if (offer.state !== "proposed") throw new Refused(`That offer was already ${offer.state}.`, "already-decided");
    await tx.updateTable("counter_offers").set({ state: "withdrawn", decided_by: actor.personId, decided_at: new Date() }).where("id", "=", offer.id).execute();
    await emit({ name: "job.counter_decided", subjectType: "job", subjectId: offer.job_id, data: { offerId: offer.id, decision: "withdrawn" } });
    return did("Offer withdrawn.");
  },
});

export const invite = defineAct({
  name: "jobs.invite",
  input: InviteInput,
  requires: "company",
  rate: { gate: "invites", subject: (_, a) => a.companyId! },
  async run({ input, actor, tx, emit }) {
    const job = await tx.selectFrom("jobs").select(["id", "code", "title", "company_id", "state", "holder_company_id", "deadline"]).where("id", "=", input.jobId).executeTakeFirst();
    if (!job) throw new Refused("No such job.", "not-found");
    may(actor, "job.poster", { companyId: job.company_id });
    may(actor, "job.post", null); // pushing a job to a named company is posting it to them: a restriction stops it (24 A-2)
    if (job.state !== "open" || job.holder_company_id) throw new Refused("Only an open, unheld job can be offered to a company.", "not-open");
    if (pastDeadline(job.deadline)) throw new Refused("Its deadline has passed, so nobody could take it. Re-post it with a new deadline, then offer it.", "past-deadline");
    if (input.companyId === actor.companyId) throw new Refused("That is your own company.", "self");
    const target = await tx.selectFrom("companies").select(["id", "name", "state"]).where("id", "=", input.companyId).executeTakeFirst();
    if (!target || target.state !== "active") throw new Refused(CANNOT_TAKE_WORK, "bad-company");
    const allowed = await mayWrite(tx, actor.companyId!, target.id); // the offer reaches them as a message would (24 A-4, as messages.toJob)
    if (!allowed.ok) throw new Refused(offerRefusal(target.name, allowed.rule), "contact-rule");
    const id = uuidv7();
    await tx.insertInto("job_invitations").values({ id, job_id: job.id, company_id: target.id, invited_by: actor.personId })
      .onConflict((oc) => oc.columns(["job_id", "company_id"]).doUpdateSet({ state: "sent", invited_by: actor.personId, created_at: new Date() })).execute();
    const ev = await emit({ name: "job.invited", subjectType: "job", subjectId: job.id, data: { code: job.code, companyId: target.id } });
    await notifyCompany(tx, target.id, { names: [actor.companyName], category: "jobs", kind: "job.invited", title: `${actor.companyName ?? "A company"} offered you ${job.code}`, body: job.title, href: `/jobs/${job.code}`, eventId: ev.id });
    const note = await licenceNote(tx, job.id, target);
    return did(`${target.name} was offered the job directly. ${note ? note.trim() : "They can accept it from the job page."}`, { href: `/jobs/${job.code}`, shows: { invitationId: id } });
  },
});

export const respondToInvitation = defineAct({
  name: "jobs.respondToInvitation",
  input: RespondInvitationInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.act", null); // declining answers for the company as accepting does: a viewer only reads (gap P1-10)
    const inv = await tx.selectFrom("job_invitations").selectAll().where("id", "=", input.invitationId).forUpdate().executeTakeFirst();
    if (!inv || inv.company_id !== actor.companyId) throw new Refused("No such invitation for your company.", "not-found");
    if (inv.state !== "sent") throw new Refused(`That invitation was already ${inv.state}.`, "already-decided");
    if (input.decision === "decline") {
      await tx.updateTable("job_invitations").set({ state: "declined", decided_by: actor.personId, decided_at: new Date() }).where("id", "=", inv.id).execute(); // the decision, with who and when (SPEC §Messages · 4)
      const ev = await emit({ name: "job.invitation_declined", subjectType: "job", subjectId: inv.job_id, data: { companyId: actor.companyId } });
      const j = await tx.selectFrom("jobs").select(["code", "company_id"]).where("id", "=", inv.job_id).executeTakeFirstOrThrow();
      await notifyCompany(tx, j.company_id, { names: [actor.companyName], category: "jobs", kind: "job.invitation_declined", title: `${actor.companyName ?? "A company"} declined ${j.code}`, body: "The job stays yours to offer to somebody else.", href: `/jobs/${j.code}`, eventId: ev.id });
      return did("Declined. The poster is not told why.");
    }
    await refuseWhileOwed(tx, actor.companyId!, "Accepting an invitation");
    const job = await takeJob(tx, actor, inv.job_id, emit, { viaInvitation: inv.id });
    await tx.updateTable("job_invitations").set({ state: "accepted", decided_by: actor.personId, decided_at: new Date() }).where("id", "=", inv.id).execute();
    return did(`${job.code} is yours. It is on your work list now.`, { href: "/work", shows: { code: job.code } });
  },
});
