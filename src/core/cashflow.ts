// The formulas behind Money & profit (Checklist 42, 66; design/48-money-profit.md), pure and exact in minor units. Break-even and the
// month a business pays for itself stay in breakeven.ts and studio/startup; these are the ones the owner's estimates form adds: the payment
// fee on a sale, profit per item after fees, a month's sales, costs and profit, and weeks of cash left.
import { feeFor } from "./money";

const SCALE = 1000n; // items sold a month to three decimals, so one sale every two months (0.5) is never rounded to nothing
const units = (n: number) => BigInt(Math.round(Math.max(0, n) * Number(SCALE)));

/** Profit on one item after fees: price, less what it costs to make, less the card or payment fee taken from the price. */
export function perItem(i: { priceMinor: bigint; unitCostMinor: bigint; feeBp: number }) {
  const fee = feeFor(i.priceMinor, i.feeBp);
  const profit = i.priceMinor - i.unitCostMinor - fee;
  return { price: i.priceMinor, cost: i.unitCostMinor, fee, profit, pct: i.priceMinor > 0n ? Number((profit * 10000n) / i.priceMinor) / 100 : null };
}

export type MonthIn = { priceMinor: bigint; unitCostMinor: bigint; feeBp: number; fixedMonthlyMinor: bigint; /** items sold that month */ units: number };
/** One month: sales = price × items; costs = (cost per item + fee per item) × items + fixed costs; profit = sales − costs. */
export function monthOf(i: MonthIn): { sales: bigint; costs: bigint; profit: bigint } {
  const u = units(i.units);
  const sales = (i.priceMinor * u) / SCALE;
  const variable = ((i.unitCostMinor + feeFor(i.priceMinor, i.feeBp)) * u) / SCALE;
  const costs = variable + i.fixedMonthlyMinor;
  return { sales, costs, profit: sales - costs };
}

/** Weeks in a month on average: 52 weeks over 12 months. */
const WEEKS_PER_MONTH = { num: 52n, den: 12n };

/** Weeks of cash left = cash ÷ weekly net burn, where weekly net burn = (monthly costs − monthly sales) × 12 ÷ 52. Whole weeks, rounded
 *  down. No burn (sales cover costs) is not a number of weeks: the cash is not running down. */
export function weeksOfCash(i: { cashMinor: bigint; monthlySalesMinor: bigint; monthlyCostsMinor: bigint }): { weeklyBurn: bigint; weeks: number | null; says: string } {
  const monthlyBurn = i.monthlyCostsMinor - i.monthlySalesMinor;
  const weeklyBurn = monthlyBurn > 0n ? (monthlyBurn * WEEKS_PER_MONTH.den + WEEKS_PER_MONTH.num - 1n) / WEEKS_PER_MONTH.num : 0n; // rounded up: never more weeks than there are
  if (weeklyBurn <= 0n) return { weeklyBurn: 0n, weeks: null, says: "Sales cover the costs, so the cash is not running down." };
  if (i.cashMinor <= 0n) return { weeklyBurn, weeks: 0, says: "No cash left at this rate of spending." };
  const weeks = Number(i.cashMinor / weeklyBurn);
  return { weeklyBurn, weeks, says: `${weeks} week${weeks === 1 ? "" : "s"} of cash left at this rate of spending.` };
}

/** A count typed as a percent ("2.9") as basis points (290); null when it is not a percent from 0 to 50. */
export function percentToBp(typed: string): number | null {
  const t = typed.replace(/[%\s]/g, "");
  if (!/^\d{1,2}(\.\d{1,2})?$/.test(t)) return null;
  const bp = Math.round(Number(t) * 100);
  return bp <= 5000 ? bp : null;
}
