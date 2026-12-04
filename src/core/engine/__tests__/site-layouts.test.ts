// Page plans (owner 2026-12-03, ADR-026): one recipe per business kind, seeded variants, a short text naming only kit layouts.
import { describe, it, expect } from "vitest";
import { planFor } from "../site-layouts";
import { SITE_KIT } from "../site-craft";
import { brief } from "../work";

const KINDS = { "Open a cafe and roastery": "food", "A bike shop with servicing": "shop", "A yoga and massage salon": "service", "A boutique hotel by the sea": "rooms", "Fintech SaaS for invoices": "firm", "A dog walker": "default" };
const SEEDS = ["Ferrow Coffee", "Spoke & Chain", "Northwind", "Mia Café", "Clay & Tide", "Kodagu Dusk", "Ember & Oak", "Velo Motors"];

describe("the page plan", () => {
  it("picks one recipe by business kind, always ending in the footer", () => {
    for (const [b, kind] of Object.entries(KINDS)) {
      const p = planFor(b, "Northwind");
      expect(p.kind, b).toBe(kind);
      expect(p.steps.at(-1)).toBe("foot");
      expect(p.text).toMatch(/Leave out a layout whose content the brief does not give; at most 8 photo slots/);
    }
  });

  it("is the same for the same seed and varies across seeds", () => {
    for (const b of Object.keys(KINDS)) {
      expect(planFor(b, "Ferrow Coffee").text).toBe(planFor(b, "Ferrow Coffee").text);
      expect(new Set(SEEDS.map((s) => planFor(b, s).text)).size, b).toBeGreaterThan(2);
    }
  });

  it("stays short and within the photo budget", () => {
    for (const b of Object.keys(KINDS)) for (const s of SEEDS) {
      expect(planFor(b, s).text.length).toBeLessThanOrEqual(1_850);
      expect(planFor(b, s).photos, `${b} / ${s}`).toBeLessThanOrEqual(8);
    }
    expect(planFor("Fintech SaaS", "Northwind").photos).toBe(0);
    expect(planFor("Fintech SaaS", "Northwind").text).not.toMatch(/>photo slot|\{\{photo/);
  });

  it("names only classes the kit styles", () => {
    for (const b of Object.keys(KINDS)) for (const s of SEEDS) {
      const t = planFor(b, s).text;
      const classes = [...t.matchAll(/class="([^"]+)"/g)].flatMap((m) => m[1]!.split(/\s+/)).concat([...t.matchAll(/(?<![\w-])(k-[a-z-]+)\b/g)].map((m) => m[1]!));
      for (const c of new Set(classes)) expect(SITE_KIT, c).toContain(`.${c}`);
    }
  });

  it("names one main scroll moment the kit has, mid-page, within the photo budget (ADR-028)", () => {
    const seen = new Set<string>();
    for (const b of Object.keys(KINDS)) for (const s of SEEDS) {
      const p = planFor(b, s);
      seen.add(p.moment);
      const named = ["k-gallery", "k-parallax", "k-reveal", "k-pin"].filter((k) => p.text.includes(k));
      expect(named, `${b} / ${s}`).toHaveLength(1);
      expect(named[0]).toBe(`k-${p.moment}`);
      const at = p.moment === "parallax" ? p.steps.indexOf("band") : p.moment === "reveal" ? p.steps.lastIndexOf("split") : p.steps.indexOf(p.moment as "gallery" | "pin");
      expect(at, `${b} / ${s}`).toBeGreaterThan(0);
      expect(at).toBeLessThan(p.steps.length - 1);
      if (p.moment === "gallery") expect(p.steps).not.toContain("band");
    }
    expect(seen).toEqual(new Set(["gallery", "parallax", "reveal", "pin"]));
    expect(planFor("Fintech SaaS", "Northwind").moment).toBe("pin");
  });

  it("reaches a site's brief, and no other piece's", () => {
    const base = { objective: "Open a cafe", title: "Website", what: null, scope: null, criteria: [], visual: false, company: "Ferrow Coffee" };
    expect(brief({ ...base, site: "website" })).toContain(planFor("Open a cafe ", "Ferrow Coffee").text);
    expect(brief(base)).not.toContain("Page plan");
  });
});
