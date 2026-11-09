import { describe, it, expect } from "vitest";
import { draftByRules, normaliseDraft } from "../draft";
import { FIELDS, JOB_TYPES } from "../../../../db/seed/system/fields";

const req = (brief: string) => ({ brief, fields: FIELDS.filter((f) => f.open).map((f) => ({ id: f.id, name: f.name, gloss: f.gloss })), types: JOB_TYPES.filter((t) => !t.gap).map((t) => ({ code: t.code, field: t.field, name: t.name })) });

describe("drafting one job from a description", () => {
  it("the rules place it in the field its words name, pick the type, and draw the checks from its parts", () => {
    // @spec §The assistant · 7
    const d = draftByRules(req("a security review of our staking contract and a fuzz suite"));
    expect(d.outcome).toBe("answered");
    if (d.outcome !== "answered") return;
    expect(d.draft).toMatchObject({ fieldId: "SC", typeCode: "SEC.FUZZ", title: "A security review of our staking contract and a fuzz suite" });
    expect(d.draft.criteria).toEqual(["Handed over: a security review of our staking contract", "Handed over: a fuzz suite", "Reviewed by the poster against this list with nothing left open"]);
    expect(draftByRules(req("an identity system and interface design for the wallet"))).toMatchObject({ outcome: "answered", draft: { fieldId: "DS", typeCode: "DES.IDENT" } });
  });

  it("the rules refuse in words when no field fits rather than guess", () => {
    const cake = draftByRules(req("bake a three-tier wedding cake"));
    expect(cake).toMatchObject({ outcome: "refused", reason: expect.stringContaining("I cannot tell which field") });
  });

  it("a drafted answer only survives in the registry's terms: an open field, a type of that field, two to five checks", () => {
    const r = req("");
    expect(normaliseDraft({ title: "Full audit.", fieldId: "sc", typeCode: "SEC.AUDIT.FULL", description: "x", criteria: ["A signed report", "Highs fixed", "A signed report"] }, r)).toEqual({ title: "Full audit", fieldId: "SC", typeCode: "SEC.AUDIT.FULL", description: "x", criteria: ["A signed report", "Highs fixed"] });
    expect(normaliseDraft({ title: "Audit", fieldId: "SC", typeCode: "FE.PERF", description: "", criteria: ["One check", "Two checks"] }, r)).not.toHaveProperty("typeCode"); // a type of another field is dropped
    expect(normaliseDraft({ title: "Audit", fieldId: "ZZ", criteria: ["a check", "b check"] }, r)).toBeNull(); // not an open field
    expect(normaliseDraft({ title: "Wedding cake for 120 guests", fieldId: "GN", criteria: ["Three tiers", "Delivered by noon"] }, r)).toMatchObject({ fieldId: "GN" }); // work of any kind has a field (2026-11-07)
    expect(normaliseDraft({ title: "Audit", fieldId: "SC", criteria: ["only one"] }, r)).toBeNull();
    expect(normaliseDraft("nonsense", r)).toBeNull();
  });

  it("a draft speaks as the poster who publishes it, never of \"the member\" (verify-CD COULD-6)", () => {
    const d = normaliseDraft({ title: "A full security review of the member's staking contract", fieldId: "SC", description: "Out of scope: upgrades, unless the member adds them. The member's team re-checks fixes.", criteria: ["Fixes from the member's team re-checked", "A signed report"] }, req(""))!;
    expect(d.title).toBe("A full security review of our staking contract");
    expect(d.description).toBe("Out of scope: upgrades, unless the poster adds them. Our team re-checks fixes.");
    expect(d.criteria[0]).toBe("Fixes from our team re-checked");
    expect(JSON.stringify(d)).not.toMatch(/the member/i);
  });
});
