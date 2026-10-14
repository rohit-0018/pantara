/* ─── ROUND 24 · H3 · THE CONVERSATION, READ BACK ───────────────────────────

   ⛔ **A READ, AND ONLY A READ.** *Every write to `cuts` and `cut_turns` is in
   `src/server/acts/`, which `npm run acts` checks over the whole tree.*

   ⚑ **SCOPED TO THE MEMBER IN THE QUERY, NOT IN THE CALLER.** *`G2`'s rule, and
   it applies to a read exactly as it applies to a write: a draft you did not
   start is not a draft you can open, and the `where` is what says so.*      */
import { sql } from "./pg";
import { noteRead } from "./reached";
import type { DraftBrick } from "../types";
import type { CutPath } from "../types";

export interface CutTurn { by: "member" | "analyst"; body: string; changed: string | null; at: number }
export interface SavedCut {
  id: string;
  objective: string;
  path: CutPath;
  confidence: number;
  source: string;
  rows: DraftBrick[];
  agreedAt: number | null;
  turns: CutTurn[];
}

type Row = {
  id: string; objective: string; path: string; confidence: number;
  source: string; rows: unknown; agreed_at: number | null;
};

const parse = (v: unknown) => (typeof v === "string" ? JSON.parse(v) : v) as DraftBrick[];

/** one conversation, if it is this member's. */
export async function cutFor(id: string, memberId: string): Promise<SavedCut | null> {
  const rows = await sql<Row>(
    `select id, objective, path, confidence, source, rows, agreed_at
       from cuts where id = $1::uuid and member_id = $2::uuid`,
    [id, memberId])
    .then((r) => { noteRead("cuts", true); return r; })
    /* ⛔ ROUND 25 · J1 · A SWALLOWED READ SAYS SO. `lib/db/reached.ts`. */
    .catch((e) => { noteRead("cuts", false, e); return [] as Row[]; });
  const c = rows[0];
  if (!c) return null;
  const turns = await sql<{ by: string; body: string; changed: string | null; at: number }>(
    `select by, body, changed, at from cut_turns where cut_id = $1::uuid order by at`,
    [id]).catch((e) => { noteRead("cuts", false, e); return []; });
  return {
    id: c.id, objective: c.objective, path: c.path as CutPath,
    confidence: Number(c.confidence), source: c.source, rows: parse(c.rows),
    agreedAt: c.agreed_at === null ? null : Number(c.agreed_at),
    turns: turns.map((t) => ({ by: t.by as CutTurn["by"], body: t.body, changed: t.changed, at: Number(t.at) })),
  };
}
