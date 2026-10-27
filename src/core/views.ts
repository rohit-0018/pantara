// A record view: kind of viewer, country, and who opened it with how they chose to show (Plans p2 "BEING SEEN", p4 "Browsing privately").
import { sql } from "kysely";
import { db, tx, type Db, type Tx } from "./db/client";
import type { ViewerKind } from "./visibility";
import type { Actor } from "./session";
import { featuresOf } from "./plan-shape";
import { recordFault } from "./faults";
import { log } from "./log";

export type BrowseMode = "visible" | "partly" | "private";
/** Distinct records one person may open in an hour, private or not (Plans p4 "Viewing large numbers of profiles is limited and flagged"). */
export const VIEW_LIMIT = 120;
export const VIEWS_KEPT_DAYS = 365;

/** How a person shows right now: their choice while their company's plan includes browsing privately, else visible. */
export async function browseModeOf(personId: string, companyId: string | null): Promise<BrowseMode> {
  const p = await db().selectFrom("persons").select("browse_mode").where("id", "=", personId).executeTakeFirst();
  if (!p || p.browse_mode === "visible" || !companyId) return "visible";
  const plan = await db().selectFrom("companies").innerJoin("plans", "plans.code", "companies.plan").select("plans.features").where("companies.id", "=", companyId).executeTakeFirst();
  return plan && featuresOf(plan.features).browse_private ? (p.browse_mode as BrowseMode) : "visible";
}

/** When a person chose to browse privately but the company they act for now has no plan for it, they are shown by name: said on the record
 *  page before they read on, never silently (review W3-close: switching to a Free company quietly turned "Fully private" visible). */
export async function browseNote(personId: string, companyId: string | null): Promise<string | null> {
  const p = await db().selectFrom("persons").select("browse_mode").where("id", "=", personId).executeTakeFirst();
  if (!p || p.browse_mode === "visible") return null;
  if ((await browseModeOf(personId, companyId)) !== "visible") return null;
  const co = companyId ? await db().selectFrom("companies").innerJoin("plans", "plans.code", "companies.plan").select(["companies.name", "plans.name as plan"]).where("companies.id", "=", companyId).executeTakeFirst() : null;
  return `You chose to browse ${p.browse_mode === "partly" ? "partly" : "fully"} privately, but ${co ? `${co.name} is on ${co.plan}, which does not include it` : "you are not acting for a company"}, so this record's owners on Operator or House can see that you opened it, by name. Switch to a company on Operator or House to browse privately.`;
}

/** Fire-and-forget from a page; returns the promise so a test can await it. */
export function noteRecordView(companyId: string, kind: ViewerKind, country: string | null, by: Actor | null = null): Promise<void> {
  if (kind === "self" || kind === "operator") return Promise.resolve();
  return (async () => {
    const mode = by ? await browseModeOf(by.personId, by.companyId) : null;
    await db().insertInto("record_views").values({ company_id: companyId, viewer_kind: kind, country, viewer_person_id: by?.personId ?? null, viewer_company_id: by?.companyId ?? null, viewer_mode: mode }).execute();
  })().catch((e) => log.warn({ err: String(e) }, "record view not counted"));
}

/** Fire-and-forget from the directory's first page and search: each company there came up once today for this searcher (Plans p2 "your views and searches over time"). */
export function noteAppearances(companyIds: string[], by: Actor | null): Promise<void> {
  const ids = companyIds.filter((id) => id !== by?.companyId);
  if (!by || by.operator || !ids.length) return Promise.resolve();
  return db().insertInto("record_appearances").values(ids.map((company_id) => ({ company_id, searcher_person_id: by.personId }))).onConflict((oc) => oc.doNothing()).execute()
    .then(() => undefined).catch((e) => log.warn({ err: String(e) }, "search appearances not counted"));
}

/** True when this person has opened VIEW_LIMIT other records in the last hour; the first refusal in an hour is flagged to operators. */
export async function tooManyViews(personId: string, companyId: string): Promise<boolean> {
  if (!(await overLimit(db(), personId, companyId))) return false;
  await flagViews(personId);
  return true;
}

/** A signed-in view, counted under the person's lock so opens at once cannot all pass the limit; false when refused or not counted (fails closed). */
export async function admitRecordView(companyId: string, kind: ViewerKind, country: string | null, by: Actor): Promise<boolean> {
  if (kind === "self" || kind === "operator") return true;
  try {
    const mode = await browseModeOf(by.personId, by.companyId);
    const ok = await tx(async (t) => {
      await sql`select pg_advisory_xact_lock(hashtext(${`views:${by.personId}`}))`.execute(t);
      if (await overLimit(t, by.personId, companyId)) return false;
      await t.insertInto("record_views").values({ company_id: companyId, viewer_kind: kind, country, viewer_person_id: by.personId, viewer_company_id: by.companyId, viewer_mode: mode }).execute();
      return true;
    });
    if (!ok) await flagViews(by.personId);
    return ok;
  } catch (e) {
    // fails closed, and the page says Pantara has been told: so it is (review W3-close)
    log.warn({ err: String(e) }, "record view not counted; refused");
    await recordFault({ route: "record.views", message: `A record view could not be counted: ${String(e).slice(0, 200)}`, personId: by.personId }).catch(() => {});
    return false;
  }
}

async function overLimit(q: Db | Tx, personId: string, companyId: string): Promise<boolean> {
  const r = await q.selectFrom("record_views").select([sql<number>`count(distinct company_id)`.as("n"), sql<boolean>`coalesce(bool_or(company_id = ${companyId}), false)`.as("seen")])
    .where("viewer_person_id", "=", personId).where("at", ">", new Date(Date.now() - 3600_000)).executeTakeFirstOrThrow();
  return !r.seen && Number(r.n) >= VIEW_LIMIT;
}

async function flagViews(personId: string) {
  const flagged = await db().selectFrom("faults").select("id").where("route", "=", "record.views").where("person_id", "=", personId).where("at", ">", new Date(Date.now() - 3600_000)).executeTakeFirst();
  if (!flagged) await recordFault({ route: "record.views", message: `Opened more than ${VIEW_LIMIT} records in an hour; further records refused for now`, personId });
}

/** nightly: views and search appearances are deleted after a year (Plans p4 "Records of views are deleted after 365 days") */
export async function sweepViews() {
  await sql`delete from record_views where at < now() - make_interval(days => ${VIEWS_KEPT_DAYS})`.execute(db());
  // a fully private view only counts: who opened it is kept only as long as the hourly limit needs it (review W3-close; Plans p4)
  await sql`update record_views set viewer_person_id = null, viewer_company_id = null where viewer_mode = 'private' and viewer_person_id is not null and at < now() - interval '1 hour'`.execute(db());
  await sql`delete from record_appearances where day < current_date - ${VIEWS_KEPT_DAYS}::int`.execute(db());
}
