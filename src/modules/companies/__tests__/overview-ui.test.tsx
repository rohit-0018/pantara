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
    const html = renderToStaticMarkup(<Overview o={o({ views: zeros, posts: [...zeros.slice(1), 2], looks: [1, ...zeros.slice(1)] })} company="Harbor Mint Labs" />);
    expect(html.match(/data-spark=/g)).toHaveLength(2);
    expect(tileOf(html, "Open on the Market")).toContain('data-spark="Other companies opening your jobs');
    expect(tileOf(html, "On the Wire")).toContain('data-spark="Your Wire posts');
    expect(tileOf(html, "Record views")).not.toContain("data-spark");
    expect(tileOf(html, "On the Wire")).toMatch(/aria-hidden="true"[^>]*><svg data-spark/);
  });
});
