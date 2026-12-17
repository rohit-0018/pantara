import { industryTagsOf } from "@/core/industry-reads";
import { questionsOf } from "@/core/engine/tailor";
import { db } from "@/core/db/client";
import { sql } from "kysely";
import { creditsAvailable, priceFor } from "@/core/ports/engine";
import { planFor, openJobsOf, openProjectsOf } from "@/core/plans";
import type { PlanRow } from "./schema";
import { ENDED_JOB as ENDED_JOB_SET } from "./analytics";
import { estimate, capitalLock, type Estimate } from "./acts/plan";
import type { Viewer } from "@/modules/jobs/queries";

/** The owner's own jobs still to do, across the company's projects (Checklist 46, the to-do list): a "You" row with no doneAt, never
 *  posted. A plan belongs to a project as the project page reads it (agent projectPlanIds): its project_id, or a project conversation
 *  that cut it. Home lists these beside the job moves, and the project's "Waiting on you" counts the same rows (projects/plan-figures). */
export async function ownerToDos(companyId: string): Promise<{ planId: string; seq: number; title: string; projectCode: string; projectTitle: string }[]> {
  // the open "You" rows picked out in SQL, on plans of projects that still exist, so Home reads no plan's whole rows (QA 15 Dec Q15-7)
  const rows = await db().selectFrom("studio_plans as p")
    .innerJoin("projects as pr", (j) => j.on(sql<boolean>`pr.id = coalesce(p.project_id, (select t.project_id from assistant_threads t where t.company_id = p.company_id and p.id = any(t.plan_ids) and t.project_id is not null limit 1))`))
    .innerJoin(sql<{ value: unknown }>`lateral jsonb_array_elements(case when jsonb_typeof(p.rows) = 'array' then p.rows else '[]'::jsonb end)`.as("x"), (j) => j.onTrue())
    .select(["p.id as planId", sql<number>`(x.value->>'seq')::int`.as("seq"), sql<string>`x.value->>'title'`.as("title"), "pr.code as projectCode", "pr.title as projectTitle"])
    .where("p.company_id", "=", companyId).where("pr.company_id", "=", companyId)
    .where(sql<boolean>`x.value->>'by' = 'you' and coalesce(x.value->>'doneAt', '') = '' and coalesce(x.value->>'postedJobId', '') = ''`)
    .orderBy("p.updated_at", "desc").orderBy(sql`(x.value->>'seq')::int`).execute();
  return rows;
}

/** One plan. A plan not yet posted is priced again on every read, from the settled work there is now: the estimate stored when it was cut
 *  went stale, and a row said "no settled job in Security & Audit" while /prices showed one (26 C-6). Rows keep the prices they carry. */
export async function planById(id: string, companyId: string, viewer?: Viewer) {
  const p = await db().selectFrom("studio_plans").selectAll().where("id", "=", id).where("company_id", "=", companyId).executeTakeFirst();
  if (!p) return null;
  const rows = (p.rows as (Omit<PlanRow, "price"> & { price: string | null })[]).map((r) => ({ ...r, price: r.price ? BigInt(r.price) : null }));
  const worked = new Set((await db().selectFrom("company_fields").select("field_id").where("company_id", "=", companyId).where("kind", "=", "worked").execute()).map((f) => f.field_id));
  // every read fills the same way, with or without a viewer: the plan owner's own view, so a chat answer, the projects list and the page read one total (Checklist 28)
  const fresh = p.state !== "posted" ? await estimate(rows, viewer ?? { personId: p.person_id, companyId: p.company_id, operator: false }, true, false) : null; // an estimated row keeps its stored price; settled work shows as its `suggested` (2026-11-08)
  return { ...p, rows: (fresh?.rows ?? rows).map((r) => ({ ...r, price: r.price ?? null, couldDoItself: worked.has(r.fieldId) })), estimate: fresh?.estimate ?? (p.estimate as Estimate), project: p.project_id ? await db().selectFrom("projects").select("code").where("id", "=", p.project_id).executeTakeFirst() : null };
}

export async function plansOf(companyId: string) {
  return db().selectFrom("studio_plans").select(["id", "objective", "state", "path", "from_label", "refusal_reason", "created_at", "updated_at", "rows"]).where("company_id", "=", companyId).orderBy("updated_at", "desc").limit(50).execute();
}

export async function creditsOf(companyId: string) {
  // the month's grant counts before the first metered call writes it: a new company has its plan's credits, not 0
  const [balance, decompose] = await Promise.all([creditsAvailable(db(), companyId), priceFor(db(), companyId, "decompose")]);
  return { balance, decompose };
}

/** The questions of the template a plan was cut from, and its title; null when it asks none (or is gone, or its field closed). */
export async function templateQuestions(label: string | null) {
  if (!label) return null;
  const t = await db().selectFrom("cut_templates").innerJoin("fields as f", "f.id", "cut_templates.field_id").select(["cut_templates.title", "cut_templates.questions"])
    .where("cut_templates.label", "=", label).where("f.open", "=", true).executeTakeFirst();
  const questions = t ? questionsOf(t.questions) : [];
  return t && questions.length ? { title: t.title, questions } : null;
}

/** The trades this company kept, newest first, with how many rows each holds (item 34). */
export async function ownTrades(companyId: string) {
  const rows = await db().selectFrom("cut_templates").select(["label", "title", "rows"]).where("company_id", "=", companyId).orderBy("created_at", "desc").execute();
  return rows.map((t) => ({ label: t.label, title: t.title, rows: Array.isArray(t.rows) ? t.rows.length : 0 }));
}

/** The trades a sentence can start from on the desk: this company's own first, newest first, then every platform trade in an open field
 *  by title. All of them: the Studio offers the first four as starters and the typeahead finds the rest by title (design/29). */
export async function startingTrades(companyId: string) {
  const rows = await db().selectFrom("cut_templates").innerJoin("fields as f", "f.id", "cut_templates.field_id")
    .select(["cut_templates.label", "cut_templates.title", "cut_templates.field_id", "cut_templates.company_id", "cut_templates.created_at", "cut_templates.rows", "f.name as field_name"]).where("f.open", "=", true)
    .where((eb) => eb.or([eb("cut_templates.source", "=", "platform"), eb("cut_templates.company_id", "=", companyId)])).execute();
  const own = rows.filter((r) => r.company_id === companyId).sort((a, z) => +z.created_at - +a.created_at);
  const platform = rows.filter((r) => r.company_id !== companyId).sort((a, z) => a.title.localeCompare(z.title));
  // a company's own trade is named by the short title it was kept under ("Miami home"): its jobs go with it, so its suggestion can say
  // what it is (Rohit 2026-11-09: "it should be good descriptive")
  return [...own, ...platform].map((r) => ({ label: r.label, title: r.title, field_id: r.field_id, own: r.company_id === companyId,
    jobs: (Array.isArray(r.rows) ? (r.rows as { title?: string }[]) : []).map((x) => String(x.title ?? "").trim()).filter(Boolean), field: r.field_name }));
}

/** What the company does, for the Studio's examples (Checklist 24): its trade and description in its own words, and the fields it works in or wants. */
export async function memberWork(companyId: string): Promise<{ said: string; fields: string[] }> {
  const [co, fields, industry] = await Promise.all([
    db().selectFrom("companies").select(["trade", "description"]).where("id", "=", companyId).executeTakeFirst(),
    db().selectFrom("company_fields").select("field_id").where("company_id", "=", companyId).execute(),
    industryTagsOf(companyId), // its industry from the one list (client checklist, item 74.6)
  ]);
  const ind = industry.names.length ? `Industry: ${industry.names.join("; ")}.` : null;
  return { said: [ind, co?.trade, co?.description].filter(Boolean).join(" ").slice(0, 2000), fields: [...new Set(fields.map((f) => f.field_id))] };
}

/** What the company's plan leaves room for before it posts (legacy MakeDesk gate notes): open jobs against the cap, and whether one
 *  more project fits, read the same way postPlan checks them (core/plans), so the note and the refusal cannot disagree. */
export async function postRoom(companyId: string) {
  const [plan, open, projects] = await Promise.all([
    planFor(db(), companyId), openJobsOf(db(), companyId),
    openProjectsOf(db(), companyId),
  ]);
  return { plan: plan.name, open, maxOpen: plan.caps.open_jobs, projects, maxProjects: plan.caps.projects, maxRows: plan.caps.studio_jobs };
}

/** Why the company may not post capital yet, or null (client call 2026-11-07). */
export const capitalWhyFor = (companyId: string) => capitalLock(db(), companyId);

/** Each posted row's job as it stands now, by job id: price, currency and how it is paid (`hold`), or null once withdrawn, expired or handed back,
 *  or not found among the company's own jobs. A job
 *  repriced after posting (jobs_edit, projects_repriceJobs) keeps its old price on the plan row, which nothing writes back (review of PR #56).
 *  Only the plan's own company's jobs are read. */
// a posted job that no longer buys the work, shared with Analytics
export { ENDED_JOB } from "./analytics";
export type Posted = Map<string, { price: bigint; currency: PlanRow["currency"]; hold: string | null } | null>;
export async function postedJobs(p: { company_id: string; rows: { postedJobId?: string | null }[] }): Promise<Posted> {
  const ids = [...new Set(p.rows.map((r) => r.postedJobId).filter((x): x is string => !!x))];
  if (!ids.length) return new Map();
  const real = ids.filter((id) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)); // a stray id never reaches a uuid column
  const jobs = real.length ? await db().selectFrom("jobs").select(["id", "price", "currency", "state", "payment_terms"]).where("id", "in", real).where("company_id", "=", p.company_id).execute() : [];
  const found = new Map(jobs.map((j) => [j.id, ENDED_JOB_SET.has(j.state) ? null
    : { price: BigInt(j.price), currency: j.currency as PlanRow["currency"], hold: (j.payment_terms as { hold?: string } | null)?.hold ?? null }]));
  return new Map(ids.map((id) => [id, found.get(id) ?? null]));
}
