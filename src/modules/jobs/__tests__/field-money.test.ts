import { describe, it, expect } from "vitest";
import { fieldMoneyIn } from "../field-money";

const rates = { EUR: 1, GBP: 0.85, USD: 1.1, USDC: 1.1 };

describe("the field bar counts every open job, in the viewer's currency (walkthrough 2026-10-23)", () => {
  it("a field priced in dollars and pounds sums both, said in pounds", () => {
    const r = fieldMoneyIn([{ currency: "GBP", total: 100_000n }, { currency: "USD", total: 110_000n }], "GBP", rates);
    expect(r).toEqual({ total: 100_000n + 85_000n, missed: 0 }); // £1,000 + $1,100 (≈ £850)
  });
  it("a currency with no rate stays out and is counted as missed", () => {
    expect(fieldMoneyIn([{ currency: "GBP", total: 5_000n }, { currency: "JPY", total: 9_000n }], "GBP", rates)).toEqual({ total: 5_000n, missed: 1 });
  });
  it("one currency only is the sum itself", () => {
    expect(fieldMoneyIn([{ currency: "USD", total: 23_234_200n }], "USD", rates).total).toBe(23_234_200n);
  });
});
