import { describe, it, expect } from "vitest";
import { creditInsight, creditDots, didWords, poolShare } from "../CreditsRing";

describe("the credits card's insight line", () => {
  it("says the plain truth for each state of the pool", () => {
    expect(creditInsight(0, 100, 100)).toMatch(/empty/);
    expect(creditInsight(10, 100, 90)).toMatch(/Only 10 left/);
    expect(creditInsight(100, 100, 0)).toMatch(/Untouched/);
    expect(creditInsight(60, 100, 40)).toBe("40% of this month's pool is spent so far.");
    expect(creditInsight(0, 0, 0)).toMatch(/no monthly credits/);
    expect(creditInsight(954, 1000, 40)).toBe("5% of this month's pool is spent so far."); // 95% left beside 5% spent, never 4% (call 2026-11-24 B17)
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

describe("the credits card's plan perk line", () => {
  it("names the top plan's grant from the rows given and compares to the current plan", async () => {
    const { perkLine } = await import("../CreditsRing");
    expect(perkLine({ name: "House", monthly: 12000 }, 12000, "House", true)).toBe("House gives you 12,000 credits every month.");
    expect(perkLine({ name: "House", monthly: 12000 }, 360, "Free", false)).toBe("House gives 12,000 credits every month; Free gives 360.");
    expect(perkLine({ name: "House", monthly: 12000 }, 0, "Free", false)).toBe("House gives 12,000 credits every month.");
    expect(perkLine(null, 360, "Free", false)).toBeNull();
    expect(perkLine({ name: "House", monthly: 0 }, 0, "Free", false)).toBeNull();
  });
});

describe("the credits ring", () => {
  it("shows the month's pool left, even when bought credits push the balance above it", () => {
    expect(poolShare(360, 360, 0)).toBe(1);
    expect(poolShare(22698, 12000, 360)).toBe(0.97);
    expect(poolShare(60, 100, 40)).toBe(0.6);
    expect(poolShare(5, 0, 0)).toBe(0);
  });
});
