// Background: call the rail after the intent committed (money.release, money.refund), process stored webhooks, reconcile hourly.
import { openSecret } from "@/core/secret";
import { sql } from "kysely";
import { registerJob, enqueue } from "@/core/jobs";
import { db, tx } from "@/core/db/client";
import { rail } from "@/core/ports/rail";
import { log } from "@/core/log";
import { railHold, markHeld } from "./acts/fund";
import { finaliseRelease, finaliseRefund } from "./acts/settle";
import { emitEvent } from "@/core/events";
import { recordFault } from "@/core/faults";
import "./events";

const fmtMinor = (n: bigint) => (Number(n) / 100).toFixed(2);

registerJob("money.release", async (payload) => {
  const holdId = String(payload.holdId);
  const h = await db().selectFrom("holds").innerJoin("jobs", "jobs.id", "holds.job_id").selectAll("holds").select("jobs.code").where("holds.id", "=", holdId).executeTakeFirst();
  if (!h || h.rail_release_ref || (h.state !== "released" && h.state !== "split")) return;
  const dest = h.payee_company_id ? await db().selectFrom("payout_destinations").select("rail_ref").where("company_id", "=", h.payee_company_id).where("rail", "=", h.rail).where("currency", "=", h.currency).where("removed_at", "is", null).orderBy("created_at", "desc").executeTakeFirst() : null;
  const r = await rail(h.rail).release(railHold(h, h.code), { payeeMinor: BigInt(h.payee_minor ?? 0), feeMinor: BigInt(h.fee_minor ?? 0), payeeDestinationRef: openSecret(dest?.rail_ref) });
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
      const plan = await t.selectFrom("subscriptions").select("id").where("id", "=", holdId).executeTakeFirst();
      if (plan) {
        // a plan is paid through the same checkout as a hold; its id rides in hold_id. Premium listens and switches the plan on.
        await emitEvent(t, null, { name: "plan.payment_received", subjectType: "subscription", subjectId: plan.id, data: { subscriptionId: plan.id, ref } });
      } else {
        // the payment must match the hold as it stands now: a session made for an earlier, smaller amount proves nothing for a bigger one
        const h = await t.selectFrom("holds").select(["amount", "currency"]).where("id", "=", holdId).executeTakeFirst();
        const paid = obj.amount_total ?? obj.amount_received ?? obj.amount;
        const cur = typeof obj.currency === "string" ? obj.currency.toUpperCase() : null;
        if (!h) throw new Error(`webhook names hold ${holdId}, which does not exist`);
        if (paid === undefined || paid === null || BigInt(String(paid)) !== BigInt(h.amount) || (cur && cur !== h.currency.toUpperCase())) {
          await fault({ route: "webhook:stripe", message: `payment for hold ${holdId} is ${String(paid)} ${cur ?? "?"}, the hold is ${h.amount} ${h.currency}; left pending for an operator`, requestId: w.event_id });
        } else await markHeld(t, holdId, ref, emit);
      }
    } else if (w.kind === "charge.refunded") {
      if (holdId) await finaliseRefund(t, holdId, String(obj.id ?? w.event_id)).catch((e: unknown) => fault({ route: "webhook:stripe", message: `refund on hold ${holdId} could not be finalised: ${e instanceof Error ? e.message : String(e)}` })); // a refund made from the dashboard is not silently dropped
    } else if (w.kind === "charge.dispute.created") {
      // a chargeback after release: the bank pulls the money back out, and the payee owes it (review 13 C7)
      const h = holdId ? await t.selectFrom("holds").selectAll().where("id", "=", holdId).executeTakeFirst() : null;
      if (h?.payee_company_id && (h.state === "released" || h.state === "split") && h.rail_release_ref) {
        const { book, ACCOUNT } = await import("./acts/ledger");
        const payee = BigInt(h.payee_minor ?? 0); const fee = BigInt(h.fee_minor ?? 0);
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
    await db().updateTable("rail_webhooks").set({ error: String(e).slice(0, 500) }).where("id", "=", w.id).execute();
    throw e;
  }); } finally {
    for (const f of faults) await recordFault({ ...f, stack: null, personId: null });
  }
}

registerJob("rails.process", async (payload) => { await processWebhook(String(payload.webhookId)); });

registerJob("rails.reconcile", async () => {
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
