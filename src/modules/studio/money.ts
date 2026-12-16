// A plan's money, the one sum every screen reads (Checklist 28: "these numbers must match the project page exactly"; the same café showed
// four totals: the cut card's sentence, the board, the chat's sum with the fee, the project's planned). Pure. A job paid in money is every
// row that is not a raise (capital: its fee is the raise's own), not the owner's own job, and not Pantara AI's piece paid in credits; a
// Pantara AI preview is posted to the market beside its piece, so it is money (studio/board rowMarks). Posted rows count at their job's
// current price, an ended job not at all; Pantara's fee is added per job (charged per job, so summed, never taken on the total).
import { aiMode, rowFacts } from "@/core/engine/cut";
import { fmt, takeRate, noFeeOnTop } from "@/core/money";
import type { CostReading, PlanMoneyData } from "@/core/agent/turns";

export type { CostReading, PlanMoneyData };

export type MoneyRow = { seq?: number; fieldId: string; title?: string; currency: string; price?: bigint | null; by?: "market" | "ai" | "you"; ai?: unknown;
  typeCode?: string | null; scope?: string | null; workTitle?: string | null; postedJobId?: string | null };
export type Posted = Map<string, { price: bigint; currency: string; hold: string | null } | null>;

/** Whether Pantara AI makes the row for credits: it is set to, and not as a preview (a preview's build is posted to the market, so it is
 *  paid in money, as the board's card shows it: studio/board rowMarks). */
export function paidInCredits(r: MoneyRow): boolean {
  if (r.by !== "ai" || !r.ai) return false;
  return aiMode(r.fieldId, r.title ?? "", rowFacts({ typeCode: r.typeCode, ai: r.ai as { kind?: unknown }, scope: r.scope, workTitle: r.workTitle })) !== "preview";
}
/** A job paid in money: not a raise, not the owner's own, not Pantara AI's for credits. */
export const paidInMoney = (r: MoneyRow) => r.fieldId !== "CP" && r.by !== "you" && !paidInCredits(r);

type Priced = MoneyRow & { hold?: string | null };
/** The rows with each posted one at its job's current price, currency and payment; one whose job ended or is not found left out. */
export function asPosted<R extends MoneyRow>(rows: R[], posted?: Posted): (R & { hold?: string | null })[] {
  if (!posted) return rows;
  return rows.flatMap((r) => { if (!r.postedJobId) return [r]; const j = posted.get(r.postedJobId); return j ? [{ ...r, price: j.price, currency: j.currency, hold: j.hold }] : []; });
}

/** Priced rows summed per currency: the work, Pantara's fee on each job, and what is paid. */
export function costOf(rows: Priced[]): CostReading[] {
  const by = new Map<string, { jobs: bigint; fee: bigint; n: number }>();
  for (const r of rows) {
    if (!r.price || r.price <= 0n) continue;
    const at = by.get(r.currency) ?? { jobs: 0n, fee: 0n, n: 0 };
    by.set(r.currency, { jobs: at.jobs + r.price, fee: at.fee + (noFeeOnTop(r.currency, r.hold ?? undefined) ? 0n : takeRate(r.price)), n: at.n + 1 });
  }
  return [...by].map(([currency, v]) => ({ currency, jobs: String(v.jobs), fee: String(v.fee), pay: String(v.jobs + v.fee), n: v.n }));
}

/** The plan's money: every job paid in money (posted ones at their job's price now), the ones still to post, what has no price yet, and
 *  how many rows Pantara AI makes for credits. */
export function planMoney(p: { rows: MoneyRow[] }, posted?: Posted): PlanMoneyData {
  const money = asPosted(p.rows, posted).filter(paidInMoney);
  const toPost = p.rows.filter((r) => !r.postedJobId && paidInMoney(r));
  return { all: costOf(money), toPost: costOf(toPost), unpriced: { all: money.filter((r) => !r.price).length, toPost: toPost.filter((r) => !r.price).length }, aiRows: p.rows.filter(paidInCredits).length };
}

/** Several plans' (or a plan's and a project's loose jobs') readings as one, per currency. */
export function addReadings(...all: CostReading[][]): CostReading[] {
  const by = new Map<string, { jobs: bigint; fee: bigint; n: number }>();
  for (const c of all.flat()) { const at = by.get(c.currency) ?? { jobs: 0n, fee: 0n, n: 0 }; by.set(c.currency, { jobs: at.jobs + BigInt(c.jobs), fee: at.fee + BigInt(c.fee), n: at.n + c.n }); }
  return [...by].map(([currency, v]) => ({ currency, jobs: String(v.jobs), fee: String(v.fee), pay: String(v.jobs + v.fee), n: v.n }));
}

/** "£18,816" (what is paid, the fee in it), per currency; "" when nothing is priced. */
export const paySays = (c: CostReading[]) => c.map((x) => fmt(BigInt(x.pay), x.currency)).join(" · ");
/** "£16,800 work + £2,016 Pantara's fee" per currency; "" when nothing is priced. */
export const splitSays = (c: CostReading[]) => c.map((x) => `${fmt(BigInt(x.jobs), x.currency)} work + ${fmt(BigInt(x.fee), x.currency)} Pantara's fee`).join(" · ");
/** What is paid, by currency, in minor units: the shape `<Sums>` reads. */
export const payBy = (c: CostReading[]): Record<string, bigint> => Object.fromEntries(c.map((x) => [x.currency, BigInt(x.pay)]));
/** What is paid in one currency, in minor units; 0 when none. */
export const payIn = (c: CostReading[], currency: string) => BigInt(c.find((x) => x.currency === currency)?.pay ?? "0");
