// All (the quick find) and /search list the navigation only (Kirill's call 2026-11-26): the ten places, the Market's own pages under its
// tile, Network and the Race greyed as coming soon and never a link.
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({ usePathname: () => "/", useRouter: () => ({ push: () => {}, refresh: () => {} }) }));
vi.mock("next/link", () => ({ default: ({ href, children, ...p }: { href: string; children: React.ReactNode }) => <a href={href} {...p}>{children}</a> }));

import { Stages } from "../ui/Stages";
import { Places } from "../ui/PlacesList";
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
