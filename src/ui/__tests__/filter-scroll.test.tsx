import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/link", () => ({ default: ({ href, scroll, children, ...rest }: { href: string; scroll?: boolean; children: React.ReactNode }) => <a href={href} data-scroll={String(scroll)} {...rest}>{children}</a> }));
vi.mock("next/form", () => ({ default: ({ action, scroll, children, ...rest }: { action: string; scroll?: boolean; children: React.ReactNode }) => <form action={action} data-scroll={String(scroll)} {...rest}>{children}</form> }));

vi.mock("@/core/session", () => ({ viewer: async () => null }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {}, refresh: () => {} }) })); // My Work's keys push routes
vi.mock("@/ui/NightRoom", () => ({ NightRoom: () => null })); // the night theme awaits the request's headers, which a static render has none of; it carries no links

import { isValidElement, type ReactElement, type ReactNode } from "react";
import { Chip } from "../proto";
import { MarketFilters } from "@/modules/jobs/ui/market/MarketFilters";
import { Chips } from "@/modules/jobs/ui/work/Chips";
import type { WorkBoard } from "@/modules/jobs/work-queries";
import Directory from "@/app/(public)/directory/page";

const kept = (html: string, same: RegExp) => (html.match(/<(a|form) [^>]*>/g) ?? []).filter((t) => t.startsWith("<form") || same.test(t));
function keysOf(node: ReactNode, out: Record<string, string | null> = {}): Record<string, string | null> {
  if (Array.isArray(node)) { for (const n of node) keysOf(n, out); return out; }
  if (!isValidElement(node)) return out;
  const el = node as ReactElement<{ name?: string; defaultValue?: unknown; children?: ReactNode }>;
  if (typeof el.props.name === "string" && "defaultValue" in el.props) out[el.props.name] = el.key;
  keysOf(el.props.children, out);
  return out;
}

describe("a filter keeps the page where it was (QA row 10)", () => {
  it("a filter chip does not scroll to the top; a plain door chip still does", () => {
    expect(renderToStaticMarkup(<Chip href="/market?sort=price_desc" active={false}>Highest paid</Chip>)).toContain('data-scroll="false"');
    expect(renderToStaticMarkup(<Chip href="/jobs/new">Post a job</Chip>)).toContain('data-scroll="undefined"');
  });

  it("every link and form in the market's filter bar keeps the viewport", () => {
    const html = renderToStaticMarkup(<MarketFilters sp={{ q: "audit", sort: "price_desc" }} priceCur="GBP" fields={[]} rooms={[{ id: "r1", name: "Room" }]} member more total={3} qs={(x) => `/market?${new URLSearchParams(Object.entries(x).filter((e): e is [string, string] => !!e[1]))}`} />);
    const tags = html.match(/<(a|form) [^>]*>/g) ?? [];
    expect(tags.length).toBeGreaterThan(10);
    expect(tags.filter((t) => !t.includes('data-scroll="false"'))).toEqual([]);
  });

  it("a search or price box is redrawn when a chip takes its filter off", () => {
    const keys = (sp: Record<string, string>) => keysOf(MarketFilters({ sp, priceCur: "GBP", fields: [], rooms: [], member: true, more: true, total: 0, qs: () => "/market" }));
    expect(keys({ q: "audit", min: "5" })).not.toEqual(keys({}));
    expect(Object.keys(keys({}))).toEqual(expect.arrayContaining(["q", "min", "max"]));
  });

  it("/work's filters keep the viewport, and their boxes are redrawn when cleared", () => {
    const b = { side: "held", band: null, heldLive: 1, issuedLive: 0, sideCount: 1, counts: { overdue: 0, move: 1 } } as unknown as WorkBoard;
    const html = renderToStaticMarkup(<Chips b={b} sp={{ state: "open", with: "acme" }} fields={[]} />);
    const same = kept(html, /href="\/work(\?|")/);
    expect(same.length).toBeGreaterThan(3);
    expect(same.filter((t) => !t.includes('data-scroll="false"'))).toEqual([]);
    const boxes = (sp: Record<string, string>) => { const k = keysOf(Chips({ b, sp, fields: [] })); return ["state", "with"].map((x) => k[x]); };
    expect(boxes({ state: "open", with: "acme" })).not.toEqual(boxes({}));
  });

  it("/directory's filters, demo toggle and clear keep the viewport; a door to another page does not", async () => {
    const page = async (sp: Record<string, string>) => Directory({ searchParams: Promise.resolve(sp) });
    const html = renderToStaticMarkup(await page({ q: "x", location: "Leeds" }));
    const same = kept(html, /href="\/directory(\?|")/).filter((t) => !t.includes("bg-brand"));
    expect(same.some((t) => t.includes("demo=0"))).toBe(true);
    expect(same.some((t) => t.includes('href="/directory"'))).toBe(true);
    expect(same.filter((t) => !t.includes('data-scroll="false"'))).toEqual([]);
    expect(html).toMatch(/<a href="\/market" data-scroll="undefined"/);
    const boxes = async (sp: Record<string, string>) => { const k = keysOf(await page(sp)); return ["q", "location", "size", "score"].map((x) => k[x]); };
    expect(await boxes({ q: "x", location: "Leeds", size: "2-10", score: "40" })).not.toEqual(await boxes({}));
  });
});
