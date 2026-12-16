// A plan's start-up money (Checklist 28: "Show the full cost to start: rent, deposit, stock, the cash needed to survive until the business
// breaks even, and fees. Show the profit on each item and the date it pays for itself."). Pure. The jobs come from the plan's one total
// (studio/money: work and Pantara's fee); the rest from the plan's `economics`, each figure the founder's, from a source or assumed by the
// cut, and changeable (studio.setEconomics). A figure nobody gave is never taken as a number: it is said as missing.
import { z } from "zod";
import type { StartUpData, StartFigure, CostReading } from "@/core/agent/turns";
import { payIn } from "./money";

export type { StartUpData, StartFigure };
export const MONEY_KEYS = ["price", "unitCost", "rent", "deposit", "stock", "otherMonthly"] as const;
export const COUNT_KEYS = ["firstSales", "settledSales", "rampMonths"] as const;
export const START_KEYS = [...MONEY_KEYS, ...COUNT_KEYS] as const;
export type StartKey = (typeof START_KEYS)[number];

/** What each figure is, in the words the page and the chat use. */
export const START_LABEL: Record<StartKey, string> = {
  price: "price of one item", unitCost: "cost to make one item", firstSales: "items sold in the first month", settledSales: "items sold a month once settled",
  rampMonths: "months until sales settle", rent: "rent a month", otherMonthly: "other running costs a month (staff, bills, insurance)", deposit: "rent deposit", stock: "first stock",
};

const Figure = z.object({ value: z.string().regex(/^\d{1,13}(\.\d{1,3})?$/), by: z.enum(["founder", "source", "assumed"]), source: z.string().url().max(400).nullable().optional() });
export const Economics = z.object({
  currency: z.string().min(3).max(4),
  /** what is sold, in a few words: "cup of coffee", "grooming session" */ item: z.string().trim().max(80).nullable().optional(),
  figures: z.record(z.enum(START_KEYS), Figure).default({}),
  /** how many months after opening a business like this usually takes to pay for itself, and where that is from (Checklist 30) */
  usual: z.object({ low: z.number().int().min(1).max(240), high: z.number().int().min(1).max(240), source: z.string().url().max(400).nullable().optional() }).refine((u) => u.low <= u.high).nullable().optional(),
});
export type Economics = z.infer<typeof Economics>;
/** The stored column read safely: anything unreadable is no figures at all. */
export const economicsOf = (raw: unknown): Economics | null => { const p = Economics.safeParse(raw); return p.success ? p.data : null; };

const HORIZON = 120; // ten years: a plan that has not paid back by then is said as not paying back
const SCALE = 1000n;

/** Sales in month m (1 = the first month open): from the first month's to the settled figure, evenly over the months it takes. */
export function salesIn(m: number, first: number, settled: number, ramp: number): number {
  if (ramp <= 1 || m >= ramp) return settled;
  return first + ((settled - first) * (m - 1)) / (ramp - 1);
}

/** The figures that decide when it pays for itself: how sure the payback is turns on whose they are (Checklist 30: "Say how sure it is"). */
export const DRIVERS: StartKey[] = ["price", "unitCost", "settledSales", "rent", "otherMonthly"];

/** Pure: how sure the start-up figures are. Firm: every figure that decides the payback is the founder's or a source's; fair: at least
 *  half are; rough: fewer, the rest assumed or missing. Null when there are no figures at all. */
export function sureOf(f: StartUpData["figures"]): StartUpData["sure"] {
  const given = DRIVERS.filter((k) => f[k]);
  if (!given.length) return null;
  const firm = given.filter((k) => f[k]!.by !== "assumed").length, all = DRIVERS.length, rest = given.length < all ? "missing or assumed" : "assumed";
  if (firm === all) return { level: "firm", said: "Firm: every figure that decides when it pays for itself is yours or from a source." };
  if (firm * 2 >= all) return { level: "fair", said: `Fair: ${firm} of the ${all} figures that decide when it pays for itself are yours or from a source; the rest are ${rest}.` };
  return { level: "rough", said: `Rough: ${firm === 0 ? "none" : `only ${firm}`} of the ${all} figures that decide when it pays for itself ${firm === 1 ? "is" : "are"} yours or from a source; the rest are ${rest}, what is usual for a business like this. Change them to firm it up.` };
}

/** Pure: the plan's own payback against what is usual. "sooner" or "later" is said beside the usual range, never left to look as if
 *  they agreed (Checklist 30: not "most cafés take 12–18 months" beside a plan in profit in month 5). */
export function againstUsual(s: Pick<StartUpData, "paybackMonth" | "never">, usual: Economics["usual"]): StartUpData["against"] {
  if (!usual) return null;
  if (s.paybackMonth !== null) return s.paybackMonth < usual.low ? "sooner" : s.paybackMonth > usual.high ? "later" : "within";
  return s.never ? "later" : null;
}

/** Pure: the start-up money from the plan's total and its figures, with how sure it is and the usual payback beside its own. */
export function startUp(paid: CostReading[], econ: Economics | null, fallbackCurrency: string): StartUpData {
  const s = sums(paid, econ, fallbackCurrency);
  const usual = econ?.usual ?? null;
  return { ...s, usual, against: againstUsual(s, usual), sure: sureOf(s.figures) };
}

function sums(paid: CostReading[], econ: Economics | null, fallbackCurrency: string): StartUpData {
  const currency = econ?.currency ?? paid[0]?.currency ?? fallbackCurrency;
  const f = econ?.figures ?? {};
  const money = (k: StartKey) => (f[k] ? BigInt(f[k]!.value.split(".")[0]!) : null);
  const count = (k: StartKey) => (f[k] ? Number(f[k]!.value) : null);
  const work = payIn(paid, currency);
  const deposit = money("deposit") ?? 0n, stock = money("stock") ?? 0n;
  const price = money("price"), unitCost = money("unitCost"), settled = count("settledSales");
  const fixed = (money("rent") ?? 0n) + (money("otherMonthly") ?? 0n);
  const missing = START_KEYS.filter((k) => !f[k] && k !== "firstSales" && k !== "rampMonths").map((k) => START_LABEL[k]);
  const margin = price !== null && unitCost !== null ? price - unitCost : null;
  const marginPct = margin !== null && price ? Number((margin * 10000n) / price) / 100 : null;
  const base = { currency, item: econ?.item ?? null, figures: f as StartUpData["figures"], work: String(work), deposit: String(deposit), stock: String(stock), margin: margin === null ? null : String(margin), marginPct, missing };
  const upfront = work + deposit + stock;
  if (margin === null || settled === null) return { ...base, runway: "0", runwayMonths: 0, total: String(upfront), settledProfit: null, paybackMonth: null, never: null };
  const first = count("firstSales") ?? settled, ramp = Math.max(1, Math.round(count("rampMonths") ?? 1));
  const profit = (m: number) => (BigInt(Math.round(salesIn(m, first, settled, ramp) * Number(SCALE))) * margin) / SCALE - fixed;
  const settledProfit = profit(Math.max(ramp, 1));
  if (margin <= 0n || settledProfit <= 0n) {
    const never = margin <= 0n ? "Each item costs as much as it sells for or more, so nothing is earned back." : `At ${settled} sold a month the running costs are not covered, so the cost to start is never earned back.`;
    return { ...base, runway: "0", runwayMonths: 0, total: String(upfront), settledProfit: String(settledProfit), paybackMonth: null, never };
  }
  // the cash to get through the months that lose money, then the month the whole cost to start is back
  let runway = 0n, runwayMonths = 0, cash = -upfront, payback: number | null = null;
  for (let m = 1; m <= HORIZON; m++) {
    const p = profit(m);
    if (p < 0n && runwayMonths === m - 1) { runway += -p; runwayMonths = m; }
    cash += p;
    if (cash >= 0n && payback === null) { payback = m; break; }
  }
  return { ...base, runway: String(runway), runwayMonths, total: String(upfront + runway), settledProfit: String(settledProfit), paybackMonth: payback,
    never: payback === null ? `At these figures the cost to start is not earned back within ${HORIZON / 12} years.` : null };
}

/** The month it pays for itself as a date: the plan's weeks of work to open, then the months open. */
export function paybackDate(s: Pick<StartUpData, "paybackMonth">, weeksToOpen: number | null, now: Date): Date | null {
  if (s.paybackMonth === null) return null;
  const d = new Date(now.getTime() + (weeksToOpen ?? 0) * 7 * 86400_000);
  d.setUTCMonth(d.getUTCMonth() + s.paybackMonth);
  return d;
}

/** A member's typed figure as kept: money in minor units, a count as a decimal; null when it is not a figure. */
export function figureOf(key: StartKey, typed: string): string | null {
  const t = typed.replace(/[£$€,\s]/g, "");
  if ((MONEY_KEYS as readonly string[]).includes(key)) { const m = /^(\d{1,11})(?:\.(\d{1,2}))?$/.exec(t); return m ? String(BigInt(m[1]!) * 100n + BigInt((m[2] ?? "").padEnd(2, "0"))) : null; }
  if (!/^\d{1,7}(\.\d{1,3})?$/.test(t)) return null;
  if (key === "rampMonths") { const n = Math.round(Number(t)); return n >= 1 && n <= 36 ? String(n) : null; }
  return t;
}

/** A cut's start-up money as the plan keeps it: a figure with a url is a source's, any other the cut assumed (Checklist 28, 30). */
export function cutEconomics(cut: { item: string | null; figures: { key: string; value: string; source: string | null }[]; usual?: { low: number; high: number; source: string | null } | null } | undefined, currency: string): Economics | null {
  if (!cut) return null;
  const figures: Economics["figures"] = {};
  for (const f of cut.figures) {
    if (!(START_KEYS as readonly string[]).includes(f.key)) continue;
    const key = f.key as StartKey, value = figureOf(key, f.value);
    if (value !== null) figures[key] = { value, by: f.source ? "source" : "assumed", source: f.source };
  }
  const usual = cut.usual && cut.usual.low >= 1 && cut.usual.low <= cut.usual.high && cut.usual.high <= 240 ? cut.usual : null;
  return Object.keys(figures).length || usual ? { currency, item: cut.item, figures, ...(usual && { usual }) } : null;
}
