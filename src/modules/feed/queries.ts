// The feed, narrowed by a lens; the poster's confirmed record is attached to their name (SPEC §The feed · 1, 6, U3).
import { sql } from "kysely";
import { db } from "@/core/db/client";
import { redactForViewer } from "@/core/visibility";
import type { Actor } from "@/core/session";
import { visibleTo } from "@/modules/jobs/queries";
import { deliverySql } from "@/core/settled";
import { faceSql } from "@/core/faces";
import { verifiedCompany, accreditedRaiserSql, investorBadgeSql } from "@/core/trust";
import { rankForYou, type Signals } from "./for-you";

export type Lens = { kind: "all" } | { kind: "foryou" } | { kind: "following" } | { kind: "trending" } | { kind: "topic"; topic: string } | { kind: "field"; fieldId: string };

/** A company that is not active (suspended, restricted, closed) is read on the Wire only by operators and its own acting people; a suspended company's people, signed in without a company, read the public Wire (W3 QA2). */
export const readable = (viewer: Actor | null, c: "c" | "rc" | "qc") => viewer?.operator ? sql<boolean>`true`
  : viewer?.companyId ? sql<boolean>`(${sql.ref(`${c}.state`)} = 'active' or ${sql.ref(`${c}.id`)} = ${viewer.companyId})` : sql<boolean>`${sql.ref(`${c}.state`)} = 'active'`;

// the carried job is joined through the job visibility rule as it stands now: a job edited into a room after it was posted drops off the card
// for everyone outside the room, code, title and price alike (P3-2, SPEC §Societies · U5)
const base = (viewer: Actor | null) => db().selectFrom("posts as p").innerJoin("companies as c", "c.id", "p.company_id").leftJoin("persons as pe", "pe.id", "p.person_id").leftJoin("fields as f", "f.id", "p.field_id")
  .leftJoin(db().selectFrom("jobs").select(["jobs.id", "jobs.code", "jobs.title", "jobs.price", "jobs.currency", "jobs.state"]).where(visibleTo(viewer)).as("j"), (jn) => jn.onRef("j.id", "=", "p.job_id")).leftJoin("posts as q", "q.id", "p.quote_of_id").leftJoin("companies as qc", "qc.id", "q.company_id")
  // the delivered badge counts counter-signed real work only, as the record does (0024, 24 E-8, 26 Q-12)
  .leftJoin(db().selectFrom("jobs").select(["holder_company_id", sql<number>`count(*)`.as("delivered")]).where(deliverySql()).groupBy("holder_company_id").as("d"), (jn) => jn.onRef("d.holder_company_id", "=", "c.id"))
  .select(["p.id", "p.body", "p.parent_id", "p.quote_of_id", "j.id as job_id", "p.topic", "p.field_id", "p.like_count", viewer?.operator ? "p.reply_count" : sql<number>`(select count(*)::int from posts r join companies rc on rc.id = r.company_id where r.parent_id = p.id and r.deleted_at is null and ${readable(viewer, "rc")})`.as("reply_count") /* counts only replies the reader can read */,
    sql<number>`(select count(*)::int from posts qq join companies rc on rc.id = qq.company_id where qq.quote_of_id = p.id and qq.deleted_at is null and ${readable(viewer, "rc")})`.as("quote_count") /* the quotes of it the reader can read */, "p.created_at", "p.edited_at", "p.deleted_at", "p.company_id", sql<boolean>`p.demo or c.demo`.as("demo") /* a demo company's post is a demonstration (25 T-20) */,
    "c.name as company_name", "c.handle as company_handle", "c.score as company_score", faceSql("c.id").as("company_face"), "d.delivered", "pe.name as person_name", "f.name as field_name", "f.hue_room", "f.hue_deep",
    "j.code as job_code", "j.title as job_title", "j.price as job_price", "j.currency as job_currency", "j.state as job_state", "q.body as quote_body", "q.deleted_at as quote_deleted", "q.created_at as quote_at", "qc.name as quote_company", "qc.handle as quote_handle", faceSql("qc.id").as("quote_face"), sql<boolean>`coalesce(qc.id is not null and not ${readable(viewer, "qc")}, false)`.as("quote_hidden")])
  // the badges beside the poster's name, as the record draws them: its plan when House or Operator (Plans doc), its identity checks, the
  // accredited raiser and the investor's silver or gold (Capital Tab "Badges"); decorate() keeps the checks to readers the record shows them to
  // the quoted post's company wears its plan's crown in the quote too (user 2026-11-27: "missing the time and premium sign")
  .select([sql<string | null>`case when qc.plan in ('house', 'operator') then qc.plan end`.as("quote_plan"), sql<string | null>`(select pl.name from plans pl where pl.code = qc.plan)`.as("quote_plan_name")])
  .select([sql<string | null>`case when c.plan in ('house', 'operator') then c.plan end`.as("company_plan"), sql<string | null>`(select pl.name from plans pl where pl.code = c.plan)`.as("company_plan_name"),
    verifiedCompany(sql.ref("c.id")).as("company_verified"), "c.score_detail as company_score_detail", "c.hidden_badges as company_hidden", accreditedRaiserSql(sql.ref("c.id")).as("company_raiser"), investorBadgeSql(sql.ref("c.id")).as("company_investor")])
  .where(readable(viewer, "c"));

/** Trending (pantara1 Wire lens): likes and live replies a post drew in the last week, so an old post climbs only on new attention. */
export const TREND_DAYS = 7;
export const TREND = sql<number>`((select count(*) from post_likes l where l.post_id = p.id and l.at > now() - make_interval(days => ${TREND_DAYS}))
  + (select count(*) from posts r join companies rc on rc.id = r.company_id where r.parent_id = p.id and r.deleted_at is null and ${readable(null, "rc")}
    and r.created_at > now() - make_interval(days => ${TREND_DAYS})))`; // a suspended company's replies lift nothing (review W3-close)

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
    const f = followedBy((await db().selectFrom("topic_follows").select("topic").where("company_id", "=", viewerCompanyId).execute()).map((t) => t.topic));
    if (!f.any) return [];
    q = q.where((eb) => eb.or(f.where(eb)));
  }
  // For you (client call 2026-11-26, 34:39): the last two weeks' posts, ranked as X's recommender ranks them (for-you.ts)
  if (lens.kind === "foryou") {
    if (!viewerCompanyId) return feed({ kind: "all" }, viewer, opts);
    const pool = await q.where("p.created_at", ">", new Date(Date.now() - FOR_YOU_DAYS * 86_400_000)).clearLimit().limit(FOR_YOU_POOL).execute();
    if (!pool.length) return feed({ kind: "all" }, viewer, opts);
    const ranked = rankForYou(pool.map((r) => ({ ...r, like_count: Number(r.like_count), reply_count: Number(r.reply_count), quote_count: Number(r.quote_count) })), await forYouSignals(viewerCompanyId, pool.map((r) => r.id)), opts.limit ?? 40);
    return decorate(ranked, viewer);
  }
  const rows = await q.execute();
  return decorate(rows, viewer);
}

/** Whether this company's name could reach the viewer on the Wire (the readable rule): what the Wire card's /api/peek asks before it says
 *  anything about the company, so a suspended, restricted or closed one reads as nothing, as its posts do. */
export async function onWireFor(companyId: string, viewer: Actor | null): Promise<boolean> {
  return !!(await db().selectFrom("companies as c").select("c.id").where("c.id", "=", companyId).where(readable(viewer, "c")).executeTakeFirst());
}

/** One company's own posts that start a thread, newest first, read as the Wire reads them (the same rows, the same readable rule), for the
 *  Posts tab of its record (the owner 2026-12-04: "show overview, work and their posts, like X"). */
export async function postsBy(companyId: string, viewer: Actor | null, limit = 30) {
  const rows = await base(viewer).where("p.company_id", "=", companyId).where("p.parent_id", "is", null).where("p.deleted_at", "is", null).orderBy("p.created_at", "desc").limit(limit).execute();
  return decorate(rows, viewer);
}

export async function postWithReplies(id: string, viewer: Actor | null) {
  const root = await base(viewer).where("p.id", "=", id).executeTakeFirst();
  if (!root) return null;
  const replies = await base(viewer).where("p.parent_id", "=", root.id).orderBy("p.created_at").execute();
  const [r] = await decorate([root], viewer);
  return { ...r!, replies: await decorate(replies, viewer) };
}

async function decorate<T extends { id: string; body: string; person_name: string | null; quote_hidden: boolean; quote_body: string | null; quote_company: string | null; quote_handle: string | null; quote_face: string | null; deleted_at: Date | null; delivered: number | null; job_price: string | null; company_id: string; company_score: number | null;
  company_plan: string | null; company_plan_name: string | null; company_verified: boolean; company_hidden: string[]; company_score_detail: string; company_raiser: boolean; company_investor: "silver" | "gold" | null }>(rows: T[], viewer: Actor | null) {
  const viewerCompanyId = viewer?.companyId ?? null;
  // the poster's score follows its audience, the same rule as their record (SPEC §How a record looks · 5)
  const companies = [...new Set(rows.map((r) => r.company_id))];
  const seen = new Map((await redactForViewer(db(), viewer, companies.map((id) => ({ id, score: rows.find((r) => r.company_id === id)!.company_score })))).map((c) => [c.id, c.score]));
  const liked = viewerCompanyId && rows.length ? new Set((await db().selectFrom("post_likes").select("post_id").where("company_id", "=", viewerCompanyId).where("post_id", "in", rows.map((r) => r.id)).execute()).map((l) => l.post_id)) : new Set<string>();
  // which of these the reader's company has quoted, while its quote stands, and that quote's own id (its latest): the repost's green stays
  // on them, as a like's red does, and the quote can be undone from there (user 2026-11-27: "I'm unable to unrepost or unquote")
  const mine = viewerCompanyId && rows.length ? await db().selectFrom("posts").select(["id", "quote_of_id"]).where("company_id", "=", viewerCompanyId).where("deleted_at", "is", null).where("quote_of_id", "in", rows.map((r) => r.id)).orderBy("created_at", "desc").execute() : [];
  const quotedBy = new Map<string, string>();
  for (const m of mine) if (m.quote_of_id && !quotedBy.has(m.quote_of_id)) quotedBy.set(m.quote_of_id, m.id);
  // a stranger reads which company posted, never the person's name (Spec l.365: "their confirmed record attached to their name")
  return rows.map((r) => {
    const { company_plan: plan, company_plan_name: planName, company_verified: verified, company_score_detail: detail, company_raiser: raiser, company_investor: investor, company_hidden: hiddenList, ...row } = r;
    // the badges the company chose to hide are not drawn for others (0111, client call 2026-11-26 41:14); its own posts read the same
    const hidden = new Set((hiddenList as string[] | null) ?? []);
    const score = seen.get(r.company_id) ?? null;
    // the identity checks are part of the score's detail on the record (Hero): read only where the score and its detail are
    const badges = { verified: !hidden.has("verified") && !!verified && score !== null && (detail === "full" || r.company_id === viewerCompanyId), plan: !hidden.has("plan") && plan && planName ? { code: plan, name: planName } : null, raiser: !hidden.has("raiser") && !!raiser, investor: investor ?? null };
    if (hidden.has("race")) (row as unknown as { company_face: unknown }).company_face = null;
    return { ...row, ...(r.quote_hidden ? { quote_body: null, quote_company: null, quote_handle: null, quote_face: null, quote_at: null, quote_plan: null, quote_plan_name: null } : {}), person_name: viewer ? r.person_name : null, company_score: score, body: r.deleted_at ? "" : r.body, tombstone: !!r.deleted_at, delivered: Number(r.delivered ?? 0), liked: liked.has(r.id), quoted: quotedBy.has(r.id), my_quote_id: quotedBy.get(r.id) ?? null, job_price: r.job_price ? BigInt(r.job_price) : null, badges };
  });
}

export const FOR_YOU_DAYS = 14;
const FOR_YOU_POOL = 300;
/** What For you weighs beside the posts themselves: follows, settled work, the author answering in its own thread, open reports. */
async function forYouSignals(companyId: string, postIds: string[]): Promise<Signals> {
  const [follows, worked, answered, reports] = await Promise.all([
    db().selectFrom("topic_follows").select("topic").where("company_id", "=", companyId).execute().then((r) => r.map((t) => t.topic)),
    db().selectFrom("jobs").select(["company_id", "holder_company_id"]).where(deliverySql()).where((eb) => eb.or([eb("company_id", "=", companyId), eb("holder_company_id", "=", companyId)])).execute(),
    db().selectFrom("posts as r").innerJoin("posts as p", "p.id", "r.parent_id").innerJoin("posts as other", (j) => j.onRef("other.parent_id", "=", "p.id").on(sql<boolean>`other.company_id <> p.company_id`))
      .select("p.id").distinct().where("p.id", "in", postIds).whereRef("r.company_id", "=", "p.company_id").where("r.deleted_at", "is", null).execute(),
    db().selectFrom("reports").select(["subject_id", sql<number>`count(*)::int`.as("n")]).where("kind", "=", "post").where("state", "=", "open").where("subject_id", "in", postIds).groupBy("subject_id").execute(),
  ]);
  const f = followedBy(follows);
  return { follows: { companies: new Set(f.companies), fields: new Set(follows.filter((t) => t.startsWith("field:")).map((t) => t.slice(6))), tags: new Set(follows.filter((t) => t.startsWith("tag:")).map((t) => t.slice(4))) },
    worked: new Set(worked.flatMap((j) => [j.company_id, j.holder_company_id]).filter((c): c is string => !!c && c !== companyId)),
    authorReplied: new Set(answered.map((a) => a.id)), reports: new Map(reports.map((r) => [r.subject_id, Number(r.n)])), viewerCompanyId: companyId, now: Date.now() };
}

/** What a company follows, as the Following lens reads it: fields, tags and companies (client call 2026-11-26, 36:45). */
export function followedBy(follows: string[]) {
  const fields = follows.filter((t) => t.startsWith("field:")).map((t) => t.slice(6));
  const tags = follows.filter((t) => t.startsWith("tag:")).map((t) => t.slice(4));
  const companies = follows.filter((t) => t.startsWith("company:")).map((t) => t.slice(8));
  const where = (eb: any) => [...(fields.length ? [eb("p.field_id", "in", fields)] : []), ...(tags.length ? [eb("p.topic", "in", tags)] : []), ...(companies.length ? [eb("p.company_id", "in", companies)] : [])];
  return { any: fields.length + tags.length + companies.length > 0, where, companies };
}

export async function followsOf(companyId: string) {
  return (await db().selectFrom("topic_follows").select("topic").where("company_id", "=", companyId).orderBy("topic").execute()).map((t) => t.topic);
}

/** Posts a day on the Wire over the last 30 days, oldest first, every day present (a quiet day is a zero): the Wire's own chart (client
 *  call 2026-11-07, charts on the Wire). Top-level, real, not deleted. The Wire is public, so the count is everyone's. */
export async function wirePulse(days = 30): Promise<{ day: string; n: number }[]> {
  const rows = await sql<{ day: string; n: number }>`select d::date::text as day, (select count(*)::int from posts p where p.parent_id is null and p.deleted_at is null and not p.demo
      and p.created_at >= d and p.created_at < d + interval '1 day') as n
    from generate_series(date_trunc('day', now() at time zone 'UTC') - make_interval(days => ${days - 1}), date_trunc('day', now() at time zone 'UTC'), interval '1 day') d`.execute(db());
  return rows.rows.map((r) => ({ day: r.day, n: Number(r.n) }));
}
