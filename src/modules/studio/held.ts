// Market jobs held for a Pantara AI piece (design/35): posted from the server once the piece is done, so the page need not stay open.
import { aiMode, rowFacts } from "@/core/engine/cut";

export type HeldRow = { seq: number; dependsOn?: number[]; by?: string | null; postedJobId?: string | null; fieldId: string; title: string; typeCode?: string | null; ai?: { kind?: unknown } | null; scope?: string | null; workTitle?: string | null };
/** How often the job looks again while a piece is being made, and how long it waits in all before it lets the rows go. */
export const HELD_LOOK_MS = 60_000;
export const HELD_WAIT_MS = 24 * 3600_000;

/** Each held row as it stands now: ready to post (no unfinished piece before it), still waiting on a piece being made, stalled (every piece it
 *  waits on failed or was never started, so it will not post by itself), or gone (posted, set to Pantara AI, or no longer in the plan). The same
 *  walk as the map's runPlan: through rows not posted yet, stopping at a piece Pantara AI has not finished. */
export function heldNow(rows: HeldRow[], state: (seq: number) => string | undefined, seqs: number[]) {
  const by = new Map(rows.map((r) => [r.seq, r]));
  const open = (r: HeldRow) => r.by === "ai" && !r.postedJobId && aiMode(r.fieldId, r.title, rowFacts(r)) === "full" && state(r.seq) !== "done";
  const pieces = (seq: number) => {
    const out: HeldRow[] = [], seen = new Set<number>();
    const walk = (s: number) => { for (const d of by.get(s)?.dependsOn ?? []) { if (seen.has(d)) continue; seen.add(d); const x = by.get(d); if (!x) continue; if (open(x)) out.push(x); else if (!x.postedJobId) walk(d); } };
    walk(seq);
    return out;
  };
  const ready: number[] = [], waiting: number[] = [], stalled: number[] = [], gone: number[] = [];
  for (const seq of [...new Set(seqs)]) {
    const r = by.get(seq);
    if (!r || r.postedJobId || (r.by === "ai" && aiMode(r.fieldId, r.title, rowFacts(r)) === "full")) { gone.push(seq); continue; }
    const p = pieces(seq);
    if (!p.length) ready.push(seq);
    else if (p.some((x) => state(x.seq) === "running")) waiting.push(seq);
    else stalled.push(seq);
  }
  return { ready, waiting, stalled, gone };
}
