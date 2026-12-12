// Learning from people's corrections (client call 2026-12-07: "human corrections should feed self-learning"): the changes a business asked
// for on Pantara AI's earlier pieces of one kind, read back when it makes the next piece of that kind, so a correction is asked for once.
// Read from the pieces' own versions (each change is a version carrying its ask); nothing is kept apart. Only the company's own pieces,
// and only while the person's Studio memory is on: the switch that already says whether Pantara AI may remember what they tell it.
import { sql } from "kysely";
import { db } from "@/core/db/client";
import { aiRowOf } from "./ai-work";

/** The most corrections one piece is made with, and how far back they are read. */
export const MAX_LEARNED = 8;
const DAYS = 180;
const ASK_CHARS = 300;

/** Pure: the asks that teach, newest first: one each (case and spacing aside), a bare "again" or "try again" left out as it says nothing. */
export function lessonsOf(asks: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const a of asks) {
    const t = a.replace(/\s+/g, " ").trim().slice(0, ASK_CHARS);
    const k = t.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    if (k.length < 6 || /^(please )?(try )?(it )?again( please)?$|^(redo|remake|another one|regenerate)( it)?$/.test(k) || seen.has(k)) continue;
    seen.add(k); out.push(t);
    if (out.length === MAX_LEARNED) break;
  }
  return out;
}

/** The changes this company asked for on its earlier finished pieces of the same kind, newest first; none for a change run (it has its
 *  own ask), for a piece of no known kind, or while the person's Studio memory is off. */
export async function correctionsFor(w: { id: string; company_id: string; person_id: string; root_id: string | null; ask: string | null; kind: string }, aiKind: string | null): Promise<string[]> {
  if (w.ask || !aiKind) return [];
  const me = await db().selectFrom("persons").select("studio_memory").where("id", "=", w.person_id).executeTakeFirst();
  if (!me?.studio_memory) return [];
  const lineage = [w.id, w.root_id].filter((x): x is string => !!x);
  const rows = await db().selectFrom("studio_ai_works as a").innerJoin("studio_plans as p", "p.id", "a.plan_id")
    .select(["a.ask", "a.seq", "p.rows"]).where("a.company_id", "=", w.company_id).where("a.kind", "=", w.kind).where("a.state", "=", "done")
    .where("a.ask", "is not", null).where("a.created_at", ">", sql<Date>`now() - make_interval(days => ${DAYS})`)
    .where((eb) => eb.and([eb("a.id", "not in", lineage), eb.or([eb("a.root_id", "is", null), eb("a.root_id", "not in", lineage)])]))
    .orderBy("a.created_at", "desc").orderBy("a.id", "desc").limit(60).execute();
  return lessonsOf(rows.filter((r) => aiRowOf(r.rows, r.seq)?.ai?.kind === aiKind).map((r) => r.ask!));
}
