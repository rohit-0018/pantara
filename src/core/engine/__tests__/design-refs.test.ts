// Style layers (owner 2026-12-03): a business's kind picks close-fitting layers, its name varies between them, and each card stays short and credited.
import { describe, it, expect } from "vitest";
import { layerFor, LAYER_SLUGS } from "../design-refs";

const cases: [string, string[]][] = [
  ["Open a café in Leeds", ["brewns", "vitre"]],
  ["Grow my family law firm", ["calder-venn", "folio"]],
  ["Bookkeeping and tax for small firms", ["kelder", "ledger", "calder-venn"]],
  ["A dental clinic in Bristol", ["dantora", "vesper"]],
  ["A yoga and massage retreat", ["vesper", "dantora", "hush"]],
  ["Launch a jewellery boutique", ["lumi-re", "house"]],
  ["Fill the rooms of our hotel", ["house", "lumi-re", "noir"]],
  ["Ship a SaaS analytics platform", ["ledger", "bento", "kelder"]],
  ["A publisher of poetry books", ["folio", "raster"]],
  ["A streetwear label", ["slab", "carnival"]],
  ["A kids' party company", ["plump"]],
  ["Grooming for dogs and cats", ["plump"]],
  ["A habit-tracking app", ["relay", "bento", "prism", "ai-studio"]],
  ["An architects' practice", ["raster", "house"]],
  ["A street food festival", ["carnival", "slab", "prism"]],
  ["A cocktail bar and jazz nights", ["noir", "prism", "hearth"]],
  ["A small-batch gin distillery", ["hearth", "vitre"]],
  ["Logistics analytics for B2B teams", ["ledger", "bento", "kelder"]],
  ["Handmade candles and linen for the home", ["hush", "hearth"]],
  ["A live music venue", ["noir", "prism", "ai-studio"]],
];
const SEEDS = ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j", "k", "l"];
const NEW = ["folio", "slab", "plump", "bento", "raster", "carnival", "noir", "hearth", "ledger", "hush", "prism"];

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

  it("picks among the calm layers for an unknown business, the same one for the same name, and none for an empty brief", () => {
    const picked = new Set(SEEDS.map((s) => layerFor("Sell hand-carved wooden spoons", s)!.slug));
    expect(picked.size).toBeGreaterThan(3);
    for (const bad of ["carnival", "plump", "slab", "prism", "hush"]) expect(picked).not.toContain(bad);
    expect(layerFor("Sell wooden spoons", "Spoonwright")).toEqual(layerFor("Sell wooden spoons", "Spoonwright"));
    expect(layerFor("")).toBeNull();
  });

  it("picks each new layer for a business it fits (owner 2026-12-05)", () => {
    const seen = new Set(cases.flatMap(([t]) => SEEDS.map((s) => layerFor(t, s)!.slug)));
    for (const slug of NEW) expect(seen, slug).toContain(slug);
  });

  it("never gives a serious business a playful layer, nor glass to health, law or money (owner 2026-12-05)", () => {
    const never: [string, string[]][] = [
      ["Grow my family law firm", ["carnival", "plump", "slab", "prism", "hush"]],
      ["Solicitors for a children's charity's events", ["carnival", "plump", "prism"]],
      ["Wealth management and tax advice", ["carnival", "plump", "prism", "hush"]],
      ["A dental clinic for kids", ["prism", "carnival"]],
      ["A busy accountants' office with dashboards", ["hush", "prism", "plump"]],
    ];
    for (const [t, bad] of never) for (const s of [...SEEDS, "Harlow & Pike", "Ledgerline"]) expect(bad, `${t} / ${s}`).not.toContain(layerFor(t, s)!.slug);
  });

  it("never gives a serious business the kit does not name a playful layer (review 2026-12-05)", () => {
    const briefs = ["A funeral directors in Leeds", "Construction and civil engineering firm", "A primary school", "Mortgage broker", "A security guard company", "Third-party risk platform for banks", "Political party campaign", "A children hospital charity", "Third party administrator", "Party wall surveyors", "Party-wall surveyors", "Labour party office", "Green party office", "Conservative party association"];
    for (const t of briefs) for (const s of [...SEEDS, "Harlow & Pike", "Ledgerline"]) expect(["carnival", "plump", "slab", "prism", "hush"], `${t} / ${s}`).not.toContain(layerFor(t, s)!.slug);
    for (const s of SEEDS) expect(["carnival", "plump", "slab"], s).not.toContain(layerFor("Event-driven backend platform", s)!.slug); // a software brief may take Prism
  });

  it("keeps a business's layer on a remake", () => {
    for (const [t] of cases) expect(layerFor(t, "Northwind")!.slug).toBe(layerFor(t, "Northwind")!.slug);
  });

  it("asks the calm layer for a visible edge on every control, and the glass layer for a solid fallback", () => {
    const hush = SEEDS.map((s) => layerFor("A yoga and massage retreat", s)!).find((l) => l.slug === "hush")!;
    expect(hush.text).toMatch(/visible 1px edge or ring of at least 3:1/);
    expect(hush.text).toMatch(/never shown by shadow alone/);
    expect(hush.text).toMatch(/4\.5:1/);
    const prism = SEEDS.map((s) => layerFor("A habit-tracking app", s)!).find((l) => l.slug === "prism")!;
    expect(prism.text).toMatch(/prefers-reduced-transparency/);
    expect(prism.text).toMatch(/3 elements a screen at most/);
  });

  it("keeps every card short, credited and with its ground", () => {
    for (const slug of LAYER_SLUGS) {
      const hit = cases.flatMap(([t]) => SEEDS.map((s) => layerFor(t, s)!)).find((l) => l.slug === slug);
      expect(hit, slug).toBeTruthy();
      expect(hit!.text.length).toBeLessThanOrEqual(1000);
      if (NEW.includes(slug)) expect(hit!.text).not.toMatch(/getlayers/);
      else expect(hit!.text).toContain(`inspired by getlayers.ai/layer/${slug}`);
      expect(hit!.text).toMatch(/ground: (silk|fog|cells|none)/);
    }
  });

  it("names no real brand", () => {
    const brands = /\b(apple|nike|tesla|ferrari|stripe|vercel|notion|airbnb|starbucks|shopify|chanel|gucci|rolex|hermes|spotify|uber|figma|openai)\b/i;
    for (const [text] of cases) expect(layerFor(text)!.text).not.toMatch(brands);
  });
});
