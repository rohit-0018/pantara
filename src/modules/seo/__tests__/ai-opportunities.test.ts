// Opportunities from evidence only (GEO spec §23-24, §35) and competitor discovery (§22.1).
import { describe, it, expect } from "vitest";
import { opportunitiesOf, discoverBrands } from "../ai-opportunities";

const brands = [{ id: "t", name: "Bean & Co", is_target: true }, { id: "g", name: "Grind", is_target: false }];
const ans = (id: string, prompt: string, ids: string[], cites: string[] = []) => ({ id, prompt, status: "completed", brand_class: "unbranded", mentions: ids.map((b) => ({ brand_id: b })), citations: cites.map((d) => ({ role: "visible_citation", url: `https://${d}/x`, domain: d })) });

describe("opportunities (§23-24, §35)", () => {
  it("each comes from answers it names, with its score parts; a prompt you win gives none; a blocked search crawler is measured, high confidence", () => {
    // @spec docs/GEO_AI_Visibility_Builder_Specification §23, §35
    const v = { target: { name: "Bean & Co", domains: ["beanandco.com"] }, brands, answers: [
      ans("1", "Best coffee in Shoreditch", ["g"], ["timeout.com"]), ans("2", "Best coffee in Shoreditch", ["g"], ["timeout.com"]),
      ans("3", "Cafes with wifi", ["t"], ["reddit.com"]), ans("4", "Cafes with wifi", ["t"]), ans("5", "Cafes with wifi", ["t"])],
      sources: { gap: [{ domain: "timeout.com", gap: 1, rival: { n: 2, of: 2 }, you: { n: 0, of: 3 }, ids: ["1", "2"] }] } };
    const scan = { robots: "read" as const, llmsTxt: null, sitemap: true, jsonLd: { types: [], broken: 0 }, crawlers: [{ agent: "OAI-SearchBot", provider: "OpenAI", role: "ai_search", status: "fail" as const }, { agent: "GPTBot", provider: "OpenAI", role: "training", status: "fail" as const }] };
    const o = opportunitiesOf(v, scan);
    const k = (key: string) => o.find((x) => x.key === key);
    expect(k("absent:Best coffee in Shoreditch")).toMatchObject({ by: "ai", ids: ["1", "2"], score: 100 });
    expect(k("absent:Cafes with wifi")).toBeUndefined();
    expect(k("gap:timeout.com")).toMatchObject({ by: "market", ids: ["1", "2"] });
    expect(k("own_not_cited")).toMatchObject({ ids: ["3", "4", "5"] }); // named three times, never cited
    expect(k("crawler:OAI-SearchBot")).toMatchObject({ confidence: "high" });
    expect(k("crawler:GPTBot")).toBeUndefined(); // blocking a training crawler is a choice, not an opportunity
    expect(o.every((x) => x.components.length > 0 && x.ask.length > 20)).toBe(true);
    expect(opportunitiesOf({ ...v, target: null }, null)).toEqual([]);
  });

  it("discovers brands named in two or more answers that are not tracked", () => {
    const d = discoverBrands([{ id: "1", answer_text: "1. **Ozone Coffee** – roasts on site\n2. Grind – busy" }, { id: "2", answer_text: "- Ozone Coffee is great\n- Prufrock Coffee" }, { id: "3", answer_text: "Try **Prufrock Coffee**." }], ["Grind", "Bean & Co"]);
    expect(d).toEqual([{ name: "Ozone Coffee", answers: 2 }, { name: "Prufrock Coffee", answers: 2 }]);
    // a shorter or longer form of a tracked name is the same brand, not a new one (prod 2026-11-28: "Square Mile" beside "Square Mile Coffee")
    expect(discoverBrands([{ id: "1", answer_text: "1. Square Mile\n2. Ozone Coffee Roasters" }, { id: "2", answer_text: "- Square Mile\n- Ozone Coffee Roasters" }], ["Square Mile Coffee", "Ozone Coffee"])).toEqual([]);
  });
});
