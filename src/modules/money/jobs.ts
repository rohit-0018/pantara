// Background: call the rail after the intent committed (money.release, money.refund), process stored webhooks, reconcile hourly.
import { openSecret } from "@/core/secret";
import { sql } from "kysely";
import { registerJob, enqueue } from "@/core/jobs";
import { db, tx, afterCommit, type Tx } from "@/core/db/client";
import { rail, settledElsewhere, type PaymentRail } from "@/core/ports/rail";
import { log } from "@/core/log";
import { railHold, markHeld, lockJobOfHold } from "./acts/fund";
import { holdOwner, STRIPE_STALE_SAYS } from "./queries";
import { finaliseRelease, finaliseRefund } from "./acts/settle";
import { emitEvent } from "@/core/events";
import { recordFault } from "@/core/faults";
import { isRefused } from "@/core/errors";
import "./events";
import { toDecimalString, fmt } from "@/core/money";
import { notifyCompany } from "@/core/notify";
import { book, ACCOUNT } from "./acts/ledger";
import { availableBalance } from "./acts/payouts";
import { escrow, dealId, toUnits, toMinor } from "@/core/ports/chain";
import { escrowRef, isEscrowRef, paidToWallets } from "./acts/escrow";
import { paidByStripe, payeeStripe, lookSent, recordSent } from "./acts/connect";
import { payeeAccounts } from "@/core/ports/connect";
import { extraHeld, extraSettled } from "./acts/extras";
import { uuidv7 } from "@/core/ids";

const fmtMinor = (n: bigint) => toDecimalString(n);

/** Released, and no account to send it to: the payee is told once. An operator can still send it by hand from /ops/money. */
async function askForStripe(h: { id: string; code: string; payee_company_id: string | null; payee_minor: string | bigint | null; currency: string }) {
  await tx(async (t) => {
    if (await t.selectFrom("events").select("id").where("name", "=", "hold.needs_account").where("subject_id", "=", h.id).executeTakeFirst()) return;
    const ev = await emitEvent(t, null, { name: "hold.needs_account", subjectType: "hold", subjectId: h.id, data: { code: h.code } });
    await notifyCompany(t, h.payee_company_id!, { category: "money", kind: "hold.needs_account", title: `Set up Stripe to receive ${fmt(BigInt(h.payee_minor ?? 0), h.currency)} for ${h.code}`, body: "It is sent as soon as your Stripe account is ready.", href: "/money?tab=payouts#payouts", eventId: ev.id });
  });
}
/** What the rail said it needs from a person, kept on the hold for /ops/money; said again only when it changes (QA 2026-12-11). */
async function railSays(holdId: string, says: string) {
  await tx(async (t) => {
    const last = await t.selectFrom("events").select("data").where("name", "=", "hold.needs_operator").where("subject_id", "=", holdId).orderBy("at", "desc").executeTakeFirst();
    if ((last?.data as { says?: string } | undefined)?.says !== says) await emitEvent(t, null, { name: "hold.needs_operator", subjectType: "hold", subjectId: holdId, data: { says } });
  });
}
/** Once an hour: accounts whose owner finished on Stripe's pages after leaving Pantara, or whom Stripe took a while to check. */
async function sweepStripeAccounts() {
  if (!payeeAccounts()) return;
  const open = await db().selectFrom("payout_destinations").select("company_id").distinct().where("rail", "=", "stripe").where("verified_at", "is", null).where("removed_at", "is", null).where("created_at", ">", new Date(Date.now() - 30 * 86_400_000)).limit(200).execute();
  for (const o of open) await payeeStripe(o.company_id).catch((e: unknown) => log.warn({ company: o.company_id, err: String(e) }, "stripe account not read"));
}

/** Under the hold's lock; gone stale is written down, so it stays the operator's (QA 2026-12-12 #30). */
async function whose(holdId: string): Promise<"sent" | "operator" | "rail"> {
  const r = await tx(async (t) => { await lockJobOfHold(t, holdId); await t.selectFrom("holds").select("id").where("id", "=", holdId).forUpdate().executeTakeFirst(); return holdOwner(t, holdId); });
  if (!r || r.rail_release_ref) return "sent";
  if (!r.owned) return "rail";
  if (!r.rail_says) await railSays(holdId, STRIPE_STALE_SAYS);
  log.info({ hold: holdId }, "left for an operator; Stripe is only asked what it already sent");
  return "operator";
}
const stillRails = async (holdId: string) => (await whose(holdId)) === "rail";
/** An operator's Stripe hold: what Stripe already sent is recorded, nothing is sent. */
async function takeWhatStripeSent(h: Parameters<typeof lookSent>[0], port: PaymentRail) {
  const found = await lookSent(h, port);
  await tx(async (t) => {
    await lockJobOfHold(t, h.id);
    const now = await t.selectFrom("holds").select(["rail_release_ref", "state"]).where("id", "=", h.id).forUpdate().executeTakeFirst();
    if (!now || now.rail_release_ref || now.state !== h.state) return;
    const ref = await recordSent(t, h, found);
    if (ref) await (h.state === "refunded" ? finaliseRefund(t, h.id, ref) : finaliseRelease(t, h.id, ref, null));
  });
}

/** A charge settled in another currency is said before anyone confirms (QA 2026-12-12 #30). */
registerJob("money.readSettlement", async (payload) => {
  const h = await db().selectFrom("holds").select(["id", "state", "rail", "rail_ref", "rail_release_ref", "currency"]).where("id", "=", String(payload.holdId)).executeTakeFirst();
  const port = h && rail(h.rail);
  if (!h || !port?.settledIn || h.rail !== "stripe" || !h.rail_ref?.startsWith("pi_") || h.rail_release_ref || !["held", "frozen", "released", "split"].includes(h.state)) return;
  const settled = await port.settledIn(h.rail_ref);
  if (settled && settled !== h.currency.toUpperCase()) await railSays(h.id, settledElsewhere(settled, h.currency));
});

registerJob("money.release", async (payload) => {
  const holdId = String(payload.holdId);
  const h = await db().selectFrom("holds").innerJoin("jobs", "jobs.id", "holds.job_id").selectAll("holds").select("jobs.code").where("holds.id", "=", holdId).executeTakeFirst();
  if (!h || h.rail_release_ref || (h.state !== "released" && h.state !== "split")) return;
  const payeeMinor = BigInt(h.payee_minor ?? 0), port = rail(h.rail), owner = await whose(h.id);
  if (owner === "operator") return takeWhatStripeSent(h, port);
  if (owner === "sent") return;
  const back = h.state === "split" ? BigInt(h.amount) - payeeMinor - BigInt(h.fee_minor ?? 0) : 0n;
  // the payer's share first: it never waits for the payee to have an account. Sent once: this job runs again when the payee's account is
  // ready, days later, when Stripe's retry key is long forgotten, so the share already recorded as paid back is never asked for twice
  const returned = back > 0n && port.returnPart ? await db().selectFrom("payouts").select("rail_ref").where("hold_id", "=", h.id).where("company_id", "=", h.payer_company_id).executeTakeFirst() : undefined;
  if (returned && payeeMinor === 0n) { await tx((t) => finaliseRelease(t, h.id, returned.rail_ref ?? `returned:${h.id}`, null)); return; }
  if (back > 0n && !returned && port.returnPart) {
    const r = await port.returnPart(railHold(h, h.code), back, () => stillRails(h.id));
    if (r.status === "done") {
      await tx((t) => paidByStripe(t, h.id, { companyId: h.payer_company_id, amount: back, ref: r.ref, destinationId: null, label: `The card that paid ${h.code}` }));
      if (payeeMinor === 0n) { await tx((t) => finaliseRelease(t, h.id, r.ref, null)); return; }
    } else { log.info({ hold: h.id, says: "says" in r ? r.says : "" }, "a split's share waits for an operator"); if ("says" in r) await railSays(h.id, r.says); return; }
  }
  const stripeDest = h.rail === "stripe" && h.payee_company_id ? await payeeStripe(h.payee_company_id) : null;
  if (h.rail === "stripe" && h.payee_company_id && payeeAccounts() && !stripeDest) return askForStripe(h);
  const dest = stripeDest ?? (h.payee_company_id ? await db().selectFrom("payout_destinations").select(["id", "rail_ref"]).where("company_id", "=", h.payee_company_id).where("rail", "=", h.rail).where("currency", "=", h.currency).where("removed_at", "is", null).orderBy("created_at", "desc").executeTakeFirst() : null);
  const destRef = openSecret(dest?.rail_ref);
  if (dest?.rail_ref && !destRef) { // ciphertext that will not open is never sent to the rail as an account (26 Q-18)
    await recordFault({ route: "job:money.release", message: `hold ${h.id}: the payee's payout destination cannot be decrypted (APP_KEY changed?); release left for an operator` });
    return;
  }
  const r = await port.release(railHold(h, h.code), { payeeMinor, feeMinor: BigInt(h.fee_minor ?? 0), payeeDestinationRef: destRef }, () => stillRails(h.id));
  // the escrow paid the wallets as it settled: read which, before the transaction, so the payouts name the addresses the money went to
  const wallets = r.status === "done" && isEscrowRef(h.rail_ref) ? await escrow()?.deal(dealId(h.id)) : null;
  if (r.status === "done") await tx(async (t) => { await finaliseRelease(t, h.id, r.ref, null); if (wallets) await paidToWallets(t, h.id, r.ref, wallets);
    if (r.direct && dest && h.payee_company_id) await paidByStripe(t, h.id, { companyId: h.payee_company_id, amount: payeeMinor, ref: r.ref, destinationId: dest.id, label: "Stripe" }); });
  else { log.info({ hold: h.id, rail: h.rail, says: "says" in r ? r.says : "" }, "release waits for an operator"); if (h.rail === "stripe" && "says" in r) await railSays(h.id, r.says); }
});

/** Escrow holds only: what the agent tells the contract as the job moves (ADR-016). Each is idempotent on chain (a deal already past the
 *  step answers `already`), so a retry after a crash sends nothing twice. */
async function escrowHold(holdId: string) {
  const h = await db().selectFrom("holds").select(["id", "state", "rail", "rail_ref"]).where("id", "=", holdId).executeTakeFirst();
  return h && h.rail === "usdc" && isEscrowRef(h.rail_ref) ? h : null;
}
registerJob("money.escrowDelivered", async (payload) => {
  const h = await escrowHold(String(payload.holdId)); const chain = escrow();
  // frozen too: a dispute opened before this job ran must not lose the delivery; the chain refuses it itself if the deal moved on
  if (!h || !chain || (h.state !== "held" && h.state !== "frozen")) return;
  const s = await chain.delivered(dealId(h.id));
  log.info({ hold: h.id, ...("hash" in s ? { tx: s.hash } : { already: s.already }) }, "escrow: delivery recorded");
});
registerJob("money.escrowDispute", async (payload) => {
  const h = await escrowHold(String(payload.holdId)); const chain = escrow();
  if (!h || !chain || h.state !== "frozen") return;
  const s = await chain.dispute(dealId(h.id)); // stops the review clock releasing it while an operator decides
  log.info({ hold: h.id, ...("hash" in s ? { tx: s.hash } : { already: s.already }) }, "escrow: deal frozen");
});

const faultOnce = async (key: string, message: string) => {
  const told = await db().selectFrom("faults").select("id").where("route", "=", "job:money.escrowWatch").where("message", "like", `%${key}%`).executeTakeFirst();
  if (!told) await recordFault({ route: "job:money.escrowWatch", message });
};

/** Every minute: the chain and Pantara agree. (1) A deal funded on chain whose hold still says pending (the payer's tab closed before it
 *  said so) is taken as held. (2) A settlement Pantara asked for and the chain has not confirmed is asked again. (3) A deal that moved on
 *  chain without Pantara (the payer released from the wallet, the review clock ran out, a take-back after deliverBy) is raised for an
 *  operator, never guessed into a job state. */
registerJob("money.escrowWatch", async () => {
  const chain = escrow();
  if (!chain) return;
  // (1) only holds whose terms were handed out in the last two days: the chain is not asked about every unfunded hold every minute
  const asked = await db().selectFrom("events").select("subject_id").distinct().where("name", "=", "hold.escrow_terms").where("at", ">", new Date(Date.now() - 2 * 86_400_000)).execute();
  const pending = asked.length ? await db().selectFrom("holds").select(["id", "amount"]).where("id", "in", asked.map((a) => a.subject_id)).where("state", "=", "pending").execute() : [];
  for (const p of pending) {
    const d = await chain.deal(dealId(p.id));
    if (d.state === "none") continue;
    if (d.amount !== toUnits(BigInt(p.amount))) { await faultOnce(p.id, `hold ${p.id}: the escrow holds ${fmtMinor(toMinor(d.amount))} USDC, the hold is ${fmtMinor(BigInt(p.amount))}; settle the deal back to the payer`); continue; }
    await tx((t) => markHeld(t, p.id, escrowRef(p.id), (ev) => emitEvent(t, null, ev))).catch(async (e) => { if (isRefused(e)) await faultOnce(p.id, `hold ${p.id}: funded in the escrow, but ${e.why}`); else throw e; });
  }
  // (2) settled here, not yet on chain: release and refund jobs are idempotent there, so asking again is safe
  const settling = await db().selectFrom("holds").select(["id", "state"]).where("rail", "=", "usdc").where("rail_ref", "like", "escrow:%").where("state", "in", ["released", "split", "refunded"]).where("rail_release_ref", "is", null).where("released_at", "<", new Date(Date.now() - 2 * 60_000)).execute();
  for (const h of settling) {
    const kind = h.state === "refunded" ? "money.refund" : "money.release";
    const rows = await db().selectFrom("jobs_queue").select(["done_at", "failed_at"]).where("kind", "=", kind).where(sql<boolean>`payload->>'holdId' = ${h.id}`).execute();
    if (!rows.some((r) => !r.done_at && !r.failed_at)) await enqueue(kind, { holdId: h.id });
  }
  // (3) still held here, already paid out there
  const live = await db().selectFrom("holds").innerJoin("jobs", "jobs.id", "holds.job_id").select(["holds.id", "jobs.code"]).where("holds.rail", "=", "usdc").where("holds.rail_ref", "like", "escrow:%").where("holds.state", "in", ["held", "frozen"]).limit(500).execute();
  for (const h of live) {
    const d = await chain.deal(dealId(h.id));
    if (d.state === "released" || d.state === "refunded" || d.state === "settled") await faultOnce(h.id, `hold ${h.id} (${h.code}) is ${d.state} on chain but still held in Pantara: a party acted from their wallet, or the review period ran out. Decide the job to match`);
  }
});

registerJob("money.refund", async (payload) => {
  const holdId = String(payload.holdId);
  const h = await db().selectFrom("holds").innerJoin("jobs", "jobs.id", "holds.job_id").selectAll("holds").select("jobs.code").where("holds.id", "=", holdId).executeTakeFirst();
  if (!h || h.rail_release_ref || h.state !== "refunded") return;
  const port = rail(h.rail), owner = await whose(h.id);
  if (owner === "operator") return takeWhatStripeSent(h, port);
  if (owner === "sent") return;
  const r = await port.refund(railHold(h, h.code), () => stillRails(h.id));
  if (r.status === "done") await tx((t) => finaliseRefund(t, h.id, r.ref));
  else { log.info({ hold: h.id, rail: h.rail }, "refund waits for an operator"); if (h.rail === "stripe" && "says" in r) await railSays(h.id, r.says); } // the queue then shows it as an operator's (QA 2026-12-12 #35)
});

/** Money that arrived for nothing (a second checkout paid for a hold already funded, a payment after a cancel): recorded as an event,
 *  refunded by a job, and raised as a fault after commit. Never kept quietly (24 L-3, L-19). */
async function unmatched(t: Tx, w: { id: string; event_id: string }, ref: string, holdId: string | null, why: string, paid?: { amount: bigint | null; currency: string | null; cause: string; stale?: boolean; payer?: { companyId: string; what: string; href: string; subject: { type: string; id: string } } }) {
  if (await t.selectFrom("events").select("id").where("name", "=", "payment.unmatched").$if(!!holdId, (q) => q.where("subject_id", "=", holdId!)).where(sql<boolean>`data->>'ref' = ${ref}`).executeTakeFirst()) return; // the same payment's other event
  const refundable = ref.startsWith("pi_");
  const subject = holdId ? { subjectType: "hold", subjectId: holdId } : paid?.payer ? { subjectType: paid.payer.subject.type, subjectId: paid.payer.subject.id } : { subjectType: "webhook", subjectId: w.id };
  const ev = await emitEvent(t, null, { name: "payment.unmatched", ...subject, data: { ref, why, eventId: w.event_id, refund: refundable, paidMinor: paid?.amount?.toString() ?? null, currency: paid?.currency ?? null, stale: !!paid?.stale } });
  const h = holdId ? await t.selectFrom("holds").innerJoin("jobs", "jobs.id", "holds.job_id").select(["holds.payer_company_id", "jobs.code"]).where("holds.id", "=", holdId).executeTakeFirst() : undefined;
  const amount = paid?.amount != null && paid.currency ? fmt(paid.amount, paid.currency) : null;
  if (refundable) await enqueue("money.refundPayment", { ref, why, holdId, webhookId: w.id, amount, ...subject }, { tx: t });
  // QA 15 Dec Q15-1: the payer is told, never only an operator
  if (h) await notifyCompany(t, h.payer_company_id, { category: "money", kind: "payment.unmatched", title: `${amount ?? "A payment"} paid for ${h.code} was not taken`, body: `${paid?.cause ?? "It did not match what the job asks for now"}, so ${refundable ? "it is being returned to the card that paid" : "an operator returns it to you"}. Pay in again from the job if it still asks for money.`, href: `/jobs/${h.code}`, eventId: ev.id });
  else if (paid?.payer) await notifyCompany(t, paid.payer.companyId, { category: "money", kind: "payment.unmatched", title: `${amount ?? "A payment"} paid for ${paid.payer.what} was not taken`, body: `${paid.cause}, so ${refundable ? "it is being returned to the card that paid" : "an operator returns it to you"}.`, href: paid.payer.href, eventId: ev.id });
  // an automatic refund faults only if Stripe refuses it (money.refundPayment); the event keeps the record (QA 15 Dec R-1)
  if (!refundable) afterCommit(t, async () => { await recordFault({ route: "webhook:stripe", message: `${why}: payment ${ref} has no payment intent; refund it by hand`, requestId: w.event_id }); });
}

/** A payment left for an operator (another currency, an amount that cannot be read): the payer is told once, with no refund promised. */
async function beingChecked(t: Tx, ref: string, holdId: string, amount: bigint | null, cur: string | null, currency: string, raise: () => Promise<void>) {
  if (await t.selectFrom("events").select("id").where("name", "=", "payment.checking").where("subject_id", "=", holdId).where(sql<boolean>`data->>'ref' = ${ref}`).executeTakeFirst()) return; // the same payment's other event
  await raise();
  const ev = await emitEvent(t, null, { name: "payment.checking", subjectType: "hold", subjectId: holdId, data: { ref, amount: amount?.toString() ?? null, currency: cur } });
  const h = await t.selectFrom("holds").innerJoin("jobs", "jobs.id", "holds.job_id").select(["holds.payer_company_id", "jobs.code"]).where("holds.id", "=", holdId).executeTakeFirstOrThrow();
  const other = !!cur && cur !== currency.toUpperCase();
  // QA 15 Dec Q15-1: the payer is told it waits, never only an operator
  await notifyCompany(t, h.payer_company_id, { category: "money", kind: "payment.checking", title: `${amount !== null && cur ? fmt(amount, cur) : "A payment"} paid for ${h.code} is being checked`,
    body: `It came in ${other ? "a different currency from the job's" : "an amount Pantara could not read"}, so an operator at Pantara checks it and returns it or puts it to the job. Do not pay in again until then.`, href: `/jobs/${h.code}`, eventId: ev.id });
}

/** One fault per payment, whichever of its two events (session completed, intent succeeded) comes first (QA 15 Dec R-4, R-6). */
const faultOncePer = (ref: string, message: string, requestId: string) => recordFault({ route: "webhook:stripe", message, requestId, once: `payment ${ref} ` }).then(() => undefined);

/** A whole number of minor units, or null: a malformed amount must not throw inside the webhook's transaction (QA 15 Dec Q15-1). */
const minorOf = (v: unknown): bigint | null => (typeof v === "number" && Number.isSafeInteger(v)) || (typeof v === "string" && /^\d{1,18}$/.test(v)) ? BigInt(v) : null;

/** What a chargeback leaves in holds.decision_reason when it took the money back while Pantara still held it. */
export const CHARGEBACK_LINE = "chargeback: the payer's bank pulled the card payment back";

/** A card chargeback (review 13 C7; 27 M-4 to M-7). Booked once per hold under `chargeback:<hold>`, whatever the event id. The bank takes
 *  the whole charge back, so the whole charge leaves Pantara:
 *  - still in custody (held or frozen): it leaves custody as a refund would, and the hold ends refunded, so no later release can credit
 *    the payee with money the bank already took (M-6);
 *  - released or split: the payee's share and the fee come back from the payee and fees, and a split's share credited to the payer comes
 *    back from the payer, so custody nets to zero (M-5). A release not yet confirmed is closed under the chargeback's reference, so the
 *    rail is never asked to send it and no operator confirms it;
 *  - a company left below zero owes it, said in those words, and its payouts wait until its balance is back above zero (M-7); payouts it
 *    asked for before and not yet sent are failed until the rest is covered (M-9);
 *  - refunded with the refund not yet sent: the refund is closed under the chargeback's reference, never sent as well (M-10). */
async function chargeBack(t: Tx, holdId: string, disputeRef: string, emit: (ev: { name: string; subjectType: string; subjectId: string; data?: Record<string, unknown> }) => Promise<{ id: string }>, fault: (f: { route: string; message: string }) => Promise<void>) {
  await lockJobOfHold(t, holdId);
  const h = await t.selectFrom("holds").innerJoin("jobs", "jobs.id", "holds.job_id").selectAll("holds").select("jobs.code").where("holds.id", "=", holdId).forUpdate("holds").executeTakeFirst();
  if (!h) return fault({ route: "webhook:stripe", message: `chargeback names hold ${holdId}, which does not exist; nothing booked` });
  const ref = `chargeback:${h.id}`;
  if (await t.selectFrom("ledger_entries").select("id").where("ref", "=", ref).executeTakeFirst()) return; // the same chargeback told again under another event (27 M-4)
  const amount = BigInt(h.amount);
  const inCustody = h.state === "held" || h.state === "frozen";
  const released = (h.state === "released" || h.state === "split") && !!h.payee_company_id;
  // refunded, but the refund not yet sent (a hand-back, a refund decision): the bank already gave the payer the money back, so the refund
  // is closed under the chargeback's reference and recordRefund refuses `charged-back`. Custody was emptied by the refund, nothing books (27 M-10)
  if (h.state === "refunded" && !h.rail_release_ref) {
    await t.updateTable("holds").set({ rail_release_ref: `chargeback:${disputeRef}`, decision_reason: CHARGEBACK_LINE }).where("id", "=", h.id).execute();
    const ev = await emit({ name: "hold.charged_back", subjectType: "hold", subjectId: h.id, data: { jobId: h.job_id, code: h.code, amount: amount.toString(), currency: h.currency, was: h.state, disputeRef, refundClosed: true } });
    await notifyCompany(t, h.payer_company_id, { category: "money", kind: "hold.charged_back", title: `${h.code}: your bank returned the ${fmt(amount, h.currency)} through a chargeback`, body: "The refund Pantara owed you for this job is closed, because the bank already gave the payment back. Nothing more will be sent.", href: `/jobs/${h.code}`, eventId: ev.id });
    return fault({ route: "webhook:stripe", message: `chargeback on hold ${h.id} (${h.code}) while its refund was still to be sent: the refund is closed under the chargeback; do not send it` });
  }
  if (h.state === "refunded" && h.rail_release_ref?.startsWith("chargeback:")) return; // the same chargeback told again (27 M-4, M-10)
  if (!inCustody && !released) return fault({ route: "webhook:stripe", message: `chargeback on hold ${h.id} while ${h.state}: ${h.state === "refunded" ? "it was already refunded, so the payer may have it twice" : "nothing was paid in through Pantara"}; nothing booked` });
  const payee = BigInt(h.payee_minor ?? 0), fee = BigInt(h.fee_minor ?? 0), back = released ? amount - payee - fee : 0n;
  // every debit of a company account takes that company's payout lock, in one order so two chargebacks never wait on each other (24 L-20)
  const debited = released ? [...new Set([h.payee_company_id!, ...(back > 0n ? [h.payer_company_id] : [])])].sort() : [];
  for (const c of debited) await sql`select pg_advisory_xact_lock(hashtext(${c}))`.execute(t);
  if (inCustody) {
    await t.updateTable("holds").set({ state: "refunded", decision_reason: CHARGEBACK_LINE, released_at: new Date(), rail_release_ref: `chargeback:${disputeRef}` }).where("id", "=", h.id).execute();
    await book(t, ref, h.currency, [
      { account: ACCOUNT.custody(h.rail), amount: -amount, kind: "chargeback" },
      { account: ACCOUNT.external(h.rail), amount, kind: "chargeback" },
    ], { holdId: h.id, jobId: h.job_id });
  } else {
    await book(t, ref, h.currency, [
      { account: ACCOUNT.external(h.rail), amount, kind: "chargeback" },
      { account: ACCOUNT.company(h.payee_company_id!), companyId: h.payee_company_id, amount: -payee, kind: "chargeback" },
      ...(fee > 0n ? [{ account: ACCOUNT.fees, amount: -fee, kind: "chargeback" as const }] : []),
      ...(back > 0n ? [{ account: ACCOUNT.company(h.payer_company_id), companyId: h.payer_company_id, amount: -back, kind: "chargeback" as const }] : []),
    ], { holdId: h.id, jobId: h.job_id });
    if (!h.rail_release_ref) await t.updateTable("holds").set({ rail_release_ref: `chargeback:${disputeRef}` }).where("id", "=", h.id).execute();
  }
  // a payout asked for before the chargeback and not yet sent no longer has the money behind it: the newest are failed until what is left
  // is covered, each said in words, so no operator sends money the company now owes (27 M-9). Sent payouts already left
  const heldBack: { companyId: string; id: string; amount: bigint }[] = [];
  for (const c of debited) {
    let available = await availableBalance(t, c, h.currency);
    if (available >= 0n) continue;
    const open = await t.selectFrom("payouts").select(["id", "amount"]).where("company_id", "=", c).where("currency", "=", h.currency).where("state", "=", "requested").orderBy("created_at", "desc").orderBy("id", "desc").forUpdate().execute();
    for (const p of open) {
      if (available >= 0n) break;
      await t.updateTable("payouts").set({ state: "failed", error: `held back: chargeback on ${h.code}` }).where("id", "=", p.id).execute();
      heldBack.push({ companyId: c, id: p.id, amount: BigInt(p.amount) });
      available += BigInt(p.amount);
    }
  }
  const ev = await emit({ name: "hold.charged_back", subjectType: "hold", subjectId: h.id, data: { jobId: h.job_id, code: h.code, amount: amount.toString(), currency: h.currency, was: h.state, disputeRef, payeeMinor: payee.toString(), feeMinor: fee.toString(), back: back.toString() } });
  const balanceOf = async (c: string) => BigInt((await sql<{ bal: string }>`select coalesce(sum(amount), 0)::text as bal from ledger_entries where company_id = ${c} and currency = ${h.currency}`.execute(t)).rows[0]?.bal ?? "0");
  const told = async (c: string, took: bigint) => {
    const bal = await balanceOf(c);
    const title = bal < 0n ? `You owe ${fmt(-bal, h.currency)} after a chargeback on ${h.code}` : `${fmt(took, h.currency)} was taken back from your balance after a chargeback on ${h.code}`;
    await notifyCompany(t, c, { category: "money", kind: "hold.charged_back", title, body: `The payer's bank pulled the card payment back, so it comes out of your Pantara balance.${bal < 0n ? " Payouts wait until your balance is back above zero." : ""}`, href: "/money?tab=payouts#payouts", eventId: ev.id });
  };
  for (const p of heldBack) {
    const pev = await emit({ name: "payout.failed", subjectType: "company", subjectId: p.companyId, data: { payoutId: p.id, reference: `chargeback:${disputeRef}`, chargeback: true } });
    await notifyCompany(t, p.companyId, { category: "money", kind: "payout.failed", title: `Your payout of ${fmt(p.amount, h.currency)} was held back after a chargeback on ${h.code}`, body: "The payer's bank pulled the card payment back, so that money is no longer on your balance and the payout was not sent. Ask again once your balance covers it.", href: "/money?tab=payouts#payouts", eventId: pev.id });
  }
  if (inCustody) {
    for (const c of [h.payer_company_id, h.payee_company_id].filter((x): x is string => !!x)) await notifyCompany(t, c, { category: "money", kind: "hold.charged_back", title: `${h.code}: the ${fmt(amount, h.currency)} paid in was charged back`, body: "The payer's bank pulled the card payment back, so nothing is held for this job any more and nothing will be released.", href: `/jobs/${h.code}`, eventId: ev.id });
  } else {
    if (payee > 0n) await told(h.payee_company_id!, payee);
    if (back > 0n) await told(h.payer_company_id, back);
  }
  await fault({ route: "webhook:stripe", message: `chargeback on hold ${h.id} (${h.code}) while ${h.state}: ${fmtMinor(amount)} ${h.currency} pulled back ${inCustody ? "from custody; nothing will be released" : `after release${back > 0n ? `, ${fmtMinor(back)} of it from the payer's split share` : ""}`}` });
}

/** A stored webhook row becomes a hold transition; idempotent by (rail, event_id) and by the hold's state (review 13 A4). */
export async function processWebhook(webhookId: string) {
  const w = await db().selectFrom("rail_webhooks").selectAll().where("id", "=", webhookId).executeTakeFirst();
  if (!w || w.processed_at) return;
  const p = w.payload as { type?: string; data?: { object?: Record<string, unknown> } };
  const obj = p.data?.object ?? {};
  let holdId = String((obj.metadata as { hold_id?: string } | undefined)?.hold_id ?? "");
  const extraId = String((obj.metadata as { extra_id?: string } | undefined)?.extra_id ?? ""); // money paid on top of a hold (acts/extras.ts)
  // a Stripe dispute carries none of the payment's metadata, only the payment itself: the hold is the one it funded
  if (!holdId && w.kind.startsWith("charge.") && typeof obj.payment_intent === "string") {
    holdId = (await db().selectFrom("holds").select("id").where("rail_ref", "=", obj.payment_intent).executeTakeFirst())?.id ?? "";
    // its payment's own event may not be applied yet: retried by the queue, and raised for an operator once its retries run out (live QA 2026-12-11)
    const onTop = !holdId && w.kind === "charge.dispute.created" ? await db().selectFrom("hold_extras").select(["id", "hold_id"]).where("rail_ref", "=", obj.payment_intent).executeTakeFirst() : undefined;
    // a payment on top of a hold charged back: its money is the extra's alone, and an operator settles it with the bank by hand
    if (onTop) { await db().updateTable("rail_webhooks").set({ processed_at: new Date(), error: null }).where("id", "=", w.id).execute(); await recordFault({ route: "webhook:stripe", message: `chargeback on payment ${obj.payment_intent}, paid on top of hold ${onTop.hold_id} (extra ${onTop.id}); nothing booked, settle it by hand`, requestId: w.event_id }); return; }
    if (!holdId && w.kind === "charge.dispute.created") throw new Error(`a chargeback on payment ${obj.payment_intent} matches no hold yet`);
  }
  // faults are collected inside the transaction and written once it ends, committed or not: recordFault writes through db(), and
  // calling it while this transaction held its connection waited on itself when the pool had one (24 L-2). A fault never rolls back.
  const faults: { route: string; message: string; requestId?: string | null }[] = [];
  const fault = async (f: (typeof faults)[number]) => { faults.push(f); };
  try { await tx(async (t) => {
    const emit = (ev: { name: string; subjectType: string; subjectId: string; data?: Record<string, unknown> }) => emitEvent(t, null, ev);
    if (w.kind === "checkout.session.completed" && obj.payment_status !== "paid") {
      // a delayed payment method: held only once its payment_intent.succeeded says it is paid (QA 2026-12-12 #30)
      log.info({ webhook: w.event_id, status: String(obj.payment_status ?? "") }, "checkout completed unpaid; not held");
    } else if ((w.kind === "checkout.session.completed" || w.kind === "payment_intent.succeeded") && extraId) {
      await extraPaid(t, w, extraId, String(obj.payment_intent ?? obj.id ?? w.event_id), obj.amount_total ?? obj.amount_received ?? obj.amount, typeof obj.currency === "string" ? obj.currency.toUpperCase() : null, emit, fault);
    } else if (w.kind === "checkout.session.completed" || w.kind === "payment_intent.succeeded") {
      if (!holdId) throw new Error("webhook carries no hold_id");
      const ref = String(obj.payment_intent ?? obj.id ?? w.event_id);
      // a company plan's, or an investor plan's (0091): both are paid through the same checkout, their id riding in hold_id
      const plan = (await t.selectFrom("subscriptions").select(["id", "state", "company_id", sql<boolean>`false`.as("investor")]).where("id", "=", holdId).executeTakeFirst())
        ?? (await t.selectFrom("investor_subscriptions").select(["id", "state", "company_id", sql<boolean>`true`.as("investor")]).where("id", "=", holdId).executeTakeFirst());
      if (plan?.state === "cancelled") {
        // paid after it was cancelled: no plan to switch on, so the money goes back (24 L-19); retrying would only fail the same way
        const cur = typeof obj.currency === "string" ? obj.currency.toUpperCase() : null;
        await unmatched(t, w, ref, null, `plan payment for subscription ${plan.id}, which is cancelled`, { amount: minorOf(obj.amount_total ?? obj.amount_received ?? obj.amount), currency: cur, cause: "The plan was cancelled before the payment came in", payer: { companyId: plan.company_id, what: plan.investor ? "your investor plan" : "your plan", href: plan.investor ? "/premium?for=investor" : "/premium", subject: { type: plan.investor ? "investor_subscription" : "subscription", id: plan.id } } });
      } else if (plan) {
        // a plan is paid through the same checkout as a hold; its id rides in hold_id. Premium listens and switches the plan on.
        await emitEvent(t, null, { name: "plan.payment_received", subjectType: "subscription", subjectId: plan.id, data: { subscriptionId: plan.id, ref } });
      } else {
        // the payment must match the hold as it stands now: a session made for an earlier, smaller amount proves nothing for a bigger one.
        // Locked (job, then hold) so two payments arriving together are judged one after the other
        await lockJobOfHold(t, holdId);
        const h = await t.selectFrom("holds").select(["amount", "currency", "state", "rail_ref"]).where("id", "=", holdId).forUpdate().executeTakeFirst();
        const paid = obj.amount_total ?? obj.amount_received ?? obj.amount;
        const cur = typeof obj.currency === "string" ? obj.currency.toUpperCase() : null;
        if (!h) {
          // possibly another environment's payment on a shared test account: raised, never refunded blind, never retried (24 L-19)
          afterCommit(t, () => faultOncePer(ref, `webhook names hold ${holdId}, which does not exist; payment ${ref} left for an operator`, w.event_id));
        } else if (h.state !== "pending") {
          // the same payment's other event (session completed, intent succeeded) carries the same intent; any other is a second payment (24 L-3)
          if (h.rail_ref !== ref) await unmatched(t, w, ref, holdId, `a second payment for hold ${holdId}, which is ${h.state} under ${h.rail_ref ?? "no reference"}`, { amount: minorOf(paid), currency: cur, cause: "The job's money was paid in already" });
        } else if (minorOf(paid) === null || (cur && cur !== h.currency.toUpperCase())) {
          await beingChecked(t, ref, holdId, minorOf(paid), cur, h.currency, () => fault({ route: "webhook:stripe", message: `payment ${ref} for hold ${holdId} is ${String(paid)} ${cur ?? "?"}, the hold is ${h.amount} ${h.currency}; left pending for an operator`, requestId: w.event_id }));
        } else if (minorOf(paid) !== BigInt(h.amount)) {
          // QA 15 Dec Q15-1: same currency, another amount: a page made before the price changed, given back at once
          await unmatched(t, w, ref, holdId, `payment for hold ${holdId} is ${String(paid)} ${cur ?? "?"}, the hold is ${h.amount} ${h.currency}; the hold is left pending`, { amount: minorOf(paid), currency: h.currency, cause: "It was paid on a payment page made before the job's price changed", stale: true });
        } else {
          const m = await markHeld(t, holdId, ref, emit);
          if (!m.already && m.rail === "stripe" && ref.startsWith("pi_")) await enqueue("money.readSettlement", { holdId }, { tx: t });
        }
      }
    } else if (w.kind === "charge.refunded") {
      // a refund of a payment this hold never kept (an unmatched one, refunded above; a repriced hold keeps none) is not the hold's refund (QA 17 Dec L-1)
      const pi = typeof obj.payment_intent === "string" ? obj.payment_intent : null;
      const h = holdId ? await t.selectFrom("holds").select(["rail_ref", "state"]).where("id", "=", holdId).executeTakeFirst() : null;
      // a split's share going back to the card (returnPart) is not the hold's refund
      // part of the payment given back for a lower agreed price (acts/extras.ts priceAgreed) is not the hold's refund either
      const cut = holdId && obj.refunded === false && !!(await t.selectFrom("ledger_entries").select("id").where("ref", "like", `cut:%:${holdId}`).executeTakeFirst());
      if (holdId && !cut && h?.state !== "split" && !(pi && h && h.rail_ref !== pi)) await finaliseRefund(t, holdId, String(obj.id ?? w.event_id)).catch((e: unknown) => fault({ route: "webhook:stripe", message: `refund on hold ${holdId} could not be finalised: ${e instanceof Error ? e.message : String(e)}` })); // a refund made from the dashboard is not silently dropped
    } else if (w.kind === "charge.dispute.created") {
      if (holdId) await chargeBack(t, holdId, String(obj.id ?? w.event_id), emit, fault);
    } else if (w.kind.startsWith("identity.verification_session.")) {
      // Stripe Identity's result on a person check: money only receives it; verification/events.ts records it on the check
      const status = w.kind.slice("identity.verification_session.".length);
      if (status === "verified" || status === "requires_input" || status === "canceled")
        await emit({ name: "identity.provider_result", subjectType: "rail_webhook", subjectId: w.id, data: { provider: "stripe", ref: String(obj.id ?? ""), status, reason: String((obj.last_error as { code?: string } | null)?.code ?? "") } });
    }
    await t.updateTable("rail_webhooks").set({ processed_at: new Date(), error: null }).where("id", "=", w.id).execute();
  }).catch(async (e) => {
    if (isRefused(e)) {
      // a refusal is the same on every retry: recorded once as a fault and the webhook marked processed, not retried into silence (24 L-19)
      await db().updateTable("rail_webhooks").set({ processed_at: new Date(), error: e.why.slice(0, 500) }).where("id", "=", w.id).execute();
      await recordFault({ route: "webhook:stripe", message: `webhook ${w.event_id} (${w.kind}) could not be applied: ${e.why}`, requestId: w.event_id });
      return;
    }
    await db().updateTable("rail_webhooks").set({ error: String(e).slice(0, 500) }).where("id", "=", w.id).execute();
    throw e;
  }); } finally {
    for (const f of faults) await recordFault({ ...f, stack: null, personId: null });
  }
}

/** Minutes between asks of a refund that failed in passing: about half an hour in all, then a person's (QA 15 Dec L-M4). */
export const REFUND_RETRY_MIN = [1, 2, 4, 8, 15];
registerJob("money.refundPayment", async (payload) => {
  const ref = String(payload.ref);
  const holdId = typeof payload.holdId === "string" ? payload.holdId : null;
  const subject = { subjectType: String(payload.subjectType ?? (holdId ? "hold" : "webhook")), subjectId: String(payload.subjectId ?? holdId ?? payload.webhookId) };
  // a step run again after it ended (its transaction retried) asks Stripe and faults once only (QA 15 Dec R-7)
  if (await db().selectFrom("events").select("id").where("name", "in", ["payment.refunded", "payment.refund_refused"]).where("subject_id", "=", subject.subjectId).where(sql<boolean>`data->>'ref' = ${ref}`).executeTakeFirst()) return;
  const port = rail("stripe");
  const tries = Number(payload.tries ?? 0);
  const r = !port.refundPayment ? { status: "needs_operator" as const, says: "This rail cannot refund by reference." }
    : await port.refundPayment(ref, String(payload.why ?? "")).catch(async (e: unknown) => {
      // a passing failure is asked again later; the last one is a person's, and the payer is told so
      log.warn({ ref, tries, err: String(e) }, "unmatched payment refund failed");
      if (tries < REFUND_RETRY_MIN.length) { await enqueue("money.refundPayment", { ...payload, tries: tries + 1 }, { runAt: new Date(Date.now() + 60_000 * REFUND_RETRY_MIN[tries]!) }); return null; }
      return { status: "needs_operator" as const, says: String(e).slice(0, 300) };
    });
  if (!r) return;
  if (r.status === "done") {
    await tx(async (t) => { await emitEvent(t, null, { name: "payment.refunded", ...subject, data: { ref, refundRef: r.ref, why: payload.why ?? null } }); });
    log.info({ ref, refund: r.ref }, "unmatched payment refunded");
    return;
  }
  const h = holdId ? await db().selectFrom("holds").innerJoin("jobs", "jobs.id", "holds.job_id").select(["holds.payer_company_id", "jobs.code"]).where("holds.id", "=", holdId).executeTakeFirst() : undefined;
  await tx(async (t) => {
    const ev = await emitEvent(t, null, { name: "payment.refund_refused", ...subject, data: { ref, says: "says" in r ? r.says : r.status } });
    // QA 15 Dec Q15-1: the payer was told it is being returned; now that a person returns it, they are told that instead
    if (h) await notifyCompany(t, h.payer_company_id, { category: "money", kind: "payment.unmatched", title: `${typeof payload.amount === "string" ? payload.amount : "A payment"} paid for ${h.code} could not be returned automatically`, body: "An operator at Pantara returns it to you by hand.", href: `/jobs/${h.code}`, eventId: ev.id });
  });
  await recordFault({ route: "job:money.refundPayment", message: `payment ${ref}${h ? ` for ${h.code} (hold ${holdId}, /jobs/${h.code})` : ""} could not be refunded automatically (${"says" in r ? r.says : r.status}); refund it by hand on /ops/money`, once: `payment ${ref} ` });
});

registerJob("rails.process", async (payload) => { await processWebhook(String(payload.webhookId)); });

/** A card payment for an extra (acts/extras.ts): it must match the extra as it stands now and land while the hold still holds the job's
 *  money; anything else is a payment for nothing, refunded and raised (24 L-3, L-19). */
async function extraPaid(t: Tx, w: { id: string; event_id: string }, extraId: string, ref: string, paid: unknown, cur: string | null, emit: (ev: { name: string; subjectType: string; subjectId: string; data?: Record<string, unknown> }) => Promise<{ id: string }>, fault: (f: { route: string; message: string; requestId?: string | null }) => Promise<void>) {
  const seen = await t.selectFrom("hold_extras").select(["hold_id"]).where("id", "=", extraId).executeTakeFirst();
  if (!seen) { afterCommit(t, () => faultOncePer(ref, `webhook names extra ${extraId}, which does not exist; payment ${ref} left for an operator`, w.event_id)); return; }
  await lockJobOfHold(t, seen.hold_id);
  const h = await t.selectFrom("holds").select(["state"]).where("id", "=", seen.hold_id).forUpdate().executeTakeFirstOrThrow();
  const x = await t.selectFrom("hold_extras").select(["state", "amount", "currency", "rail_ref"]).where("id", "=", extraId).forUpdate().executeTakeFirstOrThrow();
  if (x.state === "held" && x.rail_ref === ref) return; // the same payment's other event
  if (x.state !== "pending" || (h.state !== "held" && h.state !== "frozen")) return unmatched(t, w, ref, seen.hold_id, `a payment for extra ${extraId}, which is ${x.state} on a hold that is ${h.state}`, { amount: minorOf(paid), currency: cur, cause: x.state === "held" ? "That payment on top was paid in already" : "That payment on top was no longer asked for" });
  if (minorOf(paid) === null || (cur && cur !== x.currency.toUpperCase())) {
    return beingChecked(t, ref, seen.hold_id, minorOf(paid), cur, x.currency, () => fault({ route: "webhook:stripe", message: `payment ${ref} for extra ${extraId} is ${String(paid)} ${cur ?? "?"}, the extra is ${x.amount} ${x.currency}; left pending for an operator`, requestId: w.event_id }));
  }
  if (minorOf(paid) !== BigInt(x.amount))
    return unmatched(t, w, ref, seen.hold_id, `payment for extra ${extraId} is ${String(paid)} ${cur ?? "?"}, the extra is ${x.amount} ${x.currency}; the extra is left pending`, { amount: minorOf(paid), currency: x.currency, cause: "It was paid on a payment page made for another amount on top" });
  await extraHeld(t, extraId, ref, emit);
}

/** An extra released to the worker or given back to the payer, on the card rail (acts/extras.ts extrasFollow). Asked of Stripe by a key of
 *  the extra's own, so a retry days later never sends twice. No Stripe account yet: it waits, and the hourly pass asks again. */
registerJob("money.settleExtra", async (payload) => {
  const x = await db().selectFrom("hold_extras").innerJoin("holds", "holds.id", "hold_extras.hold_id").innerJoin("jobs", "jobs.id", "hold_extras.job_id")
    .selectAll("hold_extras").select(["holds.payee_company_id", "jobs.holder_company_id", "jobs.code"]).where("hold_extras.id", "=", String(payload.extraId)).executeTakeFirst();
  if (!x || x.settle_ref || x.rail !== "stripe" || (x.state !== "released" && x.state !== "refunded") || !x.rail_ref) return;
  const port = rail("stripe");
  if (x.state === "refunded") {
    const r = await port.refundOfPayment!({ paymentRef: x.rail_ref, amount: null, key: `extra-refund:${x.id}`, currency: x.currency });
    if (r.status === "done") await tx((t) => extraSettled(t, x.id, r.ref));
    else await recordFault({ route: "job:money.settleExtra", message: `extra ${x.id} on ${x.code} could not be given back automatically (${"says" in r ? r.says : r.status}); return it by hand` });
    return;
  }
  const payee = x.payee_company_id ?? x.holder_company_id;
  const dest = payee ? await payeeStripe(payee) : null;
  const destRef = openSecret(dest?.rail_ref);
  if (!payee || !dest || !destRef) return;
  const r = await port.transferFromPayment!({ paymentRef: x.rail_ref, amount: BigInt(x.price_minor), key: `extra:${x.id}`, currency: x.currency, destination: destRef });
  if (r.status !== "done") { await recordFault({ route: "job:money.settleExtra", message: `extra ${x.id} on ${x.code} could not be sent to the worker (${"says" in r ? r.says : r.status}); send it by hand` }); return; }
  await tx(async (t) => {
    const fresh = await t.selectFrom("hold_extras").select("settle_ref").where("id", "=", x.id).forUpdate().executeTakeFirst();
    if (fresh?.settle_ref) return;
    // Stripe paid the worker's own account: the share the release credited to their balance is a payout already made
    const id = uuidv7();
    await sql`select pg_advisory_xact_lock(hashtext(${payee}))`.execute(t);
    await t.insertInto("payouts").values({ id, company_id: payee, hold_id: null, amount: BigInt(x.price_minor), currency: x.currency, rail: "stripe", destination_id: dest.id, state: "settled", rail_ref: r.ref }).execute();
    await book(t, `payout:${id}`, x.currency, [
      { account: ACCOUNT.company(payee), companyId: payee, amount: -BigInt(x.price_minor), kind: "payout" },
      { account: ACCOUNT.external("stripe"), amount: BigInt(x.price_minor), kind: "payout" },
    ], { holdId: x.hold_id, jobId: x.job_id });
    await extraSettled(t, x.id, r.ref);
  });
});

/** The difference of a lower agreed price, given back to the card part by part (acts/extras.ts priceAgreed): each under its own key. */
registerJob("money.returnCut", async (payload) => {
  const changeId = String(payload.changeId);
  const pieces = (payload.pieces ?? []) as { id: string; ref: string | null; amount: string; extra: boolean }[];
  const cur = await db().selectFrom("job_changes").innerJoin("jobs", "jobs.id", "job_changes.job_id").select(["jobs.currency", "jobs.code"]).where("job_changes.id", "=", changeId).executeTakeFirst();
  if (!cur) return;
  for (const p of pieces) {
    if (!p.ref) { await recordFault({ route: "job:money.returnCut", message: `${cur.code}: ${p.amount} of a lower price has no card payment to go back to; return it by hand` }); continue; }
    const r = await rail("stripe").refundOfPayment!({ paymentRef: p.ref, amount: BigInt(p.amount), key: `cut:${changeId}:${p.id}`, currency: cur.currency });
    if (r.status !== "done") { await recordFault({ route: "job:money.returnCut", message: `${cur.code}: ${p.amount} of a lower price could not go back to the card (${"says" in r ? r.says : r.status}); return it by hand` }); continue; }
    if (p.extra) await tx(async (t) => { await t.updateTable("hold_extras").set({ settle_ref: r.ref, settled_at: new Date() }).where("id", "=", p.id).where("state", "=", "refunded").where("settle_ref", "is", null).execute(); });
  }
});

/** Stored webhooks never applied (processing and the queue both failed, and Stripe stopped retrying) are queued again; one whose queue row
 *  failed outright is raised once for an operator instead of being retried for ever (24 L-9). */
export async function sweepWebhooks() {
  const loose = await db().selectFrom("rail_webhooks").select(["id", "event_id", "kind"]).where("processed_at", "is", null).where("received_at", "<", new Date(Date.now() - 5 * 60_000)).orderBy("received_at").limit(200).execute();
  for (const w of loose) {
    const rows = await db().selectFrom("jobs_queue").select(["done_at", "failed_at"]).where("kind", "=", "rails.process").where(sql<boolean>`payload->>'webhookId' = ${w.id}`).execute();
    if (rows.some((r) => !r.done_at && !r.failed_at)) continue;
    if (rows.some((r) => r.failed_at)) {
      const told = await db().selectFrom("faults").select("id").where("route", "=", "job:rails.reconcile").where("message", "like", `%${w.event_id}%`).executeTakeFirst();
      if (!told) await recordFault({ route: "job:rails.reconcile", message: `webhook ${w.event_id} (${w.kind}) still fails after its retries; an operator must look` });
      continue;
    }
    await enqueue("rails.process", { webhookId: w.id });
  }
}

registerJob("rails.reconcile", async () => {
  await sweepWebhooks();
  await sweepStripeAccounts();
  // an extra released or given back on the card and not yet sent (a worker with no Stripe account yet, Stripe down): asked again hourly
  for (const x of await db().selectFrom("hold_extras").select("id").where("rail", "=", "stripe").where("state", "in", ["released", "refunded"]).where("settle_ref", "is", null).where("amount", ">", "0").limit(200).execute()) {
    const open = await db().selectFrom("jobs_queue").select("id").where("kind", "=", "money.settleExtra").where(sql<boolean>`payload->>'extraId' = ${x.id}`).where("done_at", "is", null).where("failed_at", "is", null).executeTakeFirst();
    if (!open) await enqueue("money.settleExtra", { extraId: x.id });
  }
  // released holds without a reference older than an hour are the gap review 13 A5 names; they are listed for the operator, never guessed
  // the manual and USDC rails always wait on a person: those holds sit in /ops/money (Releases to confirm, Refunds to send), so asking
  // them again or raising a fault each hour only buried the real faults (Rohit's screenshot, 2026-10-17: the same two holds every hour)
  const stuck = await db().selectFrom("holds").select(["id", "rail", "state", "payee_company_id"]).where("state", "in", ["released", "split", "refunded"]).where("rail_release_ref", "is", null)
    .where("rail", "not in", ["manual", "usdc"]).where("released_at", "<", new Date(Date.now() - 3600_000)).execute();
  if (stuck.length) log.warn({ n: stuck.length, rails: [...new Set(stuck.map((s) => s.rail))] }, "holds awaiting the rail's confirmation");
  // and the rail is asked again: a queue row per stuck hold unless one is still waiting (a rail that can act retries; the manual rail says "operator" again, which costs nothing)
  for (const h of stuck) {
    // a release waiting for the payee's own Stripe account is not a rail that failed: it goes when the account is ready (stripeReady)
    if (h.rail === "stripe" && h.state !== "refunded" && payeeAccounts() && await db().selectFrom("events").select("id").where("name", "=", "hold.needs_account").where("subject_id", "=", h.id).executeTakeFirst()
      && !(h.payee_company_id && await payeeStripe(h.payee_company_id))) continue;
    const kind = h.state === "refunded" ? "money.refund" : "money.release";
    const rows = await db().selectFrom("jobs_queue").select(["id", "done_at", "failed_at"]).where("kind", "=", kind).where(sql<boolean>`payload->>'holdId' = ${h.id}`).execute();
    if (rows.some((r) => !r.done_at && !r.failed_at)) continue;
    if (rows.length >= 24) {
      // a day of asking is enough. Asking stops here, so the count stays at 24: the fault is raised once per hold, not every pass
      const told = await db().selectFrom("faults").select("id").where("route", "=", "job:rails.reconcile").where("message", "like", `%${h.id}%`).executeTakeFirst();
      if (!told) await recordFault({ route: "job:rails.reconcile", message: `hold ${h.id} (${h.rail}): the rail has not confirmed the ${kind === "money.refund" ? "refund" : "release"} after a day of asking; an operator must look` });
      continue;
    }
    await enqueue(kind, { holdId: h.id });
  }
});

/** Once a day: each invoice to Pantara that has just gone past its date tells its company, once, that its work acts are paused until it
 *  is paid (Take-Rate §5.5; 0114 paused_told_at). Recording it paid says the account is open again (acts/owed.ts recordOwedPaid). */
registerJob("money.owedPaused", async () => {
  const late = await db().selectFrom("invoices as i").innerJoin("jobs as j", "j.id", "i.job_id").select(["i.id", "i.number", "i.amount", "i.currency", "i.to_company_id", "j.code"])
    .where("i.state", "=", "issued").where("i.hold_id", "is", null).where("i.due_at", "<", new Date()).where("i.paused_told_at", "is", null).limit(200).execute();
  for (const inv of late) await tx(async (t) => {
    const fresh = await t.updateTable("invoices").set({ paused_told_at: new Date() }).where("id", "=", inv.id).where("paused_told_at", "is", null).returning("id").executeTakeFirst();
    if (!fresh) return;
    await notifyCompany(t, inv.to_company_id, { category: "money", kind: "invoice.paused", title: `${inv.number} is overdue: posting and taking work are paused`,
      body: `Pay ${fmt(BigInt(inv.amount), inv.currency)} (Pantara's fee on ${inv.code}). Delivering, being paid and paying in still work; the rest opens again once it is recorded paid.`, href: "/money#owed" });
  });
});

