// Signed-out reads (SPEC §Signed out · 1–7). Everything here is safe for a stranger.
import { sql } from "kysely";
import { redactForViewer } from "@/core/visibility";
import type { Actor } from "@/core/session";
import { db } from "@/core/db/client";
import { likeTerm } from "@/core/text";

export async function fieldCatalogue() {
  return db().selectFrom("fields").select(["id", "name", "gloss", "hue_solid", "hue_room", "hue_deep"]).orderBy("position").execute();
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

export async function sitemapCompanies() {
  return db().selectFrom("companies").select(["handle", "updated_at"]).where("in_directory", "=", true).where("state", "=", "active").where("demo", "=", false).orderBy("updated_at", "desc").limit(5000).execute();
}
