// How far a run can be trusted, part by part (GEO spec §37), and its methodology from its own configuration (§44).
import { describe, it, expect } from "vitest";
import { dataQualityOf, methodologyOf } from "../ai-quality";

const a = (p: Partial<{ status: string; brand_class: string; citations: unknown[]; assessed: { valid: boolean }[]; surface_name: string; repeat_index: number }> = {}) => ({ status: "completed", brand_class: "unbranded", citations: [], surface_name: "s1", repeat_index: 1, ...p });

describe("data quality (§37)", () => {
  it("shows each part with its level; nothing repeated is not tested, never a grade", () => {
    // @spec docs/GEO_AI_Visibility_Builder_Specification §37
    const q = dataQualityOf([a({ citations: [1], assessed: [{ valid: true }] }), a({ status: "failed" }), a({ surface_name: "s2", assessed: [{ valid: false }] })], null, 2);
    const k = (key: string) => q.find((x) => x.key === key)!;
    expect(k("completion")).toMatchObject({ value: 2 / 3, level: "weak" });
    expect(k("stability")).toMatchObject({ value: null, level: "not_tested" });
    expect(k("repeats").level).toBe("weak");
    expect(k("citations").value).toBe(0.5);
    expect(k("classifier").value).toBe(0.5);
    expect(q.every((x) => x.says.length > 10)).toBe(true);
    expect(dataQualityOf([a()], null, 1, false).find((x) => x.key === "classifier")).toMatchObject({ level: "not_tested", value: null }); // a run read by rules only
  });

  it("the methodology is said from the run's own engines, repeats, prompts and classifier", () => {
    const m = methodologyOf({ created_at: "2026-11-28T10:00:00Z", done_at: "2026-11-28T10:05:00Z", repeats: 2, classifier_version: "rules-1+llm-1", surfaces: ["openai/gpt-5.5+web"] }, ["openrouter_messages_web_plugin"], { branded: 1, unbranded: 4, competitor: 0 });
    expect(m.join(" ")).toContain("openai/gpt-5.5+web"); expect(m.join(" ")).toContain("2 times per engine");
    expect(m.join(" ")).toContain("4 about the category"); expect(m.join(" ")).toContain("classifier model (llm-1)");
  });
});
