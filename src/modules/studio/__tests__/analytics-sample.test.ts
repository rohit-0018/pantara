// A plan without Business Analytics sees the same cards from a sample project (2026-11-23): every card says Sample and nothing on it leads
// anywhere or asks the Studio, since the project and its companies are not real. Pure: no database.
import { describe, it, expect } from "vitest";
import { sampleAnalytics, SAMPLE_PROJECT } from "../analytics-sample";
import { analyticsCards, asPreview } from "../ui/analytics/specs";
import { DEFAULT_FMT } from "@/core/when";

describe("the analytics preview", () => {
  it("draws all eight cards from the sample project, each tagged Sample, with no action, move, proposal or link", () => {
    const a = sampleAnalytics(new Date("2026-11-23T12:00:00Z"));
    expect(a.project).toEqual(SAMPLE_PROJECT);
    const cards = asPreview(analyticsCards(a, DEFAULT_FMT));
    expect(cards.map((c) => c.key)).toHaveLength(8);
    for (const c of cards) {
      expect(c.sample, c.key).toBe(true);
      expect(c.action, c.key).toBeNull();
      expect(c.detail.moves, c.key).toEqual([]);
      expect(c.detail.proposals, c.key).toEqual([]);
      expect(c.detail.groups.flatMap((g) => g.rows).filter((r) => r.href), c.key).toEqual([]);
      expect(c.figure, c.key).not.toBe("");
    }
  });

  it("reads like a project in motion: money by field, work done and in hand, a supplier gap, a raise", () => {
    const a = sampleAnalytics(new Date("2026-11-23T12:00:00Z"));
    expect(a.spend[0]!.fields.length).toBeGreaterThan(3);
    expect(a.figures).toMatchObject({ closed: 2, held: 2, total: 7 });
    expect(a.who.some((f) => f.companies.length === 0)).toBe(true); // a field nobody has done yet
    expect(a.capital.raise).toEqual([{ currency: "GBP", minor: 6_000_000n }]);
  });
});
