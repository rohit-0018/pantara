// The two lists as data (client checklist, Part 6 items 73-77): 20 industry brackets with their sub-brackets and their codes, 13 field
// brackets with sub-brackets, today's fields moved into them, Capital and Introductions retired; and the pure rules over them.
import { describe, it, expect } from "vitest";
import { INDUSTRY_BRACKETS, INDUSTRIES } from "../../db/seed/system/industries";
import { FIELD_BRACKETS, FIELDS, FIELD_MOVES, JOB_TYPES } from "../../db/seed/system/fields";
import { TEMPLATE_INDUSTRIES } from "../../db/seed/system/template-industries";
import { industriesForCodes, nearestIndustry, wordsKey, industryRank, codeDigits } from "@/core/industries";

describe("industries", () => {
  // @spec client checklist · 73 "Replace it with these 20 brackets"
  it("are the client's 20 brackets, in the client's order, each with its sub-brackets", () => {
    expect(INDUSTRY_BRACKETS.map((b) => b.name)).toEqual([
      "Farming, fishing and forestry", "Energy, mining and utilities", "Manufacturing", "Construction and trades", "Property",
      "Wholesale, import and export", "Shops and online stores", "Hospitality and food service", "Transport, travel and motor",
      "Technology and software", "Crypto and digital assets", "Finance and insurance", "Professional services", "Marketing, media and creative",
      "Health and care", "Beauty, fitness and wellbeing", "Education and childcare", "Sport, arts and leisure", "Home and personal services",
      "Charities, community and public sector",
    ]);
    // the sub-bracket counts as the checklist lists them
    expect(INDUSTRY_BRACKETS.map((b) => b.subs.length)).toEqual([5, 6, 8, 6, 5, 5, 7, 6, 6, 6, 6, 6, 6, 7, 7, 6, 6, 5, 7, 5]);
    expect(INDUSTRIES).toHaveLength(121);
    expect(new Set(INDUSTRIES.map((i) => i.id)).size).toBe(INDUSTRIES.length);
    for (const i of INDUSTRIES) expect(i.id.startsWith(`${i.bracket}.`), i.id).toBe(true);
    expect(INDUSTRIES.find((i) => i.id === "shops.marketplace")?.name).toMatch(/Amazon, Etsy, eBay/);
  });
  // @spec client checklist · 74.2 "Each sub-bracket is matched to the official industry codes (UK SIC, EU NACE, US NAICS)"
  it("match every sub-bracket to UK SIC 2007, EU NACE Rev.2 and US NAICS 2022 codes of the right shape", () => {
    for (const i of INDUSTRIES) {
      expect(i.sic.length, `${i.id} SIC`).toBeGreaterThan(0);
      expect(i.nace.length, `${i.id} NACE`).toBeGreaterThan(0);
      expect(i.naics.length, `${i.id} NAICS`).toBeGreaterThan(0);
      for (const c of i.sic) expect(c, i.id).toMatch(/^\d{2,5}$/); // SIC 2007: a division to a five-digit subclass
      for (const c of i.nace) expect(c, i.id).toMatch(/^\d{2}(\.\d{1,2})?$/); // NACE Rev.2: 56, 56.1 or 56.10
      for (const c of i.naics) expect(c, i.id).toMatch(/^\d{2,6}$/);
    }
    const cafes = INDUSTRIES.find((i) => i.id === "hospitality.cafes")!;
    expect(cafes.sic).toContain("56102"); expect(cafes.nace).toContain("56.10"); expect(cafes.naics).toContain("722515");
  });
  // @spec client checklist · 74.2 "a company's registered codes fill in its industry automatically"
  it("turn registered codes into sub-brackets, the longest matching code winning", () => {
    expect(industriesForCodes([{ scheme: "sic", code: "56102" }], INDUSTRIES)).toEqual(["hospitality.cafes"]);
    expect(industriesForCodes([{ scheme: "sic", code: "62012" }, { scheme: "sic", code: "56102" }], INDUSTRIES)).toEqual(["technology.software", "hospitality.cafes"]);
    expect(industriesForCodes([{ scheme: "nace", code: "56.10" }], INDUSTRIES)[0]).toMatch(/^hospitality\./);
    expect(industriesForCodes([{ scheme: "naics", code: "722515" }], INDUSTRIES)).toEqual(["hospitality.cafes"]);
    expect(industriesForCodes([{ scheme: "sic", code: "99999" }], INDUSTRIES)).toEqual([]);
    expect(codeDigits("56.10")).toBe("5610");
  });
  // @spec client checklist · 74.4 "Something else takes a few words, and Pantara AI files it under the nearest sub-bracket"
  it("file a member's own words under the nearest sub-bracket by rule, and key the same words the same way", () => {
    const choices = INDUSTRY_BRACKETS.flatMap((b) => b.subs.map((s) => ({ id: s.id, name: s.name, bracket: b.name })));
    expect(nearestIndustry("Specialty coffee roastery", choices)).toBe("hospitality.cafes");
    expect(nearestIndustry("dog walking", choices)).toBe("home.pets");
    expect(nearestIndustry("solar panel installers", choices)).toBe("energy.renewables");
    expect(nearestIndustry("zzz qqq", choices)).toBeNull();
    expect(wordsKey("Dog walkers")).toBe(wordsKey("dog walker"));
    expect(wordsKey("Escape rooms")).toBe(wordsKey("escape room"));
  });
  // @spec client checklist · 74.5 "A sub-bracket without its own template uses its bracket's template. Templates are written for the UK first"
  it("rank templates: the company's own sub-bracket, then its bracket, then the rest; every template is tagged with real ids", () => {
    const mine = { subs: ["hospitality.cafes"], brackets: ["hospitality"] };
    expect(industryRank(["hospitality.cafes"], mine)).toBe(0);
    expect(industryRank(["hospitality.pubs"], mine)).toBe(1);
    expect(industryRank(["hospitality"], mine)).toBe(1);
    expect(industryRank(["crypto.defi"], mine)).toBe(2);
    const known = new Set([...INDUSTRIES.map((i) => i.id), ...INDUSTRY_BRACKETS.map((b) => b.id)]);
    // a template for any business (a raise, starting a company, a research report) carries no tag and ranks with the rest
    expect(Object.values(TEMPLATE_INDUSTRIES).filter((t) => t.length > 0).length).toBeGreaterThan(30);
    for (const [label, tags] of Object.entries(TEMPLATE_INDUSTRIES)) {
      for (const t of tags) expect(known.has(t), `${label}: ${t}`).toBe(true);
    }
  });
});

describe("fields of work", () => {
  // @spec client checklist · 75 "13 brackets with sub-brackets as data"
  it("are 13 brackets, each with sub-brackets, ids of two capital letters so a job's code still carries its field", () => {
    expect(FIELD_BRACKETS).toHaveLength(13);
    const ids = new Set(FIELD_BRACKETS.map((b) => b.id));
    for (const b of FIELD_BRACKETS) expect(FIELDS.filter((f) => f.bracket === b.id).length, b.id).toBeGreaterThan(1);
    for (const f of FIELDS) {
      expect(f.id, f.name).toMatch(/^[A-Z]{2}$/);
      if (f.bracket) expect(ids.has(f.bracket), f.id).toBe(true);
    }
    expect(new Set(FIELDS.map((f) => f.id)).size).toBe(FIELDS.length);
  });
  // @spec client checklist · 77 "Move old fields (PR+FE → Websites and software; SC+IN → IT and security; TK → Finance; RS → Research; CM+LE → Legal; GR → Marketing; CT → Trades)"
  it("move today's fields into the client's brackets, keeping their ids so every job and record still points at them", () => {
    const bracketOf = Object.fromEntries(FIELDS.map((f) => [f.id, f.bracket]));
    expect(bracketOf).toMatchObject({ PR: "software", FE: "software", SC: "it", IN: "it", TK: "finance", RS: "research", CM: "legal", LE: "legal", GR: "marketing", CT: "trades", DS: "design" });
    expect(FIELD_MOVES.map((m) => m.id).sort()).toEqual(["CM", "CT", "DS", "FE", "GR", "IN", "LE", "PR", "RS", "SC", "TK"]);
    for (const t of JOB_TYPES) expect(FIELDS.some((f) => f.id === t.field), t.code).toBe(true); // no job type lost its field
  });
  // @spec client checklist · 77 "Retire Capital (→ Capital tab) and Introductions (→ Synergy) without breaking FKs"
  it("retire Capital to the Capital tab and Introductions to Synergy, kept as rows", () => {
    expect(FIELDS.find((f) => f.id === "CP")).toMatchObject({ retired: "capital", bracket: null });
    expect(FIELDS.find((f) => f.id === "IT")).toMatchObject({ retired: "synergy", bracket: null });
    expect(FIELDS.filter((f) => f.retired).map((f) => f.id).sort()).toEqual(["CP", "IT"]);
  });
  // @spec client checklist · 75 "Licence-needing sub-brackets flagged"
  it("flag the sub-brackets that need a licence", () => {
    const licensed = FIELDS.filter((f) => f.requires).map((f) => f.id);
    for (const id of ["LE", "CM", "SC", "CL", "EL", "IP", "CR", "DP"]) expect(licensed, id).toContain(id);
    expect(FIELDS.find((f) => f.id === "WR")?.requires).toBeNull();
  });
});
