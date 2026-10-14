// Reads for the market, a job, drafts and templates. Visibility is SQL (SPEC §The market · U1).
import { sql, type ExpressionBuilder } from "kysely";
import { db } from "@/core/db/client";
import type { DB } from "@/core/db/types";
import type { Actor } from "@/core/session";
import type { PaymentTerms } from "./schema";

export type Viewer = Pick<Actor, "personId" | "companyId" | "operator"> | null;

/** What a viewer may see: public to anyone; members-only to the signed-in; society jobs to its members (societies land in week 3) or the parties. */
export function visibleTo(viewer: Viewer) {
  return (eb: ExpressionBuilder<DB, "jobs">) => {
    if (viewer?.operator) return eb.lit(true);
    if (!viewer?.personId) return eb("jobs.visibility", "=", "public");
    const c = viewer.companyId;
    return eb.or([
      eb("jobs.visibility", "=", "public"),
      eb("jobs.visibility", "=", "members"),
      ...(c ? [eb("jobs.company_id", "=", c), eb("jobs.holder_company_id", "=", c)] : []),
    ]);
  };
}

export type MarketParams = {
  q?: string; field?: string; state?: string; priceMin?: bigint; priceMax?: bigint; dueBefore?: Date; paymentKind?: string; societyId?: string;
  sort?: "newest" | "price_asc" | "price_desc" | "deadline" | "oldest"; cursor?: string; limit?: number;
};

const MARKET_STATES = new Set(["open", "accepted", "delivered", "confirmed", "paid"]);

/** ONE query serves the market: filters, search, sort, paging, visibility (SPEC §The market · 1–4, 8, U1, U2, U5). */
export async function market(params: MarketParams, viewer: Viewer) {
  const limit = Math.min(params.limit ?? 30, 100);
  const state = params.state && MARKET_STATES.has(params.state) ? params.state : "open";
  let q = db().selectFrom("jobs").innerJoin("companies as poster", "poster.id", "jobs.company_id").innerJoin("fields as f", "f.id", "jobs.field_id")
    .select(["jobs.id", "jobs.code", "jobs.title", "jobs.description", "jobs.field_id", "jobs.price", "jobs.currency", "jobs.deadline", "jobs.state", "jobs.visibility", "jobs.posted_at", "jobs.payment_terms", "jobs.holder_company_id", "jobs.demo",
      "poster.handle as poster_handle", "poster.name as poster_name", "poster.score as poster_score", "f.name as field_name", "f.hue_room", "f.hue_deep"])
    .where(visibleTo(viewer)).where("jobs.state", "=", state).where("poster.state", "=", "active");
  if (params.field) q = q.where("jobs.field_id", "=", params.field);
  if (params.priceMin !== undefined) q = q.where("jobs.price", ">=", params.priceMin.toString());
  if (params.priceMax !== undefined) q = q.where("jobs.price", "<=", params.priceMax.toString());
  if (params.dueBefore) q = q.where("jobs.deadline", "<=", params.dueBefore);
  if (params.paymentKind) q = q.where(sql<boolean>`jobs.payment_terms->'kinds' ? ${params.paymentKind}`);
  if (params.societyId) q = q.where("jobs.society_id", "=", params.societyId);
  if (params.q) q = q.where(sql<boolean>`jobs.search @@ websearch_to_tsquery('english', ${params.q})`);
  const sort = params.sort ?? "newest";
  if (sort === "price_asc") q = q.orderBy("jobs.price", "asc").orderBy("jobs.id", "asc");
  else if (sort === "price_desc") q = q.orderBy("jobs.price", "desc").orderBy("jobs.id", "desc");
  else if (sort === "deadline") q = q.orderBy(sql`jobs.deadline asc nulls last`).orderBy("jobs.id", "asc");
  else if (sort === "oldest") q = q.orderBy("jobs.posted_at", "asc").orderBy("jobs.id", "asc");
  else q = q.orderBy("jobs.posted_at", "desc").orderBy("jobs.id", "desc");
  // cursor = the last row's id; paging by offset-of-id keeps one query for every sort (SPEC §The market · U5)
  if (params.cursor) {
    const idx = await rankOf(params.cursor);
    if (idx !== null) q = q.offset(idx + 1);
  }
  const rows = await q.limit(limit + 1).execute();
  const page = rows.slice(0, limit).map((r) => ({ ...r, price: BigInt(r.price), paymentTerms: r.payment_terms as PaymentTerms }));
  return { rows: page, nextCursor: rows.length > limit ? page[page.length - 1]!.id : null };

  async function rankOf(id: string): Promise<number | null> {
    const all = await q.clearLimit().clearOffset().select("jobs.id").execute();
    const i = all.findIndex((r) => r.id === id);
    return i < 0 ? null : i;
  }
}

export async function jobByCode(code: string, viewer: Viewer) {
  const job = await db().selectFrom("jobs").innerJoin("companies as poster", "poster.id", "jobs.company_id").leftJoin("companies as holder", "holder.id", "jobs.holder_company_id").innerJoin("fields as f", "f.id", "jobs.field_id")
    .leftJoin("job_types as jt", "jt.code", "jobs.job_type_code")
    .selectAll("jobs")
    .select(["poster.handle as poster_handle", "poster.name as poster_name", "poster.score as poster_score", "holder.handle as holder_handle", "holder.name as holder_name", "f.name as field_name", "f.hue_room", "f.hue_deep", "f.requires_licence_kind", "jt.name as job_type_name"])
    .where("jobs.code", "=", code.toUpperCase()).where(visibleTo(viewer)).executeTakeFirst();
  if (!job) return null;
  return { ...job, price: BigInt(job.price), criteria: job.criteria as { text: string }[], paymentTerms: job.payment_terms as PaymentTerms, viewerIsPoster: !!viewer?.companyId && viewer.companyId === job.company_id, viewerIsHolder: !!viewer?.companyId && viewer.companyId === job.holder_company_id };
}

/** Everything that happened to a job, with dates and actors (SPEC §A job · 2, U6). */
export async function historyOf(jobId: string) {
  return db().selectFrom("events").leftJoin("persons as p", "p.id", "events.actor_person_id").leftJoin("companies as c", "c.id", "events.actor_company_id")
    .select(["events.id", "events.at", "events.name", "events.data", "p.name as actor_name", "p.email as actor_email", "c.name as actor_company", "c.handle as actor_handle"])
    .where("events.subject_type", "=", "job").where("events.subject_id", "=", jobId).orderBy("events.at", "asc").execute();
}

export async function draftsOf(companyId: string) {
  return db().selectFrom("job_drafts").select(["id", "body", "updated_at", "person_id"]).where("company_id", "=", companyId).orderBy("updated_at", "desc").limit(20).execute();
}
export async function draftById(id: string, companyId: string) {
  return db().selectFrom("job_drafts").select(["id", "body"]).where("id", "=", id).where("company_id", "=", companyId).executeTakeFirst();
}
export async function templatesOf(companyId: string) {
  return db().selectFrom("job_templates").select(["id", "name", "body", "created_at"]).where("company_id", "=", companyId).orderBy("created_at", "desc").execute();
}
export async function jobTypes() {
  return db().selectFrom("job_types").select(["code", "field_id", "name"]).where("active", "=", true).orderBy("position").execute();
}
export async function postedBy(companyId: string, limit = 50) {
  return db().selectFrom("jobs").select(["id", "code", "title", "state", "price", "currency", "deadline", "posted_at"]).where("company_id", "=", companyId).orderBy("posted_at", "desc").limit(limit).execute();
}
