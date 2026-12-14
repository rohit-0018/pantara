// @spec Checklist 20.1 · a site Pantara AI builds gets one person's check of its forms, only when it collects personal details or payments
import { describe, it, expect } from "vitest";
import { withFormCheck, aiAllowed } from "../cut";
import type { CutRow } from "../../ports/engine";

const row = (seq: number, title: string, o: Partial<CutRow> = {}): CutRow => ({ seq, typeCode: "GAP", gap: true, field: "GN", title, dependsOn: [], ...o });
const site = (seq: number, title: string, o: Partial<CutRow> = {}) => row(seq, title, { field: "DS", ai: { kind: "website", what: null, aiHours: null, marketWeeks: null }, ...o });

describe("a person checks the forms on a site Pantara AI builds", () => {
  it("adds one market job after a site that takes visitors' details, and leaves the other rows alone", () => {
    const plan = [row(1, "Logo and brand look", { field: "DS" }), site(2, "Website with a contact form")];
    const out = withFormCheck(plan);
    expect(out.slice(0, 2)).toEqual(plan);
    expect(out[2]).toMatchObject({ seq: 3, field: "FE", title: "Check the website's forms", dependsOn: [2], phase: "verify" });
    expect(aiAllowed("FE", out[2]!.title)).toBe(false); // a person's, never Pantara AI's
    expect(withFormCheck(out)).toEqual(out); // once
  });
  it("reads the scope and checks too, not only the title", () => {
    const plan = [site(1, "Website for the practice", { scope: "Home, services and an enquiry form." })];
    expect(withFormCheck(plan)).toHaveLength(2);
    const waitlist = [site(1, "Landing page", { criteria: ["Newsletter sign-up works"] })];
    expect(withFormCheck(waitlist)).toHaveLength(2);
  });
  it("adds nothing for a site that only shows the business, a site the market builds, a plan with a check, or a full plan", () => {
    const shows = [site(1, "Website for the bakery", { scope: "Home, menu, opening hours and the address." })];
    expect(withFormCheck(shows)).toEqual(shows);
    const market = [row(1, "Website with a contact form", { field: "FE" })];
    expect(withFormCheck(market)).toEqual(market);
    const checked = [site(1, "Website with a contact form"), row(2, "Test the website forms", { field: "FE" })];
    expect(withFormCheck(checked)).toEqual(checked);
    const full = [site(1, "Website with a contact form"), row(2, "Logo")];
    expect(withFormCheck(full, 2)).toEqual(full);
  });
});
