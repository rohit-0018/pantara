// Background: call the rail after the intent committed (money.release, money.refund), process stored webhooks, reconcile hourly.
import { openSecret } from "@/core/secret";
import { sql } from "kysely";
import { registerJob, enqueue } from "@/core/jobs";
import { db, tx, afterCommit, type Tx } from "@/core/db/client";
import { rail } from "@/core/ports/rail";
import { log } from "@/core/log";
import { railHold, markHeld, lockJobOfHold } from "./acts/fund";
import { finaliseRelease, finaliseRefund } from "./acts/settle";
import { emitEvent } from "@/core/events";
import { recordFault } from "@/core/faults";
import { isRefused } from "@/core/errors";
import "./events";
import { toDecimalString } from "@/core/money";

const fmtMinor = (n: bigint) => toDecimalString(n);

registerJob("money.release", async (payload) => {
  const holdId = String(payload.holdId);
  const h = await db().selectFrom("holds").innerJoin("jobs", "jobs.id", "holds.job_id").selectAll("holds").select("jobs.code").where("holds.id", "=", holdId).executeTakeFirst();
  if (!h || h.rail_release_ref || (h.state !== "released" && h.state !== "split")) return;
  const dest = h.payee_company_id ? await db().selectFrom("payout_destinations").select("rail_ref").where("company_id", "=", h.payee_company_id).where("rail", "=", h.rail).where("currency", "=", h.currency).where("removed_at", "is", null).orderBy("created_at", "desc").executeTakeFirst() : null;
  const destRef = openSecret(dest?.rail_ref);
  if (dest?.rail_ref && !destRef) { // ciphertext that will not open is never sent to the rail as an account (26 Q-18)
    await recordFault({ route: "job:money.release", message: `hold ${h.id}: the payee's payout destination cannot be decrypted (APP_KEY changed?); release left for an operator` });
    return;
  }
  const r = await rail(h.rail).release(railHold(h, h.code), { payeeMinor: BigInt(h.payee_minor ?? 0), feeMinor: BigInt(h.fee_minor ?? 0), payeeDestinationRef: destRef });
  if (r.status === "done") await tx((t) => finaliseRelease(t, h.id, r.ref, null));
  else log.info({ hold: h.id, rail: h.rail, says: "says" in r ? r.says : "" }, "release waits for an operator");
});

registerJob("money.refund", async (payload) => {
  const holdId = String(payload.holdId);
  const h = await db().selectFrom("holds").innerJoin("jobs", "jobs.id", "holds.job_id").selectAll("holds").select("jobs.code").where("holds.id", "=", holdId).executeTakeFirst();
  if (!h || h.rail_release_ref || h.state !== "refunded") return;
  const r = await rail(h.rail).refund(railHold(h, h.code));
  if (r.status === "done") await tx((t) => finaliseRefund(t, h.id, r.ref));
  else log.info({ hold: h.id, rail: h.rail }, "refund waits for an operator");
});

/** Money that arrived for nothing (a second checkout paid for a hold already funded, a payment after a cancel): recorded as an event,
 *  refunded by a job, and raised as a fault after commit. Never kept quietly (24 L-3, L-19). */
async function unmatched(t: Tx, w: { id: string; event_id: string }, ref: string, holdId: string | null, why: string) {
  const refundable = ref.startsWith("pi_");
  await emitEvent(t, null, { name: "payment.unmatched", subjectType: holdId ? "hold" : "webhook", subjectId: holdId ?? w.id, data: { ref, why, eventId: w.event_id, refund: refundable } });
  if (refundable) await enqueue("money.refundPayment", { ref, why, holdId, webhookId: w.id }, { tx: t });
  afterCommit(t, async () => { await recordFault({ route: "webhook:stripe", message: `${why}: payment ${ref} ${refundable ? "is being refunded automatically" : "has no payment intent; refund it by hand"}`, requestId: w.event_id }); });
}

/** A stored webhook row becomes a hold transition; idempotent by (rail, event_id) and by the hold's state (review 13 A4). */
export async function processWebhook(webhookId: string) {
  const w = await db().selectFrom("rail_webhooks").selectAll().where("id", "=", webhookId).executeTakeFirst();
  if (!w || w.processed_at) return;
  const p = w.payload as { type?: string; data?: { object?: Record<string, unknown> } };
  const obj = p.data?.object ?? {};
  const holdId = String((obj.metadata as { hold_id?: string } | undefined)?.hold_id ?? "");
  // faults are collected inside the transaction and written once it ends, committed or not: recordFault writes through db(), and
  // calling it while this transaction held its connection waited on itself when the pool had one (24 L-2). A fault never rolls back.
  const faults: { route: string; message: string; requestId?: string | null }[] = [];
  const fault = async (f: (typeof faults)[number]) => { faults.push(f); };
  try { await tx(async (t) => {
    const emit = (ev: { name: string; subjectType: string; subjectId: string; data?: Record<string, unknown> }) => emitEvent(t, null, ev);
    if (w.kind === "checkout.session.completed" || w.kind === "payment_intent.succeeded") {
      if (!holdId) throw new Error("webhook carries no hold_id");
      const ref = String(obj.payment_intent ?? obj.id ?? w.event_id);
      const plan = await t.selectFrom("subscriptions").select(["id", "state"]).where("id", "=", holdId).executeTakeFirst();
      if (plan?.state === "cancelled") {
        // paid after it was cancelled: no plan to switch on, so the money goes back (24 L-19); retrying would only fail the same way
        await unmatched(t, w, ref, null, `plan payment for subscription ${plan.id}, which is cancelled`);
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
          afterCommit(t, async () => { await recordFault({ route: "webhook:stripe", message: `webhook names hold ${holdId}, which does not exist; payment ${ref} left for an operator`, requestId: w.event_id }); });
        } else if (h.state !== "pending") {
          // the same payment's other event (session completed, intent succeeded) carries the same intent; any other is a second payment (24 L-3)
          if (h.rail_ref !== ref) await unmatched(t, w, ref, holdId, `a second payment for hold ${holdId}, which is ${h.state} under ${h.rail_ref ?? "no reference"}`);
        } else if (paid === undefined || paid === null || BigInt(String(paid)) !== BigInt(h.amount) || (cur && cur !== h.currency.toUpperCase())) {
          await fault({ route: "webhook:stripe", message: `payment for hold ${holdId} is ${String(paid)} ${cur ?? "?"}, the hold is ${h.amount} ${h.currency}; left pending for an operator`, requestId: w.event_id });
        } else await markHeld(t, holdId, ref, emit);
      }
    } else if (w.kind === "charge.refunded") {
      // a refund of a payment this hold never kept (an unmatched one, refunded above) is not the hold's refund
      const pi = typeof obj.payment_intent === "string" ? obj.payment_intent : null;
      const h = holdId ? await t.selectFrom("holds").select("rail_ref").where("id", "=", holdId).executeTakeFirst() : null;
      if (holdId && !(pi && h?.rail_ref && h.rail_ref !== pi)) await finaliseRefund(t, holdId, String(obj.id ?? w.event_id)).catch((e: unknown) => fault({ route: "webhook:stripe", message: `refund on hold ${holdId} could not be finalised: ${e instanceof Error ? e.message : String(e)}` })); // a refund made from the dashboard is not silently dropped
    } else if (w.kind === "charge.dispute.created") {
      // a chargeback after release: the bank pulls the money back out, and the payee owes it (review 13 C7)
      const h = holdId ? await t.selectFrom("holds").selectAll().where("id", "=", holdId).executeTakeFirst() : null;
      if (h?.payee_company_id && (h.state === "released" || h.state === "split") && h.rail_release_ref) {
        const { book, ACCOUNT } = await import("./acts/ledger");
        const payee = BigInt(h.payee_minor ?? 0); const fee = BigInt(h.fee_minor ?? 0);
        // the lock requestPayout holds: a payout asked for at this moment sees the debit, or waits for it, never passes beside it (24 L-20)
        await sql`select pg_advisory_xact_lock(hashtext(${h.payee_company_id}))`.execute(t);
        await book(t, `chargeback:${w.event_id}`, h.currency, [
          { account: ACCOUNT.external(h.rail), amount: payee + fee, kind: "chargeback" },
          { account: ACCOUNT.company(h.payee_company_id), companyId: h.payee_company_id, amount: -payee, kind: "chargeback" },
          ...(fee > 0n ? [{ account: ACCOUNT.fees, amount: -fee, kind: "chargeback" as const }] : []),
        ], { holdId: h.id, jobId: h.job_id });
        await fault({ route: "webhook:stripe", message: `chargeback on hold ${h.id}: ${fmtMinor(payee + fee)} ${h.currency} pulled back after release` });
      } else if (h) await fault({ route: "webhook:stripe", message: `chargeback on hold ${h.id} while ${h.state}: nothing has left custody, nothing booked` }); // the money is still held; the operator decides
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

registerJob("money.refundPayment", async (payload) => {
  const ref = String(payload.ref);
  const port = rail("stripe");
  const r = port.refundPayment ? await port.refundPayment(ref, String(payload.why ?? "")) : { status: "needs_operator" as const, says: "This rail cannot refund by reference." };
  const holdId = typeof payload.holdId === "string" ? payload.holdId : null;
  if (r.status === "done") {
    await tx(async (t) => { await emitEvent(t, null, { name: "payment.refunded", subjectType: holdId ? "hold" : "webhook", subjectId: holdId ?? String(payload.webhookId), data: { ref, refundRef: r.ref, why: payload.why ?? null } }); });
    log.info({ ref, refund: r.ref }, "unmatched payment refunded");
  } else await recordFault({ route: "job:money.refundPayment", message: `payment ${ref} could not be refunded automatically (${"says" in r ? r.says : r.status}); refund it by hand` });
});

registerJob("rails.process", async (payload) => { await processWebhook(String(payload.webhookId)); });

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
  // released holds without a reference older than an hour are the gap review 13 A5 names; they are listed for the operator, never guessed
  // the manual and USDC rails always wait on a person: those holds sit in /ops/money (Releases to confirm, Refunds to send), so asking
  // them again or raising a fault each hour only buried the real faults (Rohit's screenshot, 2026-10-17: the same two holds every hour)
  const stuck = await db().selectFrom("holds").select(["id", "rail", "state"]).where("state", "in", ["released", "split", "refunded"]).where("rail_release_ref", "is", null)
    .where("rail", "not in", ["manual", "usdc"]).where("released_at", "<", new Date(Date.now() - 3600_000)).execute();
  if (stuck.length) log.warn({ n: stuck.length, rails: [...new Set(stuck.map((s) => s.rail))] }, "holds awaiting the rail's confirmation");
  // and the rail is asked again: a queue row per stuck hold unless one is still waiting (a rail that can act retries; the manual rail says "operator" again, which costs nothing)
  for (const h of stuck) {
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
