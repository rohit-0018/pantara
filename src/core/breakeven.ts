// Profit and break-even from the member's own figures, worked out in code so the Studio answers with numbers, never a formula and never
// arithmetic of its own (client chat 2026-12-07: "work out profit and break-even from the member's price"). Money in minor units, exact.
import { toDecimalString } from "./money";

export type BreakEvenIn = {
  /** what one sale brings in */ priceMinor: bigint;
  /** what one sale costs to make or deliver; undefined when the member did not say */ unitCostMinor?: bigint;
  /** one-off cost to get going: the plan's work and Pantara's fee, or the member's own figure */ upfrontMinor?: bigint;
  /** running cost each month */ monthlyMinor?: bigint;
  /** sales a month the member expects; a fraction is kept (one sale every two months is 0.5) */ unitsPerMonth?: number;
};
export type BreakEven = {
  marginMinor: bigint; marginPct: number | null;
  /** sales that earn back the one-off cost: with sales a month, every sale until the month it is earned back (running cost counted) */
  unitsToBreakEven: number | null;
  /** without sales a month: the sales each month that cover the running cost */ unitsToCoverMonthly: number | null;
  /** profit in a month at the expected sales, running cost taken off */ profitPerMonthMinor: bigint | null;
  /** whole months until the one-off cost is earned back at the expected sales */ monthsToBreakEven: number | null;
  /** why there is no break-even, in words */ never: string | null;
};

const ceilDiv = (a: bigint, b: bigint) => (a + b - 1n) / b;
const SCALE = 1000n; // sales a month to three decimals, so a fraction is never rounded to nothing

export function breakEven(i: BreakEvenIn): BreakEven {
  const unit = i.unitCostMinor ?? 0n, upfront = i.upfrontMinor ?? 0n, monthly = i.monthlyMinor ?? 0n;
  const margin = i.priceMinor - unit;
  const marginPct = i.priceMinor > 0n ? Number((margin * 10000n) / i.priceMinor) / 100 : null;
  const rate = i.unitsPerMonth !== undefined && Number.isFinite(i.unitsPerMonth) && i.unitsPerMonth >= 0 ? BigInt(Math.round(i.unitsPerMonth * Number(SCALE))) : null;
  const profit = rate === null ? null : (rate * margin) / SCALE - monthly;
  const none = { marginMinor: margin, marginPct, unitsToBreakEven: null, unitsToCoverMonthly: null, profitPerMonthMinor: profit, monthsToBreakEven: null };
  if (margin <= 0n) return { ...none, never: margin === 0n ? "Each sale only covers its own cost, so nothing is earned back." : "Each sale costs more than it brings in, so selling more loses more." };
  if (rate === null) // no volume: the sales for the one-off cost, and apart from it the sales each month that cover the running cost
    return { ...none, unitsToBreakEven: Number(ceilDiv(upfront, margin)), unitsToCoverMonthly: monthly > 0n ? Number(ceilDiv(monthly, margin)) : null, never: null };
  if (profit! <= 0n) return { ...none, never: upfront > 0n ? "At that many sales a month the running cost is not covered, so the one-off cost is never earned back." : `At that many sales a month the running cost is not covered: each month loses ${toDecimalString(-profit!)}.` };
  const months = upfront > 0n ? ceilDiv(upfront, profit!) : 0n;
  return { ...none, unitsToBreakEven: Number(ceilDiv(months * rate, SCALE)), monthsToBreakEven: Number(months), never: null }; // the sales those months hold, so the two figures agree
}

/** The same in decimal strings for a tool's answer; a figure the member did not give is said as not given, never as 0. */
export function breakEvenSays(i: BreakEvenIn, currency: string) {
  const b = breakEven(i);
  return { currency, price: toDecimalString(i.priceMinor), upfront: toDecimalString(i.upfrontMinor ?? 0n),
    ...(i.unitCostMinor !== undefined ? { unitCost: toDecimalString(i.unitCostMinor), marginPct: b.marginPct } : { unitCost: "not given: the margin is the whole price until the member says what one sale costs" }),
    ...(i.monthlyMinor !== undefined && { monthly: toDecimalString(i.monthlyMinor) }),
    marginPerSale: toDecimalString(b.marginMinor), salesToBreakEven: b.unitsToBreakEven, ...(b.unitsToCoverMonthly !== null && { salesEachMonthForRunningCost: b.unitsToCoverMonthly }),
    ...(b.profitPerMonthMinor !== null && { profitPerMonth: toDecimalString(b.profitPerMonthMinor), monthsToBreakEven: b.monthsToBreakEven }), ...(b.never && { never: b.never }) };
}
