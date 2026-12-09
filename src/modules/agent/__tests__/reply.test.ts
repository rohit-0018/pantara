// @spec user 2026-12-08 · reply to a message in the Studio, the quote kept with the message
import { describe, it, expect } from "vitest";
import { excerpt, withReply, splitReply } from "../ui/reply";

describe("reply to a message", () => {
  it("puts the quoted words above the message and reads them back", () => {
    const sent = withReply("Make it cheaper", { who: "Studio", text: "The fit-out\n  costs £40,000." });
    expect(sent).toBe("> Replying to Studio:\n> The fit-out costs £40,000.\n\nMake it cheaper");
    expect(splitReply(sent)).toEqual({ reply: { who: "Studio", text: "The fit-out costs £40,000." }, rest: "Make it cheaper" });
  });
  it("a message with no reply, or one that only starts with a quote, is left as typed", () => {
    expect(withReply("Hello", null)).toBe("Hello");
    expect(withReply("Hello", { who: "you", text: "   " })).toBe("Hello");
    expect(splitReply("> a quote of my own\n\nHello")).toEqual({ reply: null, rest: "> a quote of my own\n\nHello" });
  });
  it("cuts a long quote at a word", () => {
    const long = "word ".repeat(200);
    const e = excerpt(long);
    expect(e.length).toBeLessThanOrEqual(401);
    expect(e.endsWith("word…")).toBe(true);
  });
  it("drops Markdown marks from the quote", () => {
    expect(excerpt("**A chain built for builders** - **Timeline:** see [the plan](/p)")).toBe("A chain built for builders - Timeline: see the plan");
  });
  it("keeps a reply to your own message", () => {
    expect(splitReply(withReply("and in blue", { who: "you", text: "A logo for my bakery" })).reply).toEqual({ who: "you", text: "A logo for my bakery" });
  });
});
