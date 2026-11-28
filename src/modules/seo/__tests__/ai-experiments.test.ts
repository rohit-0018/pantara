// Did the change work (GEO spec §6.5, §25): before and after on the aimed prompts, in careful words, with caveats.
import { describe, it, expect } from "vitest";
import { compareExperiment, type ExpRun } from "../ai-experiments";

const run = (id: string, named: boolean[], over: Partial<ExpRun> = {}): ExpRun => ({ id, at: "2026-11-28", cohort: "A", surfaces: ["a"], answers: named.map((n, i) => ({ prompt: i % 2 ? "other" : "aim", status: "completed", named: n, recommended: null, ownCited: false })), ...over });

describe("experiments (§25)", () => {
  it("compares only the aimed prompts, says 'associated', never 'caused', and flags a run with other prompts or engines", () => {
    // @spec docs/GEO_AI_Visibility_Builder_Specification §6.5, §25
    const base = run("b", [false, true, false, true]); // aim: false,false
    const after = [run("x", [true, false, true, false]), run("y", [true, true, true, true], { cohort: "B", surfaces: ["a", "b"] })];
    const c = compareExperiment(["aim"], base, after);
    expect(c.baseline).toMatchObject({ n: 2, named: 0 });
    expect(c.after[0]).toMatchObject({ n: 2, named: 1, delta: 1, caveats: [] });
    expect(c.after[0]!.words).toContain("associated improvement"); expect(c.after[0]!.words).not.toMatch(/caused it\b(?!\.)/);
    expect(c.after[1]!.caveats).toEqual(["the prompts changed", "the engines changed"]);
    expect(compareExperiment(["aim"], base, [run("z", [])]).after[0]!.words).toContain("Not enough answers");
  });
});
