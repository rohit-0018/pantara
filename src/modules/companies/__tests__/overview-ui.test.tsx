import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/link", () => ({ default: ({ href, children, ...p }: { href: string; children: React.ReactNode }) => <a href={href} {...p}>{children}</a> }));

import { Overview, spans, type InFields } from "../ui/Overview";
import type { Overview as Data } from "../overview";
import { inFieldsOf } from "@/app/(member)/(home)/start";

const zeros = Array<number>(30).fill(0);
const days = Array.from({ length: 30 }, (_, i) => new Date(Date.UTC(2026, 10, 1 + i)).toISOString().slice(0, 10)); // 1 to 30 Nov 2026, a Sunday first
const o = (daily: Omit<Data["daily"], "days">, openByField: Data["openByField"] = []) => ({ earned: [], held: 0, late: 0, open: 1, openWorth: [], projects: 0, projectViews: 0, projectOffers: 0, recordViews: 7, posts: 0, replies: 0, likes: 0,
  societies: 0, societyMembers: 0, credits: 5, unread: 0, owedToPantara: [], overdueToPantara: false, daily: { days, ...daily }, openByField }) as Data;
const quiet = () => o({ views: [...zeros.slice(1), 3], posts: zeros, looks: zeros });
const tileOf = (html: string, label: string) => { const a = html.slice(0, html.indexOf(label)).lastIndexOf("<a "); return html.slice(a, html.indexOf("</a>", a)); };
const tiles = (html: string) => html.match(/<a [^>]*class="overview-tile[^"]*"/g) ?? [];
const FIELDS = [{ id: "FE", name: "Front End", hue_solid: "#7c3aed" }, { id: "SC", name: "Security & Audit", hue_solid: "#e11d48" }, { id: "DS", name: "Design", hue_solid: "#ff9159" }, { id: "CP", name: "Capital", hue_solid: "#c79a18" }];
const inFields: InFields = inFieldsOf(FIELDS, ["FE", "SC", "CP"], new Map([["FE", 4], ["SC", 2], ["DS", 9]]));

describe("the work open in a company's own fields replaces record views (Kirill 2026-11-27: \"not sure if record views is relevant\")", () => {
  it("no tile says record views, and Work in your fields counts its fields only, opening the Market on exactly those", () => {
    const html = renderToStaticMarkup(<Overview o={quiet()} active={0} inFields={inFields} />);
    expect(html).not.toContain("Record views");
    expect(html).not.toContain('data-kind="area"');
    const t = tileOf(html, "Work in your fields");
    expect(t).toContain("6 jobs"); // Front End 4 + Security 2; Design is not its field, Capital has its own tab
    expect(t).toContain('href="/market?field=FE%2CSC"');
    expect(t).toContain("In Front End and Security &amp; Audit");
  });
  it("with no fields picked it opens where they are set; with nothing open in them, the whole Market", () => {
    const none = renderToStaticMarkup(<Overview o={quiet()} active={0} inFields={inFieldsOf(FIELDS, [], new Map([["FE", 4]]))} />);
    expect(tileOf(none, "Work in your fields")).toContain('href="/settings#company"');
    expect(tileOf(none, "Work in your fields")).toContain("Pick your fields");
    const empty = renderToStaticMarkup(<Overview o={quiet()} active={0} inFields={inFieldsOf(FIELDS, ["FE"], new Map())} />);
    expect(tileOf(empty, "Work in your fields")).toContain('href="/market"');
    expect(tileOf(empty, "Work in your fields")).toContain("None open");
  });
});

describe("a fresh company sees what it can do now, not a row of noughts (Kirill 2026-11-27)", () => {
  it("Start here: the work in its fields drawn by field, posting with the companies that could take it, the Studio, and its credits", () => {
    const html = renderToStaticMarkup(<Overview o={null} active={0} inFields={inFields} credits={{ left: 5000, monthly: 5000 }} start={{ canPost: true, companies: 12 }} />);
    expect(html).toContain("Start here");
    expect(html).not.toContain("Your Pantara");
    expect(tileOf(html, "Work in your fields")).toContain('data-kind="fields"');
    expect(tileOf(html, "Post a job")).toContain('href="/jobs/new"');
    expect(tileOf(html, "Post a job")).toContain("12 companies");
    expect(tileOf(html, "Plan it in the Studio")).toContain('href="/studio?new=1"');
    expect(tileOf(html, "Credits left")).toContain('data-kind="ring"');
    for (const waits of ["Earned", "Coming to you", "Work in hand", "Open on the Market", "Active projects", "Nothing yet", "Nothing due"]) expect(html).not.toContain(waits);
  });
  it("a viewer, who cannot post, is offered neither posting nor the Studio", () => {
    const html = renderToStaticMarkup(<Overview o={null} active={0} inFields={inFields} credits={{ left: 5000, monthly: 5000 }} start={{ canPost: false, companies: 12 }} />);
    expect(html).not.toContain("Post a job");
    expect(html).not.toContain("Plan it in the Studio");
    expect(tiles(html)).toHaveLength(2);
  });
});

describe("the tile grid's last row is always full (user 2026-11-16)", () => {
  // the cells each layout fills from lg (four columns): a full grid is a multiple of four with no row left short
  const lg = (cls: string) => Number(/lg:col-span-(\d)/.exec(cls)?.[1] ?? 1) * (cls.includes("lg:row-span-2") ? 2 : 1);
  const phone = (cls: string) => (/(^| )col-span-2/.test(cls) ? 2 : 1);
  it("from one tile to nine, with a lead or without, tall or not, on a phone and from lg", () => {
    for (const lead of [null, { tall: false }, { tall: true }]) for (let rest = 0; rest <= 8; rest++) {
      const s = spans(lead, rest);
      const all = [...(lead ? [s.lead] : []), ...s.rest];
      if (!all.length) continue;
      expect(all.reduce((t, c) => t + lg(c), 0) % 4, `lg, lead ${JSON.stringify(lead)}, ${rest} more`).toBe(0);
      expect(all.reduce((t, c) => t + phone(c), 0) % 2, `phone, lead ${JSON.stringify(lead)}, ${rest} more`).toBe(0);
    }
  });
  it("a tall lead with three beside it: two rows of two, the last one two wide", () => {
    expect(spans({ tall: true }, 3)).toEqual({ lead: "col-span-2 lg:col-span-2 lg:row-span-2", rest: ["lg:col-span-1", "lg:col-span-1", "col-span-2 lg:col-span-2"] });
  });
  it("too few beside it and the lead is one row tall, so nothing is left empty under it", () => {
    expect(spans({ tall: true }, 2).lead).not.toContain("row-span-2");
    expect(spans({ tall: false }, 0).lead).toContain("lg:col-span-4");
  });
});

describe("Your Pantara draws each figure as what it says (user 2026-11-25, 2026-11-26)", () => {
  it("the jobs open split by field, each with its worth; the credits as a ring; the key a small square, never a dot", () => {
    const fields = [{ id: "FE", name: "Front End", solid: "#7c3aed", n: 2, worth: [{ currency: "GBP", minor: 300000n }] }, { id: "SC", name: "Security & Audit", solid: "#e11d48", n: 1, worth: [{ currency: "GBP", minor: 420000n }] }];
    const html = renderToStaticMarkup(<Overview o={o({ views: zeros, posts: zeros, looks: [1, ...zeros.slice(1)] }, fields)} active={0} credits={{ left: 900, monthly: 1000 }} />);
    expect(tileOf(html, "Open on the Market")).toContain('data-kind="fields"');
    expect(tileOf(html, "Open on the Market")).toContain('data-tip="Front End · 2 jobs, £3,000"'); // named over its part under the pointer (user 2026-12-01)
    expect(tileOf(html, "Credits left")).toContain('data-kind="ring"');
    expect(html).not.toContain("rounded-full\" style=\"background:#7c3aed");
    expect(html).toContain("size-2 shrink-0 rounded-[2px]");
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
  it("nothing in hand sends to the market, nothing coming says how it comes, and nothing earned is not said twice", () => {
    const html = renderToStaticMarkup(<Overview o={o({ views: zeros, posts: zeros, looks: zeros })} active={0} />);
    expect(tileOf(html, "Work in hand")).toContain('href="/market"');
    expect(tileOf(html, "Work in hand")).not.toContain('data-tone="warn"');
    expect(tileOf(html, "Coming to you")).toContain("Nothing due");
    expect(html.match(/Paid once both sides tick/g)).toHaveLength(1);
  });
  it("an overdue fee wears the warn tone", () => {
    const html = renderToStaticMarkup(<Overview o={{ ...o({ views: zeros, posts: zeros, looks: zeros }), owedToPantara: [{ currency: "GBP", minor: 1500n }], overdueToPantara: true }} active={0} />);
    expect(tileOf(html, "Owed to Pantara")).toContain('data-tone="warn"');
  });
});

describe("Your Pantara says little on each tile and counts the active projects (user 2026-11-24)", () => {
  it("Projects reads Active projects with the count it is given, no tile carries a long sentence, and no dot leads a label", () => {
    const html = renderToStaticMarkup(<Overview o={{ ...o({ views: zeros, posts: zeros, looks: zeros }), projects: 9 }} active={2} inFields={inFields} />);
    expect(tileOf(html, "Active projects")).toContain("2 projects");
    expect(html).not.toContain("9 projects"); // every project ever made is not what the tile says
    expect(html).not.toContain("overview-dot");
    for (const sub of [...html.matchAll(/<span class="text-\[13px\] leading-\[1\.35\] opacity-80">([^<]*)<\/span>/g)].map((m) => m[1]!)) expect(sub.split(" ").filter((w) => w !== "·").length).toBeLessThanOrEqual(8);
  });
});
