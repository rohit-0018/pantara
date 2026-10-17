// The map is built from real jobs for the signed-in member; reach is computed and bounded (SPEC §The network · 1–4, 6, 8, 9, U1–U3, U6).
import { sql } from "kysely";
import { redactForViewer } from "@/core/visibility";
import type { Actor } from "@/core/session";
import { db } from "@/core/db/client";

export type EdgeFilters = { field?: string; from?: Date; to?: Date; minPrice?: bigint };

/** First-degree edges: one per counterparty, from confirmed/paid jobs (solid) plus confirmed vouches (dotted). */
export async function edgesFor(companyId: string, f: EdgeFilters = {}, viewer: Actor | null = null) {
  let q = db().selectFrom("jobs as j").innerJoin("companies as c", (jn) => jn.on(sql.ref("c.id"), "=", sql`case when j.company_id = ${companyId} then j.holder_company_id else j.company_id end`))
    .select(["c.id", "c.handle", "c.name", "c.score", sql<number>`count(*)`.as("jobs"), sql<Date>`min(j.accepted_at)`.as("first_at"), sql<Date>`max(coalesce(j.confirmed_at, j.paid_at, j.accepted_at))`.as("last_at"), sql<number>`count(*) filter (where j.state in ('confirmed', 'paid'))`.as("settled"), sql<string>`string_agg(j.currency || ':' || j.price::text, ',')`.as("sums"), sql<string>`sum(j.price)::text`.as("total"), sql<string[]>`array_agg(distinct j.field_id)`.as("fields"), sql<string[]>`array_agg(distinct j.currency)`.as("currencies")])
    // an accepted job draws the line (SPEC §The network · 2); settled counts how many of them both sides confirmed
    .where("j.state", "in", ["accepted", "delivered", "confirmed", "paid"]).where((eb) => eb.or([eb("j.company_id", "=", companyId), eb("j.holder_company_id", "=", companyId)]));
  if (f.field) q = q.where("j.field_id", "=", f.field);
  if (f.from) q = q.where("j.accepted_at", ">=", f.from);
  if (f.to) q = q.where("j.accepted_at", "<=", f.to);
  if (f.minPrice !== undefined) q = q.where("j.price", ">=", f.minPrice.toString());
  const solid = (await q.groupBy(["c.id", "c.handle", "c.name", "c.score"]).orderBy(sql`count(*) desc`).execute()).map((e) => { const totals: Record<string, bigint> = {}; for (const part of (e.sums ?? "").split(",").filter(Boolean)) { const [c, v] = part.split(":"); totals[c!] = (totals[c!] ?? 0n) + BigInt(v!); } return { ...e, jobs: Number(e.jobs), settled: Number(e.settled), total: BigInt(e.total), totals, kind: "solid" as const }; });
  const vouches = await db().selectFrom("vouches as v").innerJoin("companies as c", (jn) => jn.on(sql.ref("c.id"), "=", sql`case when v.from_company_id = ${companyId} then v.to_company_id else v.from_company_id end`))
    .select(["c.id", "c.handle", "c.name", "c.score"]).where("v.state", "=", "confirmed").where((eb) => eb.or([eb("v.from_company_id", "=", companyId), eb("v.to_company_id", "=", companyId)])).execute();
  // a filter narrows lines, never changes their kind: a company you have jobs with outside the filter drops out of a narrowed map
  // rather than coming back as a vouch "with no job yet" (walkthrough 22 F, S-7)
  const filtered = !!(f.field || f.from || f.to || f.minPrice !== undefined);
  const lined = filtered ? new Set((await db().selectFrom("jobs").select(sql<string>`case when company_id = ${companyId} then holder_company_id else company_id end`.as("other"))
    .where("state", "in", ["accepted", "delivered", "confirmed", "paid"]).where((eb) => eb.or([eb("company_id", "=", companyId), eb("holder_company_id", "=", companyId)])).execute()).map((r) => r.other)) : new Set<string>();
  const dotted = vouches.filter((v) => !solid.some((s) => s.id === v.id) && !lined.has(v.id)).map((v) => ({ ...v, jobs: 0, settled: 0, totals: {} as Record<string, bigint>, first_at: null as Date | null, last_at: null as Date | null, total: 0n, fields: [] as string[], currencies: [] as string[], kind: "dotted" as const }));
  return redactForViewer(db(), viewer, [...solid, ...dotted]);
}

// the same lines the map draws: an accepted job connects two companies (SPEC §The network · 2), so reach and paths walk them too
const LINE = sql`state in ('accepted', 'delivered', 'confirmed', 'paid') and holder_company_id is not null`;
const EDGES = sql`select company_id as a, holder_company_id as b from jobs where ${LINE} union select holder_company_id as a, company_id as b from jobs where ${LINE}`;

/** Who is reachable within `depth` hops (≤ 3), with the hop count; bounded to 500 rows (SPEC · 3, U2). */
export async function reach(companyId: string, depth = 3) {
  const d = Math.min(3, Math.max(1, depth));
  const r = await sql<{ id: string; handle: string; name: string; hops: number; via: string | null }>`
    with recursive e as (${EDGES}),
    walk(id, hops, via, path) as (
      select e.b, 1, null::uuid, array[${companyId}::uuid, e.b] from e where e.a = ${companyId}::uuid
      union all
      select e.b, w.hops + 1, w.id, w.path || e.b from walk w join e on e.a = w.id where w.hops < ${d} and not (e.b = any(w.path))
    ),
    best as (select id, min(hops) as hops from walk where id <> ${companyId}::uuid group by id)
    select c.id, c.handle, c.name, best.hops, (select via from walk where walk.id = best.id and walk.hops = best.hops limit 1) as via
    from best join companies c on c.id = best.id order by best.hops, c.name limit 500`.execute(db());
  return r.rows.map((x) => ({ ...x, hops: Number(x.hops) }));
}

/** Shortest path between two companies over real jobs, up to 6 hops, or null (SPEC · 4, U3). */
export async function shortestPath(fromId: string, toId: string): Promise<{ id: string; handle: string; name: string }[] | null> {
  const r = await sql<{ path: string[] }>`
    with recursive e as (${EDGES}),
    walk(id, path) as (
      select e.b, array[${fromId}::uuid, e.b] from e where e.a = ${fromId}::uuid
      union all
      select e.b, w.path || e.b from walk w join e on e.a = w.id where array_length(w.path, 1) < 7 and not (e.b = any(w.path)) and w.id <> ${toId}::uuid
    )
    select path::text[] as path from walk where id = ${toId}::uuid order by array_length(path, 1) limit 1`.execute(db());
  const path = r.rows[0]?.path;
  if (!path) return null;
  const cos = await db().selectFrom("companies").select(["id", "handle", "name"]).where("id", "in", path).execute();
  return path.map((id) => cos.find((c) => c.id === id)!).filter(Boolean);
}

/** Fields with no line on either side: no job accepted (SPEC · 6). */
export async function gaps(companyId: string) {
  return db().selectFrom("fields as f").select(["f.id", "f.name", "f.hue_room", "f.hue_deep"]).where("f.open", "=", true)
    .where(sql<boolean>`not exists (select 1 from jobs j where j.field_id = f.id and j.state in ('accepted', 'delivered', 'confirmed', 'paid') and (j.company_id = ${companyId} or j.holder_company_id = ${companyId}))`).orderBy("f.position").execute();
}

export async function availabilityOf(companyId: string) {
  return db().selectFrom("availability").selectAll().where("company_id", "=", companyId).executeTakeFirst();
}

export async function availableNow(fieldId?: string) {
  let q = db().selectFrom("availability as a").innerJoin("companies as c", "c.id", "a.company_id").select(["c.id", "c.handle", "c.name", "c.score", "a.note", "a.fields", "a.until"])
    .where("a.available", "=", true).where((eb) => eb.or([eb("a.until", "is", null), eb("a.until", ">=", sql<Date>`current_date`)])).where("c.state", "=", "active").where("c.in_directory", "=", true).orderBy("c.score", "desc").limit(100);
  if (fieldId) q = q.where((eb) => eb.or([eb("a.fields", "is", null), sql<boolean>`${fieldId} = any(a.fields)`])); // bracketed by eb.or: a raw `or` here skipped the state and listing checks
  return q.execute();
}
