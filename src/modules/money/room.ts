// "If you can balance it and take on another brick" (client call 2026-11-26, 37:14 to 37:22: "you need to understand what you're getting
// paid, when you're getting paid, when it lands"): per currency, what a company has in hand, what is coming in and when, what it still has
// to pay in, and the room that leaves for another job. A read only: nothing is lent and nothing moves.
import { sql } from "kysely";
import { db } from "@/core/db/client";
import { moneyFigures } from "./queries";
import { owedOf } from "./owed";

export type Landing = { code: string; title: string; amount: bigint; currency: string; /** what it waits on before it lands */ waits: "being sent" | "your client's confirmation" | "your delivery"; due: Date | null };
export type Room = { currency: string; inHand: bigint; comingIn: bigint; toPayIn: bigint; /** in hand + coming in − to pay in */ room: bigint; /** in hand − to pay in: what covers a job today */ now: bigint };

/** The room per currency, and the money coming in, the soonest to land first. */
export async function roomFor(companyId: string): Promise<{ rooms: Room[]; landing: Landing[] }> {
  const [fig, balances, payouts, landing, invoices] = await Promise.all([
    moneyFigures(companyId),
    db().selectFrom("ledger_entries").select(["currency", sql<string>`sum(amount)::text`.as("bal")]).where("company_id", "=", companyId).groupBy("currency").execute(),
    db().selectFrom("payouts").select(["currency", sql<string>`sum(amount)::text`.as("bal")]).where("company_id", "=", companyId).where("state", "in", ["requested", "sent"]).groupBy("currency").execute(),
    // money held for this company, and money on its way to it: the job, what it waits on, and the job's due date
    db().selectFrom("holds as h").innerJoin("jobs as j", "j.id", "h.job_id")
      .select(["j.code", "j.title", "h.currency", "j.state as job_state", "h.state", "j.deadline", sql<string>`coalesce(h.payee_minor, h.amount - coalesce(h.fee_held_minor, 0))::text`.as("net"), sql<boolean>`(h.state in ('released', 'split') and h.rail_release_ref is null)`.as("sending")])
      .where("h.payer_company_id", "<>", companyId).where((eb) => eb.or([eb("h.payee_company_id", "=", companyId), eb("j.holder_company_id", "=", companyId)]))
      .where((eb) => eb.or([eb("h.state", "in", ["held", "frozen"]), eb.and([eb("h.state", "in", ["released", "split"]), eb("h.rail_release_ref", "is", null)])]))
      .orderBy(sql`case when h.state in ('released', 'split') then 0 when j.state in ('delivered', 'confirmed') then 1 else 2 end`).orderBy("j.deadline", (o) => o.asc().nullsLast()).limit(20).execute(),
    owedOf(companyId), // fees and plan invoices owed to Pantara: money that must go out, as Money's "you owe" counts it (screen walk 2026-11-29)
  ]);
  const owedTo: Record<string, bigint> = {};
  for (const i of invoices) owedTo[i.currency] = (owedTo[i.currency] ?? 0n) + i.amount;
  const currencies = new Set([...balances.map((b) => b.currency), ...Object.keys(fig.sum.heldForYou), ...Object.keys(fig.sum.toFund), ...Object.keys(owedTo)]);
  const rooms: Room[] = [...currencies].sort().map((c) => {
    const bal = BigInt(balances.find((b) => b.currency === c)?.bal ?? "0") - BigInt(payouts.find((p) => p.currency === c)?.bal ?? "0") - (fig.sum.unconfirmedToYou[c] ?? 0n);
    const inHand = bal > 0n ? bal : 0n;
    const comingIn = fig.sum.heldForYou[c] ?? 0n;
    const toPayIn = (fig.sum.toFund[c] ?? 0n) + (owedTo[c] ?? 0n);
    return { currency: c, inHand, comingIn, toPayIn, room: inHand + comingIn - toPayIn, now: inHand - toPayIn };
  }).filter((r) => r.inHand || r.comingIn || r.toPayIn);
  return {
    rooms,
    landing: landing.map((l) => ({ code: l.code, title: l.title, amount: BigInt(l.net), currency: l.currency, due: l.deadline,
      waits: l.sending ? "being sent" as const : ["delivered", "confirmed"].includes(l.job_state) ? "your client's confirmation" as const : "your delivery" as const })),
  };
}

/** Whether a new job at this price fits: today, once what is coming in lands, or not even then. */
export function fits(rooms: Room[], price: bigint, currency: string): "now" | "after" | "no" {
  const r = rooms.find((x) => x.currency === currency);
  if (!r) return "no";
  return r.now >= price ? "now" : r.room >= price ? "after" : "no";
}
