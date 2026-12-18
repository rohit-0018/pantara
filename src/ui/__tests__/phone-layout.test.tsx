// @spec §Every screen · 2: a phone shows every screen with nothing cut, covered or pushed sideways (design/11 · Phone layout)
import { describe, it, expect, vi } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";

let at = "/ops";
vi.mock("next/navigation", () => ({ usePathname: () => at, useRouter: () => ({ push: () => {}, refresh: () => {} }), useSearchParams: () => null }));

import { PlaceCrumb } from "../RailNav";
import { Fold } from "../PageTabs";
import { OpsNav } from "@/app/(operator)/ops/OpsNav";
import { PostFace } from "@/modules/jobs/ui/market/PostFace";
import { PostKpis } from "@/modules/jobs/ui/market/PostKpis";

const summary = (html: string) => html.match(/<summary[\s\S]*?<\/summary>/)![0].replace(/<[^>]+>/g, "");
const HUE = { solid: "#111", room: "#eee", deep: "#222" };

describe("a phone's layout", () => {
  it("folds the operator's pages into one menu that names the page you are on", () => {
    const pages = [["", "Overview"], ["tickets", "Tickets"]] as const;
    at = "/ops/tickets"; const html = renderToStaticMarkup(<OpsNav pages={pages} />);
    expect(summary(html)).toBe("Operator pages: Tickets");
    expect(html).toMatch(/href="\/ops\/tickets"[^>]*aria-current="page"|aria-current="page"[^>]*href="\/ops\/tickets"/);
    at = "/ops"; expect(summary(renderToStaticMarkup(<OpsNav pages={pages} />))).toContain("Overview");
    at = "/ops/claims"; expect(summary(renderToStaticMarkup(<OpsNav pages={pages} />))).toContain("All operator pages"); // off the list: never called Overview
  });
  it("never truncates the page's own name in the bar; its parent gives way instead", () => {
    const names = { "/seo": "Business analytics", "/seo/site": "SEO & GEO", "/market": "Market", "/market/saved": "Saved" };
    at = "/seo/site"; expect(renderToStaticMarkup(<PlaceCrumb names={names} />)).toMatch(/<a[^>]*max-sm:hidden/);
    at = "/market/saved"; const short = renderToStaticMarkup(<PlaceCrumb names={names} />);
    expect(short).not.toContain("max-sm:hidden");
    expect(short.match(/<span class="([^"]*)">Saved<\/span>/)![1]).not.toContain("truncate");
  });
  it("lets a fold's meta give way, so the title keeps its width", () => {
    const meta = renderToStaticMarkup(<Fold title="From a template" meta="A bridge that moves coins and messages between two networks">x</Fold>).match(/<span class="([^"]*)"[^>]*>A bridge/)![1]!;
    expect(meta).toContain("min-w-0"); expect(meta).not.toContain("shrink-0");
  });
  it("puts a locked card's reason between its tags and its title, in the flow", () => {
    const html = renderToStaticMarkup(<PostFace compact cardBg={null} hue={HUE} fieldId="SC" fieldName="Security" title="Fuzzing harness" tag="Project job" locked="Locked for you" lockedWhy="Needs the audit firm licence" />);
    expect(html.match(/Locked for you/g)).toHaveLength(1);
    const order = ["Project job", "Locked for you", "Fuzzing harness"].map((t) => html.indexOf(t));
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(html).toContain("flex flex-col justify-between");
  });
  it("keeps View KPIs on one line", () => {
    expect(renderToStaticMarkup(<PostKpis items={["Done"]} hue="#111"><i /></PostKpis>).match(/<button[^>]*class="([^"]*)"/)![1]).toMatch(/shrink-0 whitespace-nowrap/);
  });
  it("keeps a gap under a page's title, after the reset that outranks its utility", () => {
    const css = readFileSync(path.join(__dirname, "../../app/globals.css"), "utf8");
    expect(css.indexOf("h1 + p:is(.mt-2, .mt-3, .mt-4) { margin-top: 12px; }")).toBeGreaterThan(css.indexOf("p { text-wrap: pretty; margin: 0; }"));
  });
});
