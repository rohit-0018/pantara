// Every place a member can open, grouped by what they came to do. Names and lines come from the guide (the one list of screens);
// only real addresses are here: no pattern routes, no operator pages, nothing a signed-in member cannot open.
import { GUIDE } from "@/modules/assistant/guide";

export type Place = { path: string; name: string; what: string; words: string };
export type PlaceGroup = { id: string; name: string; how: string; hue: { solid: string; room: string; deep: string }; places: Place[] };

const hue = (t: string) => ({ solid: `var(--color-${t})`, room: `var(--color-${t}-room)`, deep: `var(--color-${t}-deep)` });

const GROUPS: { id: string; name: string; how: string; hue: PlaceGroup["hue"]; paths: string[] }[] = [
  { id: "find", name: "Find work", how: "Open jobs, who does them and what they settle at.", hue: hue("d-pr"), paths: ["/market", "/market/saved", "/directory", "/directory/shortlist", "/prices"] },
  { id: "do", name: "Do the work", how: "What you hold and what you posted, the rooms you talk in, and the plans you cut.", hue: hue("held"), paths: ["/", "/work", "/jobs/new", "/inbox", "/inbox/requests", "/projects", "/studio"] },
  { id: "paid", name: "Get paid", how: "Money held, released and paid out; your plan and its fee.", hue: hue("verified"), paths: ["/money", "/premium"] },
  { id: "known", name: "Be known", how: "Your record, the people you work with, and where you speak.", hue: hue("d-fe"), paths: ["/record", "/wire", "/network", "/societies", "/societies/new", "/race", "/seo"] },
  { id: "help", name: "Ask and set up", how: "Answers, notices, settings and the terms.", hue: hue("open"), paths: ["/assistant", "/notifications", "/settings", "/help", "/trust", "/promises"] },
];

export const PLACE_GROUPS: PlaceGroup[] = GROUPS.map((g) => ({
  id: g.id, name: g.name, how: g.how, hue: g.hue,
  places: g.paths.map((p) => GUIDE.find((x) => x.path === p)).filter((x): x is NonNullable<typeof x> => !!x)
    .map((x) => ({ path: x.path, name: x.name, what: x.what, words: `${x.name} ${x.what} ${x.can.join(" ")}`.toLowerCase() })),
}));

/** The groups narrowed to the places whose name, line or acts hold every word typed. */
export function filterPlaces(q: string): PlaceGroup[] {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return PLACE_GROUPS;
  return PLACE_GROUPS.map((g) => ({ ...g, places: g.places.filter((p) => words.every((w) => p.words.includes(w))) })).filter((g) => g.places.length);
}
