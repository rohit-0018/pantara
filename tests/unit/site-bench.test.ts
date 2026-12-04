import { describe, expect, it } from "vitest";
import { cardSpread, combine, compare, lowestOf, ratingSchema, scoreOf, type Rating, type Rubric, type Summary } from "../../scripts/site-bench/lib";
import rubricFile from "../../scripts/site-bench/rubric.json";
import briefs from "../../scripts/site-bench/briefs.json";

const rubric: Rubric = { items: [{ id: "A", weight: 3, check: "" }, { id: "B", weight: 1, check: "" }], gates: [{ id: "G", cap: 60, check: "" }] };
const rating = (a: number, b: number, fail = false): Rating => ({ items: { A: { score: a, evidence: "" }, B: { score: b, evidence: "" } }, gates: { G: { fail, evidence: "" } }, fixes: [] });
const summary = (scores: Record<string, number>): Summary => { const b = Object.entries(scores).map(([id, score]) => ({ id, score, passes: [score], disagree: false, items: {}, gatesFailed: [], fixes: [], facts: null })); return { at: "t", model: "m", briefs: b, lowest: lowestOf(b) }; };

describe("site bench", () => {
  it("weights item scores, caps by a failed gate and counts a missing item as 0", () => {
    expect(scoreOf(rubric, rating(1, 0.5))).toBe(87.5);
    expect(scoreOf(rubric, rating(1, 1, true))).toBe(60);
    expect(scoreOf(rubric, { items: { A: { score: 1, evidence: "" } }, gates: {}, fixes: [] } as Rating)).toBe(75);
  });

  it("finds the worst height spread among cards sharing a row only", () => {
    expect(cardSpread([{ group: "p0", top: 100, h: 200 }, { group: "p0", top: 102, h: 300 }, { group: "p0", top: 900, h: 50 }, { group: "p1", top: 100, h: 10 }])).toEqual({ spread: 0.5, row: "p0@100" });
    expect(cardSpread([{ group: "p0", top: 0, h: 100 }]).spread).toBe(0);
  });

  it("averages the passes and flags a disagreement over 10 points", () => {
    expect(combine([80, 91])).toEqual({ score: 85.5, disagree: true });
    expect(combine([80, 90])).toEqual({ score: 85, disagree: false });
  });

  it("fails only when the lowest brief drops more than 5 points", () => {
    const base = summary({ coffee: 80, law: 70 });
    expect(compare(summary({ coffee: 90, law: 65 }), base).fail).toBe(false);
    expect(compare(summary({ coffee: 90, law: 64.9 }), base)).toMatchObject({ fail: true, delta: -5.1 });
    expect(compare(summary({ law: 10 }), null).fail).toBe(false);
  });

  it("ships six fixed briefs and a rubric whose schema requires every item", () => {
    expect(briefs.map((b) => b.id)).toEqual(["coffee", "law", "climbing", "ev", "guesthouse", "saas"]);
    const s = ratingSchema(rubricFile as Rubric);
    expect(s.properties.items.required).toEqual(rubricFile.items.map((i) => i.id));
  });
});
