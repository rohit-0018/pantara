import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/link", () => ({ default: ({ href, children, ...p }: { href: string; children: React.ReactNode }) => <a href={href} {...p}>{children}</a> }));
vi.mock("@/ui/Charts", () => ({ MonthSpark: ({ label }: { label: string }) => <svg data-spark={label} /> }));

import { Overview } from "../ui/Overview";
import type { Overview as Data } from "../overview";

const zeros = Array<number>(30).fill(0);
const o = (daily: Data["daily"]) => ({ earned: [], held: 0, late: 0, open: 1, openWorth: [], projects: 0, projectViews: 0, projectOffers: 0, recordViews: 0, posts: 0, replies: 0, likes: 0,
  societies: 0, societyMembers: 0, credits: 5, unread: 0, owedToPantara: [], overdueToPantara: false, daily }) as Data;
const tileOf = (html: string, label: string) => { const a = html.slice(0, html.indexOf(label)).lastIndexOf("<a "); return html.slice(a, html.indexOf("</a>", a)); };

describe("Your Pantara draws a day-by-day chart on the tiles that moved (client call 2026-11-07, 29:29)", () => {
  it("each series under its own tile, hidden from the link's name, and none where all 30 days are nought", () => {
    const html = renderToStaticMarkup(<Overview o={o({ views: zeros, posts: [...zeros.slice(1), 2], looks: [1, ...zeros.slice(1)] })} active={0} />);
    expect(html.match(/data-spark=/g)).toHaveLength(2);
    expect(tileOf(html, "Open on the Market")).toContain('data-spark="Other companies opening your jobs');
    expect(tileOf(html, "On the Wire")).toContain('data-spark="Your Wire posts');
    expect(tileOf(html, "Record views")).not.toContain("data-spark");
    expect(tileOf(html, "On the Wire")).toMatch(/aria-hidden="true"[^>]*><svg data-spark/);
  });
});

describe("Your Pantara leaves to Home's account strip what it already says (restyle 2026-11-23)", () => {
  it("no tile for the work in your hands or the credits left, and the tiles are flat panels that never move on hover", () => {
    const html = renderToStaticMarkup(<Overview o={{ ...o({ views: zeros, posts: zeros, looks: zeros }), held: 3, late: 1, credits: 120 }} active={0} />);
    expect(html).not.toContain("In your hands");
    expect(html).not.toContain("/work?side=held");
    expect(html).not.toContain("/premium#credits");
    expect(html).not.toMatch(/>Credits</);
    expect(html).toContain("Open on the Market");
    expect(html).not.toContain("hoverable"); // the lift that moved the hovered tile itself
    expect(html).not.toContain("bg-surface"); // the panel comes from home-depth.css, tinted in the place's colour
  });
  it("an overdue fee wears the warn tone", () => {
    const html = renderToStaticMarkup(<Overview o={{ ...o({ views: zeros, posts: zeros, looks: zeros }), owedToPantara: [{ currency: "GBP", minor: 1500n }], overdueToPantara: true }} active={0} />);
    expect(tileOf(html, "Owed to Pantara")).toContain('data-tone="warn"');
  });
});

describe("Your Pantara says little on each tile and counts the active projects (user 2026-11-24)", () => {
  it("Projects reads Active projects with the count it is given, no tile carries a long sentence, and no dot leads a label", () => {
    const html = renderToStaticMarkup(<Overview o={{ ...o({ views: zeros, posts: zeros, looks: zeros }), projects: 9 }} active={2} />);
    expect(tileOf(html, "Active projects")).toContain("2 projects");
    expect(html).not.toContain("9 projects"); // every project ever made is not what the tile says
    expect(html).not.toContain("overview-dot");
    for (const sub of [...html.matchAll(/<span class="text-\[12\.5px\][^"]*">([^<]*)<\/span>/g)].map((m) => m[1]!)) expect(sub.split(" ").filter((w) => w !== "·").length).toBeLessThanOrEqual(6);
  });
});
