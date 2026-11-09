// The take rate against every vector of the Take-Rate doc (design/calls/2026-10-26-kirill-money-docs.md §3, all checked there).
import { describe, it, expect } from "vitest";
import { takeRate, takeRateOnPart, takeRateSays } from "@/core/money";

const $ = (whole: number) => BigInt(whole) * 100n;

describe("takeRate: 12% on the first 10,000, 6% above, at least 5, at most 50,000", () => {
  it.each([[500, 60], [1_000, 120], [10_000, 1_200], [25_000, 2_100], [100_000, 6_600], [500_000, 30_600], [1_000_000, 50_000]])("$%i pays $%i", (price, fee) => {
    expect(takeRate($(price))).toBe($(fee));
  });
  it("is at least 5 and nothing on nothing", () => {
    expect(takeRate($(10))).toBe($(5));
    expect(takeRate(1n)).toBe($(5));
    expect(takeRate(0n)).toBe(0n);
  });
  it("reaches its cap at about 823,333", () => {
    expect(takeRate($(823_333))).toBe(4_999_998n);
    expect(takeRate($(823_334))).toBe($(50_000));
  });
});

describe("takeRateOnPart: the fee follows the running total", () => {
  it("$25k in milestones $5k / $10k / $10k pays $600 / $900 / $600", () => {
    expect([takeRateOnPart(0n, $(5_000)), takeRateOnPart($(5_000), $(10_000)), takeRateOnPart($(15_000), $(10_000))]).toEqual([$(600), $(900), $(600)]);
  });
  it("$25k with 30% up front: $7,500 pays $900 at once, $17,500 pays $1,200", () => {
    expect([takeRateOnPart(0n, $(7_500)), takeRateOnPart($(7_500), $(17_500))]).toEqual([$(900), $(1_200)]);
  });
  it("$25k raised to $30k adds $300; a $1,000 bonus after a $25k brick adds $60", () => {
    expect(takeRateOnPart($(25_000), $(5_000))).toBe($(300));
    expect(takeRateOnPart($(25_000), $(1_000))).toBe($(60));
  });
  it("a $25k dispute split 60/40 keeps $1,500 on the $15k released", () => {
    expect(takeRate($(15_000))).toBe($(1_500));
  });
});

it("says what each side pays (Take-Rate §3 display)", () => {
  expect(takeRateSays($(1_000), "USD")).toBe("Worker receives $1,000 · you pay $1,120 including Pantara's fee");
});
