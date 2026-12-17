// @spec Checklist 66 · the formulas for weeks of cash left and profit per item, written down (design/48) and worked out in code
import { describe, it, expect } from "vitest";
import { perItem, monthOf, weeksOfCash, percentToBp } from "../cashflow";

describe("money formulas", () => {
  it("profit per item is price less cost less the payment fee, the fee rounded half to even", () => {
    expect(perItem({ priceMinor: 450n, unitCostMinor: 120n, feeBp: 290 })).toEqual({ price: 450n, cost: 120n, fee: 13n, profit: 317n, pct: 70.44 });
    expect(perItem({ priceMinor: 0n, unitCostMinor: 0n, feeBp: 290 }).pct).toBeNull();
    expect(perItem({ priceMinor: 100n, unitCostMinor: 150n, feeBp: 0 }).profit).toBe(-50n);
  });
  it("a month: sales = price × items; costs = (cost + fee) × items + fixed; profit = sales − costs; a fraction of an item is kept", () => {
    expect(monthOf({ priceMinor: 450n, unitCostMinor: 120n, feeBp: 290, fixedMonthlyMinor: 300000n, units: 1000 })).toEqual({ sales: 450000n, costs: 433000n, profit: 17000n });
    expect(monthOf({ priceMinor: 100000n, unitCostMinor: 0n, feeBp: 0, fixedMonthlyMinor: 0n, units: 0.5 }).sales).toBe(50000n);
  });
  it("weeks of cash left = cash ÷ weekly net burn, burn = (costs − sales) × 12 ÷ 52 rounded up; no burn is no number of weeks", () => {
    expect(weeksOfCash({ cashMinor: 1_000_000n, monthlySalesMinor: 400_000n, monthlyCostsMinor: 500_000n })).toMatchObject({ weeklyBurn: 23077n, weeks: 43 });
    expect(weeksOfCash({ cashMinor: 1_000_000n, monthlySalesMinor: 500_000n, monthlyCostsMinor: 500_000n })).toMatchObject({ weeklyBurn: 0n, weeks: null, says: expect.stringContaining("not running down") });
    expect(weeksOfCash({ cashMinor: 0n, monthlySalesMinor: 0n, monthlyCostsMinor: 100n }).weeks).toBe(0);
  });
  it("a typed percent is basis points, up to 50%", () => {
    expect(percentToBp("2.9")).toBe(290); expect(percentToBp("2.9 %")).toBe(290); expect(percentToBp("0")).toBe(0);
    expect(percentToBp("51")).toBeNull(); expect(percentToBp("abc")).toBeNull(); expect(percentToBp("1.234")).toBeNull();
  });
});
