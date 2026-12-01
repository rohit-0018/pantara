// What members did, for the operator to explore (design/41, 0122): Studio turns (always), page visits and tracked clicks (with the person
// only under their analytics consent). Reads only; every figure says how many rows it rests on.
import { sql } from "kysely";
import { db } from "@/core/db/client";

export type ActivityWindow = 1 | 7 | 30;
const since = (days: number) => sql<Date>`now() - make_interval(days => ${days})`;

/** The headline: who was active, how many turns, how they went. */
export async function activitySummary(days: ActivityWindow) {
  const r = await db().selectFrom("activity").where("at", ">", since(days)).select([
    sql<number>`count(*) filter (where kind = 'turn')::int`.as("turns"),
    sql<number>`count(distinct person_id) filter (where kind = 'turn')::int`.as("people"),
    sql<number>`count(distinct company_id) filter (where kind = 'turn')::int`.as("companies"),
    sql<number>`count(*) filter (where kind = 'turn' and data->>'outcome' <> 'answered')::int`.as("refused"),
    sql<number>`count(*) filter (where kind = 'turn' and jsonb_array_length(coalesce(data->'failed', '[]'::jsonb)) > 0)::int`.as("withFailure"),
    sql<number>`count(*) filter (where kind = 'turn' and (data->>'stopped')::boolean)::int`.as("stopped"),
    sql<number>`count(*) filter (where kind = 'turn' and (data->>'workspace')::int > 0)::int`.as("workspace"),
    sql<number>`coalesce(percentile_cont(0.5) within group (order by (data->>'ms')::int) filter (where kind = 'turn'), 0)::int`.as("medianMs"),
    sql<number>`coalesce(percentile_cont(0.9) within group (order by (data->>'ms')::int) filter (where kind = 'turn'), 0)::int`.as("p90Ms"),
    sql<number>`coalesce(sum((data->>'credits')::int) filter (where kind = 'turn'), 0)::int`.as("credits"),
    sql<number>`count(*) filter (where kind = 'page')::int`.as("pages"),
    sql<number>`count(*) filter (where kind = 'click')::int`.as("clicks"),
  ]).executeTakeFirstOrThrow();
  return r;
}

/** Each Studio tool: how often it ran, how often it failed or was refused. */
export async function toolUse(days: ActivityWindow) {
  return (await sql<{ tool: string; used: number; failed: number }>`
    with used as (select t.tool from activity a, jsonb_array_elements_text(coalesce(a.data->'tools', '[]'::jsonb)) as t(tool) where a.kind = 'turn' and a.at > ${since(days)}),
         failed as (select f.tool from activity a, jsonb_array_elements_text(coalesce(a.data->'failed', '[]'::jsonb)) as f(tool) where a.kind = 'turn' and a.at > ${since(days)})
    select u.tool, count(*)::int as used, coalesce((select count(*) from failed f where f.tool = u.tool), 0)::int as failed
    from used u group by u.tool order by used desc limit 40`.execute(db())).rows;
}

/** Where turns came from (Studio, a project, a job, the Dock) and on which models. */
export async function turnMix(days: ActivityWindow) {
  const [surfaces, models, plans] = await Promise.all([
    db().selectFrom("activity").where("kind", "=", "turn").where("at", ">", since(days)).select(["name", sql<number>`count(*)::int`.as("n")]).groupBy("name").orderBy("n", "desc").execute(),
    db().selectFrom("activity").where("kind", "=", "turn").where("at", ">", since(days)).select([sql<string>`coalesce(data->>'model', 'default')`.as("name"), sql<number>`count(*)::int`.as("n")]).groupBy(sql`coalesce(data->>'model', 'default')`).orderBy("n", "desc").limit(10).execute(),
    db().selectFrom("activity").where("kind", "=", "turn").where("at", ">", since(days)).select([sql<string>`coalesce(plan, 'none')`.as("name"), sql<number>`count(*)::int`.as("n")]).groupBy(sql`coalesce(plan, 'none')`).orderBy("n", "desc").execute(),
  ]);
  return { surfaces, models, plans };
}

/** The screens people open, and the clicks tracked. */
export async function topPages(days: ActivityWindow) {
  const [pages, clicks] = await Promise.all([
    db().selectFrom("activity").where("kind", "=", "page").where("at", ">", since(days)).select(["name", sql<number>`count(*)::int`.as("visits"), sql<number>`count(distinct person_id)::int`.as("people")]).groupBy("name").orderBy("visits", "desc").limit(30).execute(),
    db().selectFrom("activity").where("kind", "=", "click").where("at", ">", since(days)).select(["name", sql<number>`count(*)::int`.as("n")]).groupBy("name").orderBy("n", "desc").execute(),
  ]);
  return { pages, clicks };
}

export type TurnRow = { id: string; at: Date; name: string; plan: string | null; person_id: string | null; person: string | null; company: string | null; thread_id: string | null; data: { model?: string | null; outcome?: string; ms?: number; credits?: number; tools?: string[]; failed?: string[]; refused?: string[]; stopped?: boolean; workspace?: number; preview?: boolean; words?: number } };

/** Recent turns, newest first: all, the ones where something failed or was refused, or the slowest. */
export async function recentTurns(days: ActivityWindow, which: "all" | "failed" | "slow", personId?: string): Promise<TurnRow[]> {
  let q = db().selectFrom("activity as a").leftJoin("persons as p", "p.id", "a.person_id").leftJoin("companies as c", "c.id", "a.company_id")
    .select(["a.id", "a.at", "a.name", "a.plan", "a.person_id", "a.thread_id", "a.data", sql<string | null>`coalesce(p.name, p.email)`.as("person"), "c.name as company"])
    .where("a.kind", "=", "turn").where("a.at", ">", since(days)).limit(40);
  if (personId) q = q.where("a.person_id", "=", personId);
  if (which === "failed") q = q.where((eb) => eb.or([sql<boolean>`jsonb_array_length(coalesce(a.data->'failed', '[]'::jsonb)) > 0`, sql<boolean>`a.data->>'outcome' <> 'answered'`, sql<boolean>`(a.data->>'stopped')::boolean`]));
  q = which === "slow" ? q.orderBy(sql`(a.data->>'ms')::int`, "desc") : q.orderBy("a.at", "desc");
  return (await q.execute()) as TurnRow[];
}

/** One person's trail: their turns, the pages and clicks they allowed us to keep, and the acts they made (events), newest first. */
export async function personTrail(personId: string, days: ActivityWindow) {
  const [who, acts, visits] = await Promise.all([
    db().selectFrom("persons").select(["id", sql<string>`coalesce(name, email)`.as("name"), "email"]).where("id", "=", personId).executeTakeFirst(),
    db().selectFrom("events").select(["at", "name", "subject_type"]).where("actor_person_id", "=", personId).where("at", ">", since(days)).orderBy("at", "desc").limit(100).execute(),
    db().selectFrom("activity").select(["at", "kind", "name"]).where("person_id", "=", personId).where("kind", "in", ["page", "click"]).where("at", ">", since(days)).orderBy("at", "desc").limit(150).execute(),
  ]);
  if (!who) return null;
  const turns = await recentTurns(days, "all", personId);
  const trail = [
    ...acts.map((e) => ({ at: new Date(e.at), kind: "act" as const, what: e.name })),
    ...visits.map((v) => ({ at: new Date(v.at), kind: v.kind as "page" | "click", what: v.name })),
    ...turns.map((t) => ({ at: new Date(t.at), kind: "turn" as const, what: `${t.name} · ${(t.data.tools ?? []).join(", ") || "no tools"}${t.data.failed?.length ? ` · failed: ${t.data.failed.join(", ")}` : ""}` })),
  ].sort((a, b) => b.at.getTime() - a.at.getTime()).slice(0, 200);
  return { who, trail };
}

/** People most active in the window, to pick one to follow. */
export async function activePeople(days: ActivityWindow) {
  return db().selectFrom("activity as a").innerJoin("persons as p", "p.id", "a.person_id").leftJoin("companies as c", "c.id", "a.company_id")
    .select(["a.person_id", sql<string>`coalesce(p.name, p.email)`.as("person"), sql<string | null>`max(c.name)`.as("company"), sql<number>`count(*) filter (where a.kind = 'turn')::int`.as("turns"), sql<number>`count(*) filter (where a.kind = 'page')::int`.as("pages"), sql<Date>`max(a.at)`.as("last")])
    .where("a.at", ">", since(days)).groupBy(["a.person_id", "p.name", "p.email"]).orderBy("last", "desc").limit(25).execute();
}
