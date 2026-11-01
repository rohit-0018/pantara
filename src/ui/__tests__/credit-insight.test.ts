import { describe, it, expect } from "vitest";
import { creditInsight, creditDots, didWords } from "../CreditsRing";

describe("the credits card's insight line", () => {
  it("says the plain truth for each state of the pool", () => {
    expect(creditInsight(0, 100, 100)).toMatch(/empty/);
    expect(creditInsight(10, 100, 90)).toMatch(/Only 10 left/);
    expect(creditInsight(100, 100, 0)).toMatch(/Untouched/);
    expect(creditInsight(60, 100, 40)).toBe("40% of this month's pool is spent so far.");
    expect(creditInsight(0, 0, 0)).toMatch(/no monthly credits/);
  });
});

describe("the credits card's dot meter", () => {
  it("fills in proportion and never shows a non-empty pool as empty", () => {
    expect(creditDots(0, 100)).toBe(0);
    expect(creditDots(5, 0)).toBe(0);
    expect(creditDots(1, 1000)).toBe(1);
    expect(creditDots(50, 100)).toBe(10);
    expect(creditDots(900, 100)).toBe(20);
  });
});

describe("what used the credits, in a member's words", () => {
  it("counts each kind of spend in plain words, never the internal name", () => {
    expect(didWords("answer", 19)).toBe("19 questions asked");
    expect(didWords("decompose", 1)).toBe("1 idea broken into jobs");
    expect(didWords("visibility", 2)).toBe("2 SEO scans");
  });
});
