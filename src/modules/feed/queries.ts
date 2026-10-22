// The feed, narrowed by a lens; the poster's confirmed record is attached to their name (SPEC §The feed · 1, 6, U3).
import { sql } from "kysely";
import { db } from "@/core/db/client";
import { redactForViewer } from "@/core/visibility";
import type { Actor } from "@/core/session";
import { visibleTo } from "@/modules/jobs/queries";
import { deliverySql } from "@/core/settled";

export type Lens = { kind: "all" } | { kind: "following" } | { kind: "trending" } | { kind: "topic"; topic: string } | { kind: "field"; fieldId: string };

// the carried job is joined through the job visibility rule as it stands now: a job edited into a room after it was posted drops off the card
// for everyone outside the room, code, title and price alike (P3-2, SPEC §Societies · U5)
const base = (viewer: Actor | null) => db().selectFrom("posts as p").innerJoin("companies as c", "c.id", "p.company_id").leftJoin("persons as pe", "pe.id", "p.person_id").leftJoin("fields as f", "f.id", "p.field_id")
  .leftJoin(db().selectFrom("jobs").select(["jobs.id", "jobs.code", "jobs.title", "jobs.price", "jobs.currency", "jobs.state"]).where(visibleTo(viewer)).as("j"), (jn) => jn.onRef("j.id", "=", "p.job_id")).leftJoin("posts as q", "q.id", "p.quote_of_id").leftJoin("companies as qc", "qc.id", "q.company_id")
  // the delivered badge counts counter-signed real work only, as the record does (0024, 24 E-8, 26 Q-12)
  .leftJoin(db().selectFrom("jobs").select(["holder_company_id", sql<number>`count(*)`.as("delivered")]).where(deliverySql()).groupBy("holder_company_id").as("d"), (jn) => jn.onRef("d.holder_company_id", "=", "c.id"))
  .select(["p.id", "p.body", "p.parent_id", "p.quote_of_id", "j.id as job_id", "p.topic", "p.field_id", "p.like_count", "p.reply_count", "p.created_at", "p.edited_at", "p.deleted_at", "p.company_id", sql<boolean>`p.demo or c.demo`.as("demo") /* a demo company's post is a demonstration (25 T-20) */,
    "c.name as company_name", "c.handle as company_handle", "c.score as company_score", "d.delivered", "pe.name as person_name", "f.name as field_name", "f.hue_room", "f.hue_deep",
    "j.code as job_code", "j.title as job_title", "j.price as job_price", "j.currency as job_currency", "j.state as job_state", "q.body as quote_body", "q.deleted_at as quote_deleted", "qc.name as quote_company", "qc.handle as quote_handle"]);

/** Trending (pantara1 Wire lens): likes and live replies a post drew in the last week, so an old post climbs only on new attention. */
export const TREND_DAYS = 7;
export const TREND = sql<number>`((select count(*) from post_likes l where l.post_id = p.id and l.at > now() - make_interval(days => ${TREND_DAYS}))
  + (select count(*) from posts r where r.parent_id = p.id and r.deleted_at is null and r.created_at > now() - make_interval(days => ${TREND_DAYS})))`;

export async function feed(lens: Lens, viewer: Actor | null, opts: { before?: Date; limit?: number } = {}) {
  const viewerCompanyId = viewer?.companyId ?? null;
  // the list hides removed posts; the thread page keeps the tombstone so replies stay coherent
  let q = base(viewer).where("p.parent_id", "is", null).where("p.deleted_at", "is", null).orderBy("p.created_at", "desc").limit(opts.limit ?? 40);
  if (opts.before) q = q.where("p.created_at", "<", opts.before);
  if (lens.kind === "topic") q = q.where("p.topic", "=", lens.topic);
  if (lens.kind === "field") q = q.where("p.field_id", "=", lens.fieldId);
  if (lens.kind === "trending") q = q.where(TREND, ">", 0).clearOrderBy().orderBy(TREND, "desc").orderBy("p.created_at", "desc");
  if (lens.kind === "following") {
    if (!viewerCompanyId) return [];
    const follows = (await db().selectFrom("topic_follows").select("topic").where("company_id", "=", viewerCompanyId).execute()).map((t) => t.topic);
    const fieldsF = follows.filter((t) => t.startsWith("field:")).map((t) => t.slice(6)); const tags = follows.filter((t) => t.startsWith("tag:")).map((t) => t.slice(4));
    if (!fieldsF.length && !tags.length) return [];
    q = q.where((eb) => eb.or([...(fieldsF.length ? [eb("p.field_id", "in", fieldsF)] : []), ...(tags.length ? [eb("p.topic", "in", tags)] : [])]));
  }
  const rows = await q.execute();
  return decorate(rows, viewer);
}

export async function postWithReplies(id: string, viewer: Actor | null) {
  const root = await base(viewer).where("p.id", "=", id).executeTakeFirst();
  if (!root) return null;
  const replies = await base(viewer).where("p.parent_id", "=", root.id).orderBy("p.created_at").execute();
  const [r] = await decorate([root], viewer);
  return { ...r!, replies: await decorate(replies, viewer) };
}

async function decorate<T extends { id: string; body: string; deleted_at: Date | null; delivered: number | null; job_price: string | null; company_id: string; company_score: number | null }>(rows: T[], viewer: Actor | null) {
  const viewerCompanyId = viewer?.companyId ?? null;
  // the poster's score follows its audience, the same rule as their record (SPEC §How a record looks · 5)
  const companies = [...new Set(rows.map((r) => r.company_id))];
  const seen = new Map((await redactForViewer(db(), viewer, companies.map((id) => ({ id, score: rows.find((r) => r.company_id === id)!.company_score })))).map((c) => [c.id, c.score]));
  const liked = viewerCompanyId && rows.length ? new Set((await db().selectFrom("post_likes").select("post_id").where("company_id", "=", viewerCompanyId).where("post_id", "in", rows.map((r) => r.id)).execute()).map((l) => l.post_id)) : new Set<string>();
  return rows.map((r) => ({ ...r, company_score: seen.get(r.company_id) ?? null, body: r.deleted_at ? "" : r.body, tombstone: !!r.deleted_at, delivered: Number(r.delivered ?? 0), liked: liked.has(r.id), job_price: r.job_price ? BigInt(r.job_price) : null }));
}

export async function followsOf(companyId: string) {
  return (await db().selectFrom("topic_follows").select("topic").where("company_id", "=", companyId).orderBy("topic").execute()).map((t) => t.topic);
}
