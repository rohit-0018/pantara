import { sql } from "kysely";
import { db } from "@/core/db/client";
import { openSecret } from "@/core/secret";

const holdRow = () => db().selectFrom("holds as h").innerJoin("jobs as j", "j.id", "h.job_id").innerJoin("companies as payer", "payer.id", "h.payer_company_id").leftJoin("companies as payee", "payee.id", "h.payee_company_id")
  .select(["h.id", "h.job_id", "h.state", "h.amount", "h.currency", "h.fee_minor", "h.payee_minor", "h.rail", "h.rail_ref", "h.rail_release_ref", "h.held_at", "h.released_at", "h.created_at", "h.decision_reason", "h.payer_company_id", "h.payee_company_id",
    "j.code", "j.title", "j.state as job_state", "j.deadline", "payer.name as payer_name", "payer.handle as payer_handle", "payee.name as payee_name", "payee.handle as payee_handle", "h.fee_bps",
    // whose tick is in: a delivered job waits on the missing one, not on the payer by default
    sql<string[] | null>`(select array_agg(c.by_company_id::text) from confirmations c where c.job_id = j.id)`.as("ticked_by")]);

export type HoldRow = Awaited<ReturnType<typeof holdsOf>>[number];
export async function holdsOf(companyId: string) {
  const rows = await holdRow().where((eb) => eb.or([eb("h.payer_company_id", "=", companyId), eb("h.payee_company_id", "=", companyId)])).orderBy("h.created_at", "desc").limit(500).execute();
  return rows.map((r) => ({ ...r, amount: BigInt(r.amount), feeMinor: r.fee_minor === null ? null : BigInt(r.fee_minor), payeeMinor: r.payee_minor === null ? null : BigInt(r.payee_minor), /* what left the payer for good: a split returns the remainder */ paidMinor: r.state === "split" ? BigInt(r.payee_minor ?? 0) + BigInt(r.fee_minor ?? 0) : BigInt(r.amount), iAmPayer: r.payer_company_id === companyId, refundPending: r.state === "refunded" && !r.rail_release_ref, releasePending: (r.state === "released" || r.state === "split") && !r.rail_release_ref }));
}

export async function holdForJob(jobId: string) {
  const r = await holdRow().where("h.job_id", "=", jobId).executeTakeFirst();
  return r ? { ...r, amount: BigInt(r.amount), releasePending: (r.state === "released" || r.state === "split") && !r.rail_release_ref } : null;
}

/** Four positions, each opening the jobs behind it (SCOPE Figure 7; design/08 §Money dashboard). */
export async function dashboard(companyId: string) {
  const holds = await holdsOf(companyId);
  const sum = (rows: HoldRow[], pick: (r: HoldRow) => bigint) => {
    const by: Record<string, bigint> = {};
    for (const r of rows) by[r.currency] = (by[r.currency] ?? 0n) + pick(r);
    return by;
  };
  const owed = holds.filter((r) => !r.iAmPayer && ((r.state === "held" || r.state === "frozen") && ["delivered", "confirmed", "disputed"].includes(r.job_state) || r.releasePending));
  const owing = holds.filter((r) => r.iAmPayer && (r.state === "pending" || (r.state === "held" && r.job_state === "delivered")));
  const held = holds.filter((r) => r.state === "held" || r.state === "frozen");
  const settled = holds.filter((r) => (r.state === "released" || r.state === "split") && !!r.rail_release_ref);
  const balances = await db().selectFrom("ledger_entries").select(["currency", sql<string>`sum(amount)::text`.as("bal")]).where("company_id", "=", companyId).groupBy("currency").execute();
  const pendingPayouts = await db().selectFrom("payouts").select(["currency", sql<string>`sum(amount)::text`.as("bal")]).where("company_id", "=", companyId).where("state", "in", ["requested", "sent"]).groupBy("currency").execute();
  const available: Record<string, bigint> = {};
  for (const b of balances) available[b.currency] = BigInt(b.bal);
  for (const p of pendingPayouts) available[p.currency] = (available[p.currency] ?? 0n) - BigInt(p.bal);
  // a release the operator has not confirmed yet is in the balance's ledger but not payable: the same rule as money.requestPayout
  for (const h of holds) if (!h.iAmPayer && h.releasePending && h.payeeMinor) available[h.currency] = (available[h.currency] ?? 0n) - h.payeeMinor;
  // by direction, so that no figure adds money going out to money coming in (clarity review, 2026-10-15)
  const toFund = holds.filter((r) => r.iAmPayer && r.state === "pending");
  const paidIn = holds.filter((r) => r.iAmPayer && (r.state === "held" || r.state === "frozen" || r.releasePending));
  const heldForYou = holds.filter((r) => !r.iAmPayer && (r.state === "held" || r.state === "frozen" || r.releasePending));
  const received = settled.filter((r) => !r.iAmPayer);
  const paidOut = settled.filter((r) => r.iAmPayer);
  const refunds = holds.filter((r) => r.state === "refunded");
  // released by both ticks, not yet confirmed by the operator: no longer held, so the lists show it as released, "being confirmed" (paidIn/heldForYou keep it)
  const beingSent = holds.filter((r) => r.releasePending);
  const paidInHeld = paidIn.filter((r) => !r.releasePending);
  const heldForYouNow = heldForYou.filter((r) => !r.releasePending);
  const payoutsRequested: Record<string, bigint> = {};
  for (const p of pendingPayouts) payoutsRequested[p.currency] = BigInt(p.bal);
  const [invoices, payouts, destinations] = await Promise.all([invoicesOf(companyId), payoutsOf(companyId), destinationsOf(companyId)]);
  return {
    owed, owing, held, settled, holds,
    toFund, paidIn, heldForYou, received, paidOut, refunds, payoutsRequested, beingSent, paidInHeld, heldForYouNow,
    direction: { toFund: sum(toFund, (r) => r.amount), paidIn: sum(paidIn, (r) => r.amount), heldForYou: sum(heldForYou, (r) => r.payeeMinor ?? r.amount), received: sum(received, (r) => r.payeeMinor ?? 0n), paidOut: sum(paidOut, (r) => r.paidMinor),
      paidInHeld: sum(paidInHeld, (r) => r.amount), heldForYouNow: sum(heldForYouNow, (r) => r.amount),
      sendingToYou: sum(beingSent.filter((r) => !r.iAmPayer), (r) => r.payeeMinor ?? r.amount), sendingFromYou: sum(beingSent.filter((r) => r.iAmPayer), (r) => r.paidMinor) }, // a split sends only the share; the rest is the payer's again
    totals: { owed: sum(owed, (r) => r.iAmPayer ? 0n : (r.payeeMinor ?? r.amount)), owing: sum(owing, (r) => r.amount), held: sum(held, (r) => r.amount), settled: sum(settled, (r) => r.iAmPayer ? r.paidMinor : (r.payeeMinor ?? 0n)) },
    available, invoices, payouts, destinations,
  };
}

export async function invoicesOf(companyId: string) {
  const rows = await db().selectFrom("invoices as i").innerJoin("jobs as j", "j.id", "i.job_id").leftJoin("companies as f", "f.id", "i.from_company_id").innerJoin("companies as t", "t.id", "i.to_company_id")
    .select(["i.id", "i.number", "i.kind", "i.amount", "i.fee_minor", "i.currency", "i.state", "i.issued_at", "i.paid_at", "j.code", "j.title", "f.name as from_name", "t.name as to_name", "i.from_company_id", "i.to_company_id"])
    .where((eb) => eb.or([eb("i.from_company_id", "=", companyId), eb("i.to_company_id", "=", companyId)])).orderBy("i.created_at", "desc").limit(200).execute();
  return rows.map((r) => ({ ...r, amount: BigInt(r.amount) }));
}

export async function invoiceByNumber(number: string, companyId: string | null, operator = false) {
  const r = await db().selectFrom("invoices as i").innerJoin("jobs as j", "j.id", "i.job_id").leftJoin("companies as f", "f.id", "i.from_company_id").innerJoin("companies as t", "t.id", "i.to_company_id")
    .select(["i.id", "i.number", "i.kind", "i.amount", "i.fee_minor", "i.vat_minor", "i.currency", "i.state", "i.issued_at", "i.paid_at", "i.from_company_id", "i.to_company_id", "j.code", "j.title", "j.confirmed_at", "f.name as from_name", "f.handle as from_handle", "f.location as from_location", "f.vat_number as from_vat", "t.name as to_name", "t.handle as to_handle", "t.location as to_location", "t.vat_number as to_vat"])
    .where("i.number", "=", number.toUpperCase()).executeTakeFirst();
  if (!r) return null;
  if (!operator && (!companyId || (r.from_company_id !== companyId && r.to_company_id !== companyId))) return null; // a fee invoice has no from-company: a viewer without a company matches nothing
  return { ...r, amount: BigInt(r.amount), vat_minor: BigInt(r.vat_minor) };
}

export async function payoutsOf(companyId: string) {
  const rows = await db().selectFrom("payouts as p").innerJoin("payout_destinations as d", "d.id", "p.destination_id").select(["p.id", "p.amount", "p.currency", "p.state", "p.rail_ref", "p.error", "p.created_at", "d.label", "d.masked"]).where("p.company_id", "=", companyId).orderBy("p.created_at", "desc").limit(100).execute();
  return rows.map((r) => ({ ...r, amount: BigInt(r.amount) }));
}

export async function destinationsOf(companyId: string) {
  return db().selectFrom("payout_destinations").select(["id", "rail", "label", "masked", "currency", "verified_at", "created_at"]).where("company_id", "=", companyId).where("removed_at", "is", null).orderBy("created_at").execute();
}

/** The operator's money queue: receipts to confirm, releases and refunds to record, disputes to decide, payouts to send. */
export async function opsMoney() {
  const holds = (await holdRow().where((eb) => eb.or([
    eb.and([eb("h.state", "=", "pending"), eb("h.rail_ref", "is not", null), eb("h.rail", "in", ["manual", "usdc"])]), // a transfer somebody says they made, on any rail an operator confirms
    eb.and([eb("h.state", "in", ["released", "split", "refunded"]), eb("h.rail_release_ref", "is", null)]),
    eb("h.state", "=", "frozen"),
  ])).orderBy("h.updated_at", "asc").execute()).map((r) => ({ ...r, amount: BigInt(r.amount), payeeMinor: r.payee_minor === null ? null : BigInt(r.payee_minor) }));
  const payouts = (await db().selectFrom("payouts as p").innerJoin("payout_destinations as d", "d.id", "p.destination_id").innerJoin("companies as c", "c.id", "p.company_id")
    .select(["p.id", "p.amount", "p.currency", "p.state", "p.rail", "p.created_at", "d.label", "d.rail_ref as destination", "c.name as company_name"]).where("p.state", "in", ["requested", "sent"]).orderBy("p.created_at").execute()).map((r) => ({ ...r, amount: BigInt(r.amount), destination: openSecret(r.destination) ?? "" }));
  const webhooks = await db().selectFrom("rail_webhooks").select(["id", "rail", "event_id", "kind", "received_at", "processed_at", "error"]).orderBy("received_at", "desc").limit(30).execute();
  // money held on a job delivered more than seven days ago with no second tick: nobody can release it but the parties, so the operator sees it and can ask (design/08 §Disagreement)
  const waiting = (await holdRow().select("j.delivered_at").where("h.state", "=", "held").where("j.state", "=", "delivered").where("j.delivered_at", "<", new Date(Date.now() - 7 * 86400_000)).orderBy("j.delivered_at", "asc").limit(100).execute())
    .map((r) => ({ ...r, amount: BigInt(r.amount), payeeMinor: r.payee_minor === null ? null : BigInt(r.payee_minor) }));
  // delivered, never funded: the payer owes a hold that nothing will release; the operator asks or decides
  const unfunded = (await holdRow().select("j.delivered_at").where("h.state", "=", "pending").where("h.rail_ref", "is", null).where("j.state", "in", ["delivered", "confirmed"]).orderBy("j.delivered_at", "asc").limit(100).execute())
    .map((r) => ({ ...r, amount: BigInt(r.amount), payeeMinor: r.payee_minor === null ? null : BigInt(r.payee_minor) }));
  return {
    waiting, unfunded,
    receipts: holds.filter((h) => h.state === "pending"),
    releases: holds.filter((h) => h.state === "released" || h.state === "split"),
    refunds: holds.filter((h) => h.state === "refunded"),
    disputes: holds.filter((h) => h.state === "frozen"),
    payouts, webhooks,
  };
}

/** The work invoice a settled job produced, for the job page to name. */
export async function invoiceForJob(jobId: string) {
  return db().selectFrom("invoices").select(["number", "amount", "currency"]).where("job_id", "=", jobId).where("kind", "=", "work").executeTakeFirst();
}
