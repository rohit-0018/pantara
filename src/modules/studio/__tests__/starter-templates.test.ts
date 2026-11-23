// The starter templates behind the Studio's Templates row (db/seed/system/cuts-starters.ts, client call 2026-11-13): each cuts through the one door
// with no row dropped, in real types, in phase order, with plain titles and the rows Pantara AI can make marked.
import { describe, it, expect } from "vitest";
import type { Registry } from "@/core/ports/engine";
import { cutFromNamedTemplate } from "@/core/engine/rules";
import { normaliseCut, PHASES, SIMPLE, LIMITS } from "@/core/engine/cut";
import { STARTER_TEMPLATES } from "../../../../db/seed/system/cuts-starters";
import { JOB_TYPES } from "../../../../db/seed/system/fields";

const registry: Registry = JOB_TYPES.map((j) => ({ code: j.code, field: j.field, name: j.name, active: !j.gap }));
const real = new Set(JOB_TYPES.filter((j) => !j.gap).map((j) => j.code));
const made = (rows: ReturnType<typeof normaliseCut>) => rows.filter((r) => r.ai && r.ai.kind !== "website preview");

describe("the starter templates", () => {
  it("are 15 to 20, each labelled starter- and found by no typed sentence", () => {
    expect(STARTER_TEMPLATES.length).toBeGreaterThanOrEqual(15);
    expect(STARTER_TEMPLATES.length).toBeLessThanOrEqual(20);
    expect(new Set(STARTER_TEMPLATES.map((t) => t.label)).size).toBe(STARTER_TEMPLATES.length);
    for (const t of STARTER_TEMPLATES) { expect(t.label).toMatch(/^starter-/); expect(t.matches).toEqual([t.label]); }
  });

  for (const t of STARTER_TEMPLATES) {
    it(`${t.label} cuts whole: real codes, earlier dependencies, plain titles, three or more rows for Pantara AI`, () => {
      const out = normaliseCut(t.rows, registry);
      expect(out.length, "no row dropped").toBe(t.rows.length);
      expect(out.length).toBeGreaterThanOrEqual(10);
      expect(out.length).toBeLessThanOrEqual(LIMITS.rows);
      expect(out.map((r) => r.title), "as written").toEqual(t.rows.map((r) => r.title));
      const phase = out.map((r) => PHASES.indexOf(r.phase!));
      expect(phase, "phases in order").toEqual([...phase].sort((a, b) => a - b));
      for (const r of out) {
        expect(r.gap ? r.typeCode === "GAP" : real.has(r.typeCode), `${r.title}: a real code or a gap row`).toBe(true);
        expect(r.dependsOn.every((d) => d < r.seq), `${r.title} waits only on earlier rows`).toBe(true);
        expect(r.title.split(/\s+/).length, `${r.title} is plain`).toBeLessThanOrEqual(SIMPLE.titleWords);
        expect(r.title, "no figures").not.toMatch(/\d/);
        expect(r.criteria!.length, `${r.title} checks`).toBeGreaterThanOrEqual(2);
        expect(r.criteria!.length).toBeLessThanOrEqual(SIMPLE.criteria);
      }
      expect(made(out).length, "rows Pantara AI makes").toBeGreaterThanOrEqual(3);
      expect(made(out).length).toBeLessThanOrEqual(8);
      const picked = cutFromNamedTemplate({ objective: t.title, registry, templates: [{ ...t, source: "platform" }] }, t.label);
      expect(picked?.outcome === "answered" && picked.rows.length, "picked by name, its title as said").toBe(out.length);
    });
  }

  it("price every non-capital row, no capital row, and no template at one price on more than half its rows (client call 2026-11-13)", () => {
    for (const t of STARTER_TEMPLATES) {
      const out = normaliseCut(t.rows, registry);
      for (const r of out) expect(r.field === "CP" ? r.estimate === undefined : Number(r.estimate?.minor) > 0, `${t.label}: ${r.title}`).toBe(true);
      const counts = new Map<string, number>();
      for (const r of out) if (r.estimate) counts.set(r.estimate.minor, (counts.get(r.estimate.minor) ?? 0) + 1);
      expect(Math.max(...counts.values()), `${t.label} prices vary`).toBeLessThanOrEqual(out.length / 2);
    }
  });
});
