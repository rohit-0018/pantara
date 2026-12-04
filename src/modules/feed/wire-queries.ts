// What the Wire draws beside the feed itself (SPEC §The feed): the job a post carries in full (field, deadline, offers, views),
// the first replies under each post, the lens counts, the day rules, and the flank: companies worth following, the topics
// people are posting under, and what is moving in the market (jobs settled lately, jobs named most on the Wire).
import { followedBy } from "./queries";
import { wireNews } from "./news";
import { sql } from "kysely";
import { deliverySql } from "@/core/settled";
import { faceSql } from "@/core/faces";
import { accreditedRaiserSql, investorBadgeSql } from "@/core/trust";
import { db } from "@/core/db/client";
import { redactForViewer } from "@/core/visibility";
import { instantToWall, fmtLong } from "@/core/when";
import type { Actor } from "@/core/session";
import { visibleTo } from "@/modules/jobs/queries";
import { TREND, readable } from "./queries";

export type WireJob = { id: string; field_id: string; field_name: string; hue_solid: string; hue_room: string; hue_deep: string; deadline: Date | null; posted_at: Date | null; accepted_at: Date | null; offers: number; views: number };
export type ReplyPeek = { id: string; parent_id: string; body: string; created_at: Date; company_name: string; company_handle: string; company_face: string | null;
  /** what the name's card shows, as a post's does (the owner 2026-12-04: a reply's name opens the card too): the score as the reader may see it */
  company_id: string; company_score: number | null; delivered: number;
  /** the public badges beside the name, as a post shows them (user 2026-11-27: "why the comments don't have the premium logo"); no identity tick */ badges: { verified: boolean; plan: { code: string; name: string } | null; raiser: boolean; investor: "silver" | "gold" | null } };

/** The job each post carries, drawn as a card, and the first two replies under each post with how many more there are.
 *  The job is read through the visibility rule as it stands now; one the viewer may not see draws no card (P3-2). */
export async function wireExtras(posts: { id: string; job_id: string | null }[], viewer: Actor | null): Promise<{ jobs: Map<string, WireJob>; replies: Map<string, ReplyPeek[]> }> {
  const jobIds = [...new Set(posts.map((p) => p.job_id).filter((v): v is string => !!v))];
  const ids = posts.map((p) => p.id);
  const [jobs, offers, views, replies] = await Promise.all([
    jobIds.length ? db().selectFrom("jobs").innerJoin("fields as f", "f.id", "jobs.field_id").select(["jobs.id", "jobs.field_id", "f.name as field_name", "f.hue_solid", "f.hue_room", "f.hue_deep", "jobs.deadline", "jobs.posted_at", "jobs.accepted_at"]).where("jobs.id", "in", jobIds).where(visibleTo(viewer)).execute() : [],
    jobIds.length ? db().selectFrom("requests").select(["subject_id", sql<number>`count(*)`.as("n")]).where("kind", "=", "offer").where("subject_type", "=", "job").where("subject_id", "in", jobIds).groupBy("subject_id").execute() : [],
    jobIds.length ? db().selectFrom("job_views").select(["job_id", sql<number>`coalesce(sum(count), 0)`.as("n")]).where("job_id", "in", jobIds).groupBy("job_id").execute() : [],
    ids.length ? db().selectFrom("posts as r").innerJoin("companies as c", "c.id", "r.company_id")
      .select(["r.id", "r.parent_id", "r.body", "r.created_at", "c.name as company_name", "c.handle as company_handle", faceSql("c.id").as("company_face"),
        "c.id as company_id", "c.score as company_score", sql<number>`(select count(*) from jobs where jobs.holder_company_id = c.id and ${deliverySql()})`.as("delivered"), sql<number>`row_number() over (partition by r.parent_id order by r.created_at)`.as("k"),
        sql<string | null>`case when c.plan in ('house', 'operator') then c.plan end`.as("company_plan"), sql<string | null>`(select pl.name from plans pl where pl.code = c.plan)`.as("company_plan_name"),
        accreditedRaiserSql(sql.ref("c.id")).as("company_raiser"), investorBadgeSql(sql.ref("c.id")).as("company_investor")])
      .where("r.parent_id", "in", ids).where("r.deleted_at", "is", null).where(readable(viewer, "c")).orderBy("r.created_at").execute() : [],
  ]);
  const o = new Map(offers.map((x) => [x.subject_id, Number(x.n)]));
  const v = new Map(views.map((x) => [x.job_id, Number(x.n)]));
  const byJob = new Map(jobs.map((j) => [j.id, { ...j, offers: o.get(j.id) ?? 0, views: v.get(j.id) ?? 0 }]));
  // a reply's poster's score follows its audience, the same rule as a post's (SPEC §How a record looks · 5)
  const shown = replies.length ? new Map((await redactForViewer(db(), viewer, [...new Map(replies.map((r) => [r.company_id, { id: r.company_id, score: r.company_score }])).values()])).map((c) => [c.id, c.score])) : new Map<string, number | null>();
  const byParent = new Map<string, ReplyPeek[]>();
  for (const r of replies) {
    if (!r.parent_id || Number(r.k) > 2) continue;
    const list = byParent.get(r.parent_id) ?? [];
    list.push({ id: r.id, parent_id: r.parent_id, body: r.body, created_at: r.created_at, company_name: r.company_name, company_handle: r.company_handle, company_face: r.company_face,
      company_id: r.company_id, company_score: shown.get(r.company_id) ?? null, delivered: Number(r.delivered ?? 0),
      badges: { verified: false, plan: r.company_plan && r.company_plan_name ? { code: r.company_plan, name: r.company_plan_name } : null, raiser: !!r.company_raiser, investor: r.company_investor ?? null } });
    byParent.set(r.parent_id, list);
  }
  return { jobs: byJob, replies: byParent };
}

/** How many posts each lens holds in all (the feed draws the newest forty), and the instant the page was served. */
export async function lensCounts(viewer: Actor | null): Promise<{ everything: number; following: number | null; trending: number; served: number }> {
  const root = () => db().selectFrom("posts as p").select(sql<number>`count(*)`.as("n")).where("p.parent_id", "is", null).where("p.deleted_at", "is", null)
    .where(sql<boolean>`exists (select 1 from companies c where c.id = p.company_id and ${readable(viewer, "c")})`); // as the list reads
  const [everything, trending] = (await Promise.all([root().executeTakeFirst(), root().where(TREND, ">", 0).executeTakeFirst()])).map((r) => Number(r?.n ?? 0)) as [number, number];
  let following: number | null = null;
  if (viewer?.companyId) {
    const f = followedBy((await db().selectFrom("topic_follows").select("topic").where("company_id", "=", viewer.companyId).execute()).map((t) => t.topic));
    following = !f.any ? 0 : Number((await root().where((eb) => eb.or(f.where(eb))).executeTakeFirst())?.n ?? 0);
  }
  return { everything, following, trending, served: Date.now() };
}

/** The day rules down the feed: where each new day starts in the list, what it is called, and how many posts it holds. */
export function dayRules(rows: { created_at: Date }[], tz: { timezone: string; dateFormat: string }, served: number): { at: Map<number, { label: string; n: number }>; today: number; reach: string | null } {
  const key = (d: Date | number) => instantToWall(d, tz.timezone).slice(0, 10);
  const today = key(served); const yesterday = key(served - 86400_000);
  const label = (d: Date) => { const k = key(d); return k === today ? "Today" : k === yesterday ? "Yesterday" : fmtLong(d, tz); };
  const at = new Map<number, { label: string; n: number }>();
  let start = -1; let last = "";
  rows.forEach((r, i) => { const k = key(r.created_at); if (k !== last) { start = i; last = k; at.set(i, { label: label(r.created_at), n: 0 }); } at.get(start)!.n++; });
  const last1 = rows[rows.length - 1];
  return { at, today: rows.filter((r) => key(r.created_at) === today).length, reach: last1 ? label(last1.created_at) : null };
}

export type HotRow = { code: string; title: string; state: string; price: string; currency: string; field_id: string; hue_room: string; hue_deep: string; n: number };
export type FlankWindow = { id: "24h" | "7d" | "30d"; label: string; rows: HotRow[]; thin: boolean };

/** The right flank of the Wire. Every row is a row in the record; each list says so when it is empty. */
export async function wireFlank(viewer: Actor | null) {
  const cid = viewer?.companyId;
  const myFields = cid ? (await db().selectFrom("company_fields").select("field_id").where("company_id", "=", cid).execute()).map((f) => f.field_id) : [];
  // worth following: companies in your fields, most confirmed deliveries first; a company that hides its fields from you is not suggested on them
  let wq = db().selectFrom("companies as c")
    // the delivered badge counts counter-signed real work only, as the record does (0024, 24 E-8, 26 Q-12)
    .leftJoin(db().selectFrom("jobs").select(["holder_company_id", sql<number>`count(*)`.as("delivered")]).where(deliverySql()).groupBy("holder_company_id").as("d"), (j) => j.onRef("d.holder_company_id", "=", "c.id"))
    .select(["c.id", "c.name", "c.handle", "c.score", faceSql("c.id").as("face"), sql<number>`coalesce(d.delivered, 0)`.as("delivered"), sql<string[]>`coalesce((select array_agg(cf.field_id order by cf.field_id) from company_fields cf where cf.company_id = c.id), '{}')`.as("fields")])
    .where("c.in_directory", "=", true).where("c.state", "=", "active").where("c.demo", "=", false);
  if (cid) wq = wq.where("c.id", "<>", cid);
  if (myFields.length) wq = wq.where(sql<boolean>`exists (select 1 from company_fields cf where cf.company_id = c.id and cf.field_id in (${sql.join(myFields)}))`);
  const candidates = await redactForViewer(db(), viewer, await wq.orderBy("delivered", "desc").orderBy("c.name").limit(12).execute());
  const worth = candidates.filter((c) => !myFields.length || !c.hidden.includes("fields")).slice(0, 4).map((c) => {
    const shared = myFields.length ? (Array.isArray(c.fields) ? c.fields : []).filter((f) => myFields.includes(f)) : [];
    return { id: c.id, name: c.name, handle: c.handle, face: c.face, score: c.score as number | null, delivered: Number(c.delivered), shared: shared.length };
  });

  // topics and fields people posted under in the last thirty days
  const [topics, fieldPosts, follows] = await Promise.all([
    // only posts this reader could read count: a suspended company's tag and count are not shown signed out (review W3-close)
    db().selectFrom("posts").select(["topic", sql<number>`count(*)`.as("n")]).where(sql<boolean>`exists (select 1 from companies c where c.id = posts.company_id and ${readable(viewer, "c")})`).where("topic", "is not", null).where("deleted_at", "is", null).where("parent_id", "is", null).where(sql<boolean>`created_at >= now() - interval '30 days'`).groupBy("topic").orderBy("n", "desc").orderBy("topic").limit(8).execute(),
    db().selectFrom("posts").select(["field_id", sql<number>`count(*)`.as("n")]).where(sql<boolean>`exists (select 1 from companies c where c.id = posts.company_id and ${readable(viewer, "c")})`).where("field_id", "is not", null).where("deleted_at", "is", null).where("parent_id", "is", null).where(sql<boolean>`created_at >= now() - interval '30 days'`).groupBy("field_id").execute(),
    cid ? db().selectFrom("topic_follows").select("topic").where("company_id", "=", cid).execute().then((r) => r.map((t) => t.topic)) : Promise.resolve([] as string[]),
  ]);

  // the market: jobs settled in the last thirty days that you may see, newest first
  const settled = await db().selectFrom("jobs").innerJoin("fields as f", "f.id", "jobs.field_id")
    .select(["jobs.code", "jobs.title", "jobs.state", "jobs.price", "jobs.currency", "jobs.field_id", "f.hue_room", "f.hue_deep", sql<Date>`coalesce(jobs.paid_at, jobs.confirmed_at)`.as("at")])
    // settled by both sides: an operator-decided dispute is not market news (0024)
    .where(visibleTo(viewer)).where("jobs.state", "in", ["confirmed", "paid"]).where("jobs.decided_by_operator", "=", false).where(sql<boolean>`coalesce(jobs.paid_at, jobs.confirmed_at) >= now() - interval '30 days'`)
    .orderBy("at", "desc").limit(4).execute();

  // and the jobs named most on the Wire, over three windows
  const named = await db().selectFrom("posts as p").innerJoin("jobs", "jobs.id", "p.job_id").innerJoin("fields as f", "f.id", "jobs.field_id")
    .select(["jobs.code", "jobs.title", "jobs.state", "jobs.price", "jobs.currency", "jobs.field_id", "f.hue_room", "f.hue_deep",
      sql<number>`count(*) filter (where p.created_at >= now() - interval '1 day')`.as("d1"), sql<number>`count(*) filter (where p.created_at >= now() - interval '7 days')`.as("d7"), sql<number>`count(*)`.as("d30")])
    .where(visibleTo(viewer)).where("p.deleted_at", "is", null).where(sql<boolean>`p.created_at >= now() - interval '30 days'`)
    .where(sql<boolean>`exists (select 1 from companies c where c.id = p.company_id and ${readable(viewer, "c")})`) // named by posts this reader could read
    .groupBy(["jobs.id", "jobs.code", "jobs.title", "jobs.state", "jobs.price", "jobs.currency", "jobs.field_id", "f.hue_room", "f.hue_deep"]).execute();
  const windows: FlankWindow[] = ([["24h", "24 hours", "d1"], ["7d", "7 days", "d7"], ["30d", "30 days", "d30"]] as const).map(([id, label, k]) => {
    const rows = named.map((r) => ({ code: r.code, title: r.title, state: r.state, price: String(r.price), currency: r.currency, field_id: r.field_id, hue_room: r.hue_room, hue_deep: r.hue_deep, n: Number(r[k]) }))
      .filter((r) => r.n > 0).sort((a, z) => z.n - a.n || a.code.localeCompare(z.code)).slice(0, 5);
    return { id, label, rows, thin: rows.length > 0 && rows.every((r) => r.n === 1) };
  });

  return {
    worth, myFieldCount: myFields.length,
    topics: topics.map((t) => ({ topic: t.topic!, n: Number(t.n), followed: follows.includes(`tag:${t.topic}`) })),
    fieldPosts: new Map(fieldPosts.map((f) => [f.field_id!, Number(f.n)])),
    settled: settled.map((s) => ({ ...s, price: String(s.price) })),
    windows,
    news: (await wireNews())?.items ?? [], // breaking news from public feeds (feed.news, client call 2026-11-26, 35:08)
  };
}
export type WireFlankData = Awaited<ReturnType<typeof wireFlank>>;

/** The one present a page measures every age against, taken once per request. */
export function servedAt(): number { return Date.now(); }
