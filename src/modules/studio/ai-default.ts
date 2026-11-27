// Pantara AI does by default what it can make whole (user 2026-11-27): a row the member never moved to the market is set to it.
import { aiMode } from "@/core/engine/cut";

type Row = { seq: number; title: string; fieldId: string; postedJobId?: string | null; by?: "market" | "ai"; byPicked?: boolean; ai?: unknown; capital?: unknown };

/** Pure: the rows with every unposted, AI-able row the member did not pick for the market set to Pantara AI, and how many moved. */
export function aiByDefault<R extends Row>(rows: R[]): { rows: R[]; moved: number } {
  let moved = 0;
  const out = rows.map((r) => {
    if (!r.ai || r.capital || r.postedJobId || r.byPicked || (r.by ?? "market") !== "market" || aiMode(r.fieldId, r.title) !== "full") return r;
    moved++;
    return { ...r, by: "ai" as const };
  });
  return { rows: out, moved };
}
