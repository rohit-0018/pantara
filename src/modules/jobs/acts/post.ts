// jobs.saveDraft / post / edit / withdraw / repost / templates — SPEC §Posting · 1–4, 6–10, U1, U2, U4–U7
import { refuseWhileOwed } from "@/modules/money/owed";
import { fmt } from "@/core/money";
import { notifyCompany } from "@/core/notify";
import { defineAct, did, type ActContext } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7, nextSequence, publicCode } from "@/core/ids";
import type { Tx } from "@/core/db/client";
import type { Actor } from "@/core/session";
import { closeHandOns, closeWaiting } from "./move";
import { underCap, openJobsOf, intoProject, planFor } from "@/core/plans";
import { isHouse } from "@/core/plan-shape";
import { cryptoOffSays } from "@/core/rail-words";
import { mayWrite, offerRefusal } from "@/modules/messages/contact";
import { PostInput, EditInput, SaveDraftInput, DeleteDraftInput, WithdrawInput, RepostInput, SaveTemplateInput, DeleteTemplateInput, PostFromTemplateInput, JobBody, type JobBody as Body, STATE_LABEL, heldRailSays, paidInFor, type PaymentTerms, CANNOT_TAKE_WORK } from "../schema";
import { refuseWhileClosing } from "@/modules/accounts/closing";
import { trustOf, payerChecked, countedLicences } from "@/core/trust";
import { RAISE_FIELD } from "../raise-fee";
import { chargeRaise } from "./raise";
import { planRoute, startRoute } from "./route";
import { writeSupplierInvite } from "./supplier";
import { ROUTE_WAIT_HOURS } from "../route";

type PostShows = { jobId: string; code: string };

/** A job body built inside an act (edit, repost, a template, a thread, a scan): a bad one is a refusal with the field's words, not a fault. */
export function bodyOf(raw: Record<string, unknown>): Body {
  const parsed = JobBody.safeParse(raw);
  if (!parsed.success) { const i = parsed.error.issues[0]; throw new Refused(i ? (/[.!?]$/.test(i.message) ? i.message : `${i.path.join(".")}: ${i.message}`) : "That job would not post.", "input"); }
  return parsed.data;
}

/** Money paid in at posting (a funded job, a prize) is held up to 50,000 at launch; above it Escrow.com holds at approval, not built yet (Money-Services; Take-Rate §6). */
export const HELD_AT_POST_MAX = 5_000_000n;
async function refuseOverHeld(price: string | bigint, hold: string, competition?: boolean) {
  if (hold === "on_post" && BigInt(price) > HELD_AT_POST_MAX) throw new Refused(competition ? "A prize is paid in at posting, up to 50,000 for now. Lower the prize, or split it into competitions." : "A job paid in at posting is held up to 50,000 for now. Lower the price, or post it to be paid when you approve someone.", "over-held-cap", { field: "price" });
}
/** Card designs are House's (Pantara-Plans.pdf "Designs for your brick cards"). */
async function refuseCardDesign(tx: Tx, companyId: string, cardBg: number | null | undefined) {
  if (cardBg == null) return;
  const plan = await planFor(tx, companyId);
  if (!isHouse(plan.code)) throw new Refused(`Card designs are part of House. ${plan.name} posts with the default card.`, "plan", { href: "/premium#plan-house", field: "cardBg" });
}

/** The one place a job row is written from a body (the form, a template, a repost, the Studio all come here). */
export async function writeJob(tx: Tx, actor: Actor, body: Body, extra: { projectId?: string; repostedFrom?: string; templateId?: string; /** offered to named companies only, never on the market (SPEC §Posting · 5) */ direct?: boolean; /** a competition (0081): the prize is held from posting */ competition?: boolean; /** what the worker needs access to, as the readiness check suggested it (Checklist 52.3) */ access?: { what: string; connector: "google" | "x" | null; given: boolean }[] } = {}): Promise<PostShows> {
  may(actor, "job.post", null); // every path that puts a job on the market (repost, template, Studio, scan, thread) is posting: a restriction stops it (24 A-2)
  await refuseWhileClosing(tx, actor); // not during a close's grace: it would cancel the close unseen (27 P-11)
  // an invoice to Pantara past its date (a fee on work paid outside, a raise fee) pauses posting until it is paid (money/owed.ts)
  await refuseWhileOwed(tx, actor.companyId!, "Posting");
  await underCap(tx, actor.companyId!, "open_jobs", () => openJobsOf(tx, actor.companyId!), "open jobs at once");
  // a capital job is a raise: only an accepted raiser posts one, and it holds nothing on Pantara, since investors' money never passes
  // through it (Capital Tab). Its price is the amount sought; Pantara's charge is the flat raise fee, invoiced below
  const raise = body.fieldId === RAISE_FIELD;
  if (raise && !(await trustOf(tx, null, actor.companyId!)).raiserPassed) throw new Refused("Capital jobs are posted only by an accepted raiser: pass the raiser check for your company first (Settings → Verification).", "capital-locked", { href: "/settings#verification" });
  if (raise) body = { ...body, paymentTerms: { ...body.paymentTerms, hold: "none", upfrontPct: 0 } };
  if (extra.competition) {
    // a prize nobody can be sure of is no prize: it is paid in when the competition is posted, and released to the winner (competitions.ts)
    if (raise) throw new Refused("A raise cannot be a competition. Post it as a capital job.", "competition-capital");
    if (extra.direct) throw new Refused("A competition is open to every company that may see it; offer it to nobody in particular.", "competition-direct");
    if (BigInt(body.price) <= 0n) throw new Refused("Set the prize: a competition's price is what the winner receives.", "unpriced", { field: "price" });
    if (!body.deadline) throw new Refused("Set the deadline: entries close then, and you pick the winner after.", "no-deadline", { field: "deadline" });
    body = { ...body, paymentTerms: { ...body.paymentTerms, hold: "on_post", upfrontPct: 0 } };
  }
  await refuseOverHeld(body.price, body.paymentTerms.hold, extra.competition);
  // money paid in at posting (a competition's prize, a job held from posting) needs the poster's identity check first, so nothing goes live
  // that its poster can never fund (Take-Rate §8; review of #68)
  if (body.paymentTerms.hold === "on_post" && BigInt(body.price) > 0n) await payerChecked(tx, actor.personId);
  await refuseCardDesign(tx, actor.companyId!, body.cardBg);
  const noCrypto = cryptoOffSays(body.currency, body.paymentTerms.kinds); if (noCrypto) throw new Refused(noCrypto, "rail-off"); // 26 Q-5
  const mismatch = heldRailSays(body.currency, body.paymentTerms); if (mismatch) throw new Refused(mismatch, "paid-in", { field: "kinds" });
  const field = await tx.selectFrom("fields").select(["id", "open", "retired_to"]).where("id", "=", body.fieldId).executeTakeFirst();
  if (!field) throw new Refused(`"${body.fieldId}" is not a field on Pantara. Pick one from the list.`, "bad-field");
  if (!field.open) throw new Refused("That field is not open for posting yet. An operator opens fields; ask from Help.", "field-closed");
  if (field.retired_to && field.retired_to !== "capital") throw new Refused("Introductions are not a field of work any more: they belong to Synergy. Pick another field.", "retired-field", { field: "fieldId" }); // nobody can take work in it (design/57) (QA 18 Dec E-API1)
  if (body.jobTypeCode) {
    const jt = await tx.selectFrom("job_types").select(["field_id", "active"]).where("code", "=", body.jobTypeCode).executeTakeFirst();
    if (!jt || !jt.active || jt.field_id !== body.fieldId) throw new Refused("That job type does not belong to the field you chose.", "bad-job-type");
  }
  if (body.visibility === "society") {
    if (!body.societyId) throw new Refused("Pick the room that may see it.", "no-society");
    const inRoom = await tx.selectFrom("society_members").select("society_id").where("society_id", "=", body.societyId).where("company_id", "=", actor.companyId!).where("left_at", "is", null).executeTakeFirst();
    if (!inRoom) throw new Refused("Only a member of that room can post a job into it.", "not-member");
  }
  const id = uuidv7();
  const code = publicCode("J", body.fieldId, await nextSequence(tx, "jobs"));
  await tx.insertInto("jobs").values({
    id, code, company_id: actor.companyId!, title: body.title, description: body.description, field_id: body.fieldId, job_type_code: body.jobTypeCode ?? null,
    price: body.price, currency: body.currency, deadline: body.deadline ?? null, criteria: JSON.stringify(body.criteria), measures: JSON.stringify(body.measures ?? []), access: extra.access ? JSON.stringify(extra.access) : null, payment_terms: JSON.stringify(paidInFor(body.currency, body.paymentTerms)),
    visibility: body.visibility, society_id: body.visibility === "society" ? body.societyId ?? null : null, kind: extra.competition ? "competition" : "job", approval: !extra.direct && !extra.competition, // taken by request, approved by the poster (Take-Rate §5.2; 0082)
    state: "open", posted_at: new Date(), project_id: extra.projectId ?? null, reposted_from: extra.repostedFrom ?? null, template_id: extra.templateId ?? null, direct: extra.direct ?? false,
    card_bg: body.cardBg ?? null,
  }).execute();
  if (raise) await chargeRaise(tx, actor.companyId!, { id, code, title: body.title });
  return { jobId: id, code };
}

/** The company a job is offered to as it is posted, checked: active, not the poster's own, and its contact rule lets an offer in (24 A-4). The job form and a project's plan both come here. */
export async function offeredTo(tx: Tx, actor: Actor, companyId: string): Promise<{ id: string; name: string }> {
  // the same words as offering a posted job (accept.ts offerDirect): your own company is not a paused one
  if (companyId === actor.companyId) throw new Refused("That is your own company. Offer it to another company's handle, or leave the box empty to post it on the market.", "self", { field: "inviteCompany" });
  const direct = await tx.selectFrom("companies").select(["id", "name", "state"]).where("id", "=", companyId).executeTakeFirst();
  if (!direct || direct.state !== "active") throw new Refused(CANNOT_TAKE_WORK, "bad-company");
  const allowed = await mayWrite(tx, actor.companyId!, direct.id); // a named offer reaches its owners as a message would
  if (!allowed.ok) throw new Refused(offerRefusal(direct.name, allowed.rule), "contact-rule");
  return direct;
}

/** What the poster is told when the company a job is offered to could not take it for want of the licence its field needs: the offer
 *  still goes (the licence may come), but never in silence (tester 2026-12-12: an SRA-only job offered to a company with none). "" otherwise. */
export async function licenceNote(tx: Tx, jobId: string, company: { id: string; name: string }): Promise<string> {
  const f = await tx.selectFrom("jobs").innerJoin("fields as f", "f.id", "jobs.field_id").select("f.requires_licence_kind as kind").where("jobs.id", "=", jobId).executeTakeFirst();
  if (!f?.kind) return "";
  if (await countedLicences(tx, company.id).select("kind").where("kind", "=", f.kind).executeTakeFirst()) return "";
  const kind = f.kind.length <= 4 ? f.kind.toUpperCase() : f.kind.replace(/-/g, " ");
  return ` ${company.name} has no confirmed ${kind} licence on Pantara, so they cannot accept it until they add one to their record.`;
}

/** The invitation itself, with its event and notice, for a job just written with `direct`. Returns the licence note for the poster. */
export async function writeOffer(tx: Tx, actor: Actor, emit: ActContext<unknown>["emit"], job: PostShows & { title: string }, companyId: string) {
  await tx.insertInto("job_invitations").values({ id: uuidv7(), job_id: job.jobId, company_id: companyId, invited_by: actor.personId }).execute();
  const ev = await emit({ name: "job.invited", subjectType: "job", subjectId: job.jobId, data: { code: job.code, companyId, onPost: true } });
  await notifyCompany(tx, companyId, { names: [actor.companyName], category: "jobs", kind: "job.invited", title: `${actor.companyName ?? "A company"} offered you ${job.code}`, body: job.title, href: `/jobs/${job.code}`, eventId: ev.id });
  const to = await tx.selectFrom("companies").select(["id", "name"]).where("id", "=", companyId).executeTakeFirstOrThrow();
  return licenceNote(tx, job.jobId, to);
}

export const post = defineAct({
  name: "jobs.post",
  input: PostInput,
  requires: "company",
  rate: { gate: "jobs.post", subject: (_, a) => a.companyId ?? a.personId },
  async run({ input, actor, tx, emit }) {
    may(actor, "job.post", null);
    const direct = input.inviteCompanyId ? await offeredTo(tx, actor, input.inviteCompanyId) : null;
    if (direct && input.visibility === "society") { // the invitation must open: the invitee has to be in the room
      const inRoom = input.societyId ? await tx.selectFrom("society_members").select("society_id").where("society_id", "=", input.societyId).where("company_id", "=", direct.id).where("left_at", "is", null).executeTakeFirst() : null;
      if (!inRoom) throw new Refused(`${direct.name} is not in that society, so it could not open the job. Post it to members, or to a company in the room.`, "not-in-room");
    }
    if (input.projectId) { // a job joins only a project of the poster's
      const pr = await tx.selectFrom("projects").select("company_id").where("id", "=", input.projectId).executeTakeFirst();
      if (!pr || pr.company_id !== actor.companyId) throw new Refused("That project is not yours.", "not-yours");
      await intoProject(tx, actor.companyId!, input.projectId); // the new open job opens the project: Free's one project holds here too
    }
    // offered to one company: never on the open market. `direct` keeps it to the companies it is offered to (C.md C6: members-only alone
    // let every member see and take it); a public one is also stored as members-only so no guest page can ever list it
    const body = direct && input.visibility === "public" ? { ...input, visibility: "members" as const } : input;
    // where it is offered first (Checklist 49-51): the team, people the owner knows, the owner's own choice (a company, a society or a
    // supplier invited by email), then the Market. A private first step keeps it off the Market for its 48 hours
    const chosen = !!direct || input.visibility === "society" || !!input.supplier;
    if (chosen && input.route?.pick && input.route.pick !== "chosen") throw new Refused("You named who it goes to, so it is offered to them first. Leave the company, society and supplier empty to offer it to your team, people you know or the Market.", "route-chosen");
    const plan = await planRoute(tx, actor.companyId!, { fieldId: input.fieldId, competition: input.competition, hold: input.paymentTerms.hold, chosen }, { ...input.route, ...(input.supplier && !input.route?.pick && { pick: "chosen" as const }) });
    const first = plan.steps[0];
    const quiet = first === "team" || first === "known" || (first === "chosen" && !!input.supplier && input.visibility !== "society");
    const shown = quiet && body.visibility === "public" ? { ...body, visibility: "members" as const } : body;
    const out = await writeJob(tx, actor, shown, { projectId: input.projectId, templateId: input.templateId, direct: !!direct || quiet, competition: input.competition });
    const note = direct ? await writeOffer(tx, actor, emit, { ...out, title: input.title }, direct.id) : "";
    if (input.draftId) await tx.deleteFrom("job_drafts").where("id", "=", input.draftId).where("company_id", "=", actor.companyId!).execute();
    await emit({ name: "job.posted", subjectType: "job", subjectId: out.jobId, data: { code: out.code, fieldId: input.fieldId, price: input.price.toString(), currency: input.currency, visibility: shown.visibility, hold: input.competition ? "on_post" : input.paymentTerms.hold, ...(input.competition && { competition: true }), ...(input.draftId && { draftId: input.draftId }) } }); // the draft it came from: work another AI tool sent is tied to its job (api/events.ts)
    const routed = await startRoute(tx, actor, emit, { ...out, title: input.title }, plan);
    if (input.supplier) await writeSupplierInvite(tx, actor, emit, { id: out.jobId, code: out.code, title: input.title }, input.supplier);
    const supplied = input.supplier ? ` ${input.supplier.email} is invited by email to do it here; it waits for them for ${ROUTE_WAIT_HOURS} hours.` : "";
    if (!direct && (first === "team" || first === "known")) return did(`Posted as ${out.code}. It is offered to ${first === "team" ? "your team" : routed.offered.length ? routed.offered.join(", ") : "people you know"} first, for ${ROUTE_WAIT_HOURS} hours${plan.movesOn ? ", then it moves on by itself" : ", then it comes back to you"}.${supplied}`, { href: `/jobs/${out.code}`, shows: out });
    if (!direct && input.supplier && first === "chosen" && input.visibility !== "society") return did(`Posted as ${out.code}.${supplied}`, { href: `/jobs/${out.code}`, shows: out });
    if (input.competition) return did(`Posted as ${out.code}: a competition for ${fmt(BigInt(input.price), input.currency)}. Pay the prize in on Money and entries open to everyone who may see it; you pick the winner once they are in.`, { href: `/jobs/${out.code}`, shows: out });
    return did(direct ? `Posted as ${out.code} and offered to ${direct.name}. It is theirs the moment they accept.${note}${supplied}` : body.visibility === "society" ? `Posted as ${out.code} to the room. Only its members see it; it is not on the market.${supplied}` : `Posted as ${out.code}. It is on the market now.`, { href: `/jobs/${out.code}`, shows: out });
  },
});

export const saveDraft = defineAct({
  name: "jobs.saveDraft",
  input: SaveDraftInput,
  requires: "company",
  async run({ input, actor, tx }) {
    may(actor, "job.post", null);
    const id = input.draftId ?? uuidv7();
    const row = await tx.insertInto("job_drafts").values({ id, company_id: actor.companyId!, person_id: actor.personId, body: JSON.stringify(input.body) })
      .onConflict((oc) => oc.column("id").doUpdateSet({ body: JSON.stringify(input.body), updated_at: new Date() }).where("job_drafts.company_id", "=", actor.companyId!)).returning("id").executeTakeFirst();
    if (!row) throw new Refused("No such draft of yours.", "not-found"); // another company's draft id: the write did not happen, so nothing is claimed
    return did("Draft saved. It is here when you come back.", { href: `/jobs/new?draft=${id}`, shows: { draftId: id } });
  },
});

export const deleteDraft = defineAct({
  name: "jobs.deleteDraft",
  input: DeleteDraftInput,
  requires: "company",
  async run({ input, actor, tx }) {
    may(actor, "job.post", null);
    const r = await tx.deleteFrom("job_drafts").where("id", "=", input.draftId).where("company_id", "=", actor.companyId!).executeTakeFirst();
    return did(Number(r.numDeletedRows) ? "Draft discarded." : "That draft was already gone.", { href: "/jobs/new" });
  },
});

function diff(before: Record<string, unknown>, after: Record<string, unknown>) {
  const out: Record<string, { from: unknown; to: unknown }> = {};
  for (const k of Object.keys(after)) if (JSON.stringify(before[k]) !== JSON.stringify(after[k])) out[k] = { from: before[k], to: after[k] };
  return out;
}

export const edit = defineAct({
  name: "jobs.edit",
  input: EditInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const job = await tx.selectFrom("jobs").selectAll().where("id", "=", input.jobId).forUpdate().executeTakeFirst();
    if (!job) throw new Refused("No such job.", "not-found");
    may(actor, "job.poster", { companyId: job.company_id });
    if (job.state !== "open" || job.holder_company_id) throw new Refused(job.holder_company_id ? "Someone is working on this job, so it can't be changed. Talk to them in the job room." : `A ${STATE_LABEL[job.state] ?? job.state} job cannot be edited.`, "not-editable");
    const before = { title: job.title, description: job.description, fieldId: job.field_id, jobTypeCode: job.job_type_code ?? undefined, price: job.price.toString(), currency: job.currency, deadline: job.deadline?.toISOString() ?? null, criteria: job.criteria, measures: job.measures, paymentTerms: job.payment_terms, visibility: job.visibility, societyId: job.society_id, cardBg: job.card_bg };
    const merged = bodyOf({ ...before, ...stripUndefined(input), price: input.price ?? job.price.toString() });
    const after = { title: merged.title, description: merged.description, fieldId: merged.fieldId, jobTypeCode: merged.jobTypeCode, price: merged.price.toString(), currency: merged.currency, deadline: merged.deadline?.toISOString() ?? null, criteria: merged.criteria, measures: merged.measures, paymentTerms: merged.paymentTerms, visibility: merged.visibility, societyId: merged.societyId ?? null, cardBg: merged.cardBg ?? null };
    const changed = diff(before, after);
    if (!Object.keys(changed).length) return did("Nothing changed.", { href: `/jobs/${job.code}` });
    // under a restriction a job already open keeps its price, dates and terms editable, and may be narrowed; rewriting what it says or
    // widening who sees it is posting again, which the restriction stops (24 A-2)
    if (actor.companyState === "restricted" && (changed.title || changed.description || changed.criteria || changed.measures || changed.fieldId || changed.jobTypeCode || (changed.societyId && before.visibility === "society" && after.visibility === "society") || (REACH[after.visibility] ?? 2) > (REACH[before.visibility] ?? 2))) may(actor, "job.post", null);
    const noCrypto = (changed.currency || changed.paymentTerms) && cryptoOffSays(changed.currency ? after.currency : "", after.paymentTerms.kinds.filter((k) => !((before.paymentTerms as { kinds?: string[] }).kinds ?? []).includes(k)));
    if (noCrypto) throw new Refused(noCrypto, "rail-off"); // a new USDC price or kind while the rail is off; what the job already says may stay (26 Q-5)
    const mismatch = (changed.currency || changed.paymentTerms) && heldRailSays(after.currency, after.paymentTerms as PaymentTerms); if (mismatch) throw new Refused(mismatch, "paid-in", { field: "kinds" });
    if (changed.price || changed.currency || changed.paymentTerms) {
      // money already paid in fixes the price it was paid against (design/22 E1); a hold not yet paid in follows a new price (its reference
      // is voided), but never a new currency or new terms: its rail, reference and very existence were set by them (review 2026-10-17 M2, S1)
      const hold = await tx.selectFrom("holds").select(["state", "rail_ref"]).where("job_id", "=", job.id).where("state", "in", ["pending", "held", "frozen"]).executeTakeFirst();
      if (hold && hold.state !== "pending") throw new Refused("The money for this job is already held at its price, so the price, currency and payment terms stay as they are. Withdraw and re-post to change them; the held money is returned.", "funded");
      // once the payer holds a reference for the old amount, money may already be on its way: a new price would void it quietly (verify N2)
      if (hold?.rail_ref && changed.price) throw new Refused("You already have payment instructions for this job at its price, and money may be on its way, so the price stays as it is. Withdraw and re-post to change it.", "instructions-given");
      if (hold && (changed.currency || changed.paymentTerms)) throw new Refused("This job already asks you to pay into a hold, so its currency and payment terms stay as they are; the price can still change. Withdraw and re-post to change them.", "hold-terms");
    }
    if (merged.visibility === "society" && merged.societyId !== job.society_id) {
      // a job moves rooms only into one the poster is in; its current room stays allowed even after the poster left it
      const inRoom = merged.societyId ? await tx.selectFrom("society_members").select("society_id").where("society_id", "=", merged.societyId).where("company_id", "=", actor.companyId!).where("left_at", "is", null).executeTakeFirst() : null;
      if (!inRoom) throw new Refused("Pick a room you belong to.", "no-society");
    }
    // a raise is posted as one, with its fee (chargeRaise), never made by moving a job into or out of Capital, and it holds nothing
    if (changed.fieldId && (merged.fieldId === RAISE_FIELD || job.field_id === RAISE_FIELD)) throw new Refused("A job cannot be moved into or out of Capital. Withdraw it and post the raise from the Capital field.", "raise-field");
    if (changed.price || changed.paymentTerms) await refuseOverHeld(merged.price, (merged.paymentTerms as PaymentTerms).hold);
    if (merged.cardBg != null && merged.cardBg !== job.card_bg) await refuseCardDesign(tx, actor.companyId!, merged.cardBg);
    if (job.field_id === RAISE_FIELD && changed.paymentTerms && (after.paymentTerms as PaymentTerms).hold !== "none") throw new Refused("A raise holds nothing on Pantara: investors' money never passes through it.", "raise-hold");
    if (changed.fieldId) {
      const field = await tx.selectFrom("fields").select("open").where("id", "=", merged.fieldId).executeTakeFirst();
      if (!field?.open) throw new Refused("That field is not open for posting.", "field-closed");
    }
    await tx.updateTable("jobs").set({
      title: merged.title, description: merged.description, field_id: merged.fieldId, job_type_code: merged.jobTypeCode ?? null, price: merged.price, currency: merged.currency,
      deadline: merged.deadline ?? null, criteria: JSON.stringify(merged.criteria), measures: JSON.stringify(merged.measures), payment_terms: JSON.stringify(paidInFor(merged.currency, merged.paymentTerms as PaymentTerms)), visibility: merged.visibility, society_id: merged.visibility === "society" ? merged.societyId ?? null : null,
      card_bg: merged.cardBg ?? null,
    }).where("id", "=", job.id).execute();
    await emit({ name: "job.edited", subjectType: "job", subjectId: job.id, data: { code: job.code, changed } });
    return did(`Saved. ${Object.keys(changed).length} thing${Object.keys(changed).length === 1 ? "" : "s"} changed; the history shows it.`, { href: `/jobs/${job.code}` });
  },
});

const REACH: Record<string, number> = { society: 0, members: 1, public: 2 };

function stripUndefined<T extends Record<string, unknown>>(o: T): Partial<T> {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as Partial<T>;
}

export const withdraw = defineAct({
  name: "jobs.withdraw",
  input: WithdrawInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const job = await tx.selectFrom("jobs").select(["id", "code", "title", "company_id", "holder_company_id", "state"]).where("id", "=", input.jobId).forUpdate().executeTakeFirst();
    if (!job) throw new Refused("No such job.", "not-found");
    may(actor, "job.poster", { companyId: job.company_id });
    if (job.state !== "open") throw new Refused(job.holder_company_id ? "Somebody holds this job. Ask them to hand it back, or raise it in the job room." : `A ${STATE_LABEL[job.state] ?? job.state} job cannot be withdrawn.`, "not-open");
    // a competition with entries in is owed a winner: the people who did the work are not sent away with the prize taken back (0081)
    const entries = await tx.selectFrom("competition_entries").select((eb) => eb.fn.countAll<number>().as("n")).where("job_id", "=", job.id).where("state", "=", "in").executeTakeFirstOrThrow();
    if (Number(entries.n) > 0) throw new Refused(`${Number(entries.n)} ${Number(entries.n) === 1 ? "entry is" : "entries are"} in, so this competition cannot be withdrawn. Pick the winner.`, "has-entries");
    await tx.updateTable("jobs").set({ state: "withdrawn", withdrawn_reason: input.reason }).where("id", "=", job.id).execute();
    await closeHandOns(tx, job, "The poster withdrew the job."); // none should be open on an open job; nothing is left waiting if one is (review 23 R-2)
    const ev = await emit({ name: "job.withdrawn", subjectType: "job", subjectId: job.id, data: { code: job.code, reason: input.reason } });
    // whoever was invited to it, or waits on a counter-offer, hears it is gone (26 N-13)
    await closeWaiting(tx, job, { kind: "job.withdrawn", title: `${job.code} was withdrawn · ${job.title.slice(0, 40)}`, body: `The reason given: ${input.reason.replace(/[.!?]+$/, "")}. Your invitation or offer on it is closed.`, eventId: ev.id });
    return did("Withdrawn. The job stays readable with the reason on it; re-post it any time.", { href: `/jobs/${job.code}` });
  },
});

export const repost = defineAct({
  name: "jobs.repost",
  input: RepostInput,
  requires: "company",
  rate: { gate: "jobs.post", subject: (_, a) => a.companyId ?? a.personId },
  async run({ input, actor, tx, emit }) {
    const job = await tx.selectFrom("jobs").selectAll().where("id", "=", input.jobId).executeTakeFirst();
    if (!job) throw new Refused("No such job.", "not-found");
    may(actor, "job.poster", { companyId: job.company_id });
    if (!["withdrawn", "handed_back", "expired"].includes(job.state)) throw new Refused(`Only a withdrawn, handed-back or expired job can be re-posted; this one is ${STATE_LABEL[job.state] ?? job.state}.`, "not-repostable");
    const already = await tx.selectFrom("jobs").select("code").where("reposted_from", "=", job.id).where("state", "in", ["open", "accepted", "delivered"]).executeTakeFirst();
    if (already) throw new Refused(`It is already re-posted as ${already.code}.`, "already-reposted");
    const deadline = input.deadline ?? (job.deadline && job.deadline > new Date() ? job.deadline : null);
    // a job posted before criteria were required re-posts with the ones given now; without any it is refused with DONE_MISSING (review 23 R-5)
    const criteria = input.criteria?.length ? input.criteria : job.criteria;
    const body = bodyOf({ title: job.title, description: job.description, fieldId: job.field_id, jobTypeCode: job.job_type_code ?? undefined, price: job.price.toString(), currency: job.currency, deadline, criteria, paymentTerms: job.payment_terms, visibility: job.visibility, societyId: job.society_id });
    // a direct offer re-posts as one: it never lands on the market because the company it was offered to gave it back
    if (job.project_id) await intoProject(tx, actor.companyId!, job.project_id); // a step re-posted re-opens its project (review W3-close)
    // routed again from the start (Checklist 49): a job that was private only for its team or known step is offered afresh; one the owner
    // offered to a company of their choosing stays theirs to offer, and moves on after its 48 hours as any choice does
    const chosen = job.direct && job.route !== "team" && job.route !== "known";
    const plan = await planRoute(tx, actor.companyId!, { fieldId: body.fieldId, hold: body.paymentTerms.hold, chosen }, {});
    const quiet = plan.steps[0] === "team" || plan.steps[0] === "known";
    const out = await writeJob(tx, actor, quiet && body.visibility === "public" ? { ...body, visibility: "members" } : body, { repostedFrom: job.id, projectId: job.project_id ?? undefined, direct: chosen || quiet });
    // a project step re-posts in its place: its position and both ends of its dependencies pass to the new job, so the project lists it,
    // the steps after it wait on it, and it waits on the steps before it (the waiting-step rule, 26 C-12) (27 S-3)
    const step = job.project_id ? await tx.updateTable("project_jobs").set({ job_id: out.jobId }).where("project_id", "=", job.project_id).where("job_id", "=", job.id).executeTakeFirst() : null;
    if (step && Number(step.numUpdatedRows)) {
      await tx.updateTable("project_dependencies").set({ job_id: out.jobId }).where("project_id", "=", job.project_id!).where("job_id", "=", job.id).execute();
      await tx.updateTable("project_dependencies").set({ depends_on_job_id: out.jobId }).where("project_id", "=", job.project_id!).where("depends_on_job_id", "=", job.id).execute();
    }
    // job.reposted makes a "held from posting" hold as job.posted does (money.ensureHold, 27 S-3)
    await emit({ name: "job.reposted", subjectType: "job", subjectId: out.jobId, data: { code: out.code, from: job.code, direct: job.direct } });
    const held = job.project_id ? !!(await tx.selectFrom("project_dependencies as d").innerJoin("jobs as w", "w.id", "d.depends_on_job_id").select("w.id").where("d.job_id", "=", out.jobId).where("w.state", "not in", ["confirmed", "paid"]).executeTakeFirst()) : false;
    await startRoute(tx, actor, emit, { ...out, title: body.title }, plan, { held });
    return did(chosen ? `Re-posted as ${out.code}, offered directly and not on the market yet. Offer it to a company from its page; ${plan.movesOn ? `if nobody takes it within ${ROUTE_WAIT_HOURS} hours, it moves on to the Market by itself` : `if nobody takes it within ${ROUTE_WAIT_HOURS} hours, it waits for you on your to-do list`}.` : `Re-posted as ${out.code}.`, { href: `/jobs/${out.code}`, shows: out });
  },
});

export const saveTemplate = defineAct({
  name: "jobs.saveTemplate",
  input: SaveTemplateInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const job = await tx.selectFrom("jobs").selectAll().where("id", "=", input.jobId).executeTakeFirst();
    if (!job) throw new Refused("No such job.", "not-found");
    may(actor, "job.poster", { companyId: job.company_id });
    // Free keeps 3 templates (Plans p2 "Templates and drafts"), counted under the company's lock
    await underCap(tx, actor.companyId!, "templates", async () => Number((await tx.selectFrom("job_templates").select((eb) => eb.fn.countAll<number>().as("n")).where("company_id", "=", actor.companyId!).executeTakeFirstOrThrow()).n), "templates", { n: 1, say: ({ plan, max, current, bigger }) => `${plan} keeps ${max} templates; you have ${current}. Remove one on Post a job, or move to ${bigger} on Plans.` });
    const id = uuidv7();
    const body = { title: job.title, description: job.description, fieldId: job.field_id, jobTypeCode: job.job_type_code ?? undefined, price: job.price.toString(), currency: job.currency, criteria: job.criteria, paymentTerms: job.payment_terms, visibility: job.visibility, societyId: job.society_id };
    await tx.insertInto("job_templates").values({ id, company_id: actor.companyId!, name: input.name, body: JSON.stringify(body) }).execute();
    await emit({ name: "job_template.saved", subjectType: "job_template", subjectId: id, data: { from: job.code, name: input.name } });
    return did(`Saved as the template "${input.name}".`, { href: "/jobs/new", shows: { templateId: id } });
  },
});

export const deleteTemplate = defineAct({
  name: "jobs.deleteTemplate",
  input: DeleteTemplateInput,
  requires: "company",
  async run({ input, actor, tx }) {
    may(actor, "job.post", null);
    const r = await tx.deleteFrom("job_templates").where("id", "=", input.templateId).where("company_id", "=", actor.companyId!).executeTakeFirst();
    return did(Number(r.numDeletedRows) ? "Template removed." : "That template was already gone.", { href: "/jobs/new" });
  },
});

export const postFromTemplate = defineAct({
  name: "jobs.postFromTemplate",
  input: PostFromTemplateInput,
  requires: "company",
  rate: { gate: "jobs.post", subject: (_, a) => a.companyId ?? a.personId },
  async run({ input, actor, tx, emit }) {
    may(actor, "job.post", null);
    const t = await tx.selectFrom("job_templates").selectAll().where("id", "=", input.templateId).where("company_id", "=", actor.companyId!).executeTakeFirst();
    if (!t) throw new Refused("No such template.", "not-found");
    const stored = t.body as Record<string, unknown>;
    const body = bodyOf({ ...stored, deadline: input.deadline ?? null, price: input.price ?? stored.price });
    const out = await writeJob(tx, actor, body, { templateId: t.id });
    await emit({ name: "job.posted", subjectType: "job", subjectId: out.jobId, data: { code: out.code, fieldId: body.fieldId, price: body.price.toString(), currency: body.currency, visibility: body.visibility, hold: body.paymentTerms.hold, templateId: t.id } });
    return did(`Posted as ${out.code} from "${t.name}".`, { href: `/jobs/${out.code}`, shows: out });
  },
});
