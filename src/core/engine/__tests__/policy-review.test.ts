// @spec client call 2026-12-07 · a policy or terms Pantara AI drafts gets a person's legal review in the same plan
import { describe, it, expect } from "vitest";
import { withPolicyReview, aiAllowed, aiMode, aiKindOf } from "../cut";
import type { CutRow } from "../../ports/engine";

const row = (seq: number, title: string, o: Partial<CutRow> = {}): CutRow => ({ seq, typeCode: "GAP", gap: true, field: "GN", title, dependsOn: [], ...o });
const policy = (seq: number, title = "Privacy policy and terms of use") => row(seq, title, { field: "LE", ai: { kind: "document", what: null, aiHours: null, marketWeeks: null } });

describe("a person reviews the policies Pantara AI drafts", () => {
  it("adds one market job waiting on every draft, and leaves the other rows alone", () => {
    const plan = [row(1, "Brand website"), policy(2, "Privacy policy"), policy(3, "Terms and conditions")];
    const out = withPolicyReview(plan);
    expect(out.slice(0, 3)).toEqual(plan);
    expect(out[3]).toMatchObject({ seq: 4, field: "LE", title: "Check and sign the legal documents", dependsOn: [2, 3], phase: "verify" });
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

// @spec Checklist 18.3, 29 · legal or regulated documents become "AI drafts, then a professional checks and signs"
describe("AI drafts the legal documents, a solicitor checks and signs them", () => {
  it("drafts an engagement letter, contracts, agreements, written policies and a handbook", () => {
    for (const t of ["Engagement letter, terms and privacy notice", "Draft the engagement letter, terms and privacy notice", "Client service agreement", "Supplier contract",
      "Employment contracts for the first hires", "Shareholders' agreement", "NDA for the investors", "Data processing agreement", "Refund policy",
      "Anti-money laundering policy", "Staff handbook", "Terms of business"]) expect([t, aiMode("LE", t)]).toEqual([t, "full"]);
  });
  it("leaves the person's half, and what is not a draft, to the market", () => {
    for (const t of ["Check and sign those documents", "Solicitor review of the supplier contract", "Negotiate the supplier contract", "Sign the shareholders' agreement",
      "Lease for the shop", "Premises licence", "Company formation", "Legal advice on the partnership agreement"]) expect([t, aiMode("LE", t)]).toEqual([t, null]);
    expect(aiKindOf("Smart contract for the token sale", "PR")).toBe("code"); // code, not a legal draft
  });
  it("adds one check-and-sign row after the drafts, not when the plan already has one", () => {
    const plan = [policy(1, "Engagement letter and terms of business"), policy(2, "Anti-money laundering policy"), row(3, "Practice software set-up")];
    const out = withPolicyReview(plan);
    expect(out[3]).toMatchObject({ field: "LE", title: "Check and sign the legal documents", dependsOn: [1, 2] });
    expect(out[3]!.criteria).toContain("Each document signed off as ready to use");
    const signed = [...plan, row(4, "Check and sign those documents", { field: "LE" })];
    expect(withPolicyReview(signed)).toEqual(signed);
    expect(withPolicyReview([policy(1), row(2, "Sign-up page with the terms", { field: "FE" })])).toHaveLength(3); // a sign-up page is not a sign-off
  });
});

describe("a privacy policy and booking terms drafted (QA 2026-12-14 F)", () => {
  it("is Pantara AI's draft whichever title names it, and gets the one check-and-sign row", () => {
    // @spec Checklist 18.3, 29 · the yoga plan's "Privacy policy and booking terms drafted" went to the Market with its own solicitor check
    for (const [t, w] of [["Privacy policy and booking terms drafted", undefined], ["Privacy policy and booking terms drafted", "Booking terms, cancellation policy and privacy wording for the yoga studio's class booking form"],
      ["Booking and cancellation terms", undefined], ["Draft the cancellation policy", undefined], ["Privacy policy and booking terms drafted", "Privacy policy and booking terms drafted for the site, ready for a solicitor's check"]] as const)
      expect([t, w, aiMode("LE", t, { workTitle: w })]).toEqual([t, w, "full"]);
    for (const t of ["Solicitor check of privacy policy and terms", "Solicitor check of the drafted booking terms", "Agree trading terms with suppliers", "Compare rental terms with landlords", "Find hire terms",
      "Agree delivery terms with the courier", "Compare sales terms with rivals", "Set the class policy for the studio", "Compare courier delivery terms", "Research competitors' membership terms"]) expect([t, aiMode("LE", t)]).toEqual([t, null]);
    expect(aiMode("LE", "Set up the privacy policy")).toBe("full"); // "set up" is drafting, not the person's half (QA 2026-12-14 review)
    const draft = policy(1, "Privacy policy and booking terms drafted");
    expect(withPolicyReview([row(2, "Yoga studio website"), { ...draft, seq: 1, workTitle: "Booking terms, cancellation policy and privacy wording for the class booking form" }]).at(-1)).toMatchObject({ title: "Check and sign the legal documents", dependsOn: [1] });
  });
});
