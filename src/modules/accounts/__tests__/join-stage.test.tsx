// Join as an onboarding (client 2026-11-30: "onboarding animations, floating elements, a smooth flow"): pieces of Pantara float round the
// card, hidden from a screen reader and on a narrow screen; the three steps of the way in, the first lit; the motion travels and stills.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { JoinFloaters, JoinSteps, PitchFloaters } from "../ui/JoinStage";
import { EntryCard } from "../ui/EntryCard";

const css = readFileSync(path.resolve(__dirname, "../ui/entry.css"), "utf8");

describe("Join as an onboarding (client 2026-11-30)", () => {
  it("floats pieces of the product beside the card, out of a screen reader's way and only where there is room", () => {
    const html = renderToStaticMarkup(<JoinFloaters />);
    expect(html).toMatch(/^<div aria-hidden="true" class="join-floaters hidden xl:block/);
    expect(html.match(/class="join-piece /g)).toHaveLength(6);
    // what joining gives you (the client via the owner, 2026-12-04: Sign in floats its own, what waited for you)
    for (const w of ["Your first job, priced", "Held until you both tick", "50 Pantara AI credits", "Trust Score", "Join a society", "Your record starts"]) expect(html).toContain(w);
    const back = renderToStaticMarkup(<PitchFloaters />);
    expect(back.match(/class="join-piece /g)).toHaveLength(6);
    for (const w of ["2 new offers", "landed", "Halide Audits", "Your job was ticked done"]) expect(back).toContain(w);
    expect(back).not.toContain("Your first job, priced");
  });
  it("says the three steps of the way in, the first lit", () => {
    const html = renderToStaticMarkup(<JoinSteps />);
    expect(html).toContain('aria-label="Step 1 of 3"');
    expect(html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ")).toMatch(/1 · Join 2 · Confirm your email 3 · What brings you/);
    expect(html.match(/aria-current="step"/g)).toHaveLength(1);
    expect(html.match(/join-fill/g)).toHaveLength(1);
  });
  it("the card rises in only where asked, the stage drawn behind it", () => {
    const live = renderToStaticMarkup(<EntryCard live stage={<i id="stage" />} title="Join Pantara"><p>x</p></EntryCard>);
    expect(live).toMatch(/<i id="stage"><\/i><section class="[^"]*entry-live/);
    expect(renderToStaticMarkup(<EntryCard title="Sign in"><p>x</p></EntryCard>)).not.toContain("entry-live");
  });
  it("the motion travels and never fades, and stands still for reduced motion", () => {
    const motion = css.slice(css.indexOf("@media (prefers-reduced-motion: no-preference)"));
    expect(motion).toMatch(/@keyframes join-deal \{ from \{ transform: translate\(var\(--from, 0px\)\) scale\(0\.6\); \} \}/);
    expect(motion).not.toMatch(/opacity/);
    expect(css).not.toMatch(/(radial|linear|conic)-gradient/);
  });
});
