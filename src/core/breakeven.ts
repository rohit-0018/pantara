// Profit and break-even from the member's own figures, worked out in code so the Studio answers with numbers, never a formula and never
// arithmetic of its own (client chat 2026-12-07: "work out profit and break-even from the member's price"). Money in minor units, exact.
import { toDecimalString } from "./money";

export type BreakEvenIn = {
  /** what one sale brings in */ priceMinor: bigint;
  /** what one sale costs to make or deliver */ unitCostMinor?: bigint;
  /** one-off cost to get going: the plan's work and Pantara's fee, or the member's own figure */ upfrontMinor?: bigint;
  /** running cost each month */ monthlyMinor?: bigint;
  /** sales a month the member expects */ unitsPerMonth?: number;
};
export type BreakEven = {
  marginMinor: bigint; marginPct: number | null;
  /** sales needed to earn back the one-off cost (and, with monthly costs, a month's running cost) */ unitsToBreakEven: number | null;
  /** profit in a month at the expected sales, running cost taken off */ profitPerMonthMinor: bigint | null;
  /** whole months until the one-off cost is earned back at the expected sales */ monthsToBreakEven: number | null;
  /** why there is no break-even, in words */ never: string | null;
};

const ceilDiv = (a: bigint, b: bigint) => (a + b - 1n) / b;

export function breakEven(i: BreakEvenIn): BreakEven {
  const unit = i.unitCostMinor ?? 0n, upfront = i.upfrontMinor ?? 0n, monthly = i.monthlyMinor ?? 0n;
  const margin = i.priceMinor - unit;
  const marginPct = i.priceMinor > 0n ? Math.round(Number((margin * 10000n) / i.priceMinor)) / 100 : null;
  const units = i.unitsPerMonth !== undefined && Number.isFinite(i.unitsPerMonth) && i.unitsPerMonth >= 0 ? BigInt(Math.floor(i.unitsPerMonth)) : null;
  const profitPerMonth = units === null ? null : units * margin - monthly;
  if (margin <= 0n) return { marginMinor: margin, marginPct, unitsToBreakEven: null, profitPerMonthMinor: profitPerMonth, monthsToBreakEven: null, never: margin === 0n ? "Each sale only covers its own cost, so nothing is earned back." : "Each sale costs more than it brings in, so selling more loses more." };
  // with monthly costs and no volume, the sales that cover the one-off cost plus one month's running cost
  const unitsToBreakEven = Number(ceilDiv(upfront + (units === null ? monthly : 0n), margin));
  let months: number | null = null, never: string | null = null;
  if (profitPerMonth !== null) {
    if (profitPerMonth <= 0n) never = "At that many sales a month the running cost is not covered, so the one-off cost is never earned back.";
    else months = upfront > 0n ? Number(ceilDiv(upfront, profitPerMonth)) : 0;
  }
  return { marginMinor: margin, marginPct, unitsToBreakEven, profitPerMonthMinor: profitPerMonth, monthsToBreakEven: months, never };
}

/** The same in decimal strings, for a tool's answer. */
export function breakEvenSays(i: BreakEvenIn, currency: string) {
  const b = breakEven(i);
  return { currency, price: toDecimalString(i.priceMinor), unitCost: toDecimalString(i.unitCostMinor ?? 0n), upfront: toDecimalString(i.upfrontMinor ?? 0n), monthly: toDecimalString(i.monthlyMinor ?? 0n),
    marginPerSale: toDecimalString(b.marginMinor), marginPct: b.marginPct, salesToBreakEven: b.unitsToBreakEven,
    ...(b.profitPerMonthMinor !== null && { profitPerMonth: toDecimalString(b.profitPerMonthMinor), monthsToBreakEven: b.monthsToBreakEven }), ...(b.never && { never: b.never }) };
}
