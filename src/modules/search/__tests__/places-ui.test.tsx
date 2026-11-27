// All (the quick find) and /search list the navigation only (Kirill's call 2026-11-26): the ten places, the Market's own pages under its
// tile, Network and the Race greyed as coming soon and never a link.
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import path from "node:path";

vi.mock("next/navigation", () => ({ usePathname: () => "/", useRouter: () => ({ push: () => {}, refresh: () => {} }) }));
vi.mock("next/link", () => ({ default: ({ href, children, ...p }: { href: string; children: React.ReactNode }) => <a href={href} {...p}>{children}</a> }));

import { Stages } from "../ui/Stages";
import { Places, PLACE_HUE } from "../ui/PlacesList";
import { PLACE_GROUPS, filterPlaces } from "../ui/places";
import { lockedPlaces } from "../unlock";
import { NAV, MARKET_INNER } from "@/ui/nav-places";

const links = (html: string) => [...html.matchAll(/<a [^>]*href="([^"]+)"/g)].map((m) => m[1]!);
const GONE = ["/assistant", "/projects", "/prices", "/seo", "/network", "/race", "/record", "/inbox/requests"];

describe("All, the panel over the page", () => {
  it("every place of the navigation, Network and Race as coming soon, then the account; the Market's own pages are not listed here", () => {
    // @spec Navigation · All (call 2026-11-26: "nothing else in All except Network and Race as coming soon")
    const html = renderToStaticMarkup(<Stages q="" locked={{}} onOpen={() => {}} />);
    const hrefs = links(html);
    for (const p of NAV) expect(hrefs, p.href).toContain(p.href);
    for (const x of MARKET_INNER) expect(hrefs, x.href).not.toContain(x.href); // user 2026-11-27: "just remove those 4 here" (the rail's Market tile and the Market's head reach them)
    for (const g of GONE) expect(hrefs, g).not.toContain(g);
    expect(html).toContain('aria-label="Coming soon"');
    expect(html).toMatch(/>Network<span class="sr-only">\.<\/span><\/span><span[^>]*>Coming soon</);
    expect(html).toMatch(/>Race<span class="sr-only">\.<\/span><\/span><span[^>]*>Coming soon</);
    expect(html).not.toContain("Business analytics");
    expect(html).not.toContain("House");
    // no small colour mark before a stage's tag (user 2026-11-27: no signal marks)
    expect(html).not.toContain("w-[3px] h-[11px]");
  });

  it("a place with pages inside it has its own expand, folded until pressed; typing a page's name opens it (user 2026-11-27)", () => {
    // @spec Navigation · All (call 2026-11-26, 3:47 to 5:00: what lives inside each place)
    const html = renderToStaticMarkup(<Stages q="" locked={{}} onOpen={() => {}} />);
    for (const name of ["Market", "Studio", "Inbox", "Societies"]) expect(html, name).toMatch(new RegExp(`aria-expanded="false"[^>]*aria-label="Show the pages inside ${name}"`));
    expect(html).not.toContain('aria-label="Show the pages inside Home"');
    const typed = renderToStaticMarkup(<Stages q="shortlist" locked={{}} onOpen={() => {}} />);
    expect(typed).toContain('aria-label="Hide the pages inside Market"');
    expect(links(typed)).toEqual(expect.arrayContaining(["/market", ...MARKET_INNER.map((x) => x.href)]));
    const inbox = renderToStaticMarkup(<Stages q="requests" locked={{}} onOpen={() => {}} />);
    expect(links(inbox)).toEqual(expect.arrayContaining(["/inbox", "/inbox/requests"]));
  });

  it("a new company sees the places that wait under a lock, each saying how it opens; typing narrows to the place", () => {
    const html = renderToStaticMarkup(<Stages q="" locked={lockedPlaces({ job: false, talk: false, moving: false, confirmed: false })} onOpen={() => {}} />);
    expect(links(html)).not.toContain("/work");
    expect(html).toContain("Opens with your first job, posted or taken.");
    const typed = renderToStaticMarkup(<Stages q="saved" locked={{}} onOpen={() => {}} />);
    expect(links(typed)).toContain("/market");
    expect(links(typed)).not.toContain("/money");
  });
});

describe("/search's places", () => {
  it("the same places, the pages inside each folded under its expand, the two coming soon not as links", () => {
    const html = renderToStaticMarkup(<Places groups={PLACE_GROUPS} />);
    const hrefs = links(html);
    for (const p of NAV) expect(hrefs, p.href).toContain(p.href);
    for (const g of GONE) expect(hrefs, g).not.toContain(g);
    expect(html).toContain("Coming soon");
    expect(renderToStaticMarkup(<Places groups={filterPlaces("race")} />)).not.toMatch(/href="\/race"/);
  });
});

describe("the places' look (user 2026-11-27)", () => {
  it("Coming soon is the last section, under Your account, in the panel and on /search", () => {
    // @spec Navigation · All (user 2026-11-27: "put under at the last")
    for (const html of [renderToStaticMarkup(<Stages q="" locked={{}} onOpen={() => {}} />), renderToStaticMarkup(<Places groups={PLACE_GROUPS} />)]) {
      expect(html.indexOf("Your account")).toBeGreaterThan(-1);
      expect(html.lastIndexOf("Coming soon")).toBeGreaterThan(html.lastIndexOf("Your account"));
    }
  });

  it("every place has its own colour, its icon a flat square of it with a white glyph", () => {
    // @spec Navigation · All (user 2026-11-27: "icon should be cleaner, with colour should be good")
    const colours = NAV.map((p) => PLACE_HUE[p.href]?.solid);
    expect(colours.every(Boolean)).toBe(true);
    expect(new Set(colours).size).toBe(NAV.length);
    const html = renderToStaticMarkup(<Stages q="" locked={{}} onOpen={() => {}} />);
    for (const p of NAV) {
      const at = html.indexOf(`href="${p.href}"`);
      const tile = html.slice(at, html.indexOf("</a>", at));
      expect(tile, p.href).toMatch(/class="place-icon [^"]*text-white"/);
      expect(tile, p.href).toContain(`style="background:${PLACE_HUE[p.href]!.solid}"`);
    }
  });

  it("an opened card's ring is drawn over the whole card, on an overlay that takes no pointer", () => {
    // @spec Navigation · All (user 2026-11-27: "blue outline should be fully covered")
    const css = readFileSync(path.join(process.cwd(), "src/modules/search/ui/search.css"), "utf8");
    expect(css).toMatch(/\.place-card::after \{[^}]*pointer-events: none;[^}]*box-shadow: inset 0 0 0 1px var\(--ring\)/);
    expect(/\.place-card \{([^}]*)\}/.exec(css)![1]).not.toContain("inset");
  });
});
