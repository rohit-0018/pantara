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
  const was = below ? new Map(entries(below, x)) : null;
  const same = (a: Entry | null | undefined, b: Entry | null | undefined) => !!a && !!b && JSON.stringify(a) === JSON.stringify(b);
  const out: string[] = []; const open: string[] = []; let at = -1;
  for (const [key, e] of entries(p, x)) {
    if (!e || (was && same(e, was.get(key)))) continue;
    if ("open" in e) { if (at < 0) at = out.length; open.push(e.open); continue; }
    out.push(e.text);
  }
  if (open.length) out.splice(at, 0, `No limit on ${list(open)}`);
  return out;
}

/** Every cap of the plan has no limit: said once on its card. */
export const noLimits = (p: PlanRow) => Object.values(capsOf(p)).every((v) => !Number.isFinite(v));
