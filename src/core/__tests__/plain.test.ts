// @spec Checklist 35 · plain language, nothing internal on show
import { describe, expect, it } from "vitest";
import { plainWords, saysInternal } from "@/core/plain";

describe("plainWords", () => {
  it("says the owner's goal to them, not about them", () => {
    expect(plainWords("The member has £40k in savings and wants to open a café in Leeds.")).toBe("You have £40k in savings and want to open a café in Leeds.");
    expect(plainWords("Open a café; the member's budget is £40k.")).toBe("Open a café; your budget is £40k.");
    expect(plainWords("The user is a first-time founder.")).toBe("You are a first-time founder.");
  });
  it("drops notes about the conversation", () => {
    expect(plainWords("Open a bakery in York. The member skipped the questions, so usual sizes are assumed.")).toBe("Open a bakery in York.");
  });
  it("drops project and plan ids", () => {
    expect(plainWords("Grow P-RJAAADN to 40 bookings a month")).toBe("Grow to 40 bookings a month");
    expect(plainWords("Plan 01a27fe9-443e-70e4-9928-e3adffd0bcc4 for the shop")).toBe("Plan for the shop");
  });
  it("replaces technical AI terms", () => {
    expect(plainWords("The LLM drafted the menu.")).toBe("Pantara AI drafted the menu.");
  });
  it("is idempotent and leaves plain text alone", () => {
    const s = "Open a café in Leeds with a £40k budget.";
    expect(plainWords(s)).toBe(s);
    expect(plainWords(plainWords("The member has a van."))).toBe("You have a van.");
    expect(plainWords(null)).toBe("");
  });
  it("saysInternal flags what plainWords removes", () => {
    expect(saysInternal("The member has a van")).toBe(true);
    expect(saysInternal(plainWords("The member has a van"))).toBe(false);
  });
});
