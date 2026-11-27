// "Your Pantara" on Home (client call 2026-11-07, 23:00: "The home should be an oversight of your Pantara": money made and outstanding,
// outstanding jobs, projects, visibility and views, Wire posts, credits, notifications). Every figure is a count or sum of stored rows for
// the member's own company (or the member, for notifications); nothing estimated, nothing about another company by name.
import { sql } from "kysely";
import { db } from "@/core/db/client";
import { creditsAvailable } from "@/core/ports/engine";
import { owedOf } from "@/modules/money/owed";
import { projectsInsightsOf } from "@/modules/projects/workspace-queries";

export const OVERVIEW_DAYS = 30;

const sums = (rows: { currency: string; minor: string | null }[]) => rows.filter((r) => r.minor !== null && BigInt(r.minor) > 0n).map((r) => ({ currency: r.currency, minor: BigInt(r.minor!) }));

export async function overviewOf(companyId: string, personId: string) {
  const since = sql<Date>`now() - make_interval(days => ${OVERVIEW_DAYS})`;
  const [earned, held, posted, projects, insights, views, wire, likes, societies, credits, unread, owed, daily, byField] = await Promise.all([
    // paid to this company for work it did, in the last 30 days (a job reaches paid when the money is released to its holder)
    db().selectFrom("jobs").select(["currency", sql<string>`sum(price)::text`.as("minor")]).where("holder_company_id", "=", companyId).where("state", "=", "paid")
      .where(sql<boolean>`coalesce(paid_at, updated_at) > ${since}`).groupBy("currency").execute(),
    // work this company holds, and how much of it is past its deadline
    db().selectFrom("jobs").select([sql<number>`count(*)`.as("n"), sql<number>`count(*) filter (where deadline < now())`.as("late")])
      .where("holder_company_id", "=", companyId).where("state", "in", ["accepted", "delivered", "disputed"]).executeTakeFirstOrThrow(),
    // its own jobs still open on the market, and what they are worth
    db().selectFrom("jobs").select(["currency", sql<string>`sum(price)::text`.as("minor"), sql<number>`count(*)`.as("n")]).where("company_id", "=", companyId).where("state", "=", "open").groupBy("currency").execute(),
    db().selectFrom("projects").select(sql<number>`count(*)`.as("n")).where("company_id", "=", companyId).executeTakeFirstOrThrow(),
    projectsInsightsOf(companyId),
    db().selectFrom("record_views").select(sql<number>`count(*)`.as("n")).where("company_id", "=", companyId).where("at", ">", since).executeTakeFirstOrThrow(),
    db().selectFrom("posts").select([sql<number>`count(*)`.as("n"), sql<number>`coalesce(sum(reply_count), 0)`.as("replies")]).where("company_id", "=", companyId).where("deleted_at", "is", null).where("parent_id", "is", null).where("created_at", ">", since).executeTakeFirstOrThrow(),
    db().selectFrom("post_likes as l").innerJoin("posts as p", "p.id", "l.post_id").select(sql<number>`count(*)`.as("n")).where("p.company_id", "=", companyId).where("l.at", ">", since).executeTakeFirstOrThrow(),
    db().selectFrom("societies").select([sql<number>`count(*)`.as("n"), sql<number>`coalesce(sum(member_count), 0)`.as("members")]).where("owner_company_id", "=", companyId).executeTakeFirstOrThrow(),
    creditsAvailable(db(), companyId),
    db().selectFrom("notifications").select(sql<number>`count(*)`.as("n")).where("person_id", "=", personId).where("read_at", "is", null).executeTakeFirstOrThrow(),
    owedOf(companyId),
    // one value a day for the tiles' charts (client call 2026-11-07, 29:29): record views, its own Wire posts, other companies opening its jobs
    // UTC days as timestamptz, whatever the session's zone (review 2026-11-17)
    sql<{ day: string; views: number; posts: number; looks: number }>`select to_char(d at time zone 'UTC', 'YYYY-MM-DD') as day,
        (select count(*)::int from record_views v where v.company_id = ${companyId} and v.at >= d and v.at < d + interval '24 hours') as views,
        (select count(*)::int from posts p where p.company_id = ${companyId} and p.parent_id is null and p.deleted_at is null and p.created_at >= d and p.created_at < d + interval '24 hours') as posts,
        (select count(*)::int from job_looks l join jobs j on j.id = l.job_id where j.company_id = ${companyId} and l.company_id <> ${companyId} and l.day = (d at time zone 'UTC')::date) as looks
      from generate_series(date_trunc('day', now(), 'UTC') - make_interval(hours => ${24 * (OVERVIEW_DAYS - 1)}), date_trunc('day', now(), 'UTC'), interval '24 hours') d order by d`.execute(db()),
    // its jobs open on the market by field, for the tile's split of them (user 2026-11-26: a chart that says what the "7 jobs" are)
    db().selectFrom("jobs as j").innerJoin("fields as f", "f.id", "j.field_id").select(["f.id as id", "f.name as name", "f.hue_solid as solid", "j.currency as currency", sql<number>`count(*)::int`.as("n"), sql<string>`sum(j.price)::text`.as("minor")])
      .where("j.company_id", "=", companyId).where("j.state", "=", "open").groupBy(["f.id", "f.name", "f.hue_solid", "j.currency"]).execute(),
  ]);
  const fields = new Map<string, { id: string; name: string; solid: string; n: number; worth: { currency: string; minor: bigint }[] }>();
  for (const r of byField) {
    const f = fields.get(r.id) ?? { id: r.id, name: r.name, solid: r.solid, n: 0, worth: [] };
    f.n += Number(r.n); f.worth.push({ currency: r.currency, minor: BigInt(r.minor) }); fields.set(r.id, f);
  }
  const toPantara = new Map<string, bigint>();
  for (const o of owed) toPantara.set(o.currency, (toPantara.get(o.currency) ?? 0n) + BigInt(o.amount));
  return {
    earned: sums(earned),
    held: Number(held.n), late: Number(held.late),
    open: posted.reduce((t, r) => t + Number(r.n), 0), openWorth: sums(posted),
    projects: Number(projects.n), projectViews: insights.viewsWeek, projectOffers: insights.offers,
    recordViews: Number(views.n),
    posts: Number(wire.n), replies: Number(wire.replies), likes: Number(likes.n),
    societies: Number(societies.n), societyMembers: Number(societies.members),
    credits, unread: Number(unread.n),
    daily: { days: daily.rows.map((r) => r.day), views: daily.rows.map((r) => Number(r.views)), posts: daily.rows.map((r) => Number(r.posts)), looks: daily.rows.map((r) => Number(r.looks)) },
    openByField: [...fields.values()].sort((a, z) => z.n - a.n || a.name.localeCompare(z.name)),
    owedToPantara: [...toPantara].map(([currency, minor]) => ({ currency, minor })), overdueToPantara: owed.some((o) => o.overdue),
  };
}
export type Overview = Awaited<ReturnType<typeof overviewOf>>;
