// The plans map (Checklist 40-41): a business has many goals, each a plan; one card per plan with its goal, whether it is on track, at
// risk or stuck, how much is done, its pot and what it spent, the next step, who is on it and its due date, and arrows for which plan
// waits on which. Built from the same workspace the plan pages read, so the card and the plan never disagree. Pure.
import type { Brick } from "./workspace-queries";
import type { PotFigures } from "./pots";

export type Cadence = "once" | "weekly" | "monthly";
export type PlanMeta = { id: string; title: string | null; objective: string; cadence: Cadence; successMeasure: string | null; dueOn: string | null; waitsOn: string[]; /** a repeating plan posts its new jobs on its own, within the limits (Part 5 item 58.2) */ autoPost?: boolean; /** why the last ones waited */ autoHeldWhy?: string | null };
export type PlanStatus = "done" | "on_track" | "at_risk" | "stuck";
export type PlanCardView = {
  planId: string; goal: string; cadence: Cadence; successMeasure: string | null;
  status: PlanStatus; /** why, in a few plain words, when not on track */ why: string | null;
  done: number; all: number;
  pot: { name: string; currency: string; size: string; spent: string; used: string; share: number } | null;
  next: string | null; who: string[]; due: string | null; waitsOn: string[];
  /** the "Set up the basics" plan is the business checks (Checklist 37.2), not a stored plan */ basics?: true;
};

const DONE_JOB = new Set(["confirmed", "paid"]);
/** Whether a brick is finished: its job confirmed or paid, Pantara AI's piece made, or the owner's own job marked done. */
export const brickDone = (b: Pick<Brick, "jobState" | "ai" | "yours">) => (b.jobState ? DONE_JOB.has(b.jobState) : false) || b.ai?.work?.state === "done" || !!b.yours?.done;
const stuckBrick = (b: Brick) => b.jobState === "disputed" || b.ai?.work?.state === "failed";
const WHO: Record<string, string> = { ai: "Pantara AI", owner: "You", market: "People on the Market", professional: "A licensed professional", investors: "Investors" };

const day = (iso: string) => new Date(`${iso.slice(0, 10)}T00:00:00Z`).getTime();
const DAY = 86_400_000;

/** One plan's card. `takers` names the companies holding its posted jobs; `pot` is the plan's own pot, if it has one. */
export function planCard(meta: PlanMeta, bricks: Brick[], o: { dues: Record<number, string>; takers: Map<string, string>; pot?: { name: string; currency: string; figures: PotFigures } | null; titleOf: (objective: string) => string; plansDone: Set<string>; now: Date }): PlanCardView {
  const live = bricks.filter((b) => !b.locked && !b.optional);
  const doneSet = new Set(live.filter(brickDone).map((b) => b.seq));
  const all = live.length, done = doneSet.size;
  const today = o.now.getTime();
  const late = live.filter((b) => !doneSet.has(b.seq) && o.dues[b.seq] && day(o.dues[b.seq]!) < today);
  const waiting = meta.waitsOn.filter((id) => !o.plansDone.has(id));
  const next = live.find((b) => !doneSet.has(b.seq) && b.after.every((a) => doneSet.has(a.seq)));
  const due = meta.dueOn ?? (Object.values(o.dues).sort().at(-1) ?? null);
  const share = o.pot ? o.pot.figures.share : 0;
  let status: PlanStatus = "on_track", why: string | null = null;
  if (all > 0 && done === all) status = "done";
  else if (live.some(stuckBrick)) { status = "stuck"; why = live.some((b) => b.jobState === "disputed") ? "A job is in dispute" : "A Pantara AI piece failed"; }
  else if (waiting.length && !done) { status = "stuck"; why = waiting.length === 1 ? "Waits on another plan" : `Waits on ${waiting.length} plans`; }
  else if (late.length) { status = "at_risk"; why = late.length === 1 ? `"${late[0]!.title}" is past its date` : `${late.length} jobs are past their dates`; }
  else if (o.pot?.figures.over) { status = "at_risk"; why = "Its pot is overspent"; }
  else if (share >= 0.8) { status = "at_risk"; why = `Its pot is ${Math.round(share * 100)}% used`; }
  else if (due && day(due) - today < 7 * DAY && all > 0 && done / all < 0.7) { status = "at_risk"; why = "Due within a week, less than 70% done"; }
  const who = [...new Set(live.flatMap((b) => {
    const taker = b.postedJobId ? o.takers.get(b.postedJobId) : undefined;
    if (taker) return [taker];
    if (b.yours) return ["You"];
    return [WHO[b.doer?.who ?? (b.ai?.by === "ai" ? "ai" : "market")] ?? "People on the Market"];
  }))];
  return {
    planId: meta.id, goal: meta.title ?? o.titleOf(meta.objective), cadence: meta.cadence, successMeasure: meta.successMeasure,
    status, why, done, all,
    pot: o.pot ? { name: o.pot.name, currency: o.pot.currency, size: (o.pot.figures.size + o.pot.figures.carried).toString(), spent: o.pot.figures.spent.toString(), used: o.pot.figures.used.toString(), share } : null,
    next: status === "done" ? null : next ? next.title : null, who, due, waitsOn: meta.waitsOn,
  };
}

/** The "Set up the basics" card from the business checks: done of all, the first open check as the next step. */
export function basicsCard(checks: { key: string; label: string; state: "done" | "progress" | "open" }[]): PlanCardView {
  const done = checks.filter((c) => c.state === "done").length;
  const next = checks.find((c) => c.state !== "done");
  return { planId: "basics", goal: "Set up the basics", cadence: "once", successMeasure: "Every basic in place", status: done === checks.length ? "done" : "on_track", why: null, done, all: checks.length, pot: null, next: next?.label ?? null, who: ["You", "Pantara AI"], due: null, waitsOn: [], basics: true };
}

/** The arrows between cards: from the plan that waits to the plan it waits on, only between plans on this map. */
export function arrowsOf(cards: PlanCardView[]): { from: string; to: string }[] {
  const ids = new Set(cards.map((c) => c.planId));
  return cards.flatMap((c) => c.waitsOn.filter((w) => ids.has(w)).map((w) => ({ from: c.planId, to: w })));
}

/** The cards in the order the owner reads them: stuck first, then at risk, on track, done; a plan before the ones waiting on it. */
export function orderCards(cards: PlanCardView[]): PlanCardView[] {
  const rank: Record<PlanStatus, number> = { stuck: 0, at_risk: 1, on_track: 2, done: 3 };
  return [...cards].sort((a, b) => (a.basics ? -1 : b.basics ? 1 : 0) || rank[a.status] - rank[b.status] || (b.waitsOn.includes(a.planId) ? -1 : a.waitsOn.includes(b.planId) ? 1 : 0));
}

export const STATUS_LABEL: Record<PlanStatus, string> = { done: "Done", on_track: "On track", at_risk: "At risk", stuck: "Stuck" };
export const CADENCE_LABEL: Record<Cadence, string | null> = { once: null, weekly: "Repeats weekly", monthly: "Repeats monthly" };
