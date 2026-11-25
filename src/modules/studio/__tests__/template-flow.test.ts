// The Studio's template cards and their guided questions (Kirill 2026-11-22): a card's estimate from settled work or the per-brick band, the
// steps a template asks, and the first message the answers make, which must still cut from the template that was picked.
import { describe, it, expect } from "vitest";
import type { CutRow, CutTemplate, Registry } from "@/core/ports/engine";
import { rulesEngine, fits, clears } from "@/core/engine/rules";
import { CUT_TEMPLATES } from "../../../../db/seed/system/cuts";
import { CUT_QUESTIONS } from "../../../../db/seed/system/cut-questions";
import { BASE_TEMPLATES } from "../../../../db/seed/system/cuts-base";
import { FIELDS, JOB_TYPES } from "../../../../db/seed/system/fields";
import { estimateOf, toCard, byOrder, compact, type Typical } from "../ui/templates/shape";
import { sceneOf } from "../ui/templates/scene";
import { stepsFor, startAnswers, briefOf, answerLabel, GENERAL } from "../ui/templates/flow";

const open = new Set<string>(FIELDS.filter((f) => f.open).map((f) => f.id));
const registry: Registry = JOB_TYPES.filter((j) => open.has(j.field)).map((j) => ({ code: j.code, field: j.field, name: j.name, active: !j.gap }));
const all: CutTemplate[] = [...CUT_TEMPLATES.map((t) => ({ ...t, source: "platform", questions: CUT_QUESTIONS[t.label] ?? [] })), ...BASE_TEMPLATES.map((t) => ({ ...t, source: "platform" }))];
const cut = (objective: string) => rulesEngine.decompose({ objective, registry, templates: all });
const row = (seq: number, field: string, phase: CutRow["phase"], dependsOn: number[] = []): CutRow => ({ seq, typeCode: "X", field, title: `Step ${seq}`, dependsOn, phase });
const settled = (p25: number, p50: number, p75: number, weeks: number | null = null, n = 5): Typical => ({ p25: BigInt(p25), p50: BigInt(p50), p75: BigInt(p75), weeks, thin: false, n });

describe("a template card's estimate", () => {
  it("sums each brick's band by phase when no field has settled work, and runs time along the longest chain", () => {
    const e = estimateOf([row(1, "LE", "ground"), row(2, "FE", "build", [1]), row(3, "SC", "verify", [2]), row(4, "IN", "ship", [1])], "GBP", () => undefined);
    expect(e.cost).toMatchObject({ low: 60_000 + 150_000 + 90_000 + 50_000, high: 180_000 + 450_000 + 260_000 + 150_000, basis: "estimate", n: 0 });
    // chain 1 → 2 → 3 is 2 + 4 + 2 weeks; 1 → 4 is shorter
    expect(e.weeks).toMatchObject({ low: 6, high: 11, basis: "estimate" });
    expect(e.weeks.say).toBe("6 to 11 wks");
  });
  it("takes a field's settled middle half where it has enough work, says so, and leaves capital out of the cost", () => {
    const typical = (f: string) => (f === "FE" ? settled(200_000, 300_000, 400_000, 3, 6) : f === "LE" ? { ...settled(0, 0, 0), thin: true, p50: null, n: 1 } : undefined);
    const e = estimateOf([row(1, "FE", "build"), row(2, "LE", "ground", [1]), row(3, "CP", "ground")], "GBP", typical);
    expect(e.cost).toMatchObject({ low: 200_000 + 60_000, high: 400_000 + 180_000, basis: "mixed", n: 6 });
    expect(estimateOf([row(1, "FE", "build")], "GBP", typical).cost.basis).toBe("settled");
    expect(estimateOf([row(1, "CP", "ground")], "GBP", typical).cost.say).toBe("Raise only");
  });
  it("survives a loop and a dependency on a row that is not there", () => {
    const e = estimateOf([row(1, "PR", "build", [2]), row(2, "PR", "build", [1, 9])], "GBP", () => undefined);
    expect(e.weeks.low).toBeGreaterThanOrEqual(1);
    expect(e.weeks.high).toBeGreaterThan(e.weeks.low);
  });
  it("prints money compactly, with no dash in a range", () => {
    expect(compact(420_000, "GBP")).toBe("£4.2k");
    expect(compact(99_900, "GBP")).toBe("£999");
    expect(compact(123_456_789, "GBP")).toBe("£1.2m");
    const e = estimateOf([row(1, "FE", "build")], "GBP", () => undefined);
    expect(e.cost.say).toBe("£1.5k to £4.5k");
    expect(e.cost.say).not.toMatch(/[–—]|--/);
  });
});

describe("the cards", () => {
  const hues = Object.fromEntries(FIELDS.map((f) => [f.id, { name: f.name, solid: "#123456", deep: "#000000" }]));
  const cards = all.map((t) => toCard({ label: t.label, title: t.title, field_id: t.field, rows: t.rows, questions: null, confidence: t.confidence }, hues, () => undefined, "GBP", t.questions ?? []));
  it("carry the template's name, field, bricks, questions, coverage and a scene for every seeded template", () => {
    for (const c of cards) {
      const t = all.find((x) => x.label === c.label)!;
      expect(c.bricks, c.label).toBe(t.rows.length);
      expect(c.questions.map((q) => q.id), c.label).toEqual((t.questions ?? []).map((q) => q.id));
      expect(c.questions.every((q) => q.options.every((o) => !("drop" in o) && !("add" in o))), `${c.label}: no rows sent to the page`).toBe(true);
      expect(c.coverage).toBe(Math.round(t.confidence * 100));
      expect(c.scene, `${c.label}: a scene of its own, not its field's fallback`).toBe(sceneOf(c.label, "none"));
      expect(c.spread.reduce((a, s) => a + s.n, 0)).toBe(c.bricks);
    }
  });
  it("put starting out first and deep protocol work last; an unknown template after them, surest first", () => {
    const order = [...cards].sort(byOrder).map((c) => c.label);
    expect(order[0]).toBe("company-start");
    expect(order.indexOf("token-launch")).toBeLessThan(order.indexOf("settlement-layer"));
    const odd = [{ label: "zz", coverage: 40, title: "B" }, { label: "yy", coverage: 90, title: "A" }, { label: "company-start", coverage: 10, title: "C" }].sort(byOrder).map((c) => c.label);
    expect(odd).toEqual(["company-start", "yy", "zz"]);
  });
  it("give an unknown template its field's scene", () => {
    expect(sceneOf("a-new-one", "LE")).toBe(sceneOf("company-start", "LE"));
  });
});

describe("the guided questions", () => {
  const card = { questions: [{ id: "entity", ask: "Is there a company for the money to go into?", options: [{ value: "no", label: "Not yet" }, { value: "yes", label: "Yes, it is formed" }] }] };
  it("ask the four general questions, then the template's own, with the template as written ticked", () => {
    const s = stepsFor(card);
    expect(s.map((x) => x.id)).toEqual(["g.type", "g.model", "g.size", "g.place", "entity"]);
    expect(startAnswers(s)).toEqual({ entity: "no" });
    expect(answerLabel(s[3]!, "  Leeds ")).toBe("Leeds");
    expect(answerLabel(s[0]!, "nope")).toBeNull();
  });
  it("send the title alone when nothing changes the template, so the cut is the template itself", () => {
    const s = stepsFor(card);
    expect(briefOf("Raising money, and the paperwork under it", s, startAnswers(s))).toBe("Raising money, and the paperwork under it");
  });
  it("put the general answers on one line and each changed own answer after it", () => {
    const s = stepsFor(card);
    const b = briefOf("Raising money", s, { "g.type": "new", "g.model": "web", "g.size": "few", "g.place": "Leeds", entity: "yes" });
    expect(b).toBe("Raising money\nBusiness: New, from zero · Runs: Online only · Team: 2 to 5 people · Based in: Leeds\nIs there a company for the money to go into? Yes, it is formed.");
    expect(b).not.toMatch(/[–—]|--/);
  });
  const stepsOf = (t: CutTemplate) => stepsFor({ questions: (t.questions ?? []).map((q) => ({ id: q.id, ask: q.ask, options: q.options.map((o) => ({ value: o.value, label: o.label })) })) });
  const generalSets = (steps: ReturnType<typeof stepsFor>) => GENERAL[0]!.options.map((_, i) => ({ ...startAnswers(steps), ...Object.fromEntries(GENERAL.map((g) => [g.id, g.options[i % g.options.length]!.value])) }));
  it("send the title alone when no model cuts, so Pantara's own rules build the template as written", () => {
    for (const t of all) {
      const steps = stepsOf(t);
      for (const a of generalSets(steps)) expect(briefOf(t.title, steps, { ...a, [steps.at(-1)!.id]: steps.at(-1)!.options.at(-1)!.value }, false)).toBe(t.title);
    }
  });
  it("never pull the cut towards another template with a general answer, where the rules find the template from its own title", async () => {
    // the model's fallback when it is out of reach is the rules' bar: the general words must leave each template where its title put it
    let checked = 0;
    for (const t of all.filter((x) => fits(x.title, all).some((h) => h.t.label === x.label && clears(h, "floor")))) {
      const steps = stepsOf(t);
      for (const a of [...generalSets(steps), { ...startAnswers(steps), "g.type": "client", "g.place": "Leeds, United Kingdom" }]) {
        const brief = briefOf(t.title, steps, a);
        const r = await cut(brief);
        expect(r.outcome === "answered" && r.label, `${t.label}: ${brief}`).toBe(t.label);
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(60);
  });
});

// coverage is what Pantara can take on today (client call 2026-11-24, 24:14: "60% coverage … is rubbish"), not the template's match confidence
import { coverageOf } from "../ui/templates/shape";
import { STARTER_TEMPLATES } from "../../../../db/seed/system/cuts-starters";
describe("coverage", () => {
  const row = (seq: number, field: string, typeCode: string, extra: Record<string, unknown> = {}) => ({ seq, field, typeCode, title: "x", dependsOn: [], ...extra }) as never;
  it("counts bricks Pantara AI makes or whose kind of work is open in an open field", () => {
    const open = { fields: new Set(["FE", "LG"]), types: new Set(["FE.BUILD"]) };
    expect(coverageOf([row(1, "FE", "FE.BUILD"), row(2, "FE", "FE.GONE"), row(3, "XX", "XX.A", { ai: { kind: "copy" } }), row(4, "LG", "", { gap: true })], open)).toBe(75);
    expect(coverageOf([], open)).toBe(0);
  });
  it("every seeded platform template, starters included, is whole against the seeded fields and kinds of work", () => {
    const open = { fields: new Set(FIELDS.filter((f) => f.open).map((f) => f.id)), types: new Set(JOB_TYPES.map((t) => t.code)) };
    const seeded = [...all, ...STARTER_TEMPLATES.map((t) => ({ ...t, source: "platform" as const }))];
    expect(seeded.length).toBeGreaterThan(20);
    for (const t of seeded) expect(coverageOf(t.rows as CutRow[], open), t.label).toBe(100);
  });
});
