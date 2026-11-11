// The Prices screen's own reads (prototype legacy/src/app/consensus): the door's three counts, the board (settled jobs per field
// per month) and every settled price plotted per field. Settled means confirmed or paid, demo jobs never count, one currency at a
// time: the same rules as stats() in queries.ts. Every read counts only the jobs its viewer may see, and no demo company's (24 E-6, E-16).
import { sql } from "kysely";
import { db } from "@/core/db/client";
import { visibleTo, realJob, openJob, FEW, type Viewer } from "@/modules/jobs/queries";
import type { StatsParams } from "./queries";
import { themed } from "@/ui/themed";

const SETTLED = ["confirmed", "paid"] as const; // always with decided_by_operator = false: an operator's split is not a settled price (0024)

/** The door: settled jobs in the window, jobs open right now, and open fields with no figure (under three settled). The open count
 *  narrows with the view: one field, and a size (read in the view's currency) when one is set (P4-5). */
export async function consensusDoor(p: StatsParams = {}, viewer: Viewer = null) {
  const currency = p.currency ?? "GBP";
  const since = new Date(Date.now() - (p.days ?? 365) * 86400_000);
  const [settled, open, perField] = await Promise.all([
    db().selectFrom("jobs").select(sql<number>`count(*)`.as("n")).where("state", "in", SETTLED).where("decided_by_operator", "=", false).where("currency", "=", currency).where(realJob).where(visibleTo(viewer)).where("confirmed_at", ">=", since).executeTakeFirst(),
    db().selectFrom("jobs").select(sql<number>`count(*)`.as("n")).where(openJob()).where(visibleTo(viewer)) // the market door's count (26 C-4)
      .$if(!!p.field, (q) => q.where("field_id", "=", p.field!))
      .$if(p.sizeMin !== undefined || p.sizeMax !== undefined, (q) => q.where("currency", "=", currency))
      .$if(p.sizeMin !== undefined, (q) => q.where("price", ">=", p.sizeMin!.toString())).$if(p.sizeMax !== undefined, (q) => q.where("price", "<=", p.sizeMax!.toString())).executeTakeFirst(),
    db().selectFrom("fields as f").leftJoin(db().selectFrom("jobs").select(["jobs.field_id", sql<number>`count(*)`.as("n")]).where("jobs.state", "in", SETTLED).where("jobs.decided_by_operator", "=", false).where("jobs.currency", "=", currency)
      .where(realJob).where(visibleTo(viewer)).where("jobs.confirmed_at", ">=", since).groupBy("jobs.field_id").as("s"), (j) => j.onRef("s.field_id", "=", "f.id"))
      .select(["f.id", "s.n"]).where("f.open", "=", true).execute(),
  ]);
  return { currency, settled: Number(settled?.n ?? 0), open: Number(open?.n ?? 0), fields: perField.length, figured: perField.filter((f) => Number(f.n ?? 0) >= FEW).length };
}

/** The board: for each field, how many jobs settled in each calendar month of the view, and what they came to. The whole view
 *  narrows it (SPEC §Prices · 460, P4-5): one field, one size, and the months the period covers (twelve when no period is set). */
export async function priceBoard(p: StatsParams = {}, viewer: Viewer = null) {
  const currency = p.currency ?? "GBP";
  const now = new Date();
  const since = p.days ? new Date(now.getTime() - p.days * 86400_000) : null;
  const months = since ? Math.min(24, (now.getUTCFullYear() - since.getUTCFullYear()) * 12 + now.getUTCMonth() - since.getUTCMonth() + 1) : 12;
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (months - 1), 1));
  const keys = Array.from({ length: months }, (_, i) => { const d = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + i, 1)); return { key: d.toISOString().slice(0, 7), label: d.toLocaleString("en-GB", { month: "short", timeZone: "UTC" }), year: d.getUTCFullYear() }; });
  const rows = await db().selectFrom("jobs").innerJoin("fields as f", "f.id", "jobs.field_id")
    .select(["f.id", "f.name", "f.hue_solid", "f.hue_room", "f.hue_deep", "f.position", sql<string>`to_char(jobs.confirmed_at at time zone 'UTC', 'YYYY-MM')`.as("month"), sql<number>`count(*)`.as("n"), sql<string>`sum(jobs.price)::text`.as("total")])
    .where("jobs.state", "in", SETTLED).where("jobs.decided_by_operator", "=", false).where("jobs.currency", "=", currency).where(realJob).where(visibleTo(viewer)).where("jobs.confirmed_at", ">=", since && since > start ? since : start)
    .$if(!!p.field, (q) => q.where("jobs.field_id", "=", p.field!))
    .$if(p.sizeMin !== undefined, (q) => q.where("jobs.price", ">=", p.sizeMin!.toString())).$if(p.sizeMax !== undefined, (q) => q.where("jobs.price", "<=", p.sizeMax!.toString()))
    .groupBy(["f.id", "f.name", "f.hue_solid", "f.hue_room", "f.hue_deep", "f.position", sql`7`]).orderBy("f.position").execute();
  const byField = new Map<string, { id: string; name: string; hue: { solid: string; room: string; deep: string }; cells: number[]; n: number; total: bigint }>();
  for (const r of rows) {
    const f = byField.get(r.id) ?? { id: r.id, name: r.name, hue: { solid: r.hue_solid, room: themed(r.hue_room), deep: themed(r.hue_deep) }, cells: keys.map(() => 0), n: 0, total: 0n };
    const i = keys.findIndex((k) => k.key === r.month);
    if (i >= 0) { f.cells[i] = Number(r.n); f.n += Number(r.n); f.total += BigInt(r.total ?? "0"); }
    byField.set(r.id, f);
  }
  const list = [...byField.values()];
  const cols = keys.map((_, i) => list.reduce((t, f) => t + f.cells[i]!, 0));
  return { currency, months: keys, rows: list, cols, grand: { n: list.reduce((t, f) => t + f.n, 0), total: list.reduce((t, f) => t + f.total, 0n) }, max: Math.max(1, ...list.flatMap((f) => f.cells)) };
}

/** Every settled price in the view, per field (the newest 150 of each), for the spread plot; the quartiles come from stats(). */
export async function settledPrices(p: StatsParams = {}, viewer: Viewer = null) {
  const currency = p.currency ?? "GBP";
  const since = new Date(Date.now() - (p.days ?? 365) * 86400_000);
  let q = db().selectFrom("jobs").select(["jobs.field_id", "jobs.code", "jobs.price", sql<number>`row_number() over (partition by jobs.field_id order by jobs.confirmed_at desc)`.as("rn")])
    .where("jobs.state", "in", SETTLED).where("jobs.decided_by_operator", "=", false).where("jobs.currency", "=", currency).where(realJob).where(visibleTo(viewer)).where("jobs.confirmed_at", ">=", since);
  if (p.field) q = q.where("jobs.field_id", "=", p.field);
  if (p.sizeMin !== undefined) q = q.where("jobs.price", ">=", p.sizeMin.toString());
  if (p.sizeMax !== undefined) q = q.where("jobs.price", "<=", p.sizeMax.toString());
  const rows = await db().selectFrom(q.as("x")).selectAll().where("rn", "<=", 150).execute();
  const out = new Map<string, { code: string; price: bigint }[]>();
  for (const r of rows) out.set(r.field_id, [...(out.get(r.field_id) ?? []), { code: r.code, price: BigInt(r.price) }]);
  const all = rows.map((r) => BigInt(r.price)).filter((v) => v > 0n);
  const low = all.length ? all.reduce((a, b) => (b < a ? b : a)) : null;
  const high = all.length ? all.reduce((a, b) => (b > a ? b : a)) : null;
  return { currency, byField: out, low, high };
}
