// Versions of a conversation (design/31 G9, branching): an edited or retried message and everything after it are set aside whole, never
// deleted, and the member switches between the versions as in Claude (‹ 1/2 ›). Set-aside turns live in assistant_turn_branches, so every
// reader of assistant_turns sees only the version in use. Written inside the act that asks for it (agent.say, agent.switchBranch).
import { sql } from "kysely";
import type { Tx } from "../db/client";
import { db } from "../db/client";
import { uuidv7 } from "../ids";

type Row = { id: string; thread_id: string; role: string; body: string; parts: unknown; sources: unknown; engine_call_id: string | null; credits: number; created_at: Date };
const COLS = ["id", "thread_id", "role", "body", "parts", "sources", "engine_call_id", "credits", "created_at"] as const;

/** The turns from `fromId` on (in the conversation's order), and the last turn before them: null when they start the conversation. */
async function tailFrom(tx: Tx, threadId: string, from: { id: string; created_at: Date } | null) {
  const rows = (await tx.selectFrom("assistant_turns").select(COLS).where("thread_id", "=", threadId)
    .$if(!!from, (q) => q.where(sql<boolean>`(created_at, id) >= (${from!.created_at}, ${from!.id}::uuid)`))
    .orderBy("created_at").orderBy("id").execute()) as Row[];
  return rows;
}
async function before(tx: Tx, threadId: string, at: { id: string; created_at: Date }): Promise<string | null> {
  const r = await tx.selectFrom("assistant_turns").select("id").where("thread_id", "=", threadId)
    .where(sql<boolean>`(created_at, id) < (${at.created_at}, ${at.id}::uuid)`).orderBy("created_at", "desc").orderBy("id", "desc").limit(1).executeTakeFirst();
  return r?.id ?? null;
}
async function keep(tx: Tx, threadId: string, after: string | null, rows: Row[]) {
  if (!rows.length) return;
  await tx.insertInto("assistant_turn_branches").values({ id: uuidv7(), thread_id: threadId, after_turn_id: after, turns: JSON.stringify(rows), first_at: rows[0]!.created_at }).execute();
  await tx.deleteFrom("assistant_turns").where("id", "in", rows.map((r) => r.id)).execute();
}

/** Sets the member turn `turnId` and everything after it aside as a version. False when it is not a member turn of this conversation. */
export async function setAsideFrom(tx: Tx, threadId: string, turnId: string): Promise<boolean> {
  const from = await tx.selectFrom("assistant_turns").select(["id", "created_at"]).where("id", "=", turnId).where("thread_id", "=", threadId).where("role", "=", "member").executeTakeFirst();
  if (!from) return false;
  await keep(tx, threadId, await before(tx, threadId, from), await tailFrom(tx, threadId, from));
  return true;
}

/** Puts a set-aside version back in place of the one in use after the same turn, which is set aside in its turn. False when it is not this
 *  conversation's, or the turn it follows is not in the version in use (it belongs to a version set aside). */
export async function switchTo(tx: Tx, threadId: string, branchId: string): Promise<boolean> {
  const b = await tx.selectFrom("assistant_turn_branches").select(["id", "after_turn_id", "turns"]).where("id", "=", branchId).where("thread_id", "=", threadId).forUpdate().executeTakeFirst();
  if (!b) return false;
  let tail: Row[];
  if (b.after_turn_id) {
    const anchor = await tx.selectFrom("assistant_turns").select(["id", "created_at"]).where("id", "=", b.after_turn_id).where("thread_id", "=", threadId).executeTakeFirst();
    if (!anchor) return false;
    tail = (await tailFrom(tx, threadId, anchor)).filter((r) => r.id !== anchor.id);
  } else tail = await tailFrom(tx, threadId, null);
  await keep(tx, threadId, b.after_turn_id, tail);
  const rows = b.turns as (Omit<Row, "created_at"> & { created_at: string })[];
  if (rows.length) await tx.insertInto("assistant_turns").values(rows.map((r) => ({ id: r.id, thread_id: threadId, role: r.role, body: r.body, parts: JSON.stringify(r.parts ?? null), sources: JSON.stringify(r.sources ?? null), engine_call_id: r.engine_call_id, credits: r.credits, created_at: new Date(r.created_at) }))).execute();
  await tx.deleteFrom("assistant_turn_branches").where("id", "=", b.id).execute();
  return true;
}

export type Versions = { at: number; of: number; ids: (string | null)[] };
/** For each member turn in use that has other versions: which it is of how many, and each version's id (null: the one in use), oldest first. */
export async function versionsOf(threadId: string, turns: { id: string; role: string; at: Date }[]): Promise<Record<string, Versions>> {
  const kept = await db().selectFrom("assistant_turn_branches").select(["id", "after_turn_id", "first_at"]).where("thread_id", "=", threadId).execute();
  if (!kept.length) return {};
  const out: Record<string, Versions> = {};
  turns.forEach((t, i) => {
    if (t.role !== "member") return;
    const after = i === 0 ? null : turns[i - 1]!.id;
    const others = kept.filter((k) => k.after_turn_id === after);
    if (!others.length) return;
    const all = [...others.map((k) => ({ id: k.id as string | null, at: +k.first_at })), { id: null, at: +t.at }].sort((a, z) => a.at - z.at);
    out[t.id] = { at: all.findIndex((v) => v.id === null), of: all.length, ids: all.map((v) => v.id) };
  });
  return out;
}
