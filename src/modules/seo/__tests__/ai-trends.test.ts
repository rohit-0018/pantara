// AI answers over time (GEO spec §4.5, §16, §27): cohort keys, change annotations, same-cohort trends, stability and volatility.
import { describe, it, expect } from "vitest";
import { cohortKey, trendOf, stabilityOf, type TrendRun } from "../ai-trends";

const run = (id: string, day: number, cohort: string, over: Partial<TrendRun> = {}): TrendRun => ({ id, at: new Date(2026, 10, day), cohort, classifier: "rules-1+llm-1", surfaces: ["a+web", "b+web"], visibility: 0.5, recommendation: 0.4, ownCitation: 0.2, n: 10, ...over });

describe("trends", () => {
  it("one key per exact set of prompt versions, in any order", () => {
    // @spec docs/GEO_AI_Visibility_Builder_Specification §4.5, §8.3
    expect(cohortKey(["v2", "v1"])).toBe(cohortKey(["v1", "v2", "v1"]));
    expect(cohortKey(["v1", "v3"])).not.toBe(cohortKey(["v1", "v2"]));
  });

  it("annotates what changed between runs, and the same-cohort view keeps only comparable runs (§27)", () => {
    const runs = [run("r3", 3, "B"), run("r1", 1, "A"), run("r2", 2, "A", { classifier: "rules-1" }), run("r4", 4, "B", { surfaces: ["a+web"] })];
    expect(trendOf(runs).map((p) => [p.id, p.changed])).toEqual([["r1", []], ["r2", ["classifier changed"]], ["r3", ["prompts changed", "classifier changed"]], ["r4", ["engines changed"]]]);
    expect(trendOf(runs, "A").map((p) => p.id)).toEqual(["r1", "r2"]);
  });

  it("stability is the share of a prompt's repeats that agree; volatility is 1 − the mean; a prompt asked once does not count (§16.2, §16.4)", () => {
    const rows = [...Array(5)].map((_, i) => ({ prompt: "p1", surface: "a", named: true, i })).concat([{ prompt: "p2", surface: "a", named: true, i: 0 }, { prompt: "p2", surface: "a", named: false, i: 1 }, { prompt: "p2", surface: "a", named: true, i: 2 }, { prompt: "p3", surface: "a", named: false, i: 0 }]);
    const s = stabilityOf(rows);
    expect(s.perPrompt.map((p) => [p.prompt, p.stability])).toEqual([["p1", 1], ["p2", 2 / 3]]);
    expect(s.volatility).toBeCloseTo(1 - (1 + 2 / 3) / 2);
    expect(stabilityOf([{ prompt: "p", surface: "a", named: true }]).volatility).toBeNull(); // nothing repeated: not tested, never 0
  });
});
