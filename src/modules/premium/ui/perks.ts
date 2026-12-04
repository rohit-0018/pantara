// What each plan gives, in short lines read from the plan rows (core/plan-shape) and nothing else: a plan's card lists what it adds over the
// plan below ("Everything in Operator, plus"), the first plan what it starts with (Kirill 2026-11-26: "there's no kind of reference to the
// differences between them"; "House, you just put the perks that you get, not just one"). Caps a plan lifts to no limit read as one line.
import { capsOf, featuresOf, type PlanRow } from "./types";
import { isHouse, reachWords } from "@/core/plan-shape";

export type Extra = { /** House's free Capital raises (jobs/raise-fee HOUSE_FREE_RAISES), passed in by the page */ houseRaises?: number };
type Entry = { text: string } | { open: string };
const n = (v: number) => v.toLocaleString("en-GB");
const count = (v: number, one: string, many: string) => `${n(v)} ${v === 1 ? one : many}`;
const list = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);

/** Each thing a plan gives, by key, in the order a card lists them; a cap with no limit is an `open` entry, said in one line with the rest. */
function entries(p: PlanRow, x: Extra): [string, Entry | null][] {
  const c = capsOf(p), f = featuresOf(p), house = isHouse(p.code);
  const fin = (v: number, text: () => string, open: string): Entry => (Number.isFinite(v) ? { text: text() } : { open });
  // open jobs, open projects and societies read as one line while each has a number ("20 open jobs, 3 open projects, 7 societies")
  const room = [c.open_jobs, c.projects, c.rooms].every(Number.isFinite)
    ? { text: `${count(c.open_jobs, "open job", "open jobs")}, ${count(c.projects, "open project", "open projects")}, ${count(c.rooms, "society", "societies")}` } : null;
  return [
    ["credits", p.credits_monthly > 0 ? { text: `${n(p.credits_monthly)} AI credits a month` } : p.credits_once > 0 ? { text: `${n(p.credits_once)} AI credits once, to try` } : null],
    ["room", room],
    ["open_jobs", room ? null : fin(c.open_jobs, () => count(c.open_jobs, "open job at once", "open jobs at once"), "open jobs")],
    ["projects", room ? null : fin(c.projects, () => count(c.projects, "open project at once", "open projects at once"), "open projects")],
    ["rooms", room ? null : fin(c.rooms, () => count(c.rooms, "society", "societies"), "societies")],
    ["searches", fin(c.searches, () => count(c.searches, "saved search", "saved searches"), "saved searches")],
    ["alerts", { text: f.instant_alerts ? "Instant alerts on new matches" : "A daily alert on new matches" }],
    ["intros", f.intro_monthly === null ? { open: "introductions" } : f.intro_monthly > 0 ? { text: `${n(f.intro_monthly)} introductions a month` } : null],
    ["studio", fin(c.studio_jobs, () => `Up to ${count(c.studio_jobs, "job", "jobs")} from one Studio brief`, "jobs from one brief")],
    ["templates", fin(c.templates, () => count(c.templates, "template", "templates"), "templates")],
    ["reach", { text: `Network reach: ${reachWords(f.reach_depth).toLowerCase()}` }],
    ["looks", f.look_counts ? { text: "See how many are viewing a job" } : null],
    ["filters", f.more_filters ? { text: "More Market filters" } : null],
    ["views", f.views_days > 0 ? { text: `Who viewed you, last ${count(f.views_days, "day", "days")}` } : null],
    ["private", f.browse_private ? { text: "Browse privately" } : null],
    ["private_views", f.views_while_private ? { text: "See who viewed you while private" } : null],
    ["export", f.export_network ? { text: "Export your lists and relationships" } : null],
    ["analytics", f.seo_scan ? { text: "Business analytics, with SEO & GEO" } : null],
    // House's own, enforced by plan in code: card designs (jobs/acts/post.ts, isHouse) and the free raises (jobs/acts/raise.ts)
    ["cards", house ? { text: "Card designs for your jobs" } : null],
    ["raises", house && (x.houseRaises ?? 0) > 0 ? { text: `First ${count(x.houseRaises!, "Capital raise", "Capital raises")} free` } : null],
    // the badge beside a company's name is Operator's and House's (premium/queries planBadgeOf)
    ["badge", p.code === "operator" || p.code === "house" ? { text: `The ${p.name} badge by your name` } : null],
  ];
}

/** The lines a plan's card lists: everything it gives when `below` is null, else only what differs from the plan below. Caps lifted to no
 *  limit join one "No limit on ..." line, set where the first of them stood. */
export function perksOf(p: PlanRow, below: PlanRow | null, x: Extra = {}): string[] {
  return perkEntriesOf(p, below, x).map((e) => e.text);
}

/** perksOf with each line's key ("open" for the joined no-limit line), so a pass can lead with the lines that sell it. */
export function perkEntriesOf(p: PlanRow, below: PlanRow | null, x: Extra = {}): { key: string; text: string }[] {
  const was = below ? new Map(entries(below, x)) : null;
  const same = (a: Entry | null | undefined, b: Entry | null | undefined) => !!a && !!b && JSON.stringify(a) === JSON.stringify(b);
  const out: { key: string; text: string }[] = []; const open: string[] = []; let at = -1;
  for (const [key, e] of entries(p, x)) {
    if (!e || (was && same(e, was.get(key)))) continue;
    if ("open" in e) { if (at < 0) at = out.length; open.push(e.open); continue; }
    out.push({ key, text: e.text });
  }
  if (open.length) out.splice(at, 0, { key: "open", text: `No limit on ${list(open)}` });
  return out;
}

/** The order a pass leads with (user 2026-11-28: the page must sell): the credits, the room to work, then what only the bigger plans do. */
const LEAD = ["credits", "room", "open", "analytics", "cards", "raises", "intros", "alerts", "studio", "searches", "views", "private", "reach"];
/** A pass's lines, the ones that sell it first; the rest keep their order after them. */
export function leadPerks(p: PlanRow, below: PlanRow | null, x: Extra = {}): string[] {
  const rank = (k: string) => { const i = LEAD.indexOf(k); return i < 0 ? LEAD.length : i; };
  return perkEntriesOf(p, below, x).map((e, i) => ({ ...e, i })).sort((a, b) => rank(a.key) - rank(b.key) || a.i - b.i).map((e) => e.text);
}

/** Every cap of the plan has no limit: said once on its card. */
export const noLimits = (p: PlanRow) => Object.values(capsOf(p)).every((v) => !Number.isFinite(v));

/** What each paid plan is known for, said on its card and over its column (client 2026-12-03: "Pantara AI is Operator, and business
 *  analytics in House"): Operator is where Pantara AI comes every month, House where Business analytics, with SEO and GEO, opens. */
export const PLAN_LEAD: Record<string, { text: string; icon: "bolt" | "chart" }> = { operator: { text: "Pantara AI", icon: "bolt" }, house: { text: "Business analytics", icon: "chart" } };

/** One cell of the comparison: a figure or words, included (true) or not (false). */
export type Cell = string | boolean;
export type CompareGroup = { name: string; rows: { label: string; cells: Cell[] }[] };
/** Every plan side by side, read from the rows as the cards are (user 2026-11-28: the page must sell, with different elements): what
 *  Pantara AI gives, how much runs at once, how far you reach, and what only the bigger plans do. */
export function compareRows(all: PlanRow[], x: Extra = {}): CompareGroup[] {
  const cap = (v: number) => (Number.isFinite(v) ? n(v) : "No limit");
  const row = (label: string, of: (p: PlanRow) => Cell) => ({ label, cells: all.map(of) });
  return [
    { name: "Pantara AI", rows: [
      row("AI credits", (p) => (p.credits_monthly > 0 ? `${n(p.credits_monthly)} a month` : p.credits_once > 0 ? `${n(p.credits_once)} once` : false)),
      row("Jobs from one Studio brief", (p) => cap(capsOf(p).studio_jobs)),
      row("Templates", (p) => cap(capsOf(p).templates)),
    ] },
    { name: "Work at once", rows: [
      row("Open jobs", (p) => cap(capsOf(p).open_jobs)),
      row("Open projects", (p) => cap(capsOf(p).projects)),
      row("Societies", (p) => cap(capsOf(p).rooms)),
      row("Saved searches", (p) => cap(capsOf(p).searches)),
    ] },
    { name: "Reach", rows: [
      row("Alerts on new matches", (p) => (featuresOf(p).instant_alerts ? "Instant" : "Daily")),
      row("Introductions", (p) => { const v = featuresOf(p).intro_monthly; return v === null ? "No limit" : v > 0 ? `${n(v)} a month` : false; }),
      row("Network reach", (p) => reachWords(featuresOf(p).reach_depth)),
      row("Who viewed you", (p) => { const d = featuresOf(p).views_days; return d > 0 ? `Last ${count(d, "day", "days")}` : false; }),
      row("Browse privately", (p) => featuresOf(p).browse_private),
      row("Who viewed you while private", (p) => featuresOf(p).views_while_private),
    ] },
    { name: "Tools", rows: [
      row("How many are viewing a job", (p) => featuresOf(p).look_counts),
      row("More Market filters", (p) => featuresOf(p).more_filters),
      row("Export your lists", (p) => featuresOf(p).export_network),
      row("Business analytics, with SEO & GEO", (p) => featuresOf(p).seo_scan),
      row("Card designs for your jobs", (p) => isHouse(p.code)),
      row("Free Capital raises", (p) => (isHouse(p.code) && (x.houseRaises ?? 0) > 0 ? `First ${n(x.houseRaises!)}` : false)),
      row("A badge by your name", (p) => p.code === "operator" || p.code === "house"),
    ] },
  ];
}
