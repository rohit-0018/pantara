import { describe, it, expect } from "vitest";
import { cantLast, BRIEF_LINE, PLAIN_LINE } from "../loop";

const long = "Here is pricing for the coffee shop. A flat white at £3.40 against £1.05 in beans, milk and cup gives about 69% gross margin. At 180 cups a day over 26 days that is about £15,900 a month in sales. Rent at £2,400 and two baristas at £4,600 leave roughly £4,800 before other costs. The break-even is about 95 cups a day.";

describe("cantLast (client call 2026-12-07, 01:26: it says no, then it does)", () => {
  it("moves an opening refusal after the answer, as one line", () => {
    // @spec §The assistant · say plainly when it cannot answer
    const parts = [{ type: "text" as const, text: `I can't see your LinkedIn analytics from here. Paste them and I'll use them.\n\n${long}` }];
    cantLast(parts as never);
    expect(parts[0]!.text.startsWith("Here is pricing")).toBe(true);
    expect(parts[0]!.text.endsWith("I can't see your LinkedIn analytics from here.")).toBe(true);
  });

  it("leaves a real no alone: a short reply after it, or the refusal on its own", () => {
    const no = [{ type: "text" as const, text: "I can't clone apple.com.\n\nIts design belongs to Apple. I can build an original store instead." }];
    cantLast(no as never);
    expect(no[0]!.text.startsWith("I can't clone")).toBe(true);
    const only = [{ type: "text" as const, text: "I cannot move money for you." }];
    cantLast(only as never);
    expect(only[0]!.text).toBe("I cannot move money for you.");
  });

  it("drops a leading sorry and touches no answer that leads with the work", () => {
    const parts = [{ type: "text" as const, text: `Sorry, I don't have access to your accounts. You can attach them.\n\n${long}` }];
    cantLast(parts as never);
    expect(parts[0]!.text.endsWith("I don't have access to your accounts.")).toBe(true);
    const fine = [{ type: "text" as const, text: `${long}\n\nI can't see your real sales yet.` }];
    cantLast(fine as never);
    expect(fine[0]!.text).toBe(`${long}\n\nI can't see your real sales yet.`);
  });

  it("the rules ask for the work first and keep plain answers complete", () => {
    expect(BRIEF_LINE).toContain("Never open with what you cannot do");
    expect(PLAIN_LINE).toContain("Plain is never thin");
    expect(PLAIN_LINE).not.toContain("under 15 words");
  });
});
