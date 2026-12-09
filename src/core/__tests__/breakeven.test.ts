// Profit and break-even in code (client chat 2026-12-07): exact in minor units, and said plainly when there is none.
import { describe, it, expect } from "vitest";
import { breakEven } from "../breakeven";

describe("breakEven", () => {
  it("earns back the one-off cost in whole sales and whole months", () => {
    expect(breakEven({ priceMinor: 2500n, unitCostMinor: 1000n, upfrontMinor: 168000n, monthlyMinor: 20000n, unitsPerMonth: 50 }))
      .toEqual({ marginMinor: 1500n, marginPct: 60, unitsToBreakEven: 112, profitPerMonthMinor: 55000n, monthsToBreakEven: 4, never: null });
  });
  it("without a volume, counts one month's running cost into the sales needed", () => {
    expect(breakEven({ priceMinor: 1000n, upfrontMinor: 5000n, monthlyMinor: 1000n }).unitsToBreakEven).toBe(6);
  });
  it("says so when a sale loses money, or the running cost is not covered", () => {
    expect(breakEven({ priceMinor: 1000n, unitCostMinor: 1200n }).never).toMatch(/costs more than it brings in/);
    expect(breakEven({ priceMinor: 1000n, unitCostMinor: 1000n }).never).toMatch(/only covers its own cost/);
    const b = breakEven({ priceMinor: 1000n, unitCostMinor: 500n, upfrontMinor: 10000n, monthlyMinor: 5000n, unitsPerMonth: 5 });
    expect(b).toMatchObject({ profitPerMonthMinor: -2500n, monthsToBreakEven: null }); expect(b.never).toMatch(/never earned back/);
  });
  it("needs no sales when there is nothing to earn back", () => {
    expect(breakEven({ priceMinor: 1000n, unitsPerMonth: 3 })).toMatchObject({ unitsToBreakEven: 0, monthsToBreakEven: 0 });
  });
});
