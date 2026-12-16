// The project's whole work, for its Summary (owner 2026-11-28: Pantara AI showed 2 pieces made and "3 bricks ready for the market" while
// the Summary said "0 of 0 closed · Worth: Nothing yet", because it counted posted jobs only). The plan's bricks not yet posted, Pantara
// AI's pieces and what they come to. Pure.
import type { Workspace, Brick } from "./workspace-queries";
import type { ProjectView } from "./project-queries";
import { runPlan } from "./ui/map-model";
import { addReadings, costOf, type CostReading } from "@/modules/studio/money";
import { startUp, type StartUpData } from "@/modules/studio/startup";
import { ENDED_JOB } from "@/modules/studio/analytics";

export type PlanFigures = {
  /** bricks for the market not posted yet (capital and Pantara AI's aside) */ toPost: number;
  /** of those, priced and waiting on nothing Pantara AI still makes: Run's "go to the Market" */ ready: number;
  /** raise bricks not posted yet: drawn on the map, so counted in the whole work (QA 2026-12-10 #3) */ capital: number;
  /** Pantara AI's pieces in the plan, how many made, how many being made */ ai: { total: number; made: number; making: number };
  /** Pantara AI's pieces that stopped, and market bricks with no price: both wait on the member */ failed: number; unpriced: number;
  /** the owner's own jobs not done yet, and posted jobs handed in that the owner has to confirm: both wait on them (Checklist 23, 46); and the owner's jobs done, part of the whole work and what is made */ yours: number; confirm: number; yoursDone: number;
  /** the first titles of what is being made, made and waiting, for the Now strip */ names: { making: string[]; made: string[]; waiting: string[] };
  /** what the unposted market bricks come to, by currency, in minor units, the owner's own jobs aside (QA 2026-12-14 A) */ planned: Record<string, bigint>;
  /** the project's start-up money (Checklist 28): its plan's figures (the first plan that has any) on the project's whole money, so a plan in a
   *  project reads here what its page read before it had one; and the weeks of work to open */ start: StartUpData | null; weeks: number | null; /** the plan those figures are kept on */ startPlan: string | null;
  /** the project's whole money, the one total the Studio's board and plan page show too (Checklist 28): every plan's jobs paid in money, posted ones at their job's price now, with Pantara's fee, and any job posted to the project outside a plan */ money: CostReading[];
};

type LooseJob = { id: string; price: bigint | string; currency: string; state: string };
/** Pure: the project's money: its plans' own (studio/money, from each board) and every live job posted to it outside a plan, each with Pantara's fee. */
export function projectMoney(plans: CostReading[][], inPlans: Set<string>, jobs: LooseJob[] = []): CostReading[] {
  const loose = jobs.filter((j) => !inPlans.has(j.id) && !ENDED_JOB.has(j.state)).map((j) => ({ fieldId: "X", currency: j.currency, price: BigInt(j.price) }));
  return addReadings(...plans, costOf(loose));
}

/** The project's start-up money: the plan's own figures (the first plan with any, else the first plan) on the whole project's money. */
function startOf(w: Workspace | undefined, money: CostReading[]): StartUpData | null {
  const s = w?.start;
  return s ? startUp(money, { currency: s.currency, item: s.item, figures: s.figures as never }, s.currency) : null;
}

export function planFigures(ws: Workspace[], jobs: LooseJob[] = [], /** the project's own jobs handed in, which its company confirms as the buyer */ delivered: { id: string; title: string }[] = []): PlanFigures {
  const bricks: Brick[] = ws.flatMap((w) => w.bricks ?? [...w.done, ...w.market]);
  const ai = bricks.filter((b) => b.ai?.by === "ai" && b.ai.mode !== "preview" && !b.postedJobId);
  const market = bricks.filter((b) => !b.postedJobId && b.ai?.by !== "ai" && !b.capital && !b.yours); // the owner's own jobs are never posted (Checklist 23)
  const planned: Record<string, bigint> = {};
  for (const b of market) if (b.price && BigInt(b.price) > 0n && !b.yours) planned[b.currency] = (planned[b.currency] ?? 0n) + BigInt(b.price);
  const own = ws.find((w) => w.start && Object.keys(w.start.figures).length) ?? ws[0]; // the plan whose start-up figures the project reads
  const money = projectMoney(ws.map((w) => w.money?.all ?? []), new Set(bricks.map((b) => b.postedJobId).filter((x): x is string => !!x)), jobs);
  const runs = ws.map((w) => runPlan(w.bricks ?? [...w.done, ...w.market]));
  const unpriced = runs.flatMap((r) => r.unpriced);
  const yours = runs.flatMap((r) => r.yours);
  const posted = new Set(bricks.flatMap((b) => (b.postedJobId ? [b.postedJobId] : [])));
  // handed in: the poster confirms or disputes, as Home's "Your move" says; a job added to the project too, counted once (QA 15 Dec Q15-7)
  const confirm = [...bricks.filter((b) => b.postedJobId && b.jobState === "delivered").map((b) => b.title), ...delivered.filter((j) => !posted.has(j.id)).map((j) => j.title)];
  const state = (s: "done" | "running" | "failed") => ai.filter((b) => b.ai?.work?.state === s);
  const first = (bs: Brick[]) => bs.slice(0, 2).map((b) => b.title);
  return { toPost: market.length, ready: runs.reduce((t, r) => t + r.post.length, 0), capital: bricks.filter((b) => !b.postedJobId && b.capital && b.ai?.by !== "ai").length, ai: { total: ai.length, made: state("done").length, making: state("running").length }, failed: state("failed").length, unpriced: unpriced.length, yours: yours.length, confirm: confirm.length, yoursDone: bricks.filter((b) => b.yours?.done && !b.postedJobId).length,
    names: { making: first(state("running")), made: first(state("done")), waiting: [...confirm, ...first([...yours, ...state("failed"), ...unpriced])].slice(0, 2) }, planned,
    money, start: startOf(own, money), weeks: own?.weeks ?? null, startPlan: own?.planId ?? null };
}

export type Now = { /** market bricks with no price, and pieces that stopped: both part of waiting */ unpriced: number; failed: number; /** Pantara AI's pieces in the plan */ ai: number; making: number; made: number; /** everything on the owner's to-do list for this project (Checklist 46): handed-in jobs to confirm, their own jobs, failed pieces, unpriced bricks, companies asking, Rule work */ waiting: number; yours: number; confirm: number; rules: number; market: number; readyToPost: number; done: number; all: number; /** posted jobs closed, and withdrawn or lapsed */ closed: number; stopped: number };
const LIVE = new Set(["open", "accepted", "delivered", "disputed"]);

/** The one source of the project's counts (design/35, Now strip): the head's ring, the Now strip, Run, the Bricks line, the Summary and the
 *  Business checks all read this, so no section counts the work its own way. stopped (withdrawn, expired) is not work to do (design/38 #6). */
export function nowOf(p: Pick<ProjectView, "figures" | "jobs">, plan: PlanFigures, asks = 0, /** Rule work waiting on the owner */ rules = 0): Now {
  return {
    unpriced: plan.unpriced, failed: plan.failed, ai: plan.ai.total, making: plan.ai.making, made: plan.ai.made + plan.yoursDone + p.figures.closed, waiting: plan.failed + plan.unpriced + plan.yours + plan.confirm + asks + rules, yours: plan.yours, confirm: plan.confirm, rules, market: p.jobs.filter((j) => LIVE.has(j.state)).length, readyToPost: plan.ready,
    done: p.figures.closed + plan.ai.made + plan.yoursDone, all: p.figures.total - p.figures.stopped + plan.toPost + plan.ai.total + plan.capital + plan.yours + plan.yoursDone, closed: p.figures.closed, stopped: p.figures.stopped,
  };
}
