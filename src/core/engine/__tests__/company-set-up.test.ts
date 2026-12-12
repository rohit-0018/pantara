// @spec QA 2026-12-10 #10 · "I have no company" always plans its set-up (a sole-trader registration counts), whatever the cut assumed
import { describe, it, expect } from "vitest";
import { withCompanySetUp, normaliseCut, aiMode } from "../cut";
import { FIELDS, JOB_TYPES } from "../../../../db/seed/system/fields";
import { CUT_TEMPLATES } from "../../../../db/seed/system/cuts";
import { BASE_TEMPLATES } from "../../../../db/seed/system/cuts-base";
import { STARTER_TEMPLATES } from "../../../../db/seed/system/cuts-starters";
import type { CutRow, Registry } from "../../ports/engine";

const registry: Registry = [{ code: "LEG.EW.ENTITY", field: "GN", name: "Entity formation and structuring", active: true }, { code: "GEN.BOOKS", field: "GN", name: "Bookkeeping and accounts", active: true }];
const row = (seq: number, title: string, o: Partial<CutRow> = {}): CutRow => ({ seq, typeCode: "GEN.BOOKS", field: "GN", title, dependsOn: [], ...o });
const SAID = "I want to start a small bookkeeping business in Manchester. I have no company, no business bank account and no website yet.";

describe("a member with no company", () => {
  it("gets a company set-up job when the cut assumed one and planned none", () => {
    const out = withCompanySetUp([row(1, "Business bank account"), row(2, "Website", { dependsOn: [1] })], { objective: SAID }, registry);
    expect(out).toHaveLength(3);
    expect(out[2]).toMatchObject({ seq: 3, typeCode: "LEG.EW.ENTITY", field: "GN", title: "Company set-up", dependsOn: [] });
    expect(out.slice(0, 2)).toEqual([row(1, "Business bank account"), row(2, "Website", { dependsOn: [1] })]);
  });
  it("keeps the plan as it is when it already has the set-up, a sole-trader registration included", () => {
    for (const r of [row(1, "Register as a sole trader"), row(1, "Form the limited company"), row(1, "Legal set-up", { typeCode: "LEG.EW.ENTITY", field: "LE" })]) {
      expect(withCompanySetUp([r, row(2, "Website")], { objective: SAID }, registry)).toHaveLength(2);
    }
  });
  it("reads a No to a question about the company the same way", () => {
    expect(withCompanySetUp([row(1, "Bookkeeping software")], { objective: "Start a bookkeeping business", brief: [{ q: "Do you already have a registered company?", a: "No, not yet" }] }, registry)).toHaveLength(2);
  });
  it("adds nothing when the member has a company or did not say", () => {
    expect(withCompanySetUp([row(1, "Website")], { objective: "Grow my company's bookkeeping clients" }, registry)).toHaveLength(1);
    expect(withCompanySetUp([row(1, "Website")], { objective: "Start a bookkeeping business", brief: [{ q: "Do you have a company?", a: "Yes, a limited company" }] }, registry)).toHaveLength(1);
  });
  it("survives the plan's cap: a full 9-row cut keeps a set-up row in the 9 the cap keeps (review of QA 2026-12-10)", () => {
    const nine = Array.from({ length: 9 }, (_, i) => row(i + 1, `Job ${i + 1}`, { dependsOn: i === 8 ? [8] : [] }));
    const out = withCompanySetUp(nine, { objective: SAID }, registry, 9);
    expect(out).toHaveLength(9);
    expect(out.slice(0, 9).some((r) => r.title === "Company set-up")).toBe(true);
    expect(out.find((r) => r.seq === 8)).toBeDefined(); // a row another waits on is kept; the last free one gives way
    expect(out.find((r) => r.seq === 9)).toBeUndefined();
  });
  it("is not set off by a question about something else, a 'No preference' or a hobby", () => {
    const one = [row(1, "Website")];
    expect(withCompanySetUp(one, { objective: "Start a candle shop", brief: [{ q: "Is your domain registered?", a: "No" }] }, registry)).toHaveLength(1);
    expect(withCompanySetUp(one, { objective: "Start a candle shop", brief: [{ q: "Do you have a registered company?", a: "No preference" }] }, registry)).toHaveLength(1);
    expect(withCompanySetUp(one, { objective: "Sell my candles at fairs; this is not a company, it's a hobby" }, registry)).toHaveLength(1);
  });
});

describe("a company set-up can be taken without a solicitor's licence (status report 2026-12-11, B20)", () => {
  const all: Registry = JOB_TYPES.map((j) => ({ code: j.code, field: j.field, name: j.name, active: !j.gap }));
  it("its type, and every template's row of it, sits in a field that asks for no licence", () => {
    const field = JOB_TYPES.find((j) => j.code === "LEG.EW.ENTITY")!.field;
    expect(FIELDS.find((f) => f.id === field)!.requires).toBeNull();
    const rows = [...CUT_TEMPLATES, ...BASE_TEMPLATES, ...STARTER_TEMPLATES].flatMap((t) => [...t.rows, ...((t as { questions?: { options: { add?: CutRow[] }[] }[] }).questions ?? []).flatMap((q) => q.options.flatMap((o) => o.add ?? []))]);
    const set = rows.filter((r) => r.typeCode === "LEG.EW.ENTITY");
    expect(set.length).toBeGreaterThan(5);
    expect(set.every((r) => r.field === field)).toBe(true);
  });
  it("a filing the model puts in Legal moves; a solicitor's work stays", () => {
    const [a, b, c] = normaliseCut([
      { seq: 1, typeCode: "GAP", gap: true, field: "LE", title: "Company set-up", dependsOn: [] },
      { seq: 2, typeCode: "GAP", gap: true, field: "LE", title: "Company formation and shareholder agreement", dependsOn: [] },
      { seq: 3, typeCode: "GAP", gap: true, field: "LE", title: "Legal review of the lease", dependsOn: [] },
    ], all);
    expect([a!.field, b!.field, c!.field]).toEqual(["GN", "LE", "LE"]);
  });
  it("a firm's own AML registration with HMRC leaves Compliance, which asks for an FCA licence (QA 2026-12-11 #6)", () => {
    const [a, b] = normaliseCut([
      { seq: 1, typeCode: "GAP", gap: true, field: "CM", title: "Anti-money-laundering registration with HMRC", dependsOn: [] },
      { seq: 2, typeCode: "GAP", gap: true, field: "CM", title: "FCA authorisation and AML controls", dependsOn: [] },
    ], all);
    expect([a!.field, b!.field]).toEqual(["GN", "CM"]);
  });
  it("reads HMRC and money laundering from the scope too, and FCA work stays in Compliance (QA 2026-12-12 #33)", () => {
    const [a, b, c] = normaliseCut([
      { seq: 1, typeCode: "GAP", gap: true, field: "CM", title: "Money laundering supervision registration", scope: "Registration with HMRC as the anti-money-laundering supervisor for bookkeeping services.", dependsOn: [] },
      { seq: 2, typeCode: "GAP", gap: true, field: "CM", title: "AML supervision", scope: "Apply to the FCA for authorisation; HMRC is not the supervisor here.", dependsOn: [] },
      { seq: 3, typeCode: "GAP", gap: true, field: "CM", title: "Compliance policies", scope: "Data protection and record keeping.", dependsOn: [] },
    ], all);
    expect([a!.field, b!.field, c!.field]).toEqual(["GN", "CM", "CM"]);
    const [d] = normaliseCut([{ seq: 1, typeCode: "GAP", gap: true, field: "CM", title: "AML training for staff", scope: "HMRC deadlines are tracked separately.", dependsOn: [] }], all);
    expect(d!.field).toBe("CM"); // AML work that is no registration stays in Compliance
  });
  it("a registration with a professional body for AML supervision, with no word HMRC, leaves Compliance too (QA 2026-12-12 #46)", () => {
    const [a, b] = normaliseCut([
      { seq: 1, typeCode: "GAP", gap: true, field: "CM", title: "Accountancy supervision registration", scope: "Register with a professional body such as the ICB or AAT for anti-money-laundering supervision.", dependsOn: [] },
      { seq: 2, typeCode: "GAP", gap: true, field: "CM", title: "AML supervision", scope: "Apply to the FCA for authorisation; ACCA is not the supervisor here.", dependsOn: [] },
    ], all);
    expect([a!.field, b!.field]).toEqual(["GN", "CM"]);
    const [c] = normaliseCut([{ seq: 1, typeCode: "GAP", gap: true, field: "CM", title: "AML training for staff", scope: "Our professional body sets the syllabus.", dependsOn: [] }], all);
    expect(c!.field).toBe("CM");
  });
  it.each(["ICB", "AAT", "ACCA", "ICAEW", "ICAS", "CIMA", "CIOT", "ATT", "AIA", "IPA", "a professional body", "a supervisory accountancy body"])("registering with %s for AML supervision is Other work (QA 2026-12-12 #46)", (body) => {
    const [a] = normaliseCut([{ seq: 1, typeCode: "GAP", gap: true, field: "CM", title: "AML registration", scope: `Register the practice with ${body} for anti-money-laundering supervision.`, dependsOn: [] }], all);
    expect(a!.field).toBe("GN");
  });
  it("a body named beside AML work that is no registration, or beside the FCA, stays in Compliance (QA 2026-12-12 #46)", () => {
    const [a, b, c] = normaliseCut([
      { seq: 1, typeCode: "GAP", gap: true, field: "CM", title: "AML policy review", scope: "Update the AML policy to the ACCA's latest guidance.", dependsOn: [] },
      { seq: 2, typeCode: "GAP", gap: true, field: "CM", title: "AML supervision", scope: "Register with the FCA; the ICAEW is our professional body.", dependsOn: [] },
      { seq: 3, typeCode: "GAP", gap: true, field: "CM", title: "AML registration", scope: "Register for AML supervision; attend the attestation and paid training at Ipanema.", dependsOn: [] },
    ], all);
    expect([a!.field, b!.field, c!.field]).toEqual(["CM", "CM", "CM"]);
  });
  it("Pantara AI still never files one", () => {
    expect(aiMode("GN", "Company set-up")).toBeNull();
    expect(aiMode("GN", "Register the company")).toBeNull();
    expect(aiMode("GN", "Legal wrapper for the DAO", { typeCode: "LEG.EW.ENTITY" } as never)).toBeNull();
  });
});
