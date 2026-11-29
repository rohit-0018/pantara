// The audit's metric fixes (2026-11-29; GEO spec §15.4-15.5, §15.7, §15.9-15.10, §15.13).
import { describe, it, expect } from "vitest";
import { metricsOf, type Obs } from "../ai-metrics";

const o = (p: Partial<Obs> & { id: string }): Obs => ({ status: "completed", brandClass: "unbranded", cites: true, surface: "s1", mentions: [], citations: [], ...p });
const rival = [{ id: "g", name: "Grind" }];

describe("the figures the audit fixed", () => {
  it("ranks by the classifier's recommendation where it read the answer, by the list where it did not", () => {
    const obs = [
      // listed first, but the classifier ranks the rival first: not "ranked first"
      o({ id: "a", mentions: [{ brandId: "t", listRank: 1 }, { brandId: "g", listRank: 2 }], assessed: [{ brandId: "t", present: true, strength: "alternative", brandTone: "neutral", rank: 2 }, { brandId: "g", present: true, strength: "primary_recommendation", brandTone: "positive", rank: 1 }] }),
      // no classifier: the list's order stands
      o({ id: "b", mentions: [{ brandId: "t", listRank: 1 }] }),
    ];
    const m = metricsOf(obs, "t", [], rival).headline;
    expect(m.find((x) => x.key === "top1")).toMatchObject({ num: 1, den: 2, ids: ["b"] });
    expect(m.find((x) => x.key === "top3")).toMatchObject({ num: 2, den: 2 });
  });

  it("counts a competitor recommended when the business is absent, the mention share, own pages read, and named but not cited", () => {
    const obs = [
      o({ id: "a", mentions: [{ brandId: "g", listRank: null }], assessed: [{ brandId: "t", present: false, strength: "not_present", brandTone: "not_applicable" }, { brandId: "g", present: true, strength: "strong_recommendation", brandTone: "positive" }], citations: [{ url: "https://beanandco.com/menu", role: "retrieved_source" }, { url: "https://x.com/a", role: "visible_citation" }] }),
      o({ id: "b", mentions: [{ brandId: "t", listRank: null }, { brandId: "t", listRank: null }, { brandId: "g", listRank: null }], citations: [{ url: "https://y.com", role: "visible_citation" }] }),
      o({ id: "c", mentions: [{ brandId: "t", listRank: null }], citations: [{ url: "https://beanandco.com/", role: "visible_citation" }] }),
    ];
    const m = metricsOf(obs, "t", ["beanandco.com"], rival).headline;
    expect(m.find((x) => x.key === "captured_absent_recommended")).toMatchObject({ num: 1, den: 1, type: "derived" });
    expect(m.find((x) => x.key === "mention_share")).toMatchObject({ num: 3, den: 5 }); // 3 of the 5 brand mentions are the business
    expect(m.find((x) => x.key === "own_source_used")).toMatchObject({ num: 2, den: 3, ids: ["a", "c"] });
    expect(m.find((x) => x.key === "named_not_cited")).toMatchObject({ num: 1, den: 2, ids: ["b"] });
  });
});

describe("alerts on what a run found (spec §28)", () => {
  it("says a wrong claim, a newly cited site and a blocked crawler; nothing during an outage; no new-source alert without a last run", async () => {
    const { findingsAlertsOf } = await import("../ai-alerts");
    const a = findingsAlertsOf({ completion: 1, wrongClaims: [{ claim: "Bean & Co closes at 4pm", accuracy: "incorrect" }], cited: [{ domain: "timeout.com", n: 3 }, { domain: "old.com", n: 5 }, { domain: "once.com", n: 1 }], citedBefore: ["old.com"], blocked: ["OAI-SearchBot"] });
    expect(a.map((x) => x.key)).toEqual(["claim_wrong", "new_source", "crawler_blocked"]);
    expect(a[1]!.says).toBe("Newly cited: timeout.com (3 answers).");
    expect(findingsAlertsOf({ completion: 0.5, wrongClaims: [{ claim: "x", accuracy: "incorrect" }], cited: [], citedBefore: [], blocked: ["x"] })).toEqual([]);
    expect(findingsAlertsOf({ completion: 1, wrongClaims: [], cited: [{ domain: "a.com", n: 4 }], citedBefore: null, blocked: [] })).toEqual([]);
  });
});
