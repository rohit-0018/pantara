/* ─── ROUND 38 · N3 · THE FAULTS, READ BACK ────────────────────────────────

   ⛔ **`instrumentation.ts` HAS WRITTEN THESE SINCE ROUND 31 AND NOTHING HAS
   EVER READ ONE.** *Driven 2026-09-25: four rows saying "column m.handle does
   not exist" — a fault this builder introduced and fixed hours earlier, with
   the route, the phase and the handle, outliving several process restarts.*
   **The durable half of this row was already built. What was missing is the
   half in its title: WHERE A PERSON WILL LOOK.**

   ⚑ **NO MEMBER CONTENT COMES BACK BEYOND THE HANDLE THE ROW ALREADY HOLDS.**
   *`0028_faults.sql` is explicit — "a crash reporter that copies what a member
   typed is a second incident" — and this reads the columns that table has and
   invents none.*                                                            */
import { sql } from "./pg";

export interface Fault {
  id: string; route: string; phase: string; says: string;
  digest: string | null; handle: string | null; at: number;
}

export async function faults(limit = 40): Promise<Fault[]> {
  const rows = await sql<Record<string, unknown>>(
    `select id::text as id, route, phase, says, digest, handle, at
       from faults order by at desc limit $1::int`, [limit]).catch(() => []);
  return rows.map((r) => ({
    id: String(r.id), route: String(r.route), phase: String(r.phase), says: String(r.says),
    digest: r.digest == null ? null : String(r.digest),
    handle: r.handle == null ? null : String(r.handle),
    at: Number(r.at),
  }));
}

/** how many, and how recent — the two figures a heading needs */
export async function faultCount(): Promise<{ all: number; lastDay: number }> {
  const [r] = await sql<{ all: string; day: string }>(
    `select count(*) as all, count(*) filter (where at >= $1::bigint) as day from faults`,
    [Date.now() - 86_400_000]).catch(() => [{ all: "0", day: "0" }] as never);
  return { all: Number(r?.all ?? 0), lastDay: Number(r?.day ?? 0) };
}
