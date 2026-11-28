// The project's whole work, for its Summary (owner 2026-11-28: Pantara AI showed 2 pieces made and "3 bricks ready for the market" while
// the Summary said "0 of 0 closed · Worth: Nothing yet", because it counted posted jobs only). The plan's bricks not yet posted, Pantara
// AI's pieces and what they come to. Pure.
import type { Workspace, Brick } from "./workspace-queries";

export type PlanFigures = {
  /** bricks for the market not posted yet (capital and Pantara AI's aside) */ toPost: number;
  /** Pantara AI's pieces in the plan, how many made, how many being made */ ai: { total: number; made: number; making: number };
  /** what the unposted market bricks come to, by currency, in minor units */ planned: Record<string, bigint>;
};

export function planFigures(ws: Workspace[]): PlanFigures {
  const bricks: Brick[] = ws.flatMap((w) => w.bricks ?? [...w.done, ...w.market]);
  const ai = bricks.filter((b) => b.ai?.by === "ai" && b.ai.mode !== "preview" && !b.postedJobId);
  const market = bricks.filter((b) => !b.postedJobId && b.ai?.by !== "ai" && !b.capital);
  const planned: Record<string, bigint> = {};
  for (const b of market) if (b.price && BigInt(b.price) > 0n) planned[b.currency] = (planned[b.currency] ?? 0n) + BigInt(b.price);
  return { toPost: market.length, ai: { total: ai.length, made: ai.filter((b) => b.ai?.work?.state === "done").length, making: ai.filter((b) => b.ai?.work?.state === "running").length }, planned };
}
