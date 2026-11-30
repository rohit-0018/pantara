// My Work's door as the user picked it (2026-12-01, option 9 of the looks for the client's "change it" of 2026-11-30): one slim dark strip
// with the side's tabs, the three figures on their icon tiles, the job that bites first as a mini brick and its one move.
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/link", () => ({ default: ({ href, children, ...p }: { href: string; children: React.ReactNode }) => <a href={href} {...p}>{children}</a> }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {} }), usePathname: () => "/work" }));

import { Hero } from "../ui/work/Hero";
import type { WorkBoard } from "../work-queries";
import type { Actor } from "@/core/session";

const NOW = Date.UTC(2026, 11, 1, 12);
const actor = { personId: "p", companyId: "c", role: "owner", verified: true, operator: false, settings: {} } as unknown as Actor;
const board = (over: Partial<WorkBoard> = {}) => ({
  side: "held", now: NOW, heldCount: 7, issuedCount: 4, overdue: 2, yours: 4,
  owed: { lead: { currency: "GBP", minor: 720000n }, others: 0, n: 3 }, atRisk: { lead: { currency: "GBP", minor: 550000n }, others: 1, n: 2 },
  firstToAct: { code: "J-AAAA1", title: "Audit the bridge contracts", hue_solid: "#e11d48", deadline: new Date(NOW - 3 * 86_400_000), move: "deliver" },
  ...over,
}) as unknown as WorkBoard;
const words = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

describe("My Work's door (user 2026-12-01)", () => {
  it("is one dark strip: the tabs with their counts, the three figures, the job that bites first and its move", () => {
    const html = renderToStaticMarkup(<Hero b={board()} actor={actor} />);
    expect(html).toMatch(/^<section aria-labelledby="work-h" class="on-dark rounded-\[22px\] flex/);
    expect(html).toContain('<h1 id="work-h" class="sr-only">My Work</h1>'); // the page's one heading, the strip says the rest
    expect(words(html)).toMatch(/You are doing 7 You are waiting on 4/);
    expect(words(html)).toMatch(/2 overdue £ 7\.2 k delivered, not yet paid £ 5\.5 k at risk if you do nothing, plus 1 other currency/);
    expect(html).toContain('href="/work?side=held&amp;band=overdue"');
    expect(words(html)).toMatch(/Bites first · 3 days late Audit the bridge contracts/);
    expect(words(html)).toMatch(/Declare it done/);
    expect(html).not.toContain("Which one bites first");
    expect(html).toContain('href="/work?side=issued"'); // the tabs: plain links underneath the view transition (./SideLink)
  });
  it("with nothing late it leads with what waits on you, and with no job to act on it sends you to find work", () => {
    const html = renderToStaticMarkup(<Hero b={board({ overdue: 0, firstToAct: null, atRisk: { lead: null, others: 0, n: 0 } } as Partial<WorkBoard>)} actor={actor} />);
    expect(words(html)).toMatch(/4 waiting on you/);
    expect(words(html)).toMatch(/0 at risk if you do nothing/);
    expect(html).toContain('href="/market"');
    expect(html).not.toContain("Bites first");
  });
});

describe("switching sides (user 2026-12-01: \"animated in a very smooth and awesome way\", \"just a fade is not enough\")", () => {
  it("names the map and its lanes and cards only while the switch runs, deals the new cards in by tipping them forward, and the bar sweeps again", async () => {
    const { readFileSync } = await import("node:fs"); const path = await import("node:path");
    const css = readFileSync(path.resolve(__dirname, "../ui/work/work-motion.css"), "utf8");
    for (const lane of ["start", "progress", "delivered", "frozen", "topay", "done"]) expect(css).toContain(`.side-vt .wm-lane[data-lane="${lane}"] { view-transition-name: wm-lane-${lane}; }`);
    expect(css).toContain(".side-vt .wm-cardli { view-transition-name: var(--vt); view-transition-class: wm-card; }");
    expect(css).toMatch(/html\[data-side-to="right"\] \{ --wm-out: -26px; --wm-in: 34px; --wm-tilt: -9deg; \}/);
    expect(css).toMatch(/@keyframes wm-card-in \{\s*0% \{ opacity: 0; transform: perspective\(700px\) translate\(var\(--wm-in, 34px\), 30px\) rotateX\(-52deg\)/);
    const map = readFileSync(path.resolve(__dirname, "../ui/work/Map.tsx"), "utf8");
    expect(map).toMatch(/html\[data-side-to=right\]::view-transition-new\(\$\{vtName\(r\.code\)\}\)\{animation-delay:\$\{160 \+ i \* 70 \+ k \* 55\}ms\}/); // each card dealt in its turn
    expect(map).toContain('<div key={side} role="img"'); // the bar drawn afresh for each side: it sweeps in again
    const side = readFileSync(path.resolve(__dirname, "../ui/work/SideLink.tsx"), "utf8");
    expect(side).toMatch(/matchMedia\("\(prefers-reduced-motion: reduce\)"\)\.matches\) return;/); // reduced motion: the plain link
  });
});
