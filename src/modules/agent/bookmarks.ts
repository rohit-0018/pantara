/** A piece's cards wait while the member answers the plan's questions; any other words pass them over (client call 2026-11-24, 52:00). */
export const PIECE_ACTS = ["studio.quoteAiWork", "studio.runAiWork"];

export type Bookmark = { key: string; cardId: string; kind: "plan" | "piece"; label: string; waiting: boolean; planId: string | null; ask: string };
type Row = { id: string; act: string; state: string; intent: string; input: unknown; outcome: unknown; created_at: Date; expires_at: Date };

const str = (v: unknown) => (typeof v === "string" ? v : "");
const sentence = (s: string) => { const t = s.trim().split(/(?<=[.!?])\s/)[0] ?? ""; return t.length > 90 ? `${t.slice(0, 89).trimEnd()}…` : t; };

/** The newest card of each plan or piece, kept while it waits or once set aside (client call 2026-11-24, 01:33:16). */
export function bookmarksOf(rows: Row[], now = Date.now()): Bookmark[] {
  const ordered = [...rows].sort((a, z) => +a.created_at - +z.created_at);
  const pieceOf = new Map<string, { key: string; label: string; planId: string }>(); // a quote's work id → its piece, for the spend card after it
  const last = new Map<string, Bookmark & { state: string }>();
  for (const r of ordered) {
    const input = (r.input ?? {}) as Record<string, unknown>;
    const out = (r.outcome ?? {}) as { code?: string; shows?: Record<string, unknown> };
    let b: Omit<Bookmark, "waiting"> | null = null;
    if (r.act === "studio.decompose") {
      const opened = str(input.__opened) || str(input.objective);
      const goal = (str(input.objective) || opened).trim();
      b = { key: `plan:${opened}`, cardId: r.id, kind: "plan", label: sentence(goal), planId: null, ask: `Break this into jobs: ${goal.slice(0, 600)}` };
    } else if (r.act === "studio.quoteAiWork") {
      const piece = { key: `piece:${str(input.planId)}:${String(input.seq ?? "")}`, label: sentence(r.intent), planId: str(input.planId) || null };
      if (typeof out.shows?.workId === "string") pieceOf.set(out.shows.workId, { ...piece, planId: piece.planId ?? "" });
      b = { ...piece, cardId: r.id, kind: "piece", ask: r.intent };
    } else if (r.act === "studio.runAiWork") {
      const piece = pieceOf.get(str(input.quoteId));
      if (piece) b = { key: piece.key, cardId: r.id, kind: "piece", label: piece.label, planId: piece.planId || null, ask: piece.label };
    }
    if (!b) continue;
    const state = r.state === "pending" && +r.expires_at < now ? "expired" : r.state;
    if (state === "expired" && out.code === "replaced") continue; // a newer card of the same plan stands in its place
    last.delete(b.key); // the list is in the order of each one's newest card
    last.set(b.key, { ...b, waiting: state === "pending", state });
  }
  return [...last.values()].filter((b) => b.state === "pending" || b.state === "declined" || b.state === "expired").map(({ state: _, ...b }) => b).reverse();
}
