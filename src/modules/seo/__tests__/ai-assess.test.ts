// The classifier's readings checked before they count (GEO spec §32 layer 3), and the figures built from them (§15.3, §15.12, §15.14).
import { describe, it, expect } from "vitest";
import { validateAssessment } from "../ai-assess";
import { metricsOf, type Obs } from "../ai-metrics";
import type { AssessItem } from "@/core/ports/engine";

const ANSWER = "For coffee in Shoreditch, my top pick is Bean & Co for its single-origin roasts. Grind is a solid alternative, though it gets busy.";
const item = (p: Partial<AssessItem>): AssessItem => ({ brandId: "t", present: true, rank: 1, strength: "primary_recommendation", brandTone: "positive", recTone: "positive", evidence: "my top pick is Bean & Co", ...p });

describe("validating the classifier (spec §32 layer 3)", () => {
  it("passes a reading whose quote is in the answer; flags an invented quote, tone for an absent brand, a rank out of range, and a name the rules found", () => {
    // @spec docs/GEO_AI_Visibility_Builder_Specification §32
    const ok = validateAssessment(ANSWER, [item({}), item({ brandId: "r", rank: 2, strength: "alternative", brandTone: "mixed_positive", evidence: "Grind is a solid alternative" })], ["t", "r"], new Set(["t", "r"]));
    expect(ok.map((c) => c.valid)).toEqual([true, true]);
    const bad = validateAssessment(ANSWER, [item({ evidence: "Bean & Co is the best in London" }), item({ brandId: "r", present: false, rank: null, strength: "not_applicable", brandTone: "neutral", evidence: "" }), item({ brandId: "x", rank: 9 })], ["t", "r", "x", "y"], new Set(["r"]));
    expect(bad.find((c) => c.brandId === "t")!.flags).toContain("evidence-not-in-answer");
    expect(bad.find((c) => c.brandId === "r")!.flags).toEqual(expect.arrayContaining(["tone-when-absent", "rules-found-name"]));
    expect(bad.find((c) => c.brandId === "x")!.flags).toContain("rank-out-of-range");
    expect(bad.find((c) => c.brandId === "y")).toMatchObject({ valid: false, flags: ["missing"] });
    // a rank among the answer's own list, an untracked brand between: third of three listed is in range (live check 2026-11-28)
    expect(validateAssessment("1. Grind\n2. Ozone\n3. Bean & Co is fine", [item({ rank: 3, strength: "alternative", evidence: "Bean & Co is fine" })], ["t"], new Set(["t"]))[0]!.valid).toBe(true);
    // curly quotes and spacing in the answer do not fail a faithful quote
    expect(validateAssessment("It’s  the   best choice.", [item({ evidence: "It's the best choice" })], ["t"], new Set(["t"]))[0]!.valid).toBe(true);
  });
});

const o = (id: string, assessed: Obs["assessed"], p: Partial<Obs> = {}): Obs => ({ id, status: "completed", brandClass: "unbranded", cites: true, surface: "s1", mentions: [], citations: [], assessed, ...p });
const T = (strength: string, present = true, brandTone = "positive") => ({ brandId: "t", present, strength, brandTone });
const R = (strength: string, present = true) => ({ brandId: "r", present, strength, brandTone: "neutral" });

describe("figures from the classifier", () => {
  it("recommendation rate and capture-by-recommendation count only read answers, marked derived; tone only where the business is named", () => {
    const obs = [o("pick", [T("primary_recommendation"), R("alternative")]), o("info", [T("neutral_information", true, "neutral"), R("not_applicable", false)]),
      o("lost", [T("not_applicable", false, "not_applicable"), R("strong_recommendation")]), o("rules-only", undefined)];
    const m = metricsOf(obs, "t", [], [{ id: "r", name: "Rival" }]);
    const k = (key: string) => m.headline.find((x) => x.key === key)!;
    expect(k("recommendation")).toMatchObject({ num: 1, den: 3, type: "derived", ids: ["pick"] }); // "rules-only" is not in the denominator
    expect(k("captured_recommended")).toMatchObject({ num: 1, den: 3, ids: ["lost"] });
    expect(m.sentiment).toMatchObject({ type: "derived", n: 2, tones: { positive: 1, neutral: 1 } }); // "lost" does not name the business: no tone
    expect(metricsOf([o("a", undefined)], "t", [], []).headline.find((x) => x.key === "recommendation")).toMatchObject({ type: "not_tested", value: null });
  });
});
