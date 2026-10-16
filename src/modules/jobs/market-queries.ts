// The Market's figures beyond its one list query (queries.ts · market()): what is open by field and by money, the five readings on its
// door, how many rows the filters return in all, what is withheld from this viewer, and the held work past its date. Visibility is the
// same SQL rule the list uses (visibleTo), so no figure here counts a job the viewer could not open.
import { sql } from "kysely";
import { db } from "@/core/db/client";
import { visibleTo, type Viewer, type MarketParams } from "./queries";

const MARKET_STATES = new Set(["open", "accepted", "delivered", "confirmed", "paid", "disputed"]);
const WEEK_MS = 7 * 86400_000;

/** The door of the Market: open jobs the viewer may read, by field and by currency, and the five readings with their counts. */
export async function marketDoor(viewer: Viewer) {
  const open = () => db().selectFrom("jobs").innerJoin("companies as poster", "poster.id", "jobs.company_id")
    .where(visibleTo(viewer)).where("jobs.state", "=", "open").where("poster.state", "=", "active");
  const now = new Date(); const soon = new Date(now.getTime() + WEEK_MS);
  const [byField, byCurrency, readings, everywhere] = await Promise.all([
    open().innerJoin("fields as f", "f.id", "jobs.field_id")
      .select(["jobs.field_id", "f.name", "f.hue_solid", "f.hue_room", "f.hue_deep", "f.position", sql<number>`count(*)`.as("n")])
      .groupBy(["jobs.field_id", "f.name", "f.hue_solid", "f.hue_room", "f.hue_deep", "f.position"]).orderBy("f.position").execute(),
    open().select(["jobs.currency", sql<string>`sum(jobs.price)::text`.as("total"), sql<number>`count(*)`.as("n")]).groupBy("jobs.currency").orderBy(sql`sum(jobs.price) desc`).execute(),
    open().select([
      sql<number>`count(*)`.as("open"),
      sql<number>`count(*) filter (where jobs.reposted_from is not null)`.as("recut"),
      sql<number>`count(*) filter (where jobs.deadline > ${now} and jobs.deadline <= ${soon})`.as("closing"),
      // looked at by nobody but the poster, ever
      sql<number>`count(*) filter (where not exists (select 1 from job_looks lk where lk.job_id = jobs.id and lk.company_id <> jobs.company_id))`.as("unlooked"),
      viewer?.companyId
        ? sql<number>`count(*) filter (where exists (select 1 from company_fields cf where cf.company_id = ${viewer.companyId} and cf.field_id = jobs.field_id and cf.kind = 'worked'))`.as("fits")
        : sql<number>`0`.as("fits"),
    ]).executeTakeFirst(),
    // every open job on the market, whoever may read it: the difference is what is withheld from this viewer (a number, never a title)
    db().selectFrom("jobs").innerJoin("companies as poster", "poster.id", "jobs.company_id").select(sql<number>`count(*)`.as("n"))
      .where("jobs.state", "=", "open").where("poster.state", "=", "active").executeTakeFirst(),
  ]);
  const openN = Number(readings?.open ?? 0);
  return {
    open: openN,
    withheld: Math.max(0, Number(everywhere?.n ?? 0) - openN),
    byField: byField.map((f) => ({ id: f.field_id, name: f.name, n: Number(f.n), hue: { solid: f.hue_solid, room: f.hue_room, deep: f.hue_deep } })),
    committed: byCurrency.map((c) => ({ currency: c.currency, total: BigInt(c.total ?? "0"), n: Number(c.n) })),
    fits: viewer?.companyId ? Number(readings?.fits ?? 0) : null,
    recut: Number(readings?.recut ?? 0),
    closing: Number(readings?.closing ?? 0),
    unlooked: Number(readings?.unlooked ?? 0),
  };
}

/** How many rows market() returns in all for these filters: the same conditions, counted, so the heading and the list agree. */
export async function marketCount(params: Omit<MarketParams, "sort" | "cursor" | "limit">, viewer: Viewer): Promise<number> {
  const state = params.state && MARKET_STATES.has(params.state) ? params.state : "open";
  let q = db().selectFrom("jobs").innerJoin("companies as poster", "poster.id", "jobs.company_id").select(sql<number>`count(*)`.as("n"))
    .where(visibleTo(viewer)).where("jobs.state", "=", state).where("poster.state", "=", "active");
  if (params.field) q = q.where("jobs.field_id", "=", params.field);
  if (params.priceMin !== undefined) q = q.where("jobs.price", ">=", params.priceMin.toString());
  if (params.priceMax !== undefined) q = q.where("jobs.price", "<=", params.priceMax.toString());
  if (params.dueBefore) q = q.where("jobs.deadline", "<=", params.dueBefore);
  if (params.paymentKind) q = q.where(sql<boolean>`jobs.payment_terms->'kinds' ? ${params.paymentKind}`);
  if (params.societyId) q = q.where("jobs.society_id", "=", params.societyId);
  if (params.q) q = q.where(sql<boolean>`jobs.search @@ websearch_to_tsquery('english', ${params.q})`);
  if (params.fits && viewer?.companyId) q = q.where(sql<boolean>`exists (select 1 from company_fields cf where cf.company_id = ${viewer.companyId} and cf.field_id = jobs.field_id and cf.kind = 'worked')`);
  if (params.recut) q = q.where("jobs.reposted_from", "is not", null);
  const r = await q.executeTakeFirst();
  return Number(r?.n ?? 0);
}

/** Work this company holds that is past its deadline and not yet delivered, oldest first. */
export async function overdueHeld(companyId: string) {
  const rows = await db().selectFrom("jobs").select(["code", "title", "deadline"])
    .where("holder_company_id", "=", companyId).where("state", "=", "accepted").where("deadline", "<", new Date())
    .orderBy("deadline", "asc").execute();
  const now = Date.now();
  return rows.map((r) => ({ code: r.code, title: r.title, daysOver: Math.max(0, Math.floor((now - new Date(r.deadline!).getTime()) / 86400_000)) }));
}
