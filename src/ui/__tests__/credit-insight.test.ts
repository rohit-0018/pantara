import { describe, it, expect } from "vitest";
import { creditInsight, creditDots, didWords, poolShare, ringLabel } from "../CreditsRing";

describe("the credits card's insight line", () => {
  it("says the plain truth for each state of the pool", () => {
    expect(creditInsight(0, 100, 100)).toMatch(/None left/);
    expect(creditInsight(10, 100, 90)).toMatch(/Only 10 left/);
    expect(creditInsight(100, 100, 0)).toBe("None of this month's 100 used yet.");
    expect(creditInsight(60, 100, 40)).toBe("40 of this month's 100 used.");
    expect(creditInsight(23301, 5000, 522)).toBe("522 of this month's 5,000 used.");
    expect(creditInsight(0, 0, 0)).toMatch(/adds no credits each month/);
    expect(creditInsight(50, 0, 0, 50)).toBe("Your 50 trial credits come once. Operator and House add credits every month.");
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
    // one short line (client 2026-12-03: "clean up the House a little bit")
    expect(perkLine({ name: "House", monthly: 12000 }, 12000, "House", true)).toBe("12,000 credits every month on House");
    expect(perkLine({ name: "House", monthly: 12000 }, 360, "Free", false)).toBe("House gives 12,000 a month, Free 360");
    expect(perkLine({ name: "House", monthly: 12000 }, 0, "Free", false)).toBe("House gives 12,000 a month");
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

describe("ringLabel", () => {
  it("never says more left than the month holds (live Studio test 2026-11-30: 9,996 left of 5,000)", () => {
    expect(ringLabel(3200, 5000, false)).toBe("3,200 credits left of 5,000 this month");
    expect(ringLabel(9996, 5000, false)).toBe("9,996 credits left: 5,000 each month and 4,996 more you have");
    expect(ringLabel(40, 0, false)).toBe("40 credits left");
    expect(ringLabel(400, 5000, true)).toBe("400 credits left of 5,000 this month, low");
  });
});
