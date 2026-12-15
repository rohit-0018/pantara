// A project's whole work in figures, the same on its card in the picker and at the top of its Insights and Analytics (user 2026-11-29: the card
// said 5 jobs and £3k planned, the page it opened said 0 jobs posted). Counted as the project page counts it (design/35 cycles 1-2): posted
// jobs, plan bricks not posted yet, and Pantara AI's pieces.
import type { AnalyticsPick } from "../../analytics-queries";

export type PickFigures = { all: number; closed: number; blocked: number; notPosted: number; worth: { minor: string | bigint; currency: string }[]; planned: boolean };

export function pickFigures(p: AnalyticsPick): PickFigures {
  const toPost = (p.plan?.toPost ?? 0) + (p.plan?.capital ?? 0) /* raise bricks are drawn and counted on the page too (nowOf) */, ai = p.plan?.ai.total ?? 0, made = p.plan?.ai.made ?? 0, own = p.plan?.yoursDone ?? 0, todo = p.plan?.yours ?? 0; // a done Yours job is done work (QA 2026-12-14 A)
  const worth = p.cost.length ? p.cost : (p.plan?.planned ?? []);
  return { all: p.total + toPost + ai + own + todo, closed: p.done + made + own, blocked: p.blocked, notPosted: toPost + ai, worth, planned: !p.cost.length && worth.length > 0 };
}
