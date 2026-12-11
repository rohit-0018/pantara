// The project's whole work, for its Summary (owner 2026-11-28: Pantara AI showed 2 pieces made and "3 bricks ready for the market" while
// the Summary said "0 of 0 closed · Worth: Nothing yet", because it counted posted jobs only). The plan's bricks not yet posted, Pantara
// AI's pieces and what they come to. Pure.
import type { Workspace, Brick } from "./workspace-queries";
import type { ProjectView } from "./project-queries";
import { runPlan } from "./ui/map-model";

export type PlanFigures = {
  /** bricks for the market not posted yet (capital and Pantara AI's aside) */ toPost: number;
  /** of those, priced and waiting on nothing Pantara AI still makes: Run's "go to the Market" */ ready: number;
  /** raise bricks not posted yet: drawn on the map, so counted in the whole work (QA 2026-12-10 #3) */ capital: number;
  /** Pantara AI's pieces in the plan, how many made, how many being made */ ai: { total: number; made: number; making: number };
  /** Pantara AI's pieces that stopped, and market bricks with no price: both wait on the member */ failed: number; unpriced: number;
  /** the first titles of what is being made, made and waiting, for the Now strip */ names: { making: string[]; made: string[]; waiting: string[] };
  /** what the unposted market bricks come to, by currency, in minor units */ planned: Record<string, bigint>;
};

export function planFigures(ws: Workspace[]): PlanFigures {
  const bricks: Brick[] = ws.flatMap((w) => w.bricks ?? [...w.done, ...w.market]);
  const ai = bricks.filter((b) => b.ai?.by === "ai" && b.ai.mode !== "preview" && !b.postedJobId);
  const market = bricks.filter((b) => !b.postedJobId && b.ai?.by !== "ai" && !b.capital);
  const planned: Record<string, bigint> = {};
  for (const b of market) if (b.price && BigInt(b.price) > 0n) planned[b.currency] = (planned[b.currency] ?? 0n) + BigInt(b.price);
  const runs = ws.map((w) => runPlan(w.bricks ?? [...w.done, ...w.market]));
  const unpriced = runs.flatMap((r) => r.unpriced);
  const state = (s: "done" | "running" | "failed") => ai.filter((b) => b.ai?.work?.state === s);
  const first = (bs: Brick[]) => bs.slice(0, 2).map((b) => b.title);
  return { toPost: market.length, ready: runs.reduce((t, r) => t + r.post.length, 0), capital: bricks.filter((b) => !b.postedJobId && b.capital && b.ai?.by !== "ai").length, ai: { total: ai.length, made: state("done").length, making: state("running").length }, failed: state("failed").length, unpriced: unpriced.length,
    names: { making: first(state("running")), made: first(state("done")), waiting: first([...state("failed"), ...unpriced]) }, planned };
}

export type Now = { /** market bricks with no price, and pieces that stopped: both part of waiting */ unpriced: number; failed: number; /** Pantara AI's pieces in the plan */ ai: number; making: number; made: number; /** failed pieces and unpriced bricks, then companies asking */ waiting: number; market: number; readyToPost: number; done: number; all: number; /** posted jobs closed, and withdrawn or lapsed */ closed: number; stopped: number };
const LIVE = new Set(["open", "accepted", "delivered", "disputed"]);

/** The one source of the project's counts (design/35, Now strip): the head's ring, the Now strip, Run, the Bricks line, the Summary and the
 *  Business checks all read this, so no section counts the work its own way. stopped (withdrawn, expired) is not work to do (design/38 #6). */
export function nowOf(p: Pick<ProjectView, "figures" | "jobs">, plan: PlanFigures, asks = 0): Now {
  return {
    unpriced: plan.unpriced, failed: plan.failed, ai: plan.ai.total, making: plan.ai.making, made: plan.ai.made + p.figures.closed, waiting: plan.failed + plan.unpriced + asks, market: p.jobs.filter((j) => LIVE.has(j.state)).length, readyToPost: plan.ready,
    done: p.figures.closed + plan.ai.made, all: p.figures.total - p.figures.stopped + plan.toPost + plan.ai.total + plan.capital, closed: p.figures.closed, stopped: p.figures.stopped,
  };
}
