import { describe, it, expect } from "vitest";
import { cantLast, BRIEF_LINE, PLAIN_LINE } from "../loop";

const long = "Here is pricing for the coffee shop. A flat white at £3.40 against £1.05 in beans, milk and cup gives about 69% gross margin. At 180 cups a day over 26 days that is about £15,900 a month in sales. Rent at £2,400 and two baristas at £4,600 leave roughly £4,800 before other costs. The break-even is about 95 cups a day.";

describe("cantLast (client call 2026-12-07, 01:26: it says no, then it does)", () => {
  it("moves an opening refusal after the answer, as one line", () => {
    // @spec §The assistant · say plainly when it cannot answer
    const parts = [{ type: "text" as const, text: `I can't see your LinkedIn analytics from here. Paste them and I'll use them.\n\n${long}` }];
    cantLast(parts as never);
    expect(parts[0]!.text.startsWith("Here is pricing")).toBe(true);
    expect(parts[0]!.text.endsWith("I can't see your LinkedIn analytics from here. Paste them and I'll use them.")).toBe(true); // how to give it stays (review of #63)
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
    expect(parts[0]!.text.endsWith("I don't have access to your accounts. You can attach them.")).toBe(true);
    const fine = [{ type: "text" as const, text: `${long}\n\nI can't see your real sales yet.` }];
    cantLast(fine as never);
    expect(fine[0]!.text).toBe(`${long}\n\nI can't see your real sales yet.`);
  });

  it("keeps a whole sentence across dots, reads I'm unable to, and leaves a figure of speech (review of #63)", () => {
    const dot = [{ type: "text" as const, text: `I can't log into LinkedIn.com for your page stats, so here are benchmarks.\n\n${long}` }];
    cantLast(dot as never);
    expect(dot[0]!.text.endsWith("I can't log into LinkedIn.com for your page stats, so here are benchmarks.")).toBe(true);
    const im = [{ type: "text" as const, text: `I’m unable to see your till data.\n\n${long}` }];
    cantLast(im as never);
    expect(im[0]!.text.startsWith("Here is pricing")).toBe(true);
    const idiom = [{ type: "text" as const, text: `I can't stress enough how much the first 90 days matter.\n\n${long}` }];
    cantLast(idiom as never);
    expect(idiom[0]!.text.startsWith("I can't stress")).toBe(true);
  });

  it("says the limit once, keeps a closing question last and leaves code alone (review of #63)", () => {
    const twice = [{ type: "text" as const, text: `I can't see your analytics.\n\n${long}\n\nI can't see your real follower numbers; paste them to refine this.` }];
    cantLast(twice as never);
    expect(twice[0]!.text.startsWith("Here is pricing")).toBe(true);
    expect(twice[0]!.text.match(/I can't/g)).toHaveLength(1);
    const asks = [{ type: "text" as const, text: `I can't see your sales.\n\n${long}\n\nWhich city are you in?` }];
    cantLast(asks as never);
    expect(asks[0]!.text.endsWith("I can't see your sales.\n\nWhich city are you in?")).toBe(true);
    const code = `I can't run this for you.\n\n\`\`\`js\nconst a = 1;\n\n\n\nconst b = 2;\n\`\`\`\n\n${long}`;
    const c = [{ type: "text" as const, text: code }];
    cantLast(c as never);
    expect(c[0]!.text).toBe(code);
  });

  it("moves a limit joined to the answer by ', and' in the opening sentence; a real no stays (QA 2026-12-10 #12)", () => {
    const joined = [{ type: "text" as const, text: `Your LinkedIn analytics aren't something I can reach from here, and a logo price from a freelance designer is about $500 to $1,500. ${long}` }];
    cantLast(joined as never);
    expect(joined[0]!.text.startsWith("A logo price from a freelance designer")).toBe(true);
    expect(joined[0]!.text.endsWith("Your LinkedIn analytics aren't something I can reach from here.")).toBe(true);
    const plain = [{ type: "text" as const, text: `I can't see your till data, and ${long}` }];
    cantLast(plain as never);
    expect(plain[0]!.text.endsWith("I can't see your till data.")).toBe(true);
    const no = [{ type: "text" as const, text: "I can't clone apple.com, and its design belongs to Apple. I can build an original store instead." }];
    cantLast(no as never);
    expect(no[0]!.text.startsWith("I can't clone")).toBe(true);
    const consequence = `I can't see your account, so I can't tell whether the invoice was paid. ${long}`;
    const kept = [{ type: "text" as const, text: consequence }];
    cantLast(kept as never);
    expect(kept[0]!.text).toBe(consequence); // review of QA 2026-12-10: the "so I can't tell…" stays with its limit
    const work = [{ type: "text" as const, text: `A logo costs about $500, and ${long}` }];
    cantLast(work as never);
    expect(work[0]!.text.startsWith("A logo costs")).toBe(true);
  });

  it("the rules ask for the work first and keep plain answers complete", () => {
    expect(BRIEF_LINE).toContain("Never open with what you cannot do");
    expect(BRIEF_LINE).toContain("read from their tool each time they are asked"); // the same after a context reset (call 2026-11-24)
    expect(PLAIN_LINE).toContain("Plain is never thin");
    expect(PLAIN_LINE).not.toContain("under 15 words");
  });
});
