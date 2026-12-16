// The one next step after a plan turn, read from the board as stored (design/29 §What's next), never from the model's words.
import type { BoardData, Part } from "@/core/agent/turns";

const jobs = (n: number) => `${n} job${n === 1 ? "" : "s"}`;

export function whatsNext(b: BoardData): Extract<Part, { type: "next" }> | null {
  if (b.state === "posted") return null;
  const open = b.bricks.filter((r) => !r.postedJobId && !r.yours); // the owner's own job is never posted; done, it lets what waits on it start (QA 16 Dec F-1)
  if (!open.length) return null;
  const card = (title: string, why: string, go: Extract<Part, { type: "next" }>["go"]) => ({ type: "next" as const, planId: b.planId, title, why, go });
  // Pantara AI's own rows come first, made here for credits; only the rest is posted (user 2026-11-26)
  const mine = open.filter((r) => r.ai?.by === "ai" && r.ai.mode !== "preview" && r.ai.work?.state !== "done" && r.ai.work?.state !== "running");
  if (mine.length) return card(`Pantara AI can make ${jobs(mine.length)} first`, mine.length < open.length ? "Made here for credits; the rest is posted after." : "Made here for credits; nothing to post.", { label: "Build it", open: mine[0]!.seq });
  if (b.unpriced.length) return card(`Price ${jobs(b.unpriced.length)} from settled work`, `${jobs(b.unpriced.length)} without a price can't be posted yet.`, { label: "Price the rest", say: `Price the ${b.unpriced.length === 1 ? "1 step" : `${b.unpriced.length} steps`} with no price yet` });
  const posted = new Set(b.bricks.filter((r) => r.postedJobId || r.yours?.done).map((r) => r.seq));
  const startable = open.filter((r) => r.after.every((a) => posted.has(a.seq)));
  const ready = startable.filter((r) => !r.capital?.locked && r.ai?.by !== "ai"); // a locked capital row is not ready to post (client call 2026-11-07, P13)
  if (ready.length) return card(`Post ${jobs(ready.length)} ready now`, "Priced, and nothing they wait on is left to do.", { label: "Draw the post", say: ready.length < open.length ? `Post only the ${ready.length === 1 ? "1 step" : `${ready.length} steps`} that can start now` : b.bricks.some((r) => r.postedJobId) ? `Post the other ${open.length === 1 ? "1 step" : `${open.length} steps`}` : "Post the plan" });
  const lock = startable.find((r) => r.capital?.locked);
  if (lock) return card(`Job ${lock.seq} is capital and locked`, lock.capital!.why ?? "Only an accepted raiser posts capital.", { label: "Open on the board", open: lock.seq });
  const w = open[0]!, on = w.after.find((a) => !posted.has(a.seq)) ?? w.after[0];
  return on ? card(`Job ${w.seq} waits on job ${on.seq}`, "Nothing is ready to post until that one is.", { label: "Open on the board", open: on.seq }) : null;
}
