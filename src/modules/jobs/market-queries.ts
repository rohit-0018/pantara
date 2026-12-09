// The Market's figures beyond its one list query (queries.ts · market()): what is open by field and by money, the five readings on its
// door, how many rows the filters return in all, what is withheld from this viewer, and the held work past its date. Visibility is the
// same SQL rule the list uses (visibleTo), so no figure here counts a job the viewer could not open.
import { sql, type Expression, type ExpressionBuilder, type SqlBool } from "kysely";
import type { DB } from "@/core/db/types";
import { ttlCache } from "@/core/ttl-cache";
import { redactForViewer } from "@/core/visibility";
import { db } from "@/core/db/client";
import { visibleTo, acceptVerdict, marketWhere, openJob, takeable, viewerClass, commonTo, beyondCommon, viewerPlan, hotSql, type Viewer, type MarketParams } from "./queries";
import { investorTier, trustOf, raiseInPlanSql } from "@/core/trust";
import { faceSql } from "@/core/faces";
import { deliverySql, realSql, settledSql } from "@/core/settled";
import type { Actor } from "@/core/session";

const WEEK_MS = 7 * 86400_000;
/** The whole job is paid in and held (Take-Rate §6): the Funded reading and badge. */
const FUNDED_SQL = sql<boolean>`exists (select 1 from holds fh where fh.job_id = jobs.id and fh.state = 'held')`;

/** The door of the Market: open jobs the viewer may read, by field and by currency, and the five readings with their counts.
 *  The class's common part is read once a minute and this viewer's own room and direct jobs are added on top (25 F-6). */
export async function marketDoor(viewer: Viewer) {
  const cls = viewerClass(viewer); const extra = beyondCommon(viewer); const c = viewer?.companyId ?? null;
  const [common, mine, worked, ownCommon, demo] = await Promise.all([
    ttlCache(`door:${cls}`, () => doorOf(commonTo(cls), true)), extra ? doorOf(extra, false, c) : null,
    c ? db().selectFrom("company_fields").select("field_id").where("company_id", "=", c).where("kind", "=", "worked").execute() : [],
    // the common part's open jobs this company posted itself in a field it has worked in: they are not "matched to you"
    c ? openOf(commonTo(cls)).select(sql<number>`count(*)`.as("n")).where("jobs.company_id", "=", c)
      .where((eb) => eb.exists(eb.selectFrom("company_fields as cf").select("cf.field_id").where("cf.company_id", "=", c).whereRef("cf.field_id", "=", "jobs.field_id").where("cf.kind", "=", "worked"))).executeTakeFirst() : null,
    demoShown(viewer),
  ]);
  const byField = new Map(common.byField.map((f) => [f.id, { ...f }]));
  for (const f of mine?.byField ?? []) {
    const x = byField.get(f.id);
    if (!x) { byField.set(f.id, { ...f }); continue; }
    x.n += f.n;
    const money = x.money.map((m) => ({ ...m }));
    for (const m of f.money) { const y = money.find((z) => z.currency === m.currency); if (y) y.total += m.total; else money.push({ ...m }); }
    x.money = money;
  }
  const byCurrency = new Map(common.committed.map((r) => [r.currency, { ...r }]));
  for (const r of mine?.committed ?? []) { const x = byCurrency.get(r.currency); if (x) { x.total += r.total; x.n += r.n; } else byCurrency.set(r.currency, { ...r }); }
  const commonFits = worked.reduce((t, w) => t + (common.byField.find((f) => f.id === w.field_id)?.n ?? 0), 0) - Number(ownCommon?.n ?? 0);
  const openN = common.open + (mine?.open ?? 0);
  return {
    open: openN,
    demo: demo.open,
    withheld: Math.max(0, common.everywhere - openN),
    byField: [...byField.values()].sort((a, z) => a.position - z.position).map(({ position: _p, ...f }) => f),
    committed: [...byCurrency.values()].sort((a, z) => (z.total > a.total ? 1 : z.total < a.total ? -1 : 0)),
    fits: c ? commonFits + (mine?.fits ?? 0) : null,
    recut: common.recut + (mine?.recut ?? 0),
    funded: common.funded + (mine?.funded ?? 0),
    closing: common.closing + (mine?.closing ?? 0),
    unlooked: common.unlooked + (mine?.unlooked ?? 0),
    hot: common.hot + (mine?.hot ?? 0),
  };
}
/** The demonstration rows this viewer is shown and no market figure counts (core/settled countsFor): open on the market (what the Market
 *  and Home's "Open right now" draw) and every posted one (Home's "Every job" bar), so "0 open" over a wall of cards reads true. */
export async function demoShown(viewer: Viewer) {
  const r = await db().selectFrom("jobs").innerJoin("companies as poster", "poster.id", "jobs.company_id").select([
    sql<number>`count(*) filter (where jobs.state = 'open' and (jobs.deadline is null or jobs.deadline > now()) and not jobs.direct and jobs.visibility <> 'society' and poster.state = 'active')`.as("open"),
    sql<number>`count(*)`.as("all")])
    .where(visibleTo(viewer)).where("jobs.state", "<>", "draft").where(sql<boolean>`not ${realSql("jobs")}`).executeTakeFirst();
  return { open: Number(r?.open ?? 0), all: Number(r?.all ?? 0) };
}
const openOf = (where: (eb: ExpressionBuilder<DB, "jobs">) => Expression<SqlBool>) => db().selectFrom("jobs").innerJoin("companies as poster", "poster.id", "jobs.company_id")
  .where(where).where(openJob()); // openJob(): the one definition every open figure reads (26 C-4); past its deadline is not open, swept or not
/** The door's figures over the open jobs `where` admits; `fits` here counts only within those rows, for the viewer's own extras. */
async function doorOf(where: (eb: ExpressionBuilder<DB, "jobs">) => Expression<SqlBool>, shared: boolean, companyId: string | null = null) {
  const now = new Date(); const soon = new Date(now.getTime() + WEEK_MS);
  const [byField, byCurrency, readings, everywhere, fieldMoney] = await Promise.all([
    openOf(where).innerJoin("fields as f", "f.id", "jobs.field_id")
      .select(["jobs.field_id", "f.name", "f.hue_solid", "f.hue_room", "f.hue_deep", "f.position", sql<number>`count(*)`.as("n")])
      .groupBy(["jobs.field_id", "f.name", "f.hue_solid", "f.hue_room", "f.hue_deep", "f.position"]).orderBy("f.position").execute(),
    openOf(where).select(["jobs.currency", sql<string>`sum(jobs.price)::text`.as("total"), sql<number>`count(*)`.as("n")]).groupBy("jobs.currency").execute(),
    openOf(where).select([
      sql<number>`count(*)`.as("open"),
      sql<number>`count(*) filter (where jobs.reposted_from is not null)`.as("recut"),
      sql<number>`count(*) filter (where ${FUNDED_SQL})`.as("funded"),
      sql<number>`count(*) filter (where jobs.deadline > ${now} and jobs.deadline <= ${soon})`.as("closing"),
      // looked at by nobody but the poster, ever
      sql<number>`count(*) filter (where not exists (select 1 from job_looks lk where lk.job_id = jobs.id and lk.company_id <> jobs.company_id))`.as("unlooked"),
      sql<number>`count(*) filter (where ${hotSql})`.as("hot"),
      companyId
        ? sql<number>`count(*) filter (where exists (select 1 from company_fields cf where cf.company_id = ${companyId} and cf.field_id = jobs.field_id and cf.kind = 'worked') and jobs.company_id <> ${companyId})`.as("fits")
        : sql<number>`0`.as("fits"),
    ]).executeTakeFirst(),
    // every open job on the market, whoever may read it: the difference is what is withheld from this viewer (a number, never a title)
    shared ? db().selectFrom("jobs").select(sql<number>`count(*)`.as("n")).where(openJob()).executeTakeFirst() : null,
    // the money reading of the field bar: a sum is only ever within one currency
    openOf(where).select(["jobs.field_id", "jobs.currency", sql<string>`sum(jobs.price)::text`.as("total")]).groupBy(["jobs.field_id", "jobs.currency"]).execute(),
  ]);
  return {
    open: Number(readings?.open ?? 0), recut: Number(readings?.recut ?? 0), funded: Number(readings?.funded ?? 0), closing: Number(readings?.closing ?? 0), unlooked: Number(readings?.unlooked ?? 0), hot: Number(readings?.hot ?? 0), fits: Number(readings?.fits ?? 0),
    everywhere: Number(everywhere?.n ?? 0),
    byField: byField.map((f) => ({ id: f.field_id, name: f.name, n: Number(f.n), position: f.position, hue: { solid: f.hue_solid, room: f.hue_room, deep: f.hue_deep },
      money: fieldMoney.filter((m) => m.field_id === f.field_id).map((m) => ({ currency: m.currency, total: BigInt(m.total ?? "0") })) })),
    committed: byCurrency.map((r) => ({ currency: r.currency, total: BigInt(r.total ?? "0"), n: Number(r.n) })),
  };
}

/** How many rows market() returns in all for these filters: the same conditions, counted, so the heading and the list agree. */
export async function marketCount(params: Omit<MarketParams, "sort" | "cursor" | "limit">, viewer: Viewer): Promise<number> {
  const r = await db().selectFrom("jobs").innerJoin("companies as poster", "poster.id", "jobs.company_id").select(sql<number>`count(*)`.as("n"))
    .where(marketWhere(params, viewer)).where("poster.state", "=", "active").executeTakeFirst();
  return Number(r?.n ?? 0);
}

/** How many rows each field holds under every other filter: the counts beside the Field menu's options. */
export async function marketFieldCounts(params: Omit<MarketParams, "sort" | "cursor" | "limit" | "field" | "fields">, viewer: Viewer): Promise<Map<string, number>> {
  const rows = await db().selectFrom("jobs").innerJoin("companies as poster", "poster.id", "jobs.company_id").select(["jobs.field_id", sql<number>`count(*)::int`.as("n")])
    .where(marketWhere(params, viewer)).where("poster.state", "=", "active").groupBy("jobs.field_id").execute();
  return new Map(rows.map((r) => [r.field_id, Number(r.n)]));
}

/** Work this company holds that is past its deadline and not yet delivered, oldest first. */
export async function overdueHeld(companyId: string) {
  const rows = await db().selectFrom("jobs").select(["code", "title", "deadline"])
    .where("holder_company_id", "=", companyId).where("state", "=", "accepted").where("deadline", "<", new Date())
    .orderBy("deadline", "asc").execute();
  const now = Date.now();
  return rows.map((r) => ({ code: r.code, title: r.title, daysOver: Math.max(0, Math.floor((now - new Date(r.deadline!).getTime()) / 86400_000)) }));
}

/** What a card adds to its row for this viewer: which of these jobs the company saved (so the card offers Unsave, not Save twice), how
 *  many companies other than the poster have opened each, where each sits in a project and what unconfirmed work it waits on. Only ids
 *  the list already returned are asked about, and a job waited on is named only when this viewer may open it, so visibility holds. */
export async function cardFacts(jobIds: string[], actor: Actor | null) {
  const companyId = actor?.companyId;
  if (!jobIds.length) return { funded: new Set<string>(), saved: new Set<string>(), looks: new Map<string, number>(), waits: new Map<string, Waits>(), steps: new Map<string, Step>(), recut: new Map<string, Recut>(), docs: new Map<string, number>() };
  const seesLooks = !!(await viewerPlan(companyId))?.features.look_counts; // Operator and House (Plans p2 "How many people are viewing a brick")
  const [saved, looks, blockers, depth, steps, recut, funded, docs] = await Promise.all([
    companyId ? db().selectFrom("saved_jobs").select("job_id").where("company_id", "=", companyId).where("job_id", "in", jobIds).execute() : [],
    !seesLooks ? [] : db().selectFrom("job_looks as lk").innerJoin("jobs", "jobs.id", "lk.job_id").select(["lk.job_id", sql<number>`count(distinct lk.company_id)`.as("n")])
      .where("lk.job_id", "in", jobIds).whereRef("lk.company_id", "<>", "jobs.company_id").groupBy("lk.job_id").execute(),
    // a project step still waiting on unconfirmed work: the card says on what (26 C-12), by its step number when both sit in one project
    db().selectFrom("project_dependencies as d").innerJoin("jobs as x", "x.id", "d.depends_on_job_id").select(["d.job_id", "x.id", "x.code",
      sql<number | null>`(select (select count(*) from project_jobs o where o.project_id = pj.project_id and o.position <= pj.position)::int
        from project_jobs pj where pj.job_id = x.id and pj.project_id = (select pj2.project_id from project_jobs pj2 where pj2.job_id = d.job_id limit 1) limit 1)`.as("step")])
      .where("d.job_id", "in", jobIds).where("x.state", "not in", ["confirmed", "paid"]).orderBy("x.code").execute(),
    // how deep the wait runs: the longest chain of unconfirmed work behind each step (prototype · Waits "3 deep")
    sql<{ root: string; depth: number }>`with recursive chain(root, job_id, depth) as (
        select d.job_id, d.depends_on_job_id, 1 from project_dependencies d join jobs x on x.id = d.depends_on_job_id
        where d.job_id = any(${jobIds}::uuid[]) and x.state not in ('confirmed', 'paid')
      union all
        select c.root, d.depends_on_job_id, c.depth + 1 from chain c join project_dependencies d on d.job_id = c.job_id join jobs x on x.id = d.depends_on_job_id
        where x.state not in ('confirmed', 'paid') and c.depth < 24)
      select root, max(depth)::int as depth from chain group by root`.execute(db()).then((r) => r.rows),
    db().selectFrom("project_jobs as pj").innerJoin("projects as p", "p.id", "pj.project_id").select(["pj.job_id", "pj.project_id", "p.code",
      sql<number>`(select count(*) from project_jobs o where o.project_id = pj.project_id and o.position <= pj.position)::int`.as("step"),
      sql<number>`(select count(*) from project_jobs o where o.project_id = pj.project_id)::int`.as("of"),
      // whether this viewer's project page admits them, by wallProjects' rule: the owner, a member or invitee, the holder of a step, an operator
      actor?.operator ? sql<boolean>`true`.as("opens") : companyId ? sql<boolean>`(p.company_id = ${companyId} or exists (select 1 from project_members m where m.project_id = pj.project_id and m.company_id = ${companyId} and m.state in ('joined', 'invited'))
        or exists (select 1 from project_jobs o join jobs oj on oj.id = o.job_id where o.project_id = pj.project_id and oj.holder_company_id = ${companyId}))`.as("opens") : sql<boolean>`false`.as("opens")]).where("pj.job_id", "in", jobIds).execute(),
    // a re-cut job and the one it replaced: the price before, said only within one currency
    db().selectFrom("jobs").innerJoin("jobs as was", "was.id", "jobs.reposted_from").select(["jobs.id", "was.price", "was.currency", "jobs.posted_at"])
      .where("jobs.id", "in", jobIds).execute(),
    // Funded: the whole job is paid in and held (Take-Rate §6 "Funded bricks"); a badge workers can filter on, never a rank
    db().selectFrom("holds").select("job_id").where("job_id", "in", jobIds).where("state", "=", "held").execute(),
    // a raise's documents: how many of the three needed it has (0116, Capital Tab "document completeness on the card")
    db().selectFrom("raise_documents").select(["job_id", sql<number>`count(distinct kind)::int`.as("n")]).where("job_id", "in", jobIds).where("kind", "<>", "other").groupBy("job_id").execute(),
  ]);
  const seen = blockers.length ? new Set((await db().selectFrom("jobs").select("id").where("id", "in", [...new Set(blockers.map((b) => b.id))]).where(visibleTo(actor)).execute()).map((r) => r.id)) : new Set<string>();
  const deep = new Map(depth.map((d) => [d.root, Number(d.depth)]));
  const waits = new Map<string, Waits>();
  for (const b of blockers) {
    const w = waits.get(b.job_id) ?? { codes: [], unseen: 0, depth: deep.get(b.job_id) ?? 1 };
    if (seen.has(b.id)) w.codes.push({ code: b.code, step: b.step === null ? null : Number(b.step) }); else w.unseen += 1;
    waits.set(b.job_id, w);
  }
  return {
    funded: new Set(funded.map((h) => h.job_id)),
    docs: new Map(docs.map((d) => [d.job_id, Number(d.n)])),
    saved: new Set(saved.map((s) => s.job_id)), looks: new Map(looks.map((l) => [l.job_id, Number(l.n)])), waits,
    steps: new Map<string, Step>(steps.map((s) => [s.job_id, { projectId: s.project_id, code: s.code, step: Number(s.step), of: Number(s.of), opens: !!s.opens }])),
    recut: new Map(recut.map((r) => [r.id, { from: BigInt(r.price), currency: r.currency, at: r.posted_at }])),
  };
}
type Waits = { codes: { code: string; /** its step number, when it sits in the same project as the waiting job */ step: number | null }[]; unseen: number; depth: number };
type Step = { projectId: string; code: string; step: number; of: number; /** this viewer's project page admits them (the Market's cards only) */ opens?: boolean };
type Recut = { from: bigint; currency: string; at: Date };

/** The projects the jobs on the wall belong to, drawn as one card each (prototype · BlockCard). Every step is counted, but only the steps
 *  this viewer may open are priced or coloured; the rest are "not shown". The card opens the project only for whoever its page admits. */
export async function wallProjects(projectIds: string[], viewer: Viewer) {
  if (!projectIds.length) return [];
  const [projects, steps, members] = await Promise.all([
    db().selectFrom("projects").innerJoin("companies", "companies.id", "projects.company_id")
      .select(["projects.id", "projects.code", "projects.title", "projects.objective", "projects.company_id", "projects.demo", "companies.name as poster_name", "companies.handle as poster_handle", "companies.logo_file_id as poster_logo"]).where("projects.id", "in", projectIds).execute(),
    db().selectFrom("project_jobs as pj").innerJoin("jobs", "jobs.id", "pj.job_id").select(["pj.project_id", "jobs.id", "jobs.state", "jobs.price", "jobs.currency", "jobs.holder_company_id", "jobs.posted_at", "jobs.deadline"])
      .where("pj.project_id", "in", projectIds).orderBy("pj.position").execute(),
    viewer?.companyId ? db().selectFrom("project_members").select("project_id").where("project_id", "in", projectIds).where("company_id", "=", viewer.companyId).where("state", "in", ["joined", "invited"]).execute() : [],
  ]);
  const seen = steps.length ? new Set((await db().selectFrom("jobs").select("id").where("id", "in", steps.map((s) => s.id)).where(visibleTo(viewer)).execute()).map((r) => r.id)) : new Set<string>();
  const order = new Map(projectIds.map((id, i) => [id, i]));
  return projects.sort((a, z) => order.get(a.id)! - order.get(z.id)!).map((p) => {
    const mine = steps.filter((s) => s.project_id === p.id);
    const shown = mine.filter((s) => seen.has(s.id));
    const money = new Map<string, bigint>();
    for (const s of shown) money.set(s.currency, (money.get(s.currency) ?? 0n) + BigInt(s.price));
    const [main] = [...money].sort((a, z) => (z[1] > a[1] ? 1 : z[1] < a[1] ? -1 : 0));
    const opens = !!viewer?.operator || viewer?.companyId === p.company_id || members.some((m) => m.project_id === p.id) || mine.some((s) => !!viewer?.companyId && s.holder_company_id === viewer.companyId);
    // when it began and when its last step is wanted done, from the steps this viewer may see
    const postedAts = shown.map((s) => s.posted_at).filter((d): d is Date => !!d);
    const deadlines = shown.map((s) => s.deadline).filter((d): d is Date => !!d);
    return {
      id: p.id, code: p.code, title: p.title, objective: p.objective, poster: { name: p.poster_name, handle: p.poster_handle, logo: p.poster_logo }, demo: p.demo, opens,
      steps: mine.map((s) => (seen.has(s.id) ? s.state : null)), closed: mine.filter((s) => s.state === "confirmed" || s.state === "paid").length,
      open: shown.filter((s) => s.state === "open").length,
      money: main ? { currency: main[0], total: main[1], more: money.size - 1 } : null,
      posted: postedAts.length ? postedAts.reduce((m, d) => (d < m ? d : m)) : null,
      due: deadlines.length ? deadlines.reduce((m, d) => (d > m ? d : m)) : null,
    };
  });
}

/** Why a job is matched to this company, from its own record only: a field it has worked in, work it delivered there, work with the
 *  same poster before (prototype · lib/match reasons). Nothing is guessed; a reason with no rows behind it is not said. */
export async function matchReasons(jobs: { id: string; field_id: string; company_id: string }[], companyId: string) {
  if (!jobs.length) return new Map<string, string[]>();
  const [worked, done, before] = await Promise.all([
    db().selectFrom("company_fields").select("field_id").where("company_id", "=", companyId).where("kind", "=", "worked").execute(),
    db().selectFrom("jobs as j").select(["j.field_id", sql<number>`count(*)::int`.as("n")]).where("j.holder_company_id", "=", companyId).where(deliverySql("j"))
      .where("j.field_id", "in", [...new Set(jobs.map((x) => x.field_id))]).groupBy("j.field_id").execute(),
    db().selectFrom("jobs as j").select(["j.company_id", sql<number>`count(*)::int`.as("n")]).where("j.holder_company_id", "=", companyId).where(deliverySql("j"))
      .where("j.company_id", "in", [...new Set(jobs.map((x) => x.company_id))]).groupBy("j.company_id").execute(),
  ]);
  const fields = new Set(worked.map((w) => w.field_id));
  return new Map(jobs.map((x) => {
    const d = done.find((r) => r.field_id === x.field_id)?.n ?? 0; const b = before.find((r) => r.company_id === x.company_id)?.n ?? 0;
    return [x.id, [fields.has(x.field_id) && "Your field", d > 0 && `${d} delivered in it`, b > 0 && (b === 1 ? "Worked with them once" : `Worked with them ${b} times`)].filter((r): r is string => !!r)];
  }));
}

/** What the re-cut lens took off: across every re-cut job these filters return, the price before less the price now, per currency. */
export async function recutTaken(params: Omit<MarketParams, "sort" | "cursor" | "limit">, viewer: Viewer) {
  const rows = await db().selectFrom("jobs").innerJoin("companies as poster", "poster.id", "jobs.company_id").innerJoin("jobs as was", "was.id", "jobs.reposted_from")
    .select(["jobs.currency", sql<string>`sum(was.price - jobs.price)::text`.as("off"), sql<number>`count(*)::int`.as("n")])
    .where(marketWhere({ ...params, recut: true }, viewer)).where("poster.state", "=", "active").whereRef("was.currency", "=", "jobs.currency").whereRef("was.price", ">", "jobs.price")
    .groupBy("jobs.currency").execute();
  return rows.map((r) => ({ currency: r.currency, off: BigInt(r.off), n: Number(r.n) })).sort((a, z) => (z.off > a.off ? 1 : -1));
}

/** The tape: the jobs settled most recently that this viewer may open, newest first (prototype · Tape). Demonstration rows are marked. */
export async function settledTape(viewer: Viewer, limit = 24) {
  const rows = await db().selectFrom("jobs").innerJoin("fields as f", "f.id", "jobs.field_id")
    .select(["jobs.code", "jobs.title", "jobs.price", "jobs.currency", "jobs.field_id", "jobs.card_bg", "f.name as field_name", "f.hue_solid", "f.hue_deep", sql<boolean>`not ${realSql("jobs")}`.as("demo")])
    .where(settledSql("jobs")).where(visibleTo(viewer)).where("jobs.direct", "=", false).where("jobs.visibility", "<>", "society")
    .orderBy(sql`coalesce(jobs.paid_at, jobs.confirmed_at)`, "desc").limit(limit).execute();
  return rows.map((r) => ({ ...r, price: BigInt(r.price) }));
}

export type SavedFind = { /** still open, or no longer open */ state?: "open" | "closed"; field?: string; /** saved last (the default), soonest due, posted last */ order?: "due" | "posted" };
/** The company's saved jobs with what a market card draws (field hue, poster and their score as its audience reads it, dates): the same
 *  rows as savedOf, newest saved first. `find`: the Saved page's filters (user 2026-11-28: "just give me normal filters"). */
export async function savedCards(companyId: string, viewer: Viewer, find: SavedFind = {}) {
  const rows = await db().selectFrom("saved_jobs as s").innerJoin("jobs", "jobs.id", "s.job_id").innerJoin("fields as f", "f.id", "jobs.field_id").innerJoin("companies as poster", "poster.id", "jobs.company_id")
    .select(["jobs.id", "jobs.code", "jobs.title", "jobs.price", "jobs.currency", "jobs.deadline", "jobs.state", "jobs.posted_at", "jobs.field_id", "jobs.company_id", "jobs.visibility", "f.name as field_name", "f.hue_solid", "f.hue_room", "f.hue_deep",
      // what the Market's grid card draws (JobPost), so Saved shows a job as the Market does (user 2026-11-28)
      "jobs.card_bg", "jobs.description", "jobs.payment_terms", "jobs.criteria", "jobs.kind", "poster.logo_file_id as poster_logo",
      "poster.name as poster_name", "poster.handle as poster_handle", "poster.score as poster_score", faceSql("poster.id").as("poster_face"), sql<boolean>`(jobs.demo or poster.demo)`.as("demo"), "s.at"])
    .where("s.company_id", "=", companyId).where(visibleTo(viewer)) // current visibility, as savedOf (P2-5)
    .$if(find.state === "open", (w) => w.where("jobs.state", "=", "open")).$if(find.state === "closed", (w) => w.where("jobs.state", "<>", "open"))
    .$if(!!find.field, (w) => w.where("jobs.field_id", "=", find.field!))
    .$if(find.order === "due", (w) => w.orderBy(sql`jobs.deadline asc nulls last`)).$if(find.order === "posted", (w) => w.orderBy("jobs.posted_at", "desc"))
    .orderBy("s.at", "desc").execute();
  const seen = new Map((await redactForViewer(db(), viewer, [...new Map(rows.map((r) => [r.company_id, { id: r.company_id, score: r.poster_score }])).values()])).map((c) => [c.id, c.score]));
  return rows.map((r) => ({ ...r, price: BigInt(r.price), poster_score: seen.get(r.company_id) ?? null }));
}

/** Whether a company may read the Capital tab's raises: a passed investor check that has not lapsed, and an investor plan (Pantara-Capital-Tab.pdf;
 *  core/trust; 0091). */
/** Whether the company reads Capital on Investor Pro: its raise alerts come at once, not weekly (Capital Tab). */
export async function investorPro(companyId: string): Promise<boolean> {
  return (await investorTier(db(), companyId)) === "investor_pro";
}

export async function readsCapital(personId: string, companyId: string): Promise<boolean> {
  const [t, tier] = await Promise.all([trustOf(db(), personId, companyId), investorTier(db(), companyId)]);
  return t.investorPassed && !!tier;
}

/** How many raises are open, for the Capital tab's heading: the one thing it says about them to a company that cannot read them yet.
 *  Real, open-market raises only (openJob), counted by nobody's visibility, since the number names no raise. */
export async function openRaises(): Promise<number> {
  return ttlCache("capital:open", async () => Number((await db().selectFrom("jobs").select(sql<number>`count(*)`.as("n")).where(openJob()).where("jobs.field_id", "=", "CP")
    .where("jobs.visibility", "in", ["public", "members"]).executeTakeFirstOrThrow()).n));
}

export type RaiseRatings = {
  recommend: number; neutral: number; reject: number;
  /** `by`: the rating company's name and handle, for Investor Pro only (Capital Tab "Which investors gave each rating"); null for everyone else */
  comments: { verdict: string; comment: string; at: Date; mine: boolean; by: { name: string; handle: string } | null }[];
  mine: { verdict: string; comment: string } | null; /** the viewer's company opened it, which rating needs */ looked: boolean;
  /** how many times the raise has been viewed (one company, one day, one view; job_looks): Investor Pro only, else null */ views: number | null;
  /** the viewer reads it as Investor Pro */ pro: boolean;
};
/** A raise's ratings as the Capital tab shows them: the counts and every comment. Raisers and Investor members read them without names;
 *  Investor Pro also reads which investor gave each one and how many times the raise was viewed (Capital Tab "Reviews and reports"; 0091).
 *  Read only by a viewer who can see the raise, through visibleTo. */
export async function raiseRatings(jobId: string, viewer: Viewer): Promise<RaiseRatings | null> {
  const seen = await db().selectFrom("jobs").select("jobs.id").where("jobs.id", "=", jobId).where("jobs.field_id", "=", "CP").where(visibleTo(viewer)).executeTakeFirst();
  if (!seen) return null;
  const pro = (await investorTier(db(), viewer?.companyId ?? null)) === "investor_pro";
  const rows = await db().selectFrom("raise_ratings as r").innerJoin("companies as rc", "rc.id", "r.company_id").select(["r.verdict", "r.comment", "r.updated_at", "r.company_id", "rc.name", "rc.handle"])
    .where("r.job_id", "=", jobId).orderBy("r.updated_at", "desc").limit(200).execute();
  const n = (v: string) => rows.filter((r) => r.verdict === v).length;
  const own = rows.find((r) => r.company_id === viewer?.companyId);
  const looked = !!viewer?.companyId && !!(await db().selectFrom("job_looks").select("job_id").where("job_id", "=", jobId).where("company_id", "=", viewer.companyId).executeTakeFirst());
  const views = pro ? Number((await db().selectFrom("job_looks").select((eb) => eb.fn.countAll<number>().as("n")).where("job_id", "=", jobId).executeTakeFirstOrThrow()).n) : null;
  return {
    looked, pro, views, recommend: n("recommend"), neutral: n("neutral"), reject: n("reject"),
    comments: rows.map((r) => ({ verdict: r.verdict, comment: r.comment, at: r.updated_at, mine: r.company_id === viewer?.companyId, by: pro ? { name: r.name, handle: r.handle } : null })),
    mine: own ? { verdict: own.verdict, comment: own.comment } : null,
  };
}

/** Each raise's ratings as its card shows them (Capital Tab "Reviews and reports": "every raise in the Capital tab shows its ratings, so
 *  investors can compare all the raises at a glance"): the three counts, by job. For the rows a viewer's Capital list has already read
 *  (visibleTo), so it shows nothing of a raise the viewer cannot see; never who gave a rating. */
export async function raiseTallies(jobIds: string[]): Promise<Map<string, { recommend: number; neutral: number; reject: number }>> {
  const out = new Map<string, { recommend: number; neutral: number; reject: number }>();
  if (!jobIds.length) return out;
  const rows = await db().selectFrom("raise_ratings").select(["job_id", "verdict", sql<number>`count(*)::int`.as("n")]).where("job_id", "in", [...new Set(jobIds)]).groupBy(["job_id", "verdict"]).execute();
  for (const r of rows) {
    const t = out.get(r.job_id) ?? { recommend: 0, neutral: 0, reject: 0 };
    if (r.verdict === "recommend" || r.verdict === "neutral" || r.verdict === "reject") t[r.verdict] = Number(r.n);
    out.set(r.job_id, t);
  }
  return out;
}

export type CapitalMonth = { opened: number; closed: number; ratings: number; recommend: number; top: { code: string; title: string; recommend: number } | null };
/** The Capital report over the last `days` (Capital Tab: "a monthly report: new raises, raises closed, and how ratings moved"), counted only
 *  over raises this company's investor plan reads (raiseInPlanSql); demo raises left out. */
export async function capitalMonth(companyId: string, days = 30): Promise<CapitalMonth> {
  const since = new Date(Date.now() - days * 86_400_000);
  const base = () => db().selectFrom("jobs").where("jobs.field_id", "=", "CP").where("jobs.demo", "=", false).where(raiseInPlanSql(companyId, sql.ref("jobs.price")));
  const [opened, closed, rated, top] = await Promise.all([
    base().select(sql<number>`count(*)::int`.as("n")).where("jobs.posted_at", ">=", since).executeTakeFirstOrThrow(),
    base().select(sql<number>`count(*)::int`.as("n")).where("jobs.state", "in", ["confirmed", "paid", "withdrawn", "expired"]).where("jobs.updated_at", ">=", since).executeTakeFirstOrThrow(),
    db().selectFrom("raise_ratings as r").innerJoin("jobs", "jobs.id", "r.job_id").select([sql<number>`count(*)::int`.as("n"), sql<number>`count(*) filter (where r.verdict = 'recommend')::int`.as("rec")])
      .where("r.updated_at", ">=", since).where("jobs.demo", "=", false).where(raiseInPlanSql(companyId, sql.ref("jobs.price"))).executeTakeFirstOrThrow(),
    db().selectFrom("raise_ratings as r").innerJoin("jobs", "jobs.id", "r.job_id").select(["jobs.code", "jobs.title", sql<number>`count(*)::int`.as("n")])
      .where("r.verdict", "=", "recommend").where("r.updated_at", ">=", since).where("jobs.state", "=", "open").where("jobs.demo", "=", false).where(raiseInPlanSql(companyId, sql.ref("jobs.price")))
      .groupBy(["jobs.code", "jobs.title"]).orderBy(sql`count(*)`, "desc").limit(1).executeTakeFirst(),
  ]);
  return { opened: Number(opened.n), closed: Number(closed.n), ratings: Number(rated.n), recommend: Number(rated.rec), top: top ? { code: top.code, title: top.title, recommend: Number(top.n) } : null };
}

export type PipelineRow = { jobId: string; code: string; title: string; company: string; price: bigint; currency: string; state: string; stage: string; note: string; remindOn: string | null; updatedAt: Date };
/** The company's own deal pipeline (0118), newest change first: its raises by stage, with notes and reminders. Only its own rows. */
export async function pipelineOf(companyId: string): Promise<PipelineRow[]> {
  const rows = await db().selectFrom("raise_pipeline as r").innerJoin("jobs as j", "j.id", "r.job_id").innerJoin("companies as c", "c.id", "j.company_id")
    .select(["j.id", "j.code", "j.title", "c.name", "j.price", "j.currency", "j.state", "r.stage", "r.note", sql<string | null>`to_char(r.remind_on, 'YYYY-MM-DD')`.as("remind_on"), "r.updated_at"])
    .where("r.company_id", "=", companyId).orderBy("r.updated_at", "desc").limit(500).execute();
  return rows.map((r) => ({ jobId: r.id, code: r.code, title: r.title, company: r.name, price: BigInt(r.price), currency: r.currency, state: r.state, stage: r.stage, note: r.note, remindOn: r.remind_on, updatedAt: r.updated_at }));
}
/** This company's pipeline row on one raise, or null. */
export async function pipelineFor(companyId: string, jobId: string) {
  return (await db().selectFrom("raise_pipeline").select(["stage", "note", sql<string | null>`to_char(remind_on, 'YYYY-MM-DD')`.as("remind_on")]).where("company_id", "=", companyId).where("job_id", "=", jobId).executeTakeFirst()) ?? null;
}

