// What a project's page adds to its steps (client call 2026-11-07, P14/P15): the brief, the project's own plan split by who does each brick, and counts read from stored rows.
import { sql } from "kysely";
import { db } from "@/core/db/client";
import type { Actor } from "@/core/session";
import type { PlanCard, BoardData, PlanMoneyData, StartUpData } from "@/core/agent/turns";
import { planById } from "@/modules/studio/queries";
import { boardFor } from "@/modules/agent/cards";
import { projectPlanIds } from "@/modules/agent/queries";
import { redactForViewer } from "@/core/visibility";
import { BusinessProfile } from "./profile";

export type Brief = { existingBusiness: boolean; context: string | null; profile: BusinessProfile | null; references: string[]; collaborators: { personId: string; name: string }[] };

/** The project's brief, with the collaborators' names; only a member of the owning company reads who they are. */
export async function briefOf(p: { id: string; existing_business: boolean; business_context: string | null; business_profile: unknown; reference_links: unknown }, isOwner: boolean): Promise<Brief> {
  const links = Array.isArray(p.reference_links) ? (p.reference_links as unknown[]).filter((l): l is string => typeof l === "string" && /^https?:\/\//i.test(l)) : [];
  const collaborators = isOwner ? (await db().selectFrom("project_collaborators as c").innerJoin("persons", "persons.id", "c.person_id").select(["c.person_id as personId", "persons.name"]).where("c.project_id", "=", p.id).orderBy("c.added_at").execute()).map((c) => ({ personId: c.personId, name: c.name ?? "A member" })) : [];
  return { existingBusiness: p.existing_business, context: isOwner ? p.business_context : null, profile: isOwner && p.existing_business ? (BusinessProfile.safeParse(p.business_profile).data ?? null) : null, references: links, collaborators };
}

export type Brick = PlanCard & { jobState: string | null; jobCode: string | null; /** companies waiting on the poster's yes for the posted job (asks and offers) */ asks?: number; /** why a failed Pantara AI piece did not finish, as its row says (shown inline under Pantara AI results) */ workSays?: string | null };
export type Workspace = { /** the plan's money as its board reads it (studio/money, Checklist 28) */ money?: PlanMoneyData; /** its start-up money, as the plan page shows it */ start?: StartUpData; /** the plan's weeks of work to open */ weeks?: number | null; planId: string; at: string; /** the day each unposted row is due, by seq, as set in the confirm-before-post sheet */ dues?: Record<number, string>; done: Brick[]; market: Brick[]; /** every brick in the plan's own order, for the project map (client call 2026-11-13) */ bricks?: Brick[]; /** why some bricks are locked and what opens them (studio/locks.ts) */ locks?: string | null; planState?: string; fields?: { id: string; name: string }[]; insights?: NonNullable<BoardData["insights"]> };

/** The owner's plan(s) behind this project: bricks Pantara does (ai.by "ai") apart from those that go to the market, each with the state of the job it became. */
export async function workspaceOf(projectId: string, actor: Actor): Promise<Workspace[]> {
  if (!actor.companyId) return [];
  const plans = (await projectPlanIds(projectId, actor)).map((id) => ({ id }));
  // every plan at once, and each plan's three reads side by side (design/38 #19: one after another made the project page slow)
  const one = async (id: string): Promise<Workspace | null> => {
    const p = await planById(id, actor.companyId!, actor);
    if (!p) return null;
    const board = await boardFor(p);
    const ids = board.bricks.map((b) => b.postedJobId).filter((x): x is string => !!x);
    const failed = board.bricks.flatMap((b) => (b.ai?.work?.state === "failed" ? [b.ai.work.id] : []));
    const [jobs, asking, whys] = await Promise.all([
      ids.length ? db().selectFrom("jobs").select(["id", "code", "state"]).where("id", "in", ids).execute() : [],
      ids.length ? db().selectFrom("counter_offers").select(["job_id", "by_company_id"]).where("job_id", "in", ids).where("state", "=", "proposed").execute() : [],
      failed.length ? db().selectFrom("studio_ai_works").select(["id", "error"]).where("id", "in", failed).execute() : [],
    ]);
    const bricks = board.bricks.map((b): Brick => { const j = jobs.find((x) => x.id === b.postedJobId); return { ...b, workSays: whys.find((x) => x.id === b.ai?.work?.id)?.error ?? null, jobState: j?.state ?? null, jobCode: j?.code ?? null, asks: new Set(asking.filter((a) => a.job_id === b.postedJobId).map((a) => a.by_company_id)).size }; });
    const dues = Object.fromEntries(((Array.isArray(p.rows) ? p.rows : []) as { seq: number; due?: string | null }[]).flatMap((r) => (r.due ? [[r.seq, r.due]] : [])));
    return { money: board.money, start: board.start, weeks: board.weeks, planId: id, at: board.at, dues, done: bricks.filter((b) => b.ai?.by === "ai"), market: bricks.filter((b) => b.ai?.by !== "ai"), bricks, locks: board.locks ?? null, planState: board.state, fields: board.fields, insights: board.insights };
  };
  return (await Promise.all(plans.map(({ id }) => one(id)))).filter((w): w is Workspace => !!w);
}

/** Counts of the project's jobs and the interest shown in them, all from stored rows; looks are not counted anywhere yet. Owner only: a null id counts nothing. */
export async function projectInsightsOf(projectId: string | null) {
  const rows = !projectId ? [] : await db().selectFrom("project_jobs as pj").innerJoin("jobs as j", "j.id", "pj.job_id").select(["j.id", "j.state", "j.company_id"]).where("pj.project_id", "=", projectId).execute();
  // bricks opened on its map by other companies, the plan's not posted yet (0117): company-days, never who
  const opens = !projectId ? 0 : Number((await db().selectFrom("project_brick_looks").select((eb) => eb.fn.countAll<number>().as("n")).where("project_id", "=", projectId).executeTakeFirstOrThrow()).n);
  return { ...(await insightsOfJobs(rows)), mapOpens: opens };
}

/** The same counts over every project the company owns, for the Projects list (client call 2026-11-07: "overall insights on your projects,
 *  views, clicks"). Only the owner's own projects: a part taken in another company's project is that company's to read. */
export async function projectsInsightsOf(companyId: string) {
  const rows = await db().selectFrom("project_jobs as pj").innerJoin("projects as p", "p.id", "pj.project_id").innerJoin("jobs as j", "j.id", "pj.job_id")
    .select(["j.id", "j.state", "j.company_id"]).where("p.company_id", "=", companyId).execute();
  return insightsOfJobs([...new Map(rows.map((r) => [r.id, r])).values()]);
}

async function insightsOfJobs(rows: { id: string; state: string; company_id: string }[]) {
  const ids = rows.map((r) => r.id);
  // views are job_looks: one row per company per job per day, never who (SPEC §A job · 8); the poster's own looks are not views
  const [saved, asked, looks, offers] = ids.length ? await Promise.all([
    // saves by other companies only: the poster's own people saving their job is not interest (design/38 #18)
    db().selectFrom("saved_jobs as sj").innerJoin("jobs as j", "j.id", "sj.job_id").select((eb) => eb.fn.countAll<number>().as("n")).where("sj.job_id", "in", ids).whereRef("sj.company_id", "<>", "j.company_id").executeTakeFirstOrThrow(),
    db().selectFrom("job_questions").select((eb) => eb.fn.countAll<number>().as("n")).where("job_id", "in", ids).executeTakeFirstOrThrow(),
    db().selectFrom("job_looks as lk").innerJoin("jobs as j", "j.id", "lk.job_id").where("lk.job_id", "in", ids).whereRef("lk.company_id", "<>", "j.company_id")
      .select([sql<number>`count(*)`.as("views"), sql<number>`count(distinct lk.company_id)`.as("viewers"), sql<number>`count(*) filter (where lk.day > current_date - 7)`.as("week")]).executeTakeFirstOrThrow(),
    db().selectFrom("counter_offers").select((eb) => eb.fn.countAll<number>().as("n")).where("job_id", "in", ids).where("state", "=", "proposed").executeTakeFirstOrThrow(), // open offers only (design/38 #17)
  ]) : [{ n: 0 }, { n: 0 }, { views: 0, viewers: 0, week: 0 }, { n: 0 }];
  const n = (...s: string[]) => rows.filter((r) => s.includes(r.state)).length;
  return { posted: rows.filter((r) => !["withdrawn", "expired", "handed_back"].includes(r.state)).length, /* an ended job is not posted work, as the card counts it (QA 2026-12-12 #47) */ ever: rows.length, open: n("open"), inHand: n("accepted"), delivered: n("delivered"), closed: n("confirmed", "paid"), saved: Number(saved.n), questions: Number(asked.n),
    views: Number(looks.views), viewers: Number(looks.viewers), viewsWeek: Number(looks.week), offers: Number(offers.n) };
}
export type Insights = Awaited<ReturnType<typeof insightsOfJobs>> & { /** plan bricks opened on the map by other companies (0117) */ mapOpens?: number };

/** The overview's two figures (client call 2026-11-13): the average Trust Score of the companies in the project that show one to this viewer, and, for the owner,
 *  how many companies asked or offered on its jobs and are waiting on a yes. Both from stored rows. */
export async function overviewOf(projectId: string, ownerCompanyId: string, jobIds: string[], actor: Actor, isOwner: boolean) {
  const [members, holders, asking] = await Promise.all([
    db().selectFrom("project_members").select("company_id").where("project_id", "=", projectId).where("state", "=", "joined").execute(),
    jobIds.length ? db().selectFrom("jobs").select("holder_company_id").where("id", "in", jobIds).where("holder_company_id", "is not", null).execute() : [],
    isOwner && jobIds.length ? db().selectFrom("counter_offers").select(["job_id", "by_company_id"]).where("job_id", "in", jobIds).where("state", "=", "proposed").execute() : [],
  ]);
  const ids = [...new Set([...members.map((m) => m.company_id), ...holders.map((h) => h.holder_company_id!)])].filter((c) => c !== ownerCompanyId);
  const cos = ids.length ? await db().selectFrom("companies").select(["id", "score"]).where("id", "in", ids).execute() : [];
  const seen = (await redactForViewer(db(), actor, cos)).filter((c) => c.score !== null);
  return { companies: ids.length, score: seen.length ? { value: Math.round(seen.reduce((t, c) => t + c.score, 0) / seen.length), n: seen.length } : null, askers: new Set(asking.map((a) => a.by_company_id)).size, askedJobs: new Set(asking.map((a) => a.job_id)).size };
}
export type Overview = Awaited<ReturnType<typeof overviewOf>>;
