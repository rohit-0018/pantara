// The map is built from real jobs for the signed-in member; reach is computed and bounded (SPEC §The network · 1–4, 6, 8, 9, U1–U3, U6).
import { planFor } from "@/core/plans";
import { sql } from "kysely";
import { redactForViewer } from "@/core/visibility";
import { faceSql } from "@/core/faces";
import type { Actor } from "@/core/session";
import { db, type Tx } from "@/core/db/client";

export type EdgeFilters = { field?: string; from?: Date; to?: Date; minPrice?: bigint; /** the smallest job is compared within this currency (Q23) */ minCurrency?: string };

/** First-degree edges: one per counterparty, from jobs (solid) plus confirmed vouches (dotted); a vouched pair stays dotted until a job both ticked. */
export async function edgesFor(companyId: string, f: EdgeFilters = {}, viewer: Actor | null = null) {
  let q = db().selectFrom("jobs as j").innerJoin("companies as c", (jn) => jn.on(sql.ref("c.id"), "=", sql`case when j.company_id = ${companyId} then j.holder_company_id else j.company_id end`))
    .select(["c.id", "c.handle", "c.name", "c.score", faceSql("c.id").as("face"), sql<number>`count(*)`.as("jobs"), sql<Date>`min(j.accepted_at)`.as("first_at"), sql<Date>`max(coalesce(j.confirmed_at, j.paid_at, j.accepted_at))`.as("last_at"), sql<number>`count(*) filter (where j.state in ('confirmed', 'paid'))`.as("settled"), sql<string>`string_agg(j.currency || ':' || j.price::text, ',')`.as("sums"), sql<string>`sum(j.price)::text`.as("total"), sql<string[]>`array_agg(distinct j.field_id)`.as("fields"), sql<string[]>`array_agg(distinct j.currency)`.as("currencies")])
    // an accepted job draws the line (SPEC §The network · 2); settled counts how many of them both sides confirmed
    .where("j.state", "in", ["accepted", "delivered", "confirmed", "paid"]).where((eb) => eb.or([eb("j.company_id", "=", companyId), eb("j.holder_company_id", "=", companyId)]));
  if (f.field) q = q.where("j.field_id", "=", f.field);
  if (f.from) q = q.where("j.accepted_at", ">=", f.from);
  if (f.to) q = q.where("j.accepted_at", "<=", f.to);
  if (f.minPrice !== undefined) q = q.where("j.price", ">=", f.minPrice.toString()).where("j.currency", "=", f.minCurrency ?? "GBP");
  const solid = (await q.groupBy(["c.id", "c.handle", "c.name", "c.score"]).orderBy(sql`count(*) desc`).execute()).map((e) => { const totals: Record<string, bigint> = {}; for (const part of (e.sums ?? "").split(",").filter(Boolean)) { const [c, v] = part.split(":"); totals[c!] = (totals[c!] ?? 0n) + BigInt(v!); } return { ...e, jobs: Number(e.jobs), settled: Number(e.settled), total: BigInt(e.total), totals, kind: "solid" as const }; });
  const vouches = await db().selectFrom("vouches as v").innerJoin("companies as c", (jn) => jn.on(sql.ref("c.id"), "=", sql`case when v.from_company_id = ${companyId} then v.to_company_id else v.from_company_id end`))
    .select(["c.id", "c.handle", "c.name", "c.score", faceSql("c.id").as("face")]).where("v.state", "=", "confirmed").where((eb) => eb.or([eb("v.from_company_id", "=", companyId), eb("v.to_company_id", "=", companyId)])).execute();
  // a filter narrows lines, never changes their kind: a company you have jobs with outside the filter drops out of a narrowed map
  // rather than coming back as a vouch "with no job yet" (walkthrough 22 F, S-7)
  const filtered = !!(f.field || f.from || f.to || f.minPrice !== undefined);
  const lined = filtered ? new Set((await db().selectFrom("jobs").select(sql<string>`case when company_id = ${companyId} then holder_company_id else company_id end`.as("other"))
    .where("state", "in", ["accepted", "delivered", "confirmed", "paid"]).where((eb) => eb.or([eb("company_id", "=", companyId), eb("holder_company_id", "=", companyId)])).execute()).map((r) => r.other)) : new Set<string>();
  const dotted = vouches.filter((v) => !solid.some((s) => s.id === v.id) && !lined.has(v.id)).map((v) => ({ ...v, jobs: 0, settled: 0, totals: {} as Record<string, bigint>, first_at: null as Date | null, last_at: null as Date | null, total: 0n, fields: [] as string[], currencies: [] as string[], kind: "dotted" as const }));
  // a vouch line turns solid when the two close a job both ticked, not when one is accepted (SPEC l.124-128)
  const vouched = new Set(vouches.map((v) => v.id));
  const lines = solid.map((e) => (vouched.has(e.id) && e.settled === 0 ? { ...e, kind: "dotted" as "solid" | "dotted" } : e));
  return redactForViewer(db(), viewer, [...lines, ...dotted]);
}

// the viewer's own lines are the ones its map draws: an accepted job connects two companies (SPEC §The network · 2)
export const LINE = sql`state in ('accepted', 'delivered', 'confirmed', 'paid') and holder_company_id is not null`;
// beyond the viewer's own lines, reach and paths walk only work any member could already see: posted openly (public or members-only,
// never direct or a room's), not hidden by its holder and not decided by an operator. Otherwise the walk told any member that two other
// companies work together through a direct offer or a room's job (24 E-10). An accepted or delivered open job counts as well as a
// confirmed one: its page already names the holder to every member who can open it, and leaving it out made the network one-way: the
// holder's side reached across its own accepted job while the other side could not walk back over the same line (25 T-11)
export const OPEN_LINE = sql`state in ('accepted', 'delivered', 'confirmed', 'paid') and not decided_by_operator and holder_company_id is not null and not direct and visibility in ('public', 'members')
  and not exists (select 1 from record_hidden_jobs rh where rh.job_id = jobs.id and rh.company_id = jobs.holder_company_id)
  and not exists (select 1 from companies hc where hc.hide_connections and hc.id in (jobs.company_id, jobs.holder_company_id))`; // hidden connections are never walked (Plans p4)
export const lineFor = (self: string) => sql`((${LINE} and (company_id = ${self} or holder_company_id = ${self})) or (${OPEN_LINE}))`;

/** Whether a company may be named in reach and path results: listed in the directory and active. One that left the directory, or closed,
 *  is a listing choice the walk honours (24 E-17; DEVIATIONS 2026-10-17 item 4 treats reach as search). */
export const listedIds = async (ids: string[]) => new Set(ids.length ? (await db().selectFrom("companies").select("id").where("id", "in", ids).where("in_directory", "=", true).where("state", "=", "active").execute()).map((c) => c.id) : []);
export const UNLISTED = "a company not in the directory";

/** The walk's bounds (P3-4): a breadth-first search with one visited set, so each company is met once however dense the graph; a frontier
 *  past FRONTIER is cut, the whole walk stops at VISITED, and every hop's query runs under a local statement_timeout. */
export const WALK = { FRONTIER: 2000, VISITED: 10_000, TIMEOUT_MS: 2000 } as const;

/** Companies one line away from any of `frontier` and not yet seen, each with one company it was reached from. */
async function nextHop(t: Tx, self: string, frontier: string[], seen: string[], cap: number, only = sql`true`) {
  const r = await sql<{ id: string; via: string }>`
    select distinct on (x.b) x.b as id, x.a as via from (
      select company_id as a, holder_company_id as b from jobs where ${lineFor(self)} and ${only} and company_id = any(${frontier}::uuid[])
      union all select holder_company_id as a, company_id as b from jobs where ${lineFor(self)} and ${only} and holder_company_id = any(${frontier}::uuid[])
    ) x where not (x.b = any(${seen}::uuid[])) order by x.b, x.a limit ${cap}`.execute(t);
  return r.rows;
}

/** Runs a walk in one read transaction with a local statement_timeout; a walk the clock stops keeps what it found so far, it never runs on. */
async function bounded(walk: (t: Tx) => Promise<void>) {
  try {
    await db().transaction().execute(async (t) => { await sql`set local statement_timeout = ${sql.lit(`${WALK.TIMEOUT_MS}ms`)}`.execute(t); await walk(t); });
  } catch (e) {
    if ((e as { code?: string }).code !== "57014") throw e; // query_canceled: the bound did its job
  }
}

/** How many steps out the company's plan lets its network reach (plans.features.reach_depth): Free 1, Operator 2, House 3 (Plans p3). */
export async function reachDepth(companyId: string): Promise<number> {
  return Math.min(3, Math.max(1, (await planFor(db(), companyId)).features.reach_depth));
}

/** The map's filters as a condition on the jobs a walk crosses, so a narrowed map's outer rings narrow with its first ring (QA row 32). */
const jobsMatching = (f: EdgeFilters) => sql.join([sql`true`,
  ...(f.field ? [sql`field_id = ${f.field}`] : []), ...(f.from ? [sql`accepted_at >= ${f.from}`] : []),
  ...(f.to ? [sql`accepted_at <= ${f.to}`] : []), ...(f.minPrice !== undefined ? [sql`price >= ${f.minPrice.toString()} and currency = ${f.minCurrency ?? "GBP"}`] : [])], sql` and `);

/** Who is reachable within `depth` hops (≤ 3), with the hop count and one company it is reached through; bounded to 500 rows (SPEC · 3, U2).
 *  With filters, the walk crosses only jobs that match them. */
export async function reach(companyId: string, depth = 3, f: EdgeFilters = {}) {
  const d = Math.min(3, Math.max(1, depth));
  const found = new Map<string, { hops: number; via: string | null }>();
  await bounded(async (t) => {
    let frontier = [companyId];
    for (let hops = 1; hops <= d && frontier.length && found.size < WALK.VISITED; hops++) {
      const next = await nextHop(t, companyId, frontier, [companyId, ...found.keys()], Math.min(WALK.FRONTIER, WALK.VISITED - found.size), jobsMatching(f));
      for (const n of next) found.set(n.id, { hops, via: hops === 1 ? null : n.via });
      // a company that is not active is no link to pass through, as in routesTo, so the map and the path finder agree (W3 close)
      frontier = next.length ? (await t.selectFrom("companies").select("id").where("id", "in", next.map((n) => n.id)).where("state", "=", "active").execute()).map((c) => c.id) : [];
    }
  });
  if (!found.size) return [];
  const cos = await db().selectFrom("companies").select(["id", "handle", "name", faceSql("companies.id").as("face")]).where("id", "in", [...found.keys()]).execute();
  const listed = await listedIds(cos.map((c) => c.id));
  // the viewer's own counterparties stay by name (its own work); further out, a company out of the directory is not listed (24 E-17)
  return cos.map((c) => ({ ...c, ...found.get(c.id)! })).filter((c) => c.hops === 1 || listed.has(c.id)).sort((x, y) => x.hops - y.hops || (x.name < y.name ? -1 : x.name > y.name ? 1 : 0)).slice(0, 500);
}

/** Shortest path between two companies over real jobs, up to `maxHops` (the plan's reach) hops, or null (SPEC · 4, U3). Breadth-first, so the
 *  first time the target is met is a shortest path; the same bounds as reach. */
export async function shortestPath(fromId: string, toId: string, maxHops = 3): Promise<{ id: string; handle: string | null; name: string }[] | null> {
  if (fromId === toId) return null;
  const parent = new Map<string, string>([[fromId, ""]]);
  let hit = false;
  await bounded(async (t) => {
    let frontier = [fromId];
    for (let hops = 1; hops <= maxHops && frontier.length && !hit && parent.size < WALK.VISITED; hops++) {
      const next = await nextHop(t, fromId, frontier, [...parent.keys()], Math.min(WALK.FRONTIER, WALK.VISITED - parent.size));
      for (const n of next) parent.set(n.id, n.via);
      hit = parent.has(toId);
      frontier = next.map((n) => n.id);
    }
  });
  if (!hit) return null;
  const path: string[] = [];
  for (let at = toId; at; at = parent.get(at)!) path.unshift(at);
  const cos = await db().selectFrom("companies").select(["id", "handle", "name"]).where("id", "in", path).execute();
  const listed = await listedIds(path);
  // a company in the middle that left the directory is a step, not a name (24 E-17); the two ends are the viewer and the handle it typed
  return path.map((id) => cos.find((c) => c.id === id)!).filter(Boolean)
    .map((c, i, all) => (i === 0 || i === all.length - 1 || listed.has(c.id) ? c : { id: c.id, handle: null, name: UNLISTED }));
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
  let q = db().selectFrom("availability as a").innerJoin("companies as c", "c.id", "a.company_id").select(["c.id", "c.handle", "c.name", "c.score", faceSql("c.id").as("face"), "a.note", "a.fields", "a.until"])
    .where("a.available", "=", true).where((eb) => eb.or([eb("a.until", "is", null), eb("a.until", ">=", sql<Date>`current_date`)])).where("c.state", "=", "active").where("c.in_directory", "=", true).orderBy("c.score", "desc").limit(100);
  if (fieldId) q = q.where((eb) => eb.or([eb("a.fields", "is", null), sql<boolean>`${fieldId} = any(a.fields)`])); // bracketed by eb.or: a raw `or` here skipped the state and listing checks
  return q.execute();
}

/** "Mutuals" (client call 2026-10-19, item 8): the companies the viewer's company and this one have both worked with. The viewer's side
 *  is its own lines (LINE); the other side is only work any member could already see (OPEN_LINE), so this never tells anyone of a direct
 *  offer or a room's job between two others. A company not listed in the directory is counted, never named (24 E-17). */
export async function mutualsWith(viewerCompanyId: string, companyId: string): Promise<{ named: { handle: string; name: string; face: string | null }[]; unlisted: number }> {
  if (viewerCompanyId === companyId) return { named: [], unlisted: 0 };
  const other = (self: string) => sql<string>`case when company_id = ${self} then holder_company_id else company_id end`;
  const [mine, theirs] = await Promise.all([
    db().selectFrom("jobs").select(other(viewerCompanyId).as("id")).where(sql<boolean>`${LINE} and (company_id = ${viewerCompanyId} or holder_company_id = ${viewerCompanyId})`).execute(),
    db().selectFrom("jobs").select(other(companyId).as("id")).where(sql<boolean>`${OPEN_LINE} and (company_id = ${companyId} or holder_company_id = ${companyId})`).execute(),
  ]);
  const a = new Set(mine.map((r) => r.id));
  const both = [...new Set(theirs.map((r) => r.id))].filter((id) => a.has(id) && id !== viewerCompanyId && id !== companyId);
  const listed = await listedIds(both);
  const named = listed.size ? await db().selectFrom("companies").select(["handle", "name", faceSql("companies.id").as("face")]).where("id", "in", [...listed]).orderBy("name").execute() : [];
  return { named, unlisted: both.length - named.length };
}
