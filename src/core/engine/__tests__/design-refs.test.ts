// Style layers (owner 2026-12-03): a business's kind picks close-fitting layers, its name varies between them, and each card stays short and credited.
import { describe, it, expect } from "vitest";
import { layerFor, LAYER_SLUGS } from "../design-refs";

const cases: [string, string[]][] = [
  ["Open a café in Leeds", ["brewns", "vitre"]],
  ["Grow my family law firm", ["calder-venn"]],
  ["Bookkeeping and tax for small firms", ["kelder", "calder-venn"]],
  ["A dental clinic in Bristol", ["dantora", "vesper"]],
  ["A yoga and massage retreat", ["vesper", "dantora"]],
  ["Launch a jewellery boutique", ["lumi-re", "house"]],
  ["Fill the rooms of our hotel", ["house", "lumi-re"]],
  ["Ship a SaaS analytics platform", ["relay", "kelder", "ai-studio"]],
];

describe("layerFor", () => {
  it.each(cases)("maps %s to a close fit", (text, fits) => {
    expect(fits).toContain(layerFor(text)!.slug);
  });

  it("varies between close fits by the business's name", () => {
    const names = ["Bean There", "Crumb & Co", "Morning Loaf", "Grindhouse", "Dough Nut", "Steam", "Kettle Black", "Flour Power"];
    const picked = new Set(names.map((n) => layerFor("a café", n)!.slug));
    expect(picked).toEqual(new Set(["brewns", "vitre"]));
    expect(layerFor("a café", "Steam")).toEqual(layerFor("a café", "Steam"));
  });

  it("is null for an unknown business", () => {
    expect(layerFor("Sell hand-carved wooden spoons")).toBeNull();
    expect(layerFor("")).toBeNull();
  });

  it("keeps every card short, credited and with its ground", () => {
    for (const slug of LAYER_SLUGS) {
      const hit = cases.flatMap(([t]) => ["a", "b", "c", "d", "e", "f"].map((s) => layerFor(t, s)!)).find((l) => l.slug === slug);
      expect(hit, slug).toBeTruthy();
      expect(hit!.text.length).toBeLessThanOrEqual(1000);
      expect(hit!.text).toContain(`inspired by getlayers.ai/layer/${slug}`);
      expect(hit!.text).toMatch(/ground: (silk|waves|fog|none)/);
    }
  });

  it("names no real brand", () => {
    const brands = /\b(apple|nike|tesla|ferrari|stripe|vercel|notion|airbnb|starbucks|shopify|chanel|gucci|rolex|hermes|spotify|uber|figma|openai)\b/i;
    for (const [text] of cases) expect(layerFor(text)!.text).not.toMatch(brands);
  });
});
