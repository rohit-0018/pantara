// jobs.askChange / decideChange / withdrawChange: real jobs change (Checklist items 14-15). Either side of a taken job asks to change its
// price, deadline or "done" checklist; the other side agrees or declines; one ask stands at a time. An agreed change applies at once and
// reads on the job's record ("The terms have moved") and on its invoice. Pantara's fee is worked out again on the new price, as the hold
// is re-priced (money/events.ts on job.change_decided). Money already held is never re-priced: a higher price asks the payer for the
// extra, paid in before the work is handed in, and a lower one goes back at once (money/acts/extras.ts). Once the work is handed in,
// nothing but a bonus may change (money.addBonus). A payment on its way, or USDC held, keeps its price.
import { z } from "zod";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { fmt } from "@/core/money";
import { notifyCompany } from "@/core/notify";
import type { Tx } from "@/core/db/client";
import { sql } from "kysely";
import { Criterion, futureDate, price } from "../schema";

export const AskChangeInput = z.object({
  jobId: z.string().uuid(),
  price: price.optional().nullable(),
  deadline: futureDate.optional().nullable(),
  criteria: z.array(Criterion).min(1, "Keep at least one thing that “done” means.").max(20, "A checklist holds at most 20 lines.").optional().nullable(),
  note: z.string().trim().max(1000).optional().nullable(),
});
const DecideInput = z.object({ changeId: z.string().uuid(), agree: z.boolean() });
const ChangeIdInput = z.object({ changeId: z.string().uuid() });

type Terms = { price: string; deadline: string | null; criteria: string[] };
const textsOf = (c: unknown): string[] => (Array.isArray(c) ? c.map((x) => (typeof x === "string" ? x : String((x as { text?: unknown })?.text ?? ""))) : []);

async function takenJob(tx: Tx, jobId: string) {
  const job = await tx.selectFrom("jobs").select(["id", "code", "title", "state", "company_id", "holder_company_id", "price", "currency", "deadline", "criteria"]).where("id", "=", jobId).forUpdate().executeTakeFirst();
  if (!job) throw new Refused("No such job.", "not-found");
  return job;
}
type Job = Awaited<ReturnType<typeof takenJob>>;

/** Whether the job is at a point where its terms may change: taken and not yet handed in (item 14.4). */
function changeable(job: Job) {
  if (job.state === "delivered" || job.state === "confirmed" || job.state === "paid") throw new Refused("The work has been handed in, so its terms no longer change. Only a bonus may be added now.", "delivered");
  if (job.state !== "accepted") throw new Refused(job.state === "disputed" ? "The job is in dispute; a person at Pantara decides it." : "Only a job someone has taken can change this way; an open job is edited by its poster.", "not-taken");
}

/** Why the price may not change now, or null. The held money, or a payment already on its way, is never re-priced quietly. */
async function priceLock(tx: Tx, jobId: string): Promise<string | null> {
  const h = await tx.selectFrom("holds").select(["state", "rail", "rail_ref", "payer_sent_at", "fee_held_minor"]).where("job_id", "=", jobId).executeTakeFirst();
  if (!h || h.state === "cancelled") return null;
  if (h.state === "pending") return h.payer_sent_at || (h.rail !== "stripe" && h.rail_ref) ? "A payment for the current price is on its way, so the price stays until it arrives." : null;
  // held in USDC: the escrow holds one amount and has no way to take more or give part back (ADR-016)
  if (h.state === "held") return h.rail === "usdc" || h.fee_held_minor === null ? "This job's money is held in USDC, where the price cannot change after it is paid in. Change the deadline or the checklist, or agree extra work as a new job." : null;
  return "The money for this job has already moved on, so the price stays as it is.";
}

const otherSide = (job: Job, companyId: string) => (companyId === job.company_id ? job.holder_company_id : job.company_id);

export const askChange = defineAct({
  name: "jobs.askChange",
  input: AskChangeInput,
  requires: "company",
  rate: { gate: "messages.send.hour", subject: (_, a) => a.personId }, // each ask notifies the other side with a free-text note
  async run({ input, actor, tx, emit }) {
    const job = await takenJob(tx, input.jobId);
    may(actor, "job.party", { companyId: job.company_id, holderCompanyId: job.holder_company_id });
    changeable(job);
    const before: Terms = { price: job.price.toString(), deadline: job.deadline?.toISOString() ?? null, criteria: textsOf(job.criteria) };
    const priceTo = input.price !== undefined && input.price !== null && BigInt(input.price) !== BigInt(job.price) ? BigInt(input.price) : null;
    const deadlineTo = input.deadline && input.deadline.getTime() !== job.deadline?.getTime() ? input.deadline : null;
    const criteriaTo = input.criteria && JSON.stringify(input.criteria.map((c) => c.text)) !== JSON.stringify(before.criteria) ? input.criteria.map((c) => c.text) : null;
    if (priceTo === null && deadlineTo === null && criteriaTo === null) throw new Refused("Nothing would change: ask for a new price, a new deadline or a different checklist.", "same");
    if (priceTo !== null) { const why = await priceLock(tx, job.id); if (why) throw new Refused(why, "money-held"); }
    const open = await tx.selectFrom("job_changes").select(["id", "by_company_id"]).where("job_id", "=", job.id).where("state", "=", "proposed").forUpdate().executeTakeFirst();
    if (open && open.by_company_id !== actor.companyId) throw new Refused("The other side has asked for a change already. Agree or decline it first.", "pending");
    if (open) await tx.updateTable("job_changes").set({ state: "withdrawn", decided_by: actor.personId, decided_at: new Date() }).where("id", "=", open.id).execute(); // one standing ask: a new one replaces the old
    const id = uuidv7();
    await tx.insertInto("job_changes").values({ id, job_id: job.id, by_company_id: actor.companyId!, by_person_id: actor.personId, price: priceTo?.toString() ?? null, deadline: deadlineTo, criteria: criteriaTo ? JSON.stringify(criteriaTo) : null, note: input.note || null, before: JSON.stringify(before) }).execute();
    const what = changeWords({ price: priceTo, deadline: deadlineTo, criteria: criteriaTo }, job.currency);
    const ev = await emit({ name: "job.change_asked", subjectType: "job", subjectId: job.id, data: { code: job.code, changeId: id, what } });
    const to = otherSide(job, actor.companyId!);
    if (to) await notifyCompany(tx, to, { names: [actor.companyName], category: "jobs", kind: "job.change_asked", title: `${actor.companyName ?? "The other side"} asks to change ${job.code}: ${what}`.slice(0, 140), body: input.note ?? null, href: `/jobs/${job.code}#changes`, eventId: ev.id });
    return did(`Asked: ${what}. Nothing changes until the other side agrees.`, { href: `/jobs/${job.code}#changes`, shows: { changeId: id } });
  },
});

/** "price £120, deadline 3 Jan, checklist (3 items)": what an ask changes, in words. */
export function changeWords(c: { price: bigint | null; deadline: Date | null; criteria: string[] | null }, currency: string): string {
  return [c.price !== null && `price ${fmt(c.price, currency)}`, c.deadline && `deadline ${c.deadline.toISOString().slice(0, 10)}`, c.criteria && `checklist (${c.criteria.length} item${c.criteria.length === 1 ? "" : "s"})`].filter(Boolean).join(", ");
}

export const decideChange = defineAct({
  name: "jobs.decideChange",
  input: DecideInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const c = await tx.selectFrom("job_changes").selectAll().where("id", "=", input.changeId).forUpdate().executeTakeFirst();
    if (!c) throw new Refused("No such change.", "not-found");
    const job = await takenJob(tx, c.job_id);
    may(actor, "job.party", { companyId: job.company_id, holderCompanyId: job.holder_company_id });
    if (c.by_company_id === actor.companyId) throw new Refused("You asked for this change; the other side agrees or declines it. You can take it back.", "own");
    if (c.state !== "proposed") throw new Refused("That change was answered already.", "decided");
    const now = new Date();
    if (!input.agree) {
      await tx.updateTable("job_changes").set({ state: "declined", decided_by: actor.personId, decided_at: now }).where("id", "=", c.id).execute();
      const ev = await emit({ name: "job.change_decided", subjectType: "job", subjectId: job.id, data: { code: job.code, changeId: c.id, decision: "declined" } });
      await notifyCompany(tx, c.by_company_id, { category: "jobs", kind: "job.change_declined", title: `Your change to ${job.code} was declined`, body: job.title, href: `/jobs/${job.code}#changes`, eventId: ev.id });
      return did("Declined. The job keeps its terms.", { href: `/jobs/${job.code}#changes` });
    }
    changeable(job);
    if (c.price !== null) { const why = await priceLock(tx, job.id); if (why) throw new Refused(why, "money-held"); }
    if (c.deadline && c.deadline.getTime() <= now.getTime()) throw new Refused("The new deadline has passed since it was asked. Ask again with a later one.", "deadline-past");
    const before = c.before as Terms;
    const criteria = c.criteria ? textsOf(c.criteria) : null;
    await tx.updateTable("jobs").set({ ...(c.price !== null && { price: c.price }), ...(c.deadline && { deadline: c.deadline }), ...(criteria && { criteria: JSON.stringify(criteria.map((text) => ({ text }))) }), updated_at: now }).where("id", "=", job.id).execute();
    // a criterion whose words changed, or that is gone, is ticked again by whoever had ticked it
    if (criteria) {
      const kept = criteria.map((t, i) => (before.criteria[i] === t ? i : -1)).filter((i) => i >= 0);
      await tx.deleteFrom("criterion_ticks").where("job_id", "=", job.id).$if(kept.length > 0, (q) => q.where("criterion", "not in", kept)).execute();
    }
    await tx.updateTable("job_changes").set({ state: "agreed", decided_by: actor.personId, decided_at: now }).where("id", "=", c.id).execute();
    const changed = {
      ...(c.price !== null && { price: { from: before.price, to: String(c.price) } }),
      ...(c.deadline && { deadline: { from: before.deadline, to: c.deadline.toISOString() } }),
      ...(criteria && { criteria: { from: before.criteria.length, to: criteria.length } }),
    };
    const ev = await emit({ name: "job.change_decided", subjectType: "job", subjectId: job.id, data: { code: job.code, changeId: c.id, decision: "agreed", changed } });
    await notifyCompany(tx, c.by_company_id, { category: "jobs", kind: "job.change_agreed", title: `Agreed: ${job.code} is changed`, body: changeWords({ price: c.price === null ? null : BigInt(c.price), deadline: c.deadline, criteria }, job.currency), href: `/jobs/${job.code}#changes`, eventId: ev.id });
    // on money already held, money/events.ts has just asked for the extra or given the difference back: said here in the same words
    const due = c.price === null ? null : await tx.selectFrom("hold_extras").select("amount").where("change_id", "=", c.id).where("state", "=", "pending").executeTakeFirst();
    const cut = c.price === null || due ? null : await tx.selectFrom("events").select("data").where("name", "=", "price.cut").where("subject_id", "=", job.id).where(sql<boolean>`data->>'changeId' = ${c.id}`).executeTakeFirst();
    const money = due ? ` The payer now pays in ${fmt(due.amount, job.currency)} more, the extra and Pantara's fee on it; the work is handed in once it is.`
      : cut ? ` ${fmt(BigInt((cut.data as { back: string }).back), job.currency)} goes back to the payer now, the difference and Pantara's fee on it.`
      : c.price !== null ? " Pantara's fee is worked out again on the new price." : "";
    return did(`Agreed. ${job.code} now has the new terms.${money}`, { href: `/jobs/${job.code}#changes` });
  },
});

export const withdrawChange = defineAct({
  name: "jobs.withdrawChange",
  input: ChangeIdInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const c = await tx.selectFrom("job_changes").selectAll().where("id", "=", input.changeId).forUpdate().executeTakeFirst();
    if (!c) throw new Refused("No such change.", "not-found");
    const job = await takenJob(tx, c.job_id);
    may(actor, "job.party", { companyId: job.company_id, holderCompanyId: job.holder_company_id });
    if (c.by_company_id !== actor.companyId) throw new Refused("Only the side that asked can take it back; you agree or decline it.", "not-own");
    if (c.state !== "proposed") throw new Refused("That change was answered already.", "decided");
    await tx.updateTable("job_changes").set({ state: "withdrawn", decided_by: actor.personId, decided_at: new Date() }).where("id", "=", c.id).execute();
    await emit({ name: "job.change_withdrawn", subjectType: "job", subjectId: job.id, data: { code: job.code, changeId: c.id } });
    return did("Taken back. The job keeps its terms.", { href: `/jobs/${job.code}#changes` });
  },
});

