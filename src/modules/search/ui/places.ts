// The navigation's places (ui/nav-places, Kirill's call 2026-11-26), grouped by what a member came to do, for /search and the quick find
// (the rail's All). Names come from the guide (the one list of screens), lines from the front door's. A place with pages inside it (the
// Market) carries them, and is found by their words too. Nothing else is a place here: Projects live in the Studio, Requests in the Inbox,
// Saved, Companies, Shortlist and Post a job in the Market; Prices, the Assistant and Business analytics are out of the navigation. Network
// and the Race are a group of their own, coming soon, drawn greyed and never as a link.
import { GUIDE } from "@/modules/assistant/guide";
import { PLACE_LINE } from "@/modules/assistant/places";
import { isHidden, NAV, SOON, INSIDE } from "@/ui/nav-places";

export type Place = { path: string; name: string; what: string; words: string; /** the pages inside it (ui/nav-places INSIDE) */ inner: { path: string; name: string }[]; /** coming soon: not a link */ soon?: boolean };
export type PlaceGroup = { id: string; name: string; how: string; hue: { solid: string; room: string; deep: string }; places: Place[] };

const hue = (t: string) => ({ solid: `var(--color-${t})`, room: `var(--color-${t}-room)`, deep: `var(--color-${t}-deep)` });
const GREY = { solid: "var(--color-ink-3)", room: "var(--color-sunk)", deep: "var(--color-ink-2)" };

/** A line for a place the front door's list never had (the guide's own is a paragraph). */
const LINE: Record<string, string> = { "/capital": "Raises, as capital bricks, for checked investors.", "/contacts": "Everyone you know, on every channel, and who to write to today." };
export const lineOf = (path: string) => LINE[path] ?? PLACE_LINE[path] ?? GUIDE.find((g) => g.path === path)?.what ?? "";

// the places in three plain groups, each in the rail's order (user 2026-11-27: the stages "from the first day, once you have a job ... don't
// make sense, we need to categorize it more cleanly"): the work, the money, the people. The Inbox is the people's (user 2026-11-27:
// "shouldn't inbox be in people and not work")
const GROUPS: { id: string; name: string; how: string; hue: PlaceGroup["hue"]; paths: readonly string[] }[] = [
  { id: "work", name: "Work", how: "Find work and do it.", hue: hue("d-pr"), paths: ["/", "/work", "/market", "/studio"] },
  { id: "money", name: "Money", how: "What is held, owed and paid, your plan, and raising.", hue: hue("verified"), paths: ["/money", "/premium", "/capital"] },
  { id: "people", name: "People", how: "What companies say, your conversations, and the rooms they keep.", hue: hue("d-fe"), paths: ["/wire", "/inbox", "/contacts", "/societies"] },
  // what is coming, above the account (client 2026-11-30; it was last of all, user 2026-11-27: "put under at the last")
  { id: "soon", name: "Coming soon", how: "Shown, not open yet.", hue: GREY, paths: SOON.map((s) => s.path) },
  // not places: the doors to your own account, kept in the menu and out of the places grids
  { id: "account", name: "Your account", how: "Notices, settings, help and the terms.", hue: hue("open"), paths: ["/notifications", "/settings", "/help", "/trust", "/promises"] },
];

const soonPaths = new Set(SOON.map((s) => s.path));
export const PLACE_GROUPS: PlaceGroup[] = GROUPS.map((g) => ({
  id: g.id, name: g.name, how: g.how, hue: g.hue,
  places: g.paths.filter((p) => !isHidden(p)).map((p) => GUIDE.find((x) => x.path === p)).filter((x): x is NonNullable<typeof x> => !!x).map((x) => {
    const inner = (INSIDE[x.path] ?? []).map((i) => ({ path: i.href, name: i.label }));
    const name = NAV.find((n) => n.href === x.path)?.label ?? SOON.find((s) => s.path === x.path)?.label ?? x.name;
    const words = `${name} ${x.what} ${x.can.join(" ")} ${inner.map((i) => i.name).join(" ")}`.toLowerCase();
    return { path: x.path, name, what: lineOf(x.path), words, inner, ...(soonPaths.has(x.path) ? { soon: true } : {}) };
  }),
}));

/** The groups narrowed to the places whose name, line, acts or inner pages hold every word typed. */
export function filterPlaces(q: string): PlaceGroup[] {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return PLACE_GROUPS;
  return PLACE_GROUPS.map((g) => ({ ...g, places: g.places.filter((p) => words.every((w) => p.words.includes(w))) })).filter((g) => g.places.length);
}
