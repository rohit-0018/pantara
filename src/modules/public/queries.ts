// Signed-out reads (SPEC §Signed out · 1–7). Everything here is safe for a stranger.
import { sql } from "kysely";
import { redactForViewer } from "@/core/visibility";
import type { Actor } from "@/core/session";
import { db } from "@/core/db/client";
import { settledSql } from "@/core/settled";
import { likeTerm } from "@/core/text";
import { marketWhere, realJob, visibleTo, type Viewer } from "@/modules/jobs/queries";

export async function fieldCatalogue() {
  // every field, so any job's field still has its name; bracket_id and retired_to let a picker show the one list by bracket and leave out the
  // retired ones (Capital, Introductions: client checklist, item 77)
  return db().selectFrom("fields").select(["id", "name", "gloss", "hue_solid", "hue_room", "hue_deep", "open", "bracket_id", "retired_to"]).orderBy("position").execute(); // open: a form can mark a field not open for posting yet (24 T-6)
}

/** The kinds of job that can be posted in each field, in order: what a field is made of (client call 2026-10-19, item 2). */
export async function jobTypesByField(): Promise<Record<string, string[]>> {
  const rows = await db().selectFrom("job_types").select(["field_id", "name"]).where("active", "=", true).orderBy("field_id").orderBy("position").execute();
  const out: Record<string, string[]> = {};
  for (const r of rows) (out[r.field_id] ??= []).push(r.name);
  return out;
}

/** Per field, the companies that finished settled work in it and how many jobs settled, from the jobs this viewer may read: the "I need
 *  something" side of the front door (legacy /welcome ?side=need) says who has done work here, not who says they can. */
export async function doersByField(viewer: Viewer = null): Promise<Record<string, { companies: number; settled: number }>> {
  const rows = await db().selectFrom("jobs").select(["field_id", sql<number>`count(distinct holder_company_id)`.as("companies"), sql<number>`count(*)`.as("settled")])
    .where(settledSql()).where(realJob).where(visibleTo(viewer)).where("holder_company_id", "is not", null).groupBy("field_id").execute();
  return Object.fromEntries(rows.map((r) => [r.field_id, { companies: Number(r.companies), settled: Number(r.settled) }]));
}

/** Public companies: listed, active, never demo unless asked. */
export async function directory(opts: { q?: string; field?: string; demo?: boolean; limit?: number } = {}, viewer: Actor | null = null) {
  let q = db().selectFrom("companies as c")
    .select(["c.id", "c.handle", "c.name", "c.kind", "c.trade", "c.location", "c.description", "c.score", "c.created_at", "c.demo",
      sql<string[]>`coalesce((select array_agg(field_id order by field_id) from company_fields f where f.company_id = c.id and f.kind = 'worked'), '{}')`.as("fields")])
    .where("c.in_directory", "=", true).where("c.state", "=", "active").orderBy("c.score", "desc").orderBy("c.created_at", "desc").limit(opts.limit ?? 100);
  if (!opts.demo) q = q.where("c.demo", "=", false);
  if (opts.q) q = q.where((eb) => eb.or([eb("c.name", "ilike", `%${likeTerm(opts.q)}%`), eb("c.trade", "ilike", `%${likeTerm(opts.q)}%`), eb("c.location", "ilike", `%${likeTerm(opts.q)}%`)]));
  if (opts.field) q = q.where(sql<boolean>`exists (select 1 from company_fields f where f.company_id = c.id and f.field_id = ${opts.field})`);
  return redactForViewer(db(), viewer, await q.execute());
}

/** Open jobs a stranger may read, for the sitemap (P5-8): the market's own signed-out rule (public, not direct, takeable), never demo,
 *  from a poster that is active and not demo. */
export async function sitemapJobs() {
  return db().selectFrom("jobs").innerJoin("companies as poster", "poster.id", "jobs.company_id").select(["jobs.code", "jobs.updated_at"])
    .where(marketWhere({}, null)).where("jobs.demo", "=", false).where("poster.state", "=", "active").where("poster.demo", "=", false)
    .orderBy("jobs.updated_at", "desc").limit(5000).execute();
}

export async function sitemapCompanies() {
  return db().selectFrom("companies").select(["handle", "updated_at"]).where("in_directory", "=", true).where("state", "=", "active").where("demo", "=", false).orderBy("updated_at", "desc").limit(5000).execute();
}
