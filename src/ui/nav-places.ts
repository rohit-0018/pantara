// The navigation (Kirill's call 2026-11-26): "Home, Wire, Market, Studio, Inbox, Societies, Money and Plans", with My Work and Capital,
// and nothing else as a tab: "the rest go inside those tabs". Saved, Companies, Shortlist and Post a job live inside the Market (its
// expand); Projects and Business analytics inside the Studio; Requests inside the Inbox. Network and the Race are said as coming soon,
// never a link. The Assistant ("we're doing Studio instead") and Prices ("in the background for now") are not in the navigation; their
// pages still open by their address. One list: the rail, the phone's bar and sheet, All, /search and the front door read it.
import type { IconName } from "./icons";

export type NavInner = { label: string; href: string };
export type NavPlace = { label: string; href: string; icon: IconName; /** the pages that live inside it, shown when it is expanded */ inner?: readonly NavInner[] };

/** Inside the Market: what you kept, the companies, the ones you set aside, and posting, its own thing ("Post a job needs to be its own
 *  separate thing within Market"). */
export const MARKET_INNER: readonly NavInner[] = [
  { label: "Saved", href: "/market/saved" },
  { label: "Companies", href: "/directory" },
  { label: "Shortlist", href: "/directory/shortlist" },
  { label: "Post a job", href: "/jobs/new" },
];

/** What each place holds inside it, as Kirill listed them (call 2026-11-26, 3:47 to 5:00): the Market's four; Projects and Business
 *  analytics in the Studio; Requests in the Inbox; New society in Societies; Your record in Settings. Everywhere you can get to shows them
 *  under each place's own expand (user 2026-11-27); the rail expands the Market alone (NAV's inner). */
export const INSIDE: Readonly<Record<string, readonly NavInner[]>> = {
  "/market": MARKET_INNER,
  "/studio": [{ label: "Projects", href: "/projects" }, { label: "Business analytics", href: "/seo" }],
  "/inbox": [{ label: "Requests", href: "/inbox/requests" }],
  "/societies": [{ label: "New society", href: "/societies/new" }],
  "/settings": [{ label: "Your record", href: "/record" }],
};

/** The ten places, in the order the rail draws them. */
export const NAV: readonly NavPlace[] = [
  { label: "Home", href: "/", icon: "home" },
  { label: "My Work", href: "/work", icon: "work" },
  { label: "Wire", href: "/wire", icon: "wire" },
  { label: "Market", href: "/market", icon: "market", inner: MARKET_INNER },
  { label: "Studio", href: "/studio", icon: "bolt" },
  { label: "Inbox", href: "/inbox", icon: "inbox" },
  { label: "Societies", href: "/societies", icon: "people" },
  { label: "Money", href: "/money", icon: "money" },
  { label: "Plans", href: "/premium", icon: "crown" },
  { label: "Capital", href: "/capital", icon: "chart" },
];

/** The phone's bar holds five (the ones with something waiting among them); the other five are on its More sheet. */
export const BAR: readonly string[] = ["/", "/work", "/market", "/studio", "/inbox"];

/** Shown in the lists, greyed, and never a link: "Network. Coming soon". */
export const SOON: readonly { label: string; path: string }[] = [{ label: "Network", path: "/network" }, { label: "Race", path: "/race" }];

export const within = (path: string, href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`));

/** What else can be pinned to the rail from Everywhere you can get to (client 2026-11-30: "pin or unpin, pinned ones stay in the left
 *  rail"): the pages inside the places and the account's own doors, each with the short name and icon a rail tile has room for. */
export const PINNABLE: Readonly<Record<string, { label: string; icon: IconName }>> = {
  "/market/saved": { label: "Saved", icon: "bookmark" }, "/directory": { label: "Companies", icon: "building" }, "/directory/shortlist": { label: "Shortlist", icon: "checklist" },
  "/jobs/new": { label: "Post a job", icon: "plus" }, "/projects": { label: "Projects", icon: "folder" }, "/seo": { label: "Analytics", icon: "chart" },
  "/inbox/requests": { label: "Requests", icon: "people" }, "/societies/new": { label: "New society", icon: "plus" }, "/record": { label: "Record", icon: "doc" },
  "/notifications": { label: "Notices", icon: "bell" }, "/settings": { label: "Settings", icon: "sliders" }, "/help": { label: "Help", icon: "help" },
  "/trust": { label: "Trust", icon: "shield" }, "/promises": { label: "Terms", icon: "doc" },
};

/** The viewer's pins: the places they took off the rail (`off`, of the ten) and the ones they put on it (`on`, of PINNABLE, in the order
 *  pinned). Kept in a cookie (ui/rail-cookie PINS_COOKIE), so the rail is drawn with them from the first paint. */
export type Pins = { on: readonly string[]; off: readonly string[] };
export const NO_PINS: Pins = { on: [], off: [] };

// a path holds only letters and slashes, so a dot parts them and a leading dash marks one taken off: "-/capital./market/saved"
export function readPins(raw: string | null | undefined): Pins {
  const on: string[] = [], off: string[] = [];
  for (const s of (raw ?? "").split(".")) {
    if (s.startsWith("-")) { const h = s.slice(1); if (NAV.some((n) => n.href === h) && !off.includes(h)) off.push(h); }
    else if (PINNABLE[s] && !on.includes(s)) on.push(s);
  }
  return { on, off };
}
export const writePins = (p: Pins) => [...p.off.map((h) => `-${h}`), ...p.on].join(".");

/** Whether a place is on the viewer's rail. */
export const isPinned = (p: Pins, href: string) => (NAV.some((n) => n.href === href) ? !p.off.includes(href) : p.on.includes(href));

/** The pins with one place switched: on the rail or off it. */
export function togglePin(p: Pins, href: string): Pins {
  if (NAV.some((n) => n.href === href)) return { ...p, off: p.off.includes(href) ? p.off.filter((h) => h !== href) : [...p.off, href] };
  if (!PINNABLE[href]) return p;
  return { ...p, on: p.on.includes(href) ? p.on.filter((h) => h !== href) : [...p.on, href] };
}

/** The rail the viewer pinned: the ten in their order less the ones taken off, then the ones put on. */
export const railPlaces = (p: Pins): NavPlace[] => [...NAV.filter((n) => !p.off.includes(n.href)), ...p.on.map((h) => ({ href: h, ...PINNABLE[h]! }))];

/** The place of the navigation a page belongs to (its href), or null for a page that is none of them: a job, a record, Settings. A page
 *  inside a place answers for it: the Companies list is the Market's. */
export function placeOf(path: string): string | null {
  const p = path.split(/[?#]/)[0] || "/";
  for (const place of NAV) if (within(p, place.href) || place.inner?.some((i) => within(p, i.href))) return place.href;
  return null;
}
