// The Market's figures beyond its one list query (queries.ts · market()): what is open by field and by money, the five readings on its
// door, how many rows the filters return in all, what is withheld from this viewer, and the held work past its date. Visibility is the
// same SQL rule the list uses (visibleTo), so no figure here counts a job the viewer could not open.
import { sql, type Expression, type ExpressionBuilder, type SqlBool } from "kysely";
import type { DB } from "@/core/db/types";
import { ttlCache } from "@/core/ttl-cache";
import { db } from "@/core/db/client";
import { visibleTo, acceptVerdict, marketWhere, openJob, viewerClass, commonTo, beyondCommon, type Viewer, type MarketParams } from "./queries";
import { trustOf } from "@/core/trust";
import { realSql } from "@/core/settled";
import type { Actor } from "@/core/session";

const WEEK_MS = 7 * 86400_000;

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
  for (const f of mine?.byField ?? []) { const x = byField.get(f.id); if (x) x.n += f.n; else byField.set(f.id, { ...f }); }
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
    closing: common.closing + (mine?.closing ?? 0),
    unlooked: common.unlooked + (mine?.unlooked ?? 0),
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
  const [byField, byCurrency, readings, everywhere] = await Promise.all([
    openOf(where).innerJoin("fields as f", "f.id", "jobs.field_id")
      .select(["jobs.field_id", "f.name", "f.hue_solid", "f.hue_room", "f.hue_deep", "f.position", sql<number>`count(*)`.as("n")])
      .groupBy(["jobs.field_id", "f.name", "f.hue_solid", "f.hue_room", "f.hue_deep", "f.position"]).orderBy("f.position").execute(),
    openOf(where).select(["jobs.currency", sql<string>`sum(jobs.price)::text`.as("total"), sql<number>`count(*)`.as("n")]).groupBy("jobs.currency").execute(),
    openOf(where).select([
      sql<number>`count(*)`.as("open"),
      sql<number>`count(*) filter (where jobs.reposted_from is not null)`.as("recut"),
      sql<number>`count(*) filter (where jobs.deadline > ${now} and jobs.deadline <= ${soon})`.as("closing"),
      // looked at by nobody but the poster, ever
      sql<number>`count(*) filter (where not exists (select 1 from job_looks lk where lk.job_id = jobs.id and lk.company_id <> jobs.company_id))`.as("unlooked"),
      companyId
        ? sql<number>`count(*) filter (where exists (select 1 from company_fields cf where cf.company_id = ${companyId} and cf.field_id = jobs.field_id and cf.kind = 'worked') and jobs.company_id <> ${companyId})`.as("fits")
        : sql<number>`0`.as("fits"),
    ]).executeTakeFirst(),
    // every open job on the market, whoever may read it: the difference is what is withheld from this viewer (a number, never a title)
    shared ? db().selectFrom("jobs").select(sql<number>`count(*)`.as("n")).where(openJob()).executeTakeFirst() : null,
  ]);
  return {
    open: Number(readings?.open ?? 0), recut: Number(readings?.recut ?? 0), closing: Number(readings?.closing ?? 0), unlooked: Number(readings?.unlooked ?? 0), fits: Number(readings?.fits ?? 0),
    everywhere: Number(everywhere?.n ?? 0),
    byField: byField.map((f) => ({ id: f.field_id, name: f.name, n: Number(f.n), position: f.position, hue: { solid: f.hue_solid, room: f.hue_room, deep: f.hue_deep } })),
    committed: byCurrency.map((r) => ({ currency: r.currency, total: BigInt(r.total ?? "0"), n: Number(r.n) })),
  };
}

/** How many rows market() returns in all for these filters: the same conditions, counted, so the heading and the list agree. */
export async function marketCount(params: Omit<MarketParams, "sort" | "cursor" | "limit">, viewer: Viewer): Promise<number> {
  const r = await db().selectFrom("jobs").innerJoin("companies as poster", "poster.id", "jobs.company_id").select(sql<number>`count(*)`.as("n"))
    .where(marketWhere(params, viewer)).where("poster.state", "=", "active").executeTakeFirst();
  return Number(r?.n ?? 0);
}

/** Work this company holds that is past its deadline and not yet delivered, oldest first. */
export async function overdueHeld(companyId: string) {
  const rows = await db().selectFrom("jobs").select(["code", "title", "deadline"])
    .where("holder_company_id", "=", companyId).where("state", "=", "accepted").where("deadline", "<", new Date())
    .orderBy("deadline", "asc").execute();
  const now = Date.now();
  return rows.map((r) => ({ code: r.code, title: r.title, daysOver: Math.max(0, Math.floor((now - new Date(r.deadline!).getTime()) / 86400_000)) }));
}

/** What a card adds to its row for this viewer: which of these jobs the company saved (so the card offers Unsave, not Save twice) and
 *  how many companies other than the poster have opened each. Only ids the list already returned are asked about, so visibility holds. */
export async function cardFacts(jobIds: string[], actor: Actor | null) {
  const companyId = actor?.companyId;
  if (!jobIds.length) return { saved: new Set<string>(), looks: new Map<string, number>(), identityOnly: new Set<string>(), blocked: new Set<string>(), waiting: new Set<string>() };
  const [saved, looks, trust] = await Promise.all([
    companyId ? db().selectFrom("saved_jobs").select("job_id").where("company_id", "=", companyId).where("job_id", "in", jobIds).execute() : [],
    db().selectFrom("job_looks as lk").innerJoin("jobs", "jobs.id", "lk.job_id").select(["lk.job_id", sql<number>`count(distinct lk.company_id)`.as("n")])
      .where("lk.job_id", "in", jobIds).whereRef("lk.company_id", "<>", "jobs.company_id").groupBy("lk.job_id").execute(),
    companyId ? trustOf(db(), actor.personId, companyId) : null,
  ]);
  // the open jobs whose Accept only the member's identity check holds back: the card sends them to the check instead
  const gated = trust && !trust.identityPassed
    ? await db().selectFrom("jobs").innerJoin("fields as f", "f.id", "jobs.field_id").select(["jobs.id", "jobs.company_id", "jobs.field_id", "f.requires_licence_kind"]).where("jobs.id", "in", jobIds).where("jobs.state", "=", "open").execute() : [];
  const verdicts = gated.map((j) => ({ id: j.id, v: acceptVerdict(actor!, j, trust!) }));
  const identityOnly = new Set(verdicts.filter(({ v }) => !v.ok && v.identityOnly).map(({ id }) => id));
  // any other refusal (a licence, a check and something else): the card sends the member to the job's reason instead of an Accept that refuses
  const blocked = new Set(verdicts.filter(({ v }) => !v.ok && !v.identityOnly).map(({ id }) => id));
  // a project step still waiting on unconfirmed work: the card says so and offers no Accept (26 C-12)
  const waiting = new Set((await db().selectFrom("project_dependencies as d").innerJoin("jobs as x", "x.id", "d.depends_on_job_id").select("d.job_id")
    .where("d.job_id", "in", jobIds).where("x.state", "not in", ["confirmed", "paid"]).execute()).map((r) => r.job_id));
  for (const id of waiting) { identityOnly.delete(id); blocked.delete(id); }
  return { saved: new Set(saved.map((s) => s.job_id)), looks: new Map(looks.map((l) => [l.job_id, Number(l.n)])), identityOnly, blocked, waiting };
}

/** The company's saved jobs with what a job card draws (field hue, poster, dates): the same rows as savedOf, newest saved first. */
export async function savedCards(companyId: string, viewer: Viewer) {
  const rows = await db().selectFrom("saved_jobs as s").innerJoin("jobs", "jobs.id", "s.job_id").innerJoin("fields as f", "f.id", "jobs.field_id").innerJoin("companies as poster", "poster.id", "jobs.company_id")
    .select(["jobs.id", "jobs.code", "jobs.title", "jobs.price", "jobs.currency", "jobs.deadline", "jobs.state", "jobs.posted_at", "jobs.field_id", "f.name as field_name", "f.hue_solid", "f.hue_room", "f.hue_deep", "poster.name as poster_name", "poster.handle as poster_handle", "s.at"])
    .where("s.company_id", "=", companyId).where(visibleTo(viewer)).orderBy("s.at", "desc").execute(); // current visibility, as savedOf (P2-5)
  return rows.map((r) => ({ ...r, price: BigInt(r.price) }));
}
