// Client chat 2026-12-02 (Kirill): the context meter shows what fills the context on hover, and is accurate.
import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { ContextRing, ContextParts, ringNext, type RingState } from "../ui/ContextRing";
import { nextTurnMeter } from "../context";

const shut: RingState = { open: false, held: false };
const run = (...evs: Parameters<typeof ringNext>[1][]) => evs.reduce(ringNext, shut);

describe("the context meter's parts (client chat 2026-12-02)", () => {
  it("opens on hover and on keyboard focus, and Escape closes it", () => {
    expect(run("enter").open).toBe(true);
    expect(run("focus").open).toBe(true);
    expect(run("focus", "escape").open).toBe(false);
    expect(run("enter", "escape").open).toBe(false);
    expect(run("enter", "leave").open).toBe(false);
    expect(run("focus", "blur").open).toBe(false);
  });
  it("a tap holds it open past the pointer leaving (touch), a second tap or a press elsewhere closes it", () => {
    expect(run("enter", "tap", "leave").open).toBe(true);
    expect(run("enter", "tap", "tap").open).toBe(false);
    expect(run("tap", "away").open).toBe(false);
  });
  it("is a focusable button described by its words, not a title", () => {
    const h = renderToStaticMarkup(<ContextRing meter={{ used: 20_000, window: 200_000, share: 0.1, earlier: 0 }} />);
    expect(h).toMatch(/^<button type="button" aria-label="About 10% of Pantara AI&#x27;s context used \(20k of 200k tokens\)\."/);
    expect(h).toContain(">10%</span>"); // the share shows beside the ring, not only past 70%
    expect(h).not.toContain("title=");
  });
  it("shows the share, the picked model's window and only the parts that hold something, largest first", () => {
    const m = nextTurnMeter([{ role: "member", body: "Make a website for my coffee beans business" }], "anthropic/claude-opus-5.5", 0, { plans: 1, fileChars: 6_400 });
    const h = renderToStaticMarkup(<ContextParts meter={m} modelLabel="Opus 5.5" />);
    expect(h).toContain("of 1M tokens");
    expect(h).toContain(">Opus 5.5<");
    expect(h).toContain("Plenty of room");
    expect(h).toContain("Your files"); expect(h).toContain(">2k<"); // the picture: 6,400 characters is 1,600 tokens
    expect(h).not.toContain("Earlier messages, summarised"); // nothing summarised yet, so no row
    const order = ["Pantara AI&#x27;s instructions", "Your files", "Recent messages"].map((x) => h.indexOf(x));
    expect(order.every((i) => i > 0)).toBe(true); expect([...order].sort((a, b) => a - b)).toEqual(order);
  });
  it("says nearly full in words when the window is almost used", () => {
    const h = renderToStaticMarkup(<ContextParts meter={{ used: 184_000, window: 200_000, share: 0.92, earlier: 3, parts: [{ key: "messages", label: "Messages", tokens: 184_000 }] }} />);
    expect(h).toContain("Nearly full"); expect(h).toContain("Start a new conversation");
  });
});
