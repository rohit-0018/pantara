// Money's four states and what sits beside them (legacy/src/app/money/page.tsx, money/[view]/page.tsx): the jobs behind each figure,
// the jobs paid outside Pantara (no hold, so no figure above counts them), what you are carrying unpaid, what is up front, and what the
// open market pays on signing. Reads only; every amount is a row's own, per currency.
import { sql } from "kysely";
import { db } from "@/core/db/client";
import { moneyFigures, stateRows, stateFigure, MONEY_STATES, type MoneyState, type StateRow } from "./queries";
import { fieldsFor } from "./money-queries";

/** How many tiles a state shows on Money before "and N more behind this figure"; its own view shows up to VIEW_TILES. */
export const ROW_TILES = 6;
export const VIEW_TILES = 60;

const UPFRONT = sql<number>`coalesce((j.payment_terms->>'upfrontPct')::int, (j.payment_terms->>'upfront_pct')::int, 0)`;
/** Whose jobs count as the viewer's: their own company's, posted or held, demo or not (the shared demo-row rule replaces this). */
export const viewerJobs = (companyId: string) => sql<boolean>`(j.company_id = ${companyId} or j.holder_company_id = ${companyId})`;

/** Jobs agreed to be paid outside Pantara (hold "none") that somebody holds: Pantara sees the work, never the payment. */
export async function outsideJobs(companyId: string) {
  const rows = await db().selectFrom("jobs as j").innerJoin("companies as poster", "poster.id", "j.company_id").leftJoin("companies as holder", "holder.id", "j.holder_company_id")
    .select(["j.id as job_id", "j.code", "j.title", "j.state", "j.price", "j.currency", "j.company_id", "poster.name as poster_name", "holder.name as holder_name", UPFRONT.as("upfront_pct")])
    .where(viewerJobs(companyId)).where("j.holder_company_id", "is not", null).where(sql<boolean>`j.payment_terms->>'hold' = 'none'`)
    .where("j.state", "in", ["accepted", "delivered", "confirmed", "disputed"]).orderBy("j.price", "desc").orderBy("j.id").limit(200).execute();
  return rows.map((r) => ({ ...r, price: BigInt(r.price), iAmPoster: r.company_id === companyId, upfrontPct: Number(r.upfront_pct) }));
}
export type OutsideJob = Awaited<ReturnType<typeof outsideJobs>>[number];

/** Of the jobs you hold, how much is paid on signing (the up-front share each was agreed with), per currency. */
async function upfrontDue(companyId: string) {
  const rows = await db().selectFrom("jobs as j").select(["j.currency", sql<string>`coalesce(sum(j.price * ${UPFRONT} / 100), 0)::text`.as("v")])
    .where("j.holder_company_id", "=", companyId).where("j.state", "in", ["accepted", "delivered", "confirmed", "paid", "disputed"]).groupBy("j.currency").execute();
  return Object.fromEntries(rows.map((r) => [r.currency, BigInt(r.v)]).filter(([, v]) => v !== 0n)) as Record<string, bigint>;
}

/** Open jobs any member can take that pay something on signing. Demo rows are left out, as every market figure leaves them out. */
async function upfrontMarket() {
  const rows = await db().selectFrom("jobs as j").innerJoin("companies as poster", "poster.id", "j.company_id")
    .select(["j.currency", sql<string>`count(*)`.as("n"), sql<string>`coalesce(sum(j.price * ${UPFRONT} / 100), 0)::text`.as("v")])
    .where("j.state", "=", "open").where("j.direct", "=", false).where("j.visibility", "in", ["public", "members"])
    .where((eb) => eb.or([eb("j.deadline", "is", null), eb("j.deadline", ">", new Date())])).where(sql<boolean>`not (j.demo or poster.demo)`).where(sql<boolean>`${UPFRONT} > 0`)
    .groupBy("j.currency").execute();
  return { n: rows.reduce((t, r) => t + Number(r.n), 0), by: Object.fromEntries(rows.map((r) => [r.currency, BigInt(r.v)])) as Record<string, bigint> };
}

/** Money you are due on work you hold with nothing paid in behind it: a hold not funded yet, or a job paid outside Pantara still under way. */
export type Carried = { code: string; title: string; state: string; currency: string; amount: bigint; job_id: string; kind: "unfunded" | "outside" };

/** The four states with the jobs behind each (`limit` tiles a state), and everything beside them. */
export async function moneyStates(companyId: string, limit = ROW_TILES) {
  const [fig, rowsBy, outside, upfront, market, unfunded] = await Promise.all([
    moneyFigures(companyId),
    Promise.all(MONEY_STATES.map((s) => stateRows(companyId, s, limit))),
    outsideJobs(companyId), upfrontDue(companyId), upfrontMarket(),
    db().selectFrom("holds as h").innerJoin("jobs as j", "j.id", "h.job_id").select(["j.id as job_id", "j.code", "j.title", "j.state", "h.currency", "h.amount"])
      .where("h.payee_company_id", "=", companyId).where("h.payer_company_id", "<>", companyId).where("h.state", "=", "pending").orderBy("h.amount", "desc").limit(200).execute(),
  ]);
  const states = Object.fromEntries(MONEY_STATES.map((s, i) => {
    const f = stateFigure(s);
    return [s, { rows: rowsBy[i]!, n: fig.n[f], by: fig.sum[f], nBy: fig.nBy[f] }];
  })) as Record<MoneyState, { rows: StateRow[]; n: number; by: Record<string, bigint>; nBy: Record<string, number> }>;
  const carried: Carried[] = [
    ...unfunded.map((h) => ({ code: h.code, title: h.title, state: h.state, currency: h.currency, amount: BigInt(h.amount), job_id: h.job_id, kind: "unfunded" as const })),
    ...outside.filter((o) => !o.iAmPoster && o.state !== "confirmed").map((o) => ({ code: o.code, title: o.title, state: o.state, currency: o.currency, amount: o.price, job_id: o.job_id, kind: "outside" as const })),
  ].sort((a, b) => (b.amount > a.amount ? 1 : b.amount < a.amount ? -1 : 0));
  const fields = await fieldsFor([...states.owed.rows, ...states.owing.rows, ...states.held.rows, ...states.settled.rows].map((r) => r.job_id).concat(outside.map((o) => o.job_id), carried.map((c) => c.job_id)));
  return { states, outside, carried, upfront, market, fields };
}
export type MoneyStates = Awaited<ReturnType<typeof moneyStates>>;

/** Sum a list of amounts per currency. */
export function byCurrency<T extends { currency: string }>(rows: T[], amount: (r: T) => bigint) {
  const out: Record<string, bigint> = {};
  for (const r of rows) out[r.currency] = (out[r.currency] ?? 0n) + amount(r);
  return out;
}
