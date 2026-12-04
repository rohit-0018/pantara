// The front door, redrawn as a clean 3D page (client 2026-12-01; again the same day after "not clean"): a film of the mark zooming into
// the room where the promise is said, how a job goes, the two sides, what Pantara AI makes, four
// promises, the places beside the market, the questions and the way in. Every word a stranger reads is in the markup, there are no prices,
// no monospace and no dash, the questions go out as FAQ data, and every size scales with the page's width.
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

vi.mock("next/navigation", () => ({ usePathname: () => "/welcome", useRouter: () => ({ push: () => {}, refresh: () => {} }), redirect: (to: string) => { throw new Error(`redirect ${to}`); } }));
vi.mock("@/ui/theme", () => ({ nightOn: async () => false }));
vi.mock("next/link", () => ({ default: ({ href, children, scroll: _s, ...p }: { href: string; scroll?: boolean; children: React.ReactNode }) => <a href={href} {...p}>{children}</a> }));
vi.mock("@/core/session", async (orig) => ({ ...(await orig<typeof import("@/core/session")>()), viewer: async () => null }));

import Welcome from "@/app/(public)/welcome/page";
import { FAQ } from "../ui/landing/faq-data";
import { SECTIONS } from "../ui/landing/Nav";
import { cut, plan, sum, EXAMPLES } from "../ui/landing/Studio";

const LANDING = path.resolve(__dirname, "../ui/landing");
const words = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

describe("the front door (client 2026-12-01)", () => {
  it("says the promise, the way in and every section's heading, in the markup a crawler reads", async () => {
    const html = renderToStaticMarkup(await Welcome());
    expect(words(html)).toMatch(/Ask anyone for anything ?\. Do anything for anyone\./); // each "anything" on a block of its own colour (2026-12-03), the stop after the block's tag
    expect(html).toMatch(/<h1 id="lp-h1"[^>]*>.*lp-mark-a[^>]*>anything<.*lp-mark-b[^>]*>anything</s);
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html).toContain('href="/join"'); // a stranger is offered the way in
    for (const h of ["From one sentence to paid.", "Someone takes it", "It goes on the record", "Say it in a sentence. Watch it become jobs.", "One market, two ways in.", "It does part of the work itself.", "Six reasons to run on Pantara.", "You decide who sees what.", "Everything a company needs, beside it.", "FAQ", "Data analysis", "Automations", "Only on Pantara.", "Have your AI do exactly what you wanted it to do.", "Capital markets", "Pantara Life", "Start free. Grow when the work does.", "Open a profile. See where you fit.", "The home for all of business.", "Choose House"]) expect(words(html), h).toContain(h);
    for (const f of FAQ) { expect(html).toContain(f.q); expect(html).toContain(f.a.replace(/'/g, "&#x27;")); } // every answer, open or not
    expect(html).toContain('"@type":"FAQPage"');
    expect(html).toContain('href="/market"'); // and the way to look around first
    for (const [id] of SECTIONS) expect(html).toContain(`id="${id}"`); // every section the phone's menu names is there to jump to
    expect(html).toContain('href="/enter"'); // and keeps the way to sign in
  });
  it("the Studio's example cuts every goal into a plan: its own examples into the kinds of work they name, any other into a brief and a build", () => {
    for (const goal of EXAMPLES) { const plan = cut(goal); expect(plan.length, goal).toBeGreaterThanOrEqual(2); expect(plan.length).toBeLessThanOrEqual(4); }
    expect(cut(EXAMPLES[0]!).map((j) => j.title)).toEqual(expect.arrayContaining(["Landing page with a waitlist", "Audit the token contract"]));
    expect(cut("Something nobody has a word for").map((j) => j.title)).toEqual(["Turn the goal into a brief", "First designs to agree on", "Build the first version"]);
    expect(sum([{ field: "F", hue: "", title: "a", price: "£6,500" }, { field: "F", hue: "", title: "b", price: "35 credits" }, { field: "F", hue: "", title: "c", price: "£900" }])).toEqual({ money: 7400, credits: 35 });
    // the whole plan (the user, 2026-12-03: "there are lots of jobs that are generated not just 4"): the lead jobs first, then many more, each once
    for (const goal of EXAMPLES) {
      const all = plan(goal);
      expect(all.length, goal).toBeGreaterThanOrEqual(12); expect(all.length).toBeLessThanOrEqual(18);
      expect(all.slice(0, cut(goal).length)).toEqual(cut(goal));
      expect(new Set(all.map((j) => j.title)).size).toBe(all.length);
      expect(all.some((j) => j.ai) && all.some((j) => !j.ai)).toBe(true);
    }
  });
  it("no prices, no monospace and no en or em dash anywhere a stranger reads", () => {
    const src = readdirSync(LANDING).filter((f) => /\.(tsx|ts)$/.test(f)).map((f) => readFileSync(path.join(LANDING, f), "utf8")).join("\n");
    expect(src).not.toMatch(/font-mono/);
    expect(src).not.toMatch(/[–—]/);
    expect(src).not.toMatch(/£49|£199|a month/); // the plans are not priced here (the user, 2026-12-01)
  });
  it("every motion has a still form: the page's CSS stands still for reduced motion, and the film ends on the room at once", () => {
    const css = readFileSync(path.join(LANDING, "landing.css"), "utf8");
    expect(css).toMatch(/@media \(prefers-reduced-motion: no-preference\) \{/);
    expect(css).not.toMatch(/(radial|conic)-gradient/); // flat colour (Kirill 2026-11-23)
    const hero = readFileSync(path.join(LANDING, "Hero.tsx"), "utf8");
    expect(hero).toMatch(/const room = still \|\| phase === "room";/);
    const shell = readFileSync(path.join(LANDING, "LandingShell.tsx"), "utf8");
    expect(shell).toMatch(/if \(matchMedia\("\(prefers-reduced-motion: reduce\)"\)\.matches\) return;/); // no Lenis for reduced motion
  });
  it("opens on its own film: the split between places does not play on arriving at the front door", () => {
    const split = readFileSync(path.resolve(__dirname, "../../../ui/SplitReveal.tsx"), "utf8");
    expect(split).toContain('const OWN_OPENING = new Set(["/welcome"]);');
    expect(split).toMatch(/useState\(\(\) => OWN_OPENING\.has\(path\)\)/);
  });
  it("scales with the window: the frame's width cap is lifted, every size is in the page's unit, and the zoom grows the box, not a picture", () => {
    const css = readFileSync(path.join(LANDING, "landing.css"), "utf8");
    expect(css).toContain("main:has(.lp-page) { max-width: none; padding-inline: 0;");
    expect(css).toMatch(/\.lp-page \{ container-type: inline-size;[^}]*--u: max\(0\.8px, calc\(100cqi \/ 1440\)\);/);
    expect(css).toContain("width: calc(var(--logo) * var(--z, 1));");
  });
});
