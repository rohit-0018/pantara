// The navigation after Kirill's call (2026-11-26): ten places, the Market expanding to what lives inside it, Network and the Race as
// coming soon, and nothing else as a tab (no Assistant, Projects, Prices or Business analytics).
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

let path = "/market";
vi.mock("next/navigation", () => ({ usePathname: () => path, useRouter: () => ({ push: () => {}, refresh: () => {}, back: () => {} }) }));
vi.mock("next/link", () => ({ default: ({ href, children, ...p }: { href: string; children: React.ReactNode }) => <a href={href} {...p}>{children}</a> }));

import { NAV, BAR, SOON, MARKET_INNER, INSIDE, placeOf, HIDDEN_PLACES, isHidden } from "../nav-places";
import { RailNav, Inside } from "../RailNav";
import { Shell } from "../Shell";
import type { Actor } from "@/core/session";

const GONE = ["/assistant", "/projects", "/prices", "/seo"];
const actor = { personId: "p", email: "a@example.test", personName: "Ada", verified: true, operator: false, sessionId: "s", companyId: "c", companyHandle: "acme", companyName: "Acme", companyKind: "company",
  companyState: "active", companyStateReason: null, role: "owner", settings: { timezone: "UTC", currency: "GBP", dateFormat: "dmy" }, termsAcceptedVersionId: "t" } as Actor;
const links = (html: string) => [...html.matchAll(/<a [^>]*href="([^"]+)"/g)].map((m) => m[1]!);

describe("the navigation is the places the client named, in their order; Contacts is built but hidden (design/42, Rohit 2026-12-09)", () => {
  it("Home, My Work, Wire, Market, Studio, Inbox, Societies, Money, Plans, Capital markets; five on the phone's bar; the Market holds four", () => {
    // @spec Navigation (call 2026-11-26, 2:34 to 5:28)
    expect(NAV.map((p) => p.label)).toEqual(["Home", "My Work", "Wire", "Market", "Studio", "Inbox", "Societies", "Money", "Plans", "Capital markets"]);
    expect(HIDDEN_PLACES).toEqual(["/contacts"]); expect(isHidden("/contacts/all")).toBe(true); expect(isHidden("/inbox")).toBe(false);
    expect(BAR).toHaveLength(5);
    for (const b of BAR) expect(NAV.some((p) => p.href === b), b).toBe(true);
    expect(MARKET_INNER.map((x) => x.label)).toEqual(["Saved", "Companies", "Shortlist", "Post a job"]);
    expect(NAV.find((p) => p.label === "Market")?.inner).toBe(MARKET_INNER);
    expect(SOON.map((s) => s.label)).toEqual(["Network", "Race"]);
    const every = [...NAV.map((p) => p.href), ...MARKET_INNER.map((x) => x.href)];
    for (const g of GONE) expect(every, g).not.toContain(g);
  });

  it("a page answers for the place it lives in: the Market's own pages light the Market, a job or a record is no place", () => {
    expect(placeOf("/")).toBe("/");
    expect(placeOf("/directory/shortlist")).toBe("/market");
    expect(placeOf("/jobs/new")).toBe("/market");
    expect(placeOf("/market/saved?x=1")).toBe("/market");
    expect(placeOf("/inbox/requests")).toBe("/inbox");
    expect(placeOf("/studio/analytics")).toBe("/studio");
    expect(placeOf("/premium")).toBe("/premium");
    expect(placeOf("/jobs/PJ-1")).toBeNull();
    expect(placeOf("/record/acme")).toBeNull();
    expect(placeOf("/workshop")).toBeNull();
  });
});

describe("the rail", () => {
  it("draws every place as a link the split plays over, lights the Market on its Companies page, and puts a chevron on the Market only", () => {
    path = "/directory";
    const html = renderToStaticMarkup(<RailNav places={NAV} />);
    expect(links(html)).toEqual(NAV.map((p) => p.href));
    expect(html.match(/data-split="true"/g)).toHaveLength(NAV.length);
    expect(html).toMatch(/<a href="\/market"[^>]*aria-current="page"/);
    expect(html.match(/aria-current="page"/g)).toHaveLength(1);
    expect(html.match(/aria-label="Inside the [^"]+"/g)).toEqual(['aria-label="Inside the Market"']);
    // no ordinal, no "New" mark, no monospace (user 2026-11-27: no signal marks)
    expect(html).not.toContain("font-mono");
    expect(html).not.toMatch(/>New</);
    expect(html).not.toMatch(/>0\d</);
  });

  it("a locked place stays a button that says how it opens", () => {
    path = "/";
    const html = renderToStaticMarkup(<RailNav places={NAV} locked={{ "/work": "Opens with your first job, posted or taken." }} />);
    expect(links(html)).not.toContain("/work");
    expect(html).toContain('aria-label="My Work, not open yet. Opens with your first job, posted or taken."');
  });

  it("the Market expanded: its pages as links, the one you are on marked, Post a job set apart", () => {
    const html = renderToStaticMarkup(<Inside place={NAV.find((p) => p.href === "/market")!} path="/directory/shortlist" />);
    expect(links(html)).toEqual(["/market", "/market/saved", "/directory", "/directory/shortlist", "/jobs/new"]);
    expect(html).toMatch(/href="\/directory\/shortlist"[^>]*aria-current="page"/);
    expect(html.match(/aria-current="page"/g)).toHaveLength(1);
    expect(html).toMatch(/href="\/jobs\/new"[^>]*class="[^"]*bg-ink text-paper/); // its own thing, in the ink as on the Market's head
  });
});

describe("the frame", () => {
  const frame = () => renderToStaticMarkup(<Shell actor={actor} unread={3} badges={{ "/work": 2, "/inbox": 0 }}><p>page</p></Shell>);

  it("the rail and the phone's bar and sheet hold only the navigation: the ten, each opening its pages, Network and Race said as coming soon", () => {
    path = "/";
    const html = frame();
    const hrefs = links(html);
    for (const p of NAV) expect(hrefs, p.href).toContain(p.href);
    for (const p of NAV.filter((x) => INSIDE[x.href])) expect(html, p.label).toContain(`aria-label="Show the pages inside ${p.label}"`); // folded until pressed
    for (const g of [...GONE, "/network", "/race"]) expect(hrefs, g).not.toContain(g);
    // shown, greyed, not links
    const soon = html.slice(html.indexOf('aria-label="Coming soon"'), html.indexOf('aria-label="Your account"'));
    expect(soon).toContain(">Network<"); expect(soon).toContain(">Race<"); expect(links(soon)).toEqual([]);
    // the phone's bar: Home, My Work, Market, Studio, Inbox
    const bar = html.slice(html.indexOf('class="md:hidden fixed bottom-0'), html.indexOf("<details", html.indexOf('class="md:hidden fixed bottom-0')));
    expect(links(bar)).toEqual(["/", "/work", "/market", "/studio", "/inbox"]);
    // every place in the sheet is a link the router follows, so the split plays and the sheet shuts behind it (not a page load)
    const sheet = html.slice(html.indexOf(">Everything else<"));
    expect(sheet).not.toMatch(/<a href="\/(wire|societies|money|premium|capital|market\/saved|directory)"(?![^>]*data-split)/);
  });

  // @spec user 2026-12-19 · the phone has the rail's drop-downs and its pins
  it("the phone's sheet puts the pinned places first, the rest under them, each with its pin; the bar's five carry none", () => {
    path = "/";
    const html = renderToStaticMarkup(<Shell actor={actor} unread={0} pins={{ on: ["/market/saved"], off: ["/premium"] }}><p>page</p></Shell>);
    const group = (name: string) => { const i = html.indexOf(`<section aria-label="${name}"`); return html.slice(i, html.indexOf("</section>", i)); };
    expect(links(group("Pinned"))).toEqual(["/wire", "/societies", "/money", "/capital", "/market/saved"]);
    expect(links(group("Not pinned"))).toEqual(["/premium"]);
    expect(group("Not pinned")).toContain('aria-label="Pin Plans"');
    expect(group("Pinned")).toContain('aria-label="Unpin Saved"');
    expect(links(group("Your tabs"))).toEqual([...BAR]); expect(group("Your tabs")).not.toContain("pin-toggle");
  });

  it("no mark before the place's name in the top bar, and no mono ⌘K line on All", () => {
    path = "/market";
    const html = frame();
    expect(html).not.toContain("w-2.5 h-2.5 rounded-[3px] bg-brand");
    expect(html).not.toContain("font-mono");
    expect(html).toContain('title="Everywhere you can get to  ⌘K"');
  });
});
