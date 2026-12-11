// @spec client call 2026-12-07 · a policy or terms Pantara AI drafts gets a person's legal review in the same plan
import { describe, it, expect } from "vitest";
import { withPolicyReview, aiAllowed } from "../cut";
import type { CutRow } from "../../ports/engine";

const row = (seq: number, title: string, o: Partial<CutRow> = {}): CutRow => ({ seq, typeCode: "GAP", gap: true, field: "GN", title, dependsOn: [], ...o });
const policy = (seq: number, title = "Privacy policy and terms of use") => row(seq, title, { field: "LE", ai: { kind: "document", what: null, aiHours: null, marketWeeks: null } });

describe("a person reviews the policies Pantara AI drafts", () => {
  it("adds one market job waiting on every draft, and leaves the other rows alone", () => {
    const plan = [row(1, "Brand website"), policy(2, "Privacy policy"), policy(3, "Terms and conditions")];
    const out = withPolicyReview(plan);
    expect(out.slice(0, 3)).toEqual(plan);
    expect(out[3]).toMatchObject({ seq: 4, field: "LE", title: "Legal review of terms and privacy", dependsOn: [2, 3], phase: "verify" });
    expect(aiAllowed("LE", out[3]!.title)).toBe(false); // never Pantara AI's own
    expect(withPolicyReview(out)).toEqual(out); // once
  });
  it("adds nothing when the plan has a review, drafts no policy, or is full", () => {
    const reviewed = [policy(1), row(2, "Solicitor reads the terms", { field: "LE" })];
    expect(withPolicyReview(reviewed)).toEqual(reviewed);
    const none = [row(1, "Brand website"), row(2, "Code review", { field: "PE" })];
    expect(withPolicyReview(none)).toEqual(none);
    const full = [policy(1), row(2, "Brand website")];
    expect(withPolicyReview(full, 2)).toEqual(full);
    expect(withPolicyReview([policy(1), row(2, "Review of the brand", { field: "DS" })])).toHaveLength(3); // a review of something else is not this one
  });
  it("adds nothing when the policy row goes to the Market, not to Pantara AI (QA 2026-12-11)", () => {
    const market = [row(1, "Brand website"), row(2, "Privacy policy and terms of use", { field: "LE" })];
    expect(withPolicyReview(market)).toEqual(market);
  });
});
