// @spec QA 2026-12-10 #10 · "I have no company" always plans its set-up (a sole-trader registration counts), whatever the cut assumed
import { describe, it, expect } from "vitest";
import { withCompanySetUp } from "../cut";
import type { CutRow, Registry } from "../../ports/engine";

const registry: Registry = [{ code: "LEG.EW.ENTITY", field: "LE", name: "Entity formation and structuring", active: true }, { code: "GEN.BOOKS", field: "GN", name: "Bookkeeping and accounts", active: true }];
const row = (seq: number, title: string, o: Partial<CutRow> = {}): CutRow => ({ seq, typeCode: "GEN.BOOKS", field: "GN", title, dependsOn: [], ...o });
const SAID = "I want to start a small bookkeeping business in Manchester. I have no company, no business bank account and no website yet.";

describe("a member with no company", () => {
  it("gets a company set-up job when the cut assumed one and planned none", () => {
    const out = withCompanySetUp([row(1, "Business bank account"), row(2, "Website", { dependsOn: [1] })], { objective: SAID }, registry);
    expect(out).toHaveLength(3);
    expect(out[2]).toMatchObject({ seq: 3, typeCode: "LEG.EW.ENTITY", field: "LE", title: "Company set-up", dependsOn: [] });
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
});
