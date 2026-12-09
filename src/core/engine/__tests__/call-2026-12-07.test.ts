// @spec client call 2026-12-07 · "no" is context not a refusal; everyday business job types
import { describe, it, expect } from "vitest";
import { normaliseCut, aiMode, FORMAT_RULES } from "../cut";
import { STANDARD_LINE } from "@/modules/agent/loop";
import { JOB_TYPES, FIELDS } from "../../../../db/seed/system/fields";

const registry = JOB_TYPES.map((j) => ({ code: j.code, field: j.field, name: j.name, active: !j.gap }));

describe("not having something is not declining it", () => {
  it("the questions and the cut both say so", () => {
    expect(STANDARD_LINE).toMatch(/Not having one is not declining it/);
    expect(STANDARD_LINE).toMatch(/never assume no/);
    expect(FORMAT_RULES).toMatch(/Not having something is not declining it.*unless the member says they do not want them/);
  });
});

describe("everyday business job types", () => {
  it.each([
    ["LEG.EW.EMPLOY", "LE"], ["LEG.EW.LEASE", "LE"], ["GEN.TAX", "GN"], ["GEN.PAYROLL", "GN"],
    ["GEN.BOOKS", "GN"], ["GEN.TRANSLATE", "GN"], ["GEN.HIRE", "GN"], ["GEN.PROPERTY", "GN"],
  ])("%s is a real job type in %s the cut keeps", (code, field) => {
    expect(normaliseCut([{ seq: 1, typeCode: code, title: "A job", dependsOn: [] }], registry)).toMatchObject([{ typeCode: code, field }]);
  });
  it("bookkeeping, tax and hiring stay with people; a translation Pantara AI can make", () => {
    expect(aiMode("GN", "Bookkeeping and accounts")).toBeNull();
    expect(aiMode("GN", "Tax registration and returns")).toBeNull();
    expect(aiMode("GN", "Payroll set-up and running")).toBeNull();
    expect(aiMode("GN", "Recruitment of two baristas")).toBeNull();
    expect(aiMode("GN", "Translation of the menu into Spanish")).toBe("full");
  });
  it("none needs a licence an ordinary accountant or recruiter has not", () => {
    const licensed = new Set<string>(FIELDS.filter((f) => f.requires && f.id !== "LE").map((f) => f.id));
    expect(JOB_TYPES.filter((j) => /^GEN\./.test(j.code)).every((j) => !licensed.has(j.field))).toBe(true);
  });
  it("codes are unique", () => {
    expect(new Set(JOB_TYPES.map((j) => j.code)).size).toBe(JOB_TYPES.length);
  });
});
