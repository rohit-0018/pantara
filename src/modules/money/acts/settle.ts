// Release, refund, dispute decisions, invoices — design/08 §The lifecycle, §Disputes, §Invoices; review 13 A2, A5.
// Intent is written in the transaction that moves the job; the rail is called afterwards; nothing prints "paid" until the rail's reference is stored.
import { notifyCompany } from "@/core/notify";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { audit } from "@/core/audit";
import { uuidv7, nextSequence } from "@/core/ids";
import { enqueue, STALE_LOCK_MS } from "@/core/jobs";
import { sql } from "kysely";
import { feeFor, fmt, takeRate } from "@/core/money";
import { emitEvent } from "@/core/events";
import type { Tx } from "@/core/db/client";
import type { Actor } from "@/core/session";
import { RecordRefInput, DecideDisputeInput } from "../schema";
import { book, ACCOUNT } from "./ledger";
import { lockJobOfHold } from "./fund";
import { lookSent, recordSent, type Sent } from "./connect";
import { holdOwner } from "../queries";
import { rail } from "@/core/ports/rail";

type Emit = (e: { name: string; subjectType: string; subjectId: string; data?: Record<string, unknown> }) => Promise<{ id: string }>;

async function lockHold(tx: Tx, holdId: string) {
  await lockJobOfHold(tx, holdId); // job, then hold: the order job acts take them in, so a release and a job act never deadlock (24 L-15)
  const h = await tx.selectFrom("holds").innerJoin("jobs", "jobs.id", "holds.job_id").selectAll("holds").select(["jobs.code", "jobs.title", "jobs.state as job_state", "jobs.holder_company_id"]).where("holds.id", "=", holdId).forUpdate("holds").executeTakeFirst();
  if (!h) throw new Refused("No such hold.", "not-found");
  return h;
}

/** The price a hold carries: what it holds less Pantara's fee held on top (the take rate), or the whole of it under the old model. */
export const priceOf = (h: { amount: string | bigint; fee_held_minor: string | bigint | null }) => BigInt(h.amount) - BigInt(h.fee_held_minor ?? 0);

/** held → released (intent): fee computed, ledger booked, rail called by a job after commit. */
export async function releaseIntent(tx: Tx, holdId: string, emit: Emit, payeeMinorOverride?: bigint) {
  const h = await lockHold(tx, holdId);
  if (h.state !== "held" && h.state !== "frozen") return null;
  const amount = BigInt(h.amount);
  const payee = h.payee_company_id ?? h.holder_company_id;
  if (!payee) throw new Error(`hold ${h.id} has no payee`);
  // the take rate: the worker gets the whole released part of the price and Pantara keeps the fee on that part; what goes back to the buyer
  // takes its fee with it (Take-Rate §3: $25k split 60/40 keeps $1,500 on the $15k released). A hold without fee_held_minor is the old
  // model: the payer's plan bps taken from the payee's share
  const taken = h.fee_held_minor !== null;
  const gross = payeeMinorOverride ?? (taken ? priceOf(h) : amount);
  const fee = taken ? (gross === priceOf(h) ? BigInt(h.fee_held_minor!) : takeRate(gross)) : feeFor(gross, h.fee_bps);
  const payeeMinor = taken ? gross : gross - fee;
  const back = amount - payeeMinor - fee;
  const split = back > 0n;
  await tx.updateTable("holds").set({ state: split ? "split" : "released", fee_minor: fee, payee_minor: payeeMinor, payee_company_id: payee, released_at: new Date() }).where("id", "=", h.id).execute();
  await book(tx, `${split ? "split" : "release"}:${h.id}`, h.currency, [
    { account: ACCOUNT.custody(h.rail), amount: -amount, kind: split ? "split" : "release" },
    { account: ACCOUNT.company(payee), companyId: payee, amount: payeeMinor, kind: split ? "split" : "release" },
    ...(fee > 0n ? [{ account: ACCOUNT.fees, amount: fee, kind: "fee" as const }] : []),
    ...(split ? [{ account: ACCOUNT.company(h.payer_company_id), companyId: h.payer_company_id, amount: back, kind: "split" as const }] : []),
  ], { jobId: h.job_id, holdId: h.id });
  await emit({ name: "hold.release_requested", subjectType: "hold", subjectId: h.id, data: { jobId: h.job_id, code: h.code, payeeMinor: payeeMinor.toString(), feeMinor: fee.toString(), back: back.toString(), rail: h.rail } });
  await enqueue("money.release", { holdId: h.id }, { tx });
  return { ...h, payeeMinor, fee, back };
}

/** held → refunded (intent) or pending → cancelled. */
export async function refundIntent(tx: Tx, holdId: string, emit: Emit, why: string) {
  const h = await lockHold(tx, holdId);
  if (h.state === "pending") {
    await tx.updateTable("holds").set({ state: "cancelled", decision_reason: why }).where("id", "=", h.id).execute();
    const ev = await emit({ name: "hold.cancelled", subjectType: "hold", subjectId: h.id, data: { jobId: h.job_id, code: h.code, why, ...(h.payer_sent_at ? { saidSent: true } : {}) } });
    // the payer said the transfer was sent: it may still arrive. The operator keeps it in the queue (opsMoney lateClaims) and sends it back
    if (h.payer_sent_at) await notifyCompany(tx, h.payer_company_id, { category: "money", kind: "hold.cancelled_after_sent", title: `${h.code} ended before your ${fmt(h.amount, h.currency)} arrived`, body: "You said the transfer was sent. If it arrives, an operator sends it back to you; you are told either way.", href: `/jobs/${h.code}`, eventId: ev.id });
    return h;
  }
  if (h.state !== "held" && h.state !== "frozen") return null;
  const amount = BigInt(h.amount);
  await tx.updateTable("holds").set({ state: "refunded", decision_reason: why, released_at: new Date() }).where("id", "=", h.id).execute();
  await book(tx, `refund:${h.id}`, h.currency, [
    { account: ACCOUNT.custody(h.rail), amount: -amount, kind: "refund" },
    { account: ACCOUNT.external(h.rail), amount, kind: "refund" }, // the rail returns it to where it came from
  ], { jobId: h.job_id, holdId: h.id });
  await emit({ name: "hold.refund_requested", subjectType: "hold", subjectId: h.id, data: { jobId: h.job_id, code: h.code, amount: amount.toString(), why, rail: h.rail } });
  await enqueue("money.refund", { holdId: h.id }, { tx });
  return h;
}

/** A taken job cancelled before delivery (Take-Rate §5.9): the price goes back to the buyer and Pantara keeps the fee held on top, half of it
 *  to the worker when the buyer cancelled alone (`alone`), all of it when both agreed. Booked as a split: custody out, the worker's half to
 *  their balance, the rest of the fee to fees, the price to the buyer's balance; the rail then pays as for any split. A hold not yet funded
 *  is cancelled (nothing was paid in, so no fee is kept); a hold under the old model (no fee held on top) is refunded whole. */
export async function cancelKeepFee(tx: Tx, holdId: string, emit: Emit, alone: boolean, why: string) {
  const h = await lockHold(tx, holdId);
  if (h.state === "pending" || h.fee_held_minor === null || BigInt(h.fee_held_minor) === 0n) return refundIntent(tx, holdId, emit, why);
  if (h.state !== "held" && h.state !== "frozen") return null;
  const amount = BigInt(h.amount), fee = BigInt(h.fee_held_minor);
  const payee = h.payee_company_id ?? h.holder_company_id;
  const toWorker = alone && payee ? fee / 2n : 0n;
  const kept = fee - toWorker, back = amount - fee;
  // nothing to the worker (both cancelled): no payee and no rail transfer, settled at once below (review of #67: a £0 transfer never settles)
  await tx.updateTable("holds").set({ state: "split", fee_minor: kept, payee_minor: toWorker, payee_company_id: toWorker > 0n ? payee : null, released_at: new Date(), decision_reason: why }).where("id", "=", h.id).execute();
  await book(tx, `cancel:${h.id}`, h.currency, [
    { account: ACCOUNT.custody(h.rail), amount: -amount, kind: "split" },
    ...(toWorker > 0n ? [{ account: ACCOUNT.company(payee!), companyId: payee!, amount: toWorker, kind: "split" as const }] : []),
    ...(kept > 0n ? [{ account: ACCOUNT.fees, amount: kept, kind: "fee" as const }] : []),
    ...(back > 0n ? [{ account: ACCOUNT.company(h.payer_company_id), companyId: h.payer_company_id, amount: back, kind: "split" as const }] : []),
  ], { jobId: h.job_id, holdId: h.id });
  await emit({ name: "hold.release_requested", subjectType: "hold", subjectId: h.id, data: { jobId: h.job_id, code: h.code, payeeMinor: toWorker.toString(), feeMinor: kept.toString(), back: back.toString(), rail: h.rail, cancelled: alone ? "poster" : "both" } });
  if (toWorker > 0n || (h.rail === "stripe" && back > 0n)) await enqueue("money.release", { holdId: h.id }, { tx });
  else await finaliseRelease(tx, h.id, `no-transfer:${h.id}`, null); // the buyer's price and the fee move between balances only
  return { ...h, toWorker, kept, back };
}

/** The rail confirmed the money left custody: store the reference, mark the job paid, issue invoices, tell both sides. */
export async function finaliseRelease(tx: Tx, holdId: string, railRef: string, actorPersonId: string | null) {
  const h = await lockHold(tx, holdId);
  if (h.rail_release_ref) return h;
  if (h.state !== "released" && h.state !== "split") throw new Refused(`That hold is ${h.state}, not awaiting release.`, "not-releasing");
  const now = new Date();
  await tx.updateTable("holds").set({ rail_release_ref: railRef }).where("id", "=", h.id).execute();
  await tx.updateTable("jobs").set({ state: "paid", paid_at: now }).where("id", "=", h.job_id).where("state", "in", ["confirmed", "disputed"]).execute();
  if (h.job_state === "withdrawn") { // a cancelled job's split (cancelKeepFee): settled, never "paid" work on anyone's record
    const ev = await emitEvent(tx, null, { name: "hold.cancel_settled", subjectType: "hold", subjectId: h.id, data: { jobId: h.job_id, code: h.code, railRef, payeeMinor: h.payee_minor?.toString(), feeMinor: h.fee_minor?.toString() } });
    const back = BigInt(h.amount) - BigInt(h.payee_minor ?? 0) - BigInt(h.fee_minor ?? 0);
    if (BigInt(h.fee_minor ?? 0) > 0n) { // the fee kept is invoiced to the buyer as any fee is (review of #67); the worker's half is the hold's payee share
      const year = now.getUTCFullYear();
      const feeNo = `INV-F-${year}-${String(await nextSequence(tx, `invoices-fee:${year}`)).padStart(5, "0")}`;
      await tx.insertInto("invoices").values({ id: uuidv7(), number: feeNo, kind: "fee", job_id: h.job_id, hold_id: h.id, from_company_id: null, to_company_id: h.payer_company_id, amount: BigInt(h.fee_minor ?? 0), fee_minor: BigInt(h.fee_minor ?? 0), currency: h.currency, state: "paid", issued_at: now, paid_at: now }).execute();
    }
    if (h.payee_company_id && BigInt(h.payee_minor ?? 0) > 0n) await notifyCompany(tx, h.payee_company_id, { category: "money", kind: "hold.cancel_settled", title: `${h.code} cancelled: ${fmt(h.payee_minor ?? 0, h.currency)} is yours · ${h.title.slice(0, 30)}`, body: "Half of Pantara's fee, because the poster cancelled after taking you on (Take-Rate §5.9).", href: `/jobs/${h.code}`, eventId: ev.id });
    // a card refund of the payer's share already told them, with the fee kept (paidByStripe): one refund, one notice (tester 2026-12-12 #3)
    const told = h.rail === "stripe" && back > 0n && !!(await tx.selectFrom("payouts").select("id").where("hold_id", "=", h.id).where("company_id", "=", h.payer_company_id).executeTakeFirst());
    if (!told) await notifyCompany(tx, h.payer_company_id, { category: "money", kind: "hold.cancel_settled", title: `${h.code} cancelled: ${fmt(back, h.currency)} ${h.rail === "stripe" ? "is going back the way you paid" : "is back on your balance"}`, body: "Pantara's fee on it is kept: the introduction was made (Take-Rate §5.9).", href: `/jobs/${h.code}`, eventId: ev.id });
    return h;
  }
  const ev = await emitEvent(tx, null, { name: "job.paid", subjectType: "job", subjectId: h.job_id, data: { code: h.code, holdId: h.id, railRef, payeeMinor: h.payee_minor?.toString(), feeMinor: h.fee_minor?.toString() } });
  const payee = h.payee_company_id!;
  const year = now.getUTCFullYear();
  const work = `INV-${year}-${String(await nextSequence(tx, `invoices:${year}`)).padStart(5, "0")}`;
  await tx.insertInto("invoices").values({ id: uuidv7(), number: work, kind: "work", job_id: h.job_id, hold_id: h.id, from_company_id: payee, to_company_id: h.payer_company_id, amount: BigInt(h.payee_minor ?? 0) + (h.fee_held_minor !== null ? 0n : BigInt(h.fee_minor ?? 0)) /* what the payee's side settled at: on a split, the released part, not the whole hold (QA row 26); under the take rate the price part, the fee being the buyer's own invoice */, fee_minor: 0, currency: h.currency, state: "paid", issued_at: now, paid_at: now }).execute();
  if (BigInt(h.fee_minor ?? 0) > 0n) {
    const feeNo = `INV-F-${year}-${String(await nextSequence(tx, `invoices-fee:${year}`)).padStart(5, "0")}`;
    await tx.insertInto("invoices").values({ id: uuidv7(), number: feeNo, kind: "fee", job_id: h.job_id, hold_id: h.id, from_company_id: null, to_company_id: h.fee_held_minor !== null ? h.payer_company_id : payee /* the take rate is the buyer's (Take-Rate §3) */, amount: BigInt(h.fee_minor ?? 0), fee_minor: BigInt(h.fee_minor ?? 0), currency: h.currency, state: "paid", issued_at: now, paid_at: now }).execute();
  }
  await notifyCompany(tx, payee, { category: "money", kind: "job.paid", title: `${h.code} settled: ${fmt(h.payee_minor ?? 0, h.currency)} is yours · ${h.title.slice(0, 30)}`, body: `Invoice ${work} is on your Money page.`, href: `/money/invoices/${work}`, eventId: ev.id });
  await notifyCompany(tx, h.payer_company_id, { category: "money", kind: "job.paid", title: `${h.code} settled · ${h.title.slice(0, 40)}`, body: `Invoice ${work} is on your Money page.`, href: `/money/invoices/${work}`, eventId: ev.id });
  if (actorPersonId === null) return h;
  return h;
}

export async function finaliseRefund(tx: Tx, holdId: string, railRef: string) {
  const h = await lockHold(tx, holdId);
  if (h.rail_release_ref) return h;
  if (h.state !== "refunded") throw new Refused(`That hold is ${h.state}, not awaiting a refund.`, "not-refunding");
  await tx.updateTable("holds").set({ rail_release_ref: railRef }).where("id", "=", h.id).execute();
  const ev = await emitEvent(tx, null, { name: "hold.refunded", subjectType: "hold", subjectId: h.id, data: { jobId: h.job_id, code: h.code, railRef } });
  await notifyCompany(tx, h.payer_company_id, { category: "money", kind: "hold.refunded", title: `${fmt(h.amount, h.currency)} returned for ${h.code}`, body: h.decision_reason, href: `/jobs/${h.code}`, eventId: ev.id });
  return h;
}

const SENT_STATES: readonly string[] = ["released", "split", "refunded"];
/** A hand record on a Stripe hold: refused while Stripe sends it, else Stripe is asked first (QA 2026-12-12 #30). */
async function stripeFirst(tx: Tx, holdId: string): Promise<Sent | null> {
  const seen = await holdOwner(tx, holdId);
  if (!seen || seen.rail !== "stripe" || seen.rail_release_ref) return null;
  if (SENT_STATES.includes(seen.state) && !seen.owned && !seen.needs_account) throw new Refused("Stripe is still sending it. It is yours to record only if Stripe has not confirmed it within the hour.", "stripe-sends");
  return lookSent(seen, rail("stripe")).catch(() => { throw new Refused("Stripe could not be asked whether it already sent this; try again in a minute.", "stripe-unreachable"); });
}
/** Under the lock: re-checked, and what Stripe sent recorded first. */
async function stripeSentNow(tx: Tx, was: Awaited<ReturnType<typeof lockHold>>, found: Sent | null) {
  if (!found) return null;
  const now = await holdOwner(tx, was.id);
  if (now && SENT_STATES.includes(now.state) && !now.owned && !now.needs_account) throw new Refused("Stripe is still sending it. It is yours to record only if Stripe has not confirmed it within the hour.", "stripe-sends");
  // a Stripe job mid-call: the hour may turn during it (QA 2026-12-12 #30)
  const running = await tx.selectFrom("jobs_queue").select("id").where("kind", "in", ["money.release", "money.refund"]).where(sql<boolean>`payload->>'holdId' = ${was.id}`)
    .where("done_at", "is", null).where("failed_at", "is", null).where("locked_at", ">", sql<Date>`now() - make_interval(secs => ${STALE_LOCK_MS / 1000})`).executeTakeFirst();
  if (running) throw new Refused("Stripe is sending it right now; try again in a minute.", "stripe-busy");
  if (found.release && was.payee_company_id && !(await tx.selectFrom("payout_destinations").select("id").where("company_id", "=", was.payee_company_id).where("rail", "=", "stripe").where("verified_at", "is not", null).where("removed_at", "is", null).executeTakeFirst()))
    throw new Refused(`Stripe already sent this (${found.release}), and the payee has no live Stripe account to book it to. Send nothing by hand; check it in Stripe.`, "stripe-sent"); // QA 2026-12-12 #30
  return recordSent(tx, was, found);
}

export const recordRelease = defineAct({
  name: "money.recordRelease",
  input: RecordRefInput,
  requires: "operator",
  async run({ input, actor, tx }) {
    may(actor, "operator", null);
    const found = await stripeFirst(tx, input.holdId);
    const was = await lockHold(tx, input.holdId);
    // a second operator confirming the same release changes nothing and audits nothing; a different reference is refused (24 L-21)
    if (was.rail_release_ref === input.reference) return did(`${was.code} release was already confirmed with reference ${input.reference}; nothing changed.`, { href: "/ops/money" });
    if (was.rail_release_ref?.startsWith("chargeback:")) throw new Refused("The payer's bank charged the payment back before this release was confirmed; nothing is to be sent.", "charged-back"); // 27 M-6
    if (was.rail_release_ref) throw new Refused(`Already confirmed with reference ${was.rail_release_ref}.`, "already-confirmed");
    const stripeRef = await stripeSentNow(tx, was, found);
    if (stripeRef) {
      await finaliseRelease(tx, input.holdId, stripeRef, actor.personId);
      await audit(tx, actor, "money.recordRelease", "hold", was.id, stripeRef, { stripeAlreadySent: true, reference: input.reference });
      return did(`Stripe already sent it (${stripeRef}); ${was.code} is recorded with Stripe's reference, not yours. Send nothing by hand.`, { href: "/ops/money" });
    }
    const h = await finaliseRelease(tx, input.holdId, input.reference, actor.personId);
    await audit(tx, actor, "money.recordRelease", "hold", h.id, input.reference, { payeeMinor: h.payee_minor?.toString() });
    return did(`${h.code} release confirmed with reference ${input.reference}; it is in the holder's balance.`, { href: "/ops/money" });
  },
});

export const recordRefund = defineAct({
  name: "money.recordRefund",
  input: RecordRefInput,
  requires: "operator",
  async run({ input, actor, tx }) {
    may(actor, "operator", null);
    const found = await stripeFirst(tx, input.holdId);
    const was = await lockHold(tx, input.holdId);
    if (was.rail_release_ref === input.reference) return did(`${was.code} refund was already recorded with reference ${input.reference}; nothing changed.`, { href: "/ops/money" }); // 24 L-21
    if (was.rail_release_ref?.startsWith("chargeback:")) throw new Refused("The payer's bank already took this money back through a chargeback; nothing is to be sent.", "charged-back"); // 27 M-6
    if (was.rail_release_ref) throw new Refused(`Already recorded with reference ${was.rail_release_ref}.`, "already-confirmed");
    const stripeRef = await stripeSentNow(tx, was, found);
    if (stripeRef) {
      await finaliseRefund(tx, input.holdId, stripeRef);
      await audit(tx, actor, "money.recordRefund", "hold", was.id, stripeRef, { stripeAlreadySent: true, reference: input.reference });
      return did(`Stripe already returned it (${stripeRef}); ${was.code} is recorded with Stripe's reference, not yours. Send nothing by hand.`, { href: "/ops/money" });
    }
    const h = await finaliseRefund(tx, input.holdId, input.reference);
    await audit(tx, actor, "money.recordRefund", "hold", h.id, input.reference, {});
    return did(`${h.code} refund recorded with reference ${input.reference}.`, { href: "/ops/money" });
  },
});

/** What a refund decision leaves in jobs.withdrawn_reason, which every viewer of the job reads. */
export const DECIDED_LINE = "Closed by an operator's decision on a dispute.";

/** A dispute on a job with no money held (no hold, a hold never funded, or "paid outside"): the operator decides whose account of the
 *  work stands and the job ends on it; no ledger moves (27 S-1). release = the holder's account (confirmed by the operator), refund = the
 *  poster's (closed as not delivered; a hold never funded is cancelled). Both are decided_by_operator, as the money path is (0024). */
async function decideWithoutMoney({ input, actor, tx, emit }: { input: { jobId?: string; decision: "release" | "refund" | "split"; reason: string }; actor: Actor; tx: Tx; emit: Emit }, job: { id: string; code: string; company_id: string; holder_company_id: string | null }) {
  if (input.decision === "split") throw new Refused("Nothing is held on this job, so there is nothing to split. Decide whose account of the work stands: the holder's or the poster's.", "nothing-held");
  const unfunded = await tx.selectFrom("holds").select(["id", "amount", "currency"]).where("job_id", "=", job.id).where("state", "=", "pending").executeTakeFirst();
  if (input.decision === "refund") {
    await tx.updateTable("jobs").set({ state: "handed_back", decided_by_operator: true, withdrawn_reason: DECIDED_LINE }).where("id", "=", job.id).execute();
    if (unfunded) await refundIntent(tx, unfunded.id, emit, `dispute: ${input.reason}`); // pending → cancelled: nothing was paid in
  } else {
    await tx.updateTable("jobs").set({ state: "confirmed", confirmed_at: new Date(), decided_by_operator: true }).where("id", "=", job.id).execute();
  }
  await audit(tx, actor, "money.decideDispute", "job", job.id, input.reason, { decision: input.decision, noMoney: true });
  const ev = await emit({ name: "dispute.decided", subjectType: "job", subjectId: job.id, data: { code: job.code, holdId: null, decision: input.decision, payeeMinor: null, reason: input.reason, noMoney: true } });
  const names = await tx.selectFrom("companies").select(["id", "name"]).where("id", "in", [job.company_id, ...(job.holder_company_id ? [job.holder_company_id] : [])]).execute();
  const nameOf = (id: string | null) => names.find((n) => n.id === id)?.name ?? "the other side";
  const outcome = input.decision === "release"
    ? `${nameOf(job.holder_company_id)}'s account of the work stands: the job is closed as delivered${unfunded ? `, and the ${fmt(unfunded.amount, unfunded.currency)} hold is still to be paid in` : ""}`
    : `${nameOf(job.company_id)}'s account of the work stands: the job is closed as not delivered`;
  for (const c of [job.company_id, job.holder_company_id].filter((x): x is string => !!x)) {
    await notifyCompany(tx, c, { category: "jobs", kind: "dispute.decided", title: `${job.code}: the dispute was decided`, body: `${outcome}. No money was held through Pantara, so none moves. The reason given: ${input.reason.replace(/[.!?]+$/, "")}.`, href: `/jobs/${job.code}`, eventId: ev.id });
  }
  return did(`Decided: ${input.decision === "release" ? "the holder's account stands" : "the poster's account stands"}. Nothing was held, so no money moves. Both parties are told why.`, { href: "/ops/money" });
}

export const decideDispute = defineAct({
  name: "money.decideDispute",
  input: DecideDisputeInput,
  requires: "operator",
  async run({ input, actor, tx, emit }) {
    may(actor, "operator", null);
    let holdId = input.holdId;
    if (!holdId) {
      // by the job: the operator queue lists disputed jobs, money held or not (27 S-1)
      const job = await tx.selectFrom("jobs").select(["id", "code", "state", "company_id", "holder_company_id"]).where("id", "=", input.jobId!).forUpdate().executeTakeFirst();
      if (!job) throw new Refused("No such job.", "not-found");
      if (job.state !== "disputed") throw new Refused(`That job is ${job.state}, not disputed.`, "not-disputed");
      const money = await tx.selectFrom("holds").select(["id", "state"]).where("job_id", "=", job.id).where("state", "in", ["held", "frozen"]).executeTakeFirst();
      if (!money) return decideWithoutMoney({ input, actor, tx, emit }, job);
      // funded after the dispute was opened: it is frozen now, as it would have been had it been held then
      if (money.state === "held") await tx.updateTable("holds").set({ state: "frozen" }).where("id", "=", money.id).execute();
      holdId = money.id;
    }
    const h = await lockHold(tx, holdId);
    if (h.state !== "frozen") throw new Refused(`That hold is ${h.state}, not frozen by a dispute.`, "not-frozen");
    const amount = BigInt(h.amount);
    const price = priceOf(h); // the payee's share is of the price; Pantara's fee on top follows the part released
    if (input.decision === "split") {
      if (input.payeeMinor === undefined) throw new Refused("Say the payee's share, e.g. 450.00.", "input");
      if (input.payeeMinor > price) throw new Refused(`The payee's share cannot exceed the ${fmt(price, h.currency)} ${h.fee_held_minor !== null ? "price" : "held"}.`, "exceeds-hold");
      if (input.payeeMinor === price) throw new Refused("That is a full release; choose release.", "input");
      if (input.payeeMinor === 0n) throw new Refused("That is a full refund; choose refund.", "input");
    }
    await tx.updateTable("holds").set({ decided_by: actor.personId, decision_reason: input.reason, state: "held" }).where("id", "=", h.id).execute();
    if (input.decision === "refund") {
      // decided_by_operator: no reader may credit this as delivered work (0024). The reason is the two sides' and operators' business,
      // so it stays in holds.decision_reason and the event; withdrawn_reason is printed to every viewer and gets a neutral line.
      await tx.updateTable("jobs").set({ state: "handed_back", decided_by_operator: true, withdrawn_reason: DECIDED_LINE }).where("id", "=", h.job_id).execute();
      await refundIntent(tx, h.id, emit, `dispute: ${input.reason}`);
    } else {
      // confirmed by the operator, not counter-signed by the poster: decided_by_operator keeps it off scores, records and prices (0024)
      await tx.updateTable("jobs").set({ state: "confirmed", confirmed_at: new Date(), decided_by_operator: true }).where("id", "=", h.job_id).execute();
      await releaseIntent(tx, h.id, emit, input.decision === "split" ? input.payeeMinor : undefined);
    }
    await audit(tx, actor, "money.decideDispute", "hold", h.id, input.reason, { decision: input.decision, payeeMinor: input.payeeMinor?.toString() ?? null });
    const ev = await emit({ name: "dispute.decided", subjectType: "job", subjectId: h.job_id, data: { code: h.code, holdId: h.id, decision: input.decision, payeeMinor: input.payeeMinor?.toString() ?? null, reason: input.reason } });
    // what the decision means in money, never the raw enum (26 N-19)
    const payee = h.payee_company_id ?? h.holder_company_id;
    const names = await tx.selectFrom("companies").select(["id", "name"]).where("id", "in", [h.payer_company_id, ...(payee ? [payee] : [])]).execute();
    const nameOf = (id: string | null) => names.find((n) => n.id === id)?.name ?? "the other side";
    const toPayee = input.decision === "release" ? price : input.decision === "split" ? input.payeeMinor! : 0n;
    // under the take rate the refunded part takes its fee back: back = the hold less the released part and the fee kept on it
    const backOnSplit = h.fee_held_minor !== null ? amount - toPayee - takeRate(toPayee) : amount - toPayee;
    const outcome = input.decision === "release" ? `${fmt(price, h.currency)} goes to ${nameOf(payee)}`
      : input.decision === "refund" ? `${fmt(amount, h.currency)} goes back to ${nameOf(h.payer_company_id)}`
      : `${fmt(toPayee, h.currency)} goes to ${nameOf(payee)} and ${fmt(backOnSplit, h.currency)} back to ${nameOf(h.payer_company_id)}`;
    for (const c of [h.payer_company_id, payee].filter((x): x is string => !!x)) {
      await notifyCompany(tx, c, { category: "money", kind: "dispute.decided", title: `${h.code}: the dispute was decided`, body: `${outcome}. The reason given: ${input.reason.replace(/[.!?]+$/, "")}.`, href: `/jobs/${h.code}`, eventId: ev.id });
    }
    return did(`Decided: ${input.decision}. Both parties are told why.`, { href: "/ops/money" });
  },
});
