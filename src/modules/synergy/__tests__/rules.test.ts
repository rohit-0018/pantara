// Synergy's rules that need no database (design/59): the data it is seeded with names real industries and fields; nothing about who someone
// is can be a factor; no plan or payment is an input; strength, reasons and outside options say what they should; Ideas, the shortlist
// and the brief read Synergy as they say.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { FACTORS, FACT_NAMES, PROTECTED, strengthOf, topReasons, stageOfRaise, KIND_WORDS, LINK_KINDS } from "../factors";
import { SUPPLY, NEEDS, COMPLEMENTS, FACTORS as SEEDED } from "../../../../db/seed/system/synergy";
import { INDUSTRY_BRACKETS } from "../../../../db/seed/system/industries";
import { FIELDS } from "../../../../db/seed/system/fields";
import { outsideOptions } from "../queries";
import { ideasFromSynergy } from "@/modules/projects/ideas";
import { weigh, type Asker } from "@/modules/jobs/shortlist";
import { SECTION_WORDS } from "@/modules/projects/briefs";

const here = (f: string) => readFileSync(join(__dirname, "..", f), "utf8");
const words = (s: string) => s.replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase().split(/[^a-z]+/).filter(Boolean);
const industries = new Set([...INDUSTRY_BRACKETS.map((b) => b.id), ...INDUSTRY_BRACKETS.flatMap((b) => b.subs.map((s) => s.id))]);
const fields = new Set(FIELDS.map((f) => f.id));

describe("the supply map, needs and pairs are data on the real lists", () => {
  // @spec Checklist 90 · a supply map written by hand for the 20 brackets, stored as data
  it("names only industries and fields that exist, and covers every bracket", () => {
    for (const [seller, buyer, w] of SUPPLY) { expect(industries.has(seller), seller).toBe(true); expect(industries.has(buyer), buyer).toBe(true); expect(w).toBeGreaterThan(0); expect(w).toBeLessThanOrEqual(10); }
    for (const [industry, fs] of NEEDS) { expect(industries.has(industry), industry).toBe(true); for (const f of fs) expect(fields.has(f), `${industry} needs ${f}`).toBe(true); }
    for (const [a, b] of COMPLEMENTS) { expect(industries.has(a), a).toBe(true); expect(industries.has(b), b).toBe(true); expect(a).not.toBe(b); }
    const bracketOf = (id: string) => id.split(".")[0];
    for (const b of INDUSTRY_BRACKETS) {
      expect(SUPPLY.some(([s, x]) => bracketOf(s) === b.id || bracketOf(x) === b.id), `${b.id} on the supply map`).toBe(true);
      expect(NEEDS.some(([i]) => bracketOf(i) === b.id), `${b.id} has needs`).toBe(true);
    }
    expect(INDUSTRY_BRACKETS).toHaveLength(20);
  });

  // @spec Checklist 90 · the chain the client named: farm, food maker, wholesaler, café
  it("holds the farm to café chain", () => {
    const has = (s: string, b: string) => SUPPLY.some(([x, y]) => x === s && y === b);
    expect(has("farming.crops", "manufacturing.food-drink")).toBe(true);
    expect(has("manufacturing.food-drink", "wholesale.food-drink")).toBe(true);
    expect(has("wholesale.food-drink", "hospitality.cafes")).toBe(true);
  });

  it("seeds the engine's own factors", () => { expect(SEEDED).toBe(FACTORS); });
});

describe("fair: nothing about who someone is", () => {
  // @spec Checklist 95.3 · never age, gender, ethnicity, religion or photos
  it("no factor and no fact is a protected trait", () => {
    const bad = (w: string) => PROTECTED.some((p) => w === p || (p.length > 4 && w.startsWith(p)) || w === `${p}s`);
    for (const f of FACTORS) for (const w of [...words(f.key), ...words(f.label)]) expect(bad(w), `${f.key}: ${w}`).toBe(false);
    for (const n of FACT_NAMES) for (const w of words(n)) expect(bad(w), n).toBe(false);
  });
  it("the facts loader never reads a picture, a birth date, gender, religion or background", () => {
    const src = here("facts.ts").split("\n").filter((l) => !l.trim().startsWith("//")).join("\n");
    expect(src).not.toMatch(/"(?:[a-z]+\.)?(picture|photo|face|birth\w*|date_of_birth|gender|sex|religion|ethnicity|nationality|age)"/);
  });
});

describe("not for sale", () => {
  // @spec Checklist 95.4 · no one can pay to rank higher
  it("no plan, payment or premium is read by the engine", () => {
    for (const n of FACT_NAMES) expect(n).not.toMatch(/plan|premium|credit|paid|subscri/i);
    for (const f of ["facts.ts", "compute.ts", "factors.ts"]) {
      const src = here(f).split("\n").filter((l) => !/^\s*(\/\/|\*|\/\*\*)/.test(l)).join("\n");
      // a company's paid plan, credits or subscription is never selected (a studio plan's rows are work it needs, and are read)
      expect(src, f).not.toMatch(/"[a-z]+\.(plan|plan_code|plan_until|premium\w*|credits\w*|investor_tier)"/);
      expect(src, f).not.toMatch(/select\(\[[^\]]*"(plan|plan_code|premium\w*|credits\w*)"/);
      expect(src, f).not.toMatch(/selectFrom\("(subscriptions|credit_\w+|plan_payments)/);
      expect(src, f).not.toMatch(/planOf|viewerPlan|premiumOf|investorPro\(/);
    }
  });
});

describe("strength and reasons", () => {
  it("grows with the reasons, never past 100, and keeps the three strongest", () => {
    const r = (points: number, says = `${points}`) => ({ factor: "skills" as const, points, says });
    expect(strengthOf([])).toBe(0);
    expect(strengthOf([r(10)])).toBeLessThan(strengthOf([r(10), r(10)]));
    expect(strengthOf([r(500)])).toBeLessThanOrEqual(100);
    expect(strengthOf([r(30)], 1.5)).toBeGreaterThan(strengthOf([r(30)], 0.6));
    expect(topReasons([r(1), r(9), r(5), r(7)]).map((x) => x.points)).toEqual([9, 7, 5]);
  });
  it("names a raise's stage from its words", () => {
    expect(stageOfRaise("Seed round for a bakery")).toBe("Seed");
    expect(stageOfRaise("Our Series A")).toBe("Series A");
    expect(stageOfRaise("new oven")).toBeNull();
  });
  it("says every kind in plain words", () => {
    for (const k of LINK_KINDS) expect(`${KIND_WORDS[k].title} ${KIND_WORDS[k].one}`).not.toMatch(/\b(LLM|model|prompt|synergy_|null|undefined)\b/i);
  });
});

describe("options outside Pantara", () => {
  // @spec Checklist 95.7 · plain search links, nothing paid, nothing about the member
  it("are plain searches for the work, on public sites", () => {
    const o = outsideOptions("Bakeries", "London");
    expect(o.map((x) => new URL(x.href).host)).toEqual(["duckduckgo.com", "www.openstreetmap.org", "find-and-update.company-information.service.gov.uk"]);
    expect(o[0]!.href).toContain("Bakeries%20London");
    expect(outsideOptions("  ", null)).toEqual([]);
  });
});

describe("Synergy in Ideas, the shortlist and the brief", () => {
  const helper = (fieldId: string | null, strength: number, o: Partial<{ companyId: string; added: boolean; metAt: string | null }> = {}) =>
    ({ companyId: o.companyId ?? `c-${fieldId}`, name: "Oak Studio", fieldId, strength, says: "They work in Design, which you need", added: o.added ?? false, metAt: o.metAt ?? null, linkId: "l1" });
  const name = (id: string) => ({ GD: "Design", FE: "Front end", BK: "Bookkeeping", LE: "Legal" } as Record<string, string>)[id] ?? null;

  // @spec Checklist 93.3 · people the owner knows feed Ideas
  it("an idea per new field from someone known, three at most, never for a field the project already has", () => {
    const ideas = ideasFromSynergy([helper("GD", 80, { added: true, metAt: "a trade fair" }), helper("FE", 50), helper("BK", 30), helper("LE", 45), helper(null, 90), helper("XX", 90), helper("GD", 60)],
      new Set(["LE"]), name, () => null);
    expect(ideas.map((i) => i.fieldId)).toEqual(["GD", "FE"]);
    expect(ideas[0]).toMatchObject({ key: "synergy:c-GD:GD", sure: "high", who: "people", evidenceHref: "/network/links#l-l1" });
    expect(ideas[0]!.evidence).toContain("a trade fair");
    expect(ideas[0]!.noticed).toMatch(/^Oak Studio, whom you know, could do Design work/);
  });

  // @spec Checklist 93.5 · the Market's shortlist shows who the owner knows
  it("the shortlist counts someone the owner added, and a strong link's reason", () => {
    const base: Asker = { companyId: "a", offerId: "o", name: "A", askedAt: new Date(), score: null, confirmed: 0, inField: 0, onTime: 0, late: 0, withOwner: 0, vouchedByOwner: false, vouchedByPartners: 0, sameSociety: false, invited: false, price: null };
    const plain = weigh(base, { price: 100n, fieldName: "Design" });
    const known = weigh({ ...base, known: { added: true, metAt: "a trade fair", strength: 64, says: "They work in Design, which you need" } }, { price: 100n, fieldName: "Design" });
    expect(known.points).toBeGreaterThan(plain.points);
    expect(known.reasons).toContain("You added them; you met at a trade fair");
    expect(known.reasons).toContain("They work in Design, which you need");
    expect(known.reasons.join(" ")).not.toContain("New on Pantara");
  });

  // @spec Checklist 93.8 · the weekly brief lists new links
  it("the brief has a section for new links", () => { expect(SECTION_WORDS.links).toBe("People worth knowing"); });
});
