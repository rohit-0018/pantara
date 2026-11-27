// The front door cleaned to the house's look (Kirill's call 2026-11-26, 9:35: "we haven't touched the landing page and that needs to get
// clean"): no monospace, no ordinals, no line that only explains, one opening move and one cursor, and the navigation's places only.
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import path from "node:path";

vi.mock("next/navigation", () => ({ usePathname: () => "/welcome", useRouter: () => ({ push: () => {}, refresh: () => {} }) }));
vi.mock("next/link", () => ({ default: ({ href, children, scroll: _s, ...p }: { href: string; scroll?: boolean; children: React.ReactNode }) => <a href={href} {...p}>{children}</a> }));
vi.mock("@/core/session", async (orig) => ({ ...(await orig<typeof import("@/core/session")>()), viewer: async () => null }));

import { FieldRail, type RailField } from "../ui/FieldRail";
import Welcome from "@/app/(public)/welcome/page";
import { NAV } from "@/ui/nav-places";

const field = (id: string, name: string, n: number, gbp: number): RailField => ({ id, name, open: true, n, gbp, companies: 0, settled: 0, pos: 13, gloss: null, solid: "#a5632f", room: "#f3e7dc", deep: "#5c3414", kinds: ["Permits", "Excavation"] });

describe("the fields on the front door", () => {
  it("no ordinal, no monospace, the house's tile, and the busiest field said without brackets", () => {
    // @spec §Welcome (call 2026-11-26, 9:35)
    const html = renderToStaticMarkup(<FieldRail fields={[field("CT", "Construction & Trades", 1, 2_400_000), field("FE", "Front End", 6, 2_090_000)]} side="do" medians={[]} few={3} />);
    expect(html).not.toContain("font-mono");
    expect(html).not.toMatch(/>13</);
    expect(html).toContain('class="tile ');
    expect(html).toContain("--tile-solid:#a5632f");
    expect(html).toContain("You are now entering <b>Front End</b>");
    expect(html).not.toContain("( Front End )");
    expect(html).toContain("Construction &amp; Trades is the biggest at");
  });
});

describe("the front door", () => {
  it("one opening move and one cursor: no arrival curtain of its own, no second cursor, and no mono line in the page", () => {
    const src = readFileSync(path.resolve(__dirname, "../../../app/(public)/welcome/page.tsx"), "utf8");
    expect(src).not.toMatch(/DoorCursor|door-arrival|font-mono|fx-sheen|data-cursor-zone/);
    const css = readFileSync(path.resolve(__dirname, "../ui/front.css"), "utf8");
    expect(css).toMatch(/\.front-page \.font-mono \{ font-family: var\(--font-sans\)/); // the canvas's figures and the journey's names
  });

  it("lists the navigation's ten places, and no line that only explains", async () => {
    const html = renderToStaticMarkup(await Welcome({ searchParams: Promise.resolve({}) }));
    expect(html).toContain("Ten places.");
    const at = html.indexOf('id="places-h"');
    const places = html.slice(at, html.indexOf("</section>", at));
    expect([...places.matchAll(/<a [^>]*href="([^"]+)"/g)].map((m) => m[1]!)).toEqual(NAV.map((p) => p.href));
    expect(html).not.toContain("Every bar is a job that closed");
    expect(html).not.toContain("Joining takes a minute");
    expect(html).not.toMatch(/[–—]/); // no en or em dash anywhere a stranger reads
  });
});
