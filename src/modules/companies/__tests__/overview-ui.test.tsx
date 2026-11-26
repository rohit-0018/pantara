import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/link", () => ({ default: ({ href, children, ...p }: { href: string; children: React.ReactNode }) => <a href={href} {...p}>{children}</a> }));
vi.mock("@/ui/Charts", () => ({ MonthSpark: ({ label }: { label: string }) => <svg data-spark={label} /> }));

import { Overview } from "../ui/Overview";
import type { Overview as Data } from "../overview";

const zeros = Array<number>(30).fill(0);
const days = Array.from({ length: 30 }, (_, i) => new Date(Date.UTC(2026, 10, 1 + i)).toISOString().slice(0, 10)); // 1 to 30 Nov 2026, a Sunday first
const o = (daily: Omit<Data["daily"], "days">, openByField: Data["openByField"] = []) => ({ earned: [], held: 0, late: 0, open: 1, openWorth: [], projects: 0, projectViews: 0, projectOffers: 0, recordViews: 0, posts: 0, replies: 0, likes: 0,
  societies: 0, societyMembers: 0, credits: 5, unread: 0, owedToPantara: [], overdueToPantara: false, daily: { days, ...daily }, openByField }) as Data;
const tileOf = (html: string, label: string) => { const a = html.slice(0, html.indexOf(label)).lastIndexOf("<a "); return html.slice(a, html.indexOf("</a>", a)); };

describe("Your Pantara draws a day-by-day chart on the tiles that moved (client call 2026-11-07, 29:29)", () => {
  it("each series under its own tile, hidden from the link's name, and none where all 30 days are nought", () => {
    const html = renderToStaticMarkup(<Overview o={o({ views: [...zeros.slice(1), 3], posts: zeros, looks: [1, ...zeros.slice(1)] })} active={0} />);
    expect(html.match(/data-chart=/g)).toHaveLength(1); // the Market's chart is its jobs by field, none open by field here
    expect(tileOf(html, "Open on the Market")).not.toContain("data-chart");
    expect(tileOf(html, "Record views")).toMatch(/aria-hidden="true" data-chart="Record views/);
    expect(tileOf(renderToStaticMarkup(<Overview o={o({ views: zeros, posts: zeros, looks: zeros })} active={0} />), "Record views")).not.toContain("data-chart");
  });
  // user 2026-11-25: "switch up the diagrams, different to the data displayed"
  it("each figure drawn as what it says: the jobs open split by field, views as an area, a share as a ring", () => {
    const fields = [{ id: "FE", name: "Front End", solid: "#7c3aed", n: 2, worth: [{ currency: "GBP", minor: 300000n }] }, { id: "SC", name: "Security & Audit", solid: "#e11d48", n: 1, worth: [{ currency: "GBP", minor: 420000n }] }];
    const html = renderToStaticMarkup(<Overview o={o({ views: [...zeros.slice(1), 3], posts: zeros, looks: [1, ...zeros.slice(1)] }, fields)} active={0} credits={{ left: 900, monthly: 1000 }} />);
    expect(tileOf(html, "Open on the Market")).toContain('data-kind="fields"');
    expect(tileOf(html, "Open on the Market")).toContain('title="Front End: 2 jobs, £3,000"');
    expect(tileOf(html, "Record views")).toContain('data-kind="area"');
    expect(tileOf(html, "Credits left")).toContain('data-kind="ring"');
  });
});

describe("Your Pantara carries what runs the week, and only that (user 2026-11-27)", () => {
  it("the work in hand with what is late, the money coming, no inbox, notifications, Wire or societies, and flat panels that never move on hover", () => {
    const html = renderToStaticMarkup(<Overview o={{ ...o({ views: zeros, posts: zeros, looks: zeros }), held: 3, late: 1, unread: 4, posts: 2, societies: 1 }} active={0} coming={[{ currency: "GBP", minor: 250000n }]} />);
    expect(tileOf(html, "Work in hand")).toContain("3 jobs");
    expect(tileOf(html, "Work in hand")).toContain("1 late");
    expect(tileOf(html, "Work in hand")).toContain('href="/work?side=held&amp;band=overdue"');
    expect(tileOf(html, "Work in hand")).toContain('data-tone="warn"');
    expect(tileOf(html, "Coming to you")).toContain("£2,500");
    for (const gone of ["Inbox", "Notifications", "On the Wire", "Societies", "/wire", "/societies", "/notifications", "/inbox"]) expect(html).not.toContain(gone);
    expect(html).toContain("Open on the Market");
    expect(html).not.toContain("hoverable"); // the lift that moved the hovered tile itself
    expect(html).not.toContain("bg-surface"); // the panel comes from home-depth.css, tinted in the place's colour
  });
  it("nothing in hand sends to the market, and nothing coming says how it comes", () => {
    const html = renderToStaticMarkup(<Overview o={o({ views: zeros, posts: zeros, looks: zeros })} active={0} />);
    expect(tileOf(html, "Work in hand")).toContain('href="/market"');
    expect(tileOf(html, "Work in hand")).not.toContain('data-tone="warn"');
    expect(tileOf(html, "Coming to you")).toContain("Nothing due");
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
