// Profit and break-even in code (client chat 2026-12-07): exact in minor units, and said plainly when there is none.
import { describe, it, expect } from "vitest";
import { breakEven, breakEvenSays } from "../breakeven";

describe("breakEven", () => {
  it("with sales a month, the sales and the months agree, running cost counted", () => {
    expect(breakEven({ priceMinor: 2500n, unitCostMinor: 1000n, upfrontMinor: 168000n, monthlyMinor: 20000n, unitsPerMonth: 50 }))
      .toEqual({ marginMinor: 1500n, marginPct: 60, unitsToBreakEven: 200, unitsToCoverMonthly: null, profitPerMonthMinor: 55000n, monthsToBreakEven: 4, never: null });
  });
  it("without a volume, the sales for the one-off cost and, apart, the sales a month for the running cost", () => {
    expect(breakEven({ priceMinor: 1000n, upfrontMinor: 5000n, monthlyMinor: 1000n })).toMatchObject({ unitsToBreakEven: 5, unitsToCoverMonthly: 1 });
  });
  it("keeps a fraction of a sale a month", () => {
    expect(breakEven({ priceMinor: 10000n, upfrontMinor: 10000n, unitsPerMonth: 0.5 })).toMatchObject({ profitPerMonthMinor: 5000n, monthsToBreakEven: 2, unitsToBreakEven: 1 });
  });
  it("says so when a sale loses money, or the running cost is not covered, with or without a one-off cost", () => {
    expect(breakEven({ priceMinor: 1000n, unitCostMinor: 1200n }).never).toMatch(/costs more than it brings in/);
    expect(breakEven({ priceMinor: 1000n, unitCostMinor: 1000n }).never).toMatch(/only covers its own cost/);
    expect(breakEven({ priceMinor: 1000n, unitCostMinor: 500n, upfrontMinor: 10000n, monthlyMinor: 5000n, unitsPerMonth: 5 }).never).toMatch(/never earned back/);
    expect(breakEven({ priceMinor: 1000n, unitCostMinor: 500n, monthlyMinor: 10000n, unitsPerMonth: 5 }).never).toBe("At that many sales a month the running cost is not covered: each month loses 75.00.");
  });
  it("needs no sales when there is nothing to earn back", () => {
    expect(breakEven({ priceMinor: 1000n, unitsPerMonth: 3 })).toMatchObject({ unitsToBreakEven: 0, monthsToBreakEven: 0 });
  });
  it("never says a unit cost the member did not give as 0 with a 100% margin", () => {
    const s = breakEvenSays({ priceMinor: 2500n, upfrontMinor: 10000n }, "GBP");
    expect(s.unitCost).toMatch(/^not given/); expect(s).not.toHaveProperty("marginPct");
    expect(breakEvenSays({ priceMinor: 2500n, unitCostMinor: 1000n }, "GBP")).toMatchObject({ unitCost: "10.00", marginPct: 60 });
  });
});
