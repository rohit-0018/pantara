// @spec Checklist 35 · plain language, nothing internal on show
import { describe, expect, it } from "vitest";
import { plainWords, saysInternal } from "@/core/plain";

describe("plainWords", () => {
  it("says the owner's goal to them, not about them", () => {
    expect(plainWords("The member has £40k in savings and wants to open a café in Leeds.")).toBe("You have £40k in savings and want to open a café in Leeds.");
    expect(plainWords("Open a café; the member's budget is £40k.")).toBe("Open a café; your budget is £40k.");
  });
  it("says the owner's own words to them, whichever word names them (QA 18 Dec E-PL1)", () => {
    expect(plainWords("The owner wants a new logo.")).toBe("You want a new logo.");
    expect(plainWords("The founder said the café opens in May.")).toBe("You said the café opens in May.");
    expect(plainWords("The user wants a booking page.")).toBe("You want a booking page.");
    expect(plainWords("Paint it green, as the client prefers.")).toBe("Paint it green, as you prefer.");
    expect(plainWords("Open a bakery. The user skipped the questions.")).toBe("Open a bakery.");
    expect(plainWords("Draft the menu (1,200 tokens used).")).toBe("Draft the menu.");
    expect(plainWords("Keep it small, as the prompt says.")).toBe("Keep it small.");
  });
  it("leaves third parties and work about prompts or tokens as written (QA 18 Dec E-PL1)", () => {
    for (const s of ["Build the user dashboard for clinics.", "Improve the user experience of our booking page.", "Ask the user what they need first.", "Send a thank-you email to the customer after each order.", "Our customers want faster delivery.", "The users want dark mode.", "Set up client onboarding emails.", "The owner of the bakery wants a new logo.", "The owner dashboard shows sales.", "Thank the member of staff who stayed late.", "Write the prompt library for our chatbot.", "Write the prompt for the chatbot.", "Count the tokens in circulation.", "Plan the token launch for holders.", "Launch loyalty tokens for regulars.", "Prompt payment terms", "Show the member dashboard.", "The member list needs a filter.", "Write the system prompt for support.", "The owner, Sam, wants a logo."]) expect(plainWords(s)).toBe(s);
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
