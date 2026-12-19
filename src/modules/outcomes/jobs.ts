// The outcomes library, kept in the background (Checklist Part 5 items 60, 72; design/55):
// - outcomes.collect: every finished brick becomes one outcome row, once: a confirmed or paid job, a piece Pantara AI made, the owner's
//   own job marked done. It keeps cost, time taken, who did it, which checks passed, and the measure before and after (the website check
//   for website work; the plan's success measure where it has a number). Idempotent: keyed on the brick, run twice it writes nothing new.
// - outcomes.measure: after the work, the checks and numbers are taken again. A website job with no check since it finished gets a fresh
//   check of the same site, free, once; a plan's measure is read from what the owner recorded since. When the after is in, the business
//   learns it: one line in its business memory ("Website work took your website check from 52 to 78").
// - outcomes.rollup: the library rebuilt from every outcome that may count (no direct offer, room job, demo or operator decision), anonymised.
import { sql } from "kysely";
import { registerJob, enqueue } from "@/core/jobs";
import { db, tx } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { log } from "@/core/log";
import { daysBetween, measureTarget, resultWords, rollup, type Doer, type LibraryInput } from "./library";

/** Fields whose work shows on the website check (as the receipt reads it). */
export const SITE_FIELDS = new Set(["FE", "DS", "GR"]);
/** Pantara AI's pieces that are a website. */
const SITE_KINDS = new Set(["website", "web prototype", "website preview"]);
const CAPITAL = "CP";
/** How long after the work a result is still looked for. */
export const MEASURE_DAYS = 90;
/** How long after the work a website job waits for a check of its own before one is run for it. */
export const RECHECK_AFTER_MS = 86_400_000;

type Row = { seq: number; title?: string; fieldId?: string; typeCode?: string | null; criteria?: string[]; postedJobId?: string | null; by?: string; doneAt?: string | null; ai?: { kind?: string } | null };
const rowsOf = (v: unknown) => (Array.isArray(v) ? v : []) as Row[];
const num = (v: unknown) => (v === null || v === undefined ? null : Number(v));
const date = (v: unknown) => (v ? new Date(v as string) : null);
const scoreOf = (findings: unknown) => { const s = (findings as { score?: unknown } | null)?.score; return typeof s === "number" ? s : null; };

type Measure = { kind: "website" | "plan"; unit: string | null; before: number | null; beforeAt: Date | null; after: number | null; afterAt: Date | null; href: string | null };

/** The website check before the work started and the first one after it finished, for the company's site. */
export async function websiteMeasure(companyId: string, started: Date | null, finished: Date): Promise<Measure | null> {
  const scans = await db().selectFrom("visibility_scans").select(["findings", "done_at", "site"]).where("company_id", "=", companyId).where("state", "=", "done").where("site", "is not", null).orderBy("done_at").execute();
  const from = started ?? finished;
  const before = [...scans].reverse().find((s) => s.done_at && new Date(s.done_at as unknown as string) <= from && scoreOf(s.findings) !== null);
  const after = scans.find((s) => s.done_at && new Date(s.done_at as unknown as string) > finished && scoreOf(s.findings) !== null && (!before || s.site === before.site));
  if (!before && !after) return null;
  const site = after?.site ?? before?.site ?? null;
  return { kind: "website", unit: "out of 100", before: before ? scoreOf(before.findings) : null, beforeAt: before ? date(before.done_at) : null, after: after ? scoreOf(after.findings) : null, afterAt: after ? date(after.done_at) : null, href: site ? `/seo/site?site=${encodeURIComponent(site)}` : null };
}

/** The plan's success measure as the owner recorded it before the work and after it, when the measure has a number. */
export async function planMeasure(planId: string, started: Date | null, finished: Date): Promise<Measure | null> {
  const plan = await db().selectFrom("studio_plans as s").leftJoin("projects as p", "p.id", "s.project_id").select(["s.success_measure", "s.project_id", "p.code"]).where("s.id", "=", planId).executeTakeFirst();
  if (!plan || measureTarget(plan.success_measure) === null) return null;
  const said = await db().selectFrom("events").select(["at", "data"]).where("name", "=", "plan_result.set").where(sql<boolean>`data->>'planId' = ${planId}`).orderBy("at").execute();
  const from = started ?? finished;
  const at = (e: (typeof said)[number]) => new Date(e.at as unknown as string);
  const val = (e: (typeof said)[number] | undefined) => (e ? num((e.data as { count?: unknown }).count) : null);
  const unitOf = (e: (typeof said)[number] | undefined) => (e ? String((e.data as { unit?: unknown }).unit ?? "") || null : null);
  const before = [...said].reverse().find((e) => at(e) <= from);
  const after = [...said].reverse().find((e) => at(e) > finished);
  if (!before && !after) return { kind: "plan", unit: null, before: null, beforeAt: null, after: null, afterAt: null, href: plan.code ? `/projects/${plan.code}/plans/${planId}` : null };
  return { kind: "plan", unit: unitOf(after) ?? unitOf(before), before: val(before), beforeAt: before ? at(before) : null, after: val(after), afterAt: after ? at(after) : null, href: plan.code ? `/projects/${plan.code}/plans/${planId}` : null };
}

/** The business's own accounts for the library, only while its owner says yes: monthly sales and the profit on each item, as estimated
 *  on the project's Money & profit form (marked as estimates) until real accounts are connected. */
async function accountsOf(companyId: string, projectId: string | null): Promise<Record<string, unknown> | null> {
  const yes = await db().selectFrom("outcome_consents").select("accounts").where("company_id", "=", companyId).executeTakeFirst();
  if (!yes?.accounts || !projectId) return null;
  const e = await db().selectFrom("project_estimates").select(["sales_per_month", "price_minor", "unit_cost_minor", "currency"]).where("project_id", "=", projectId).where("company_id", "=", companyId).executeTakeFirst();
  if (!e || e.sales_per_month === null) return null;
  const profit = e.price_minor !== null && e.unit_cost_minor !== null ? (BigInt(e.price_minor) - BigInt(e.unit_cost_minor)).toString() : null;
  return { salesPerMonth: Number(e.sales_per_month), profitPerItemMinor: profit, currency: e.currency, estimate: true };
}

type NewOutcome = {
  source: string; companyId: string; jobId?: string | null; planId?: string | null; seq?: number | null; fieldId: string; typeCode: string; doer: Doer;
  doerCompanyId?: string | null; costMinor?: bigint | null; currency?: string | null; credits?: number | null; days: number | null; onTime?: boolean | null;
  checksTotal: number; checksPassed: number; inLibrary: boolean; measure: Measure | null; startedAt: Date | null; finishedAt: Date; projectId: string | null;
};

async function keep(o: NewOutcome) {
  const accounts = await accountsOf(o.companyId, o.projectId);
  const m = o.measure;
  await db().insertInto("outcomes").values({
    id: uuidv7(), source: o.source, company_id: o.companyId, job_id: o.jobId ?? null, plan_id: o.planId ?? null, seq: o.seq ?? null, field_id: o.fieldId, type_code: o.typeCode, doer: o.doer,
    doer_company_id: o.doerCompanyId ?? null, cost_minor: o.costMinor?.toString() ?? null, currency: o.currency ?? null, credits: o.credits ?? null, days: o.days === null ? null : String(o.days), on_time: o.onTime ?? null,
    checks_total: o.checksTotal, checks_passed: Math.min(o.checksPassed, o.checksTotal), in_library: o.inLibrary,
    measure_kind: m?.kind ?? null, measure_unit: m?.unit ?? null, before_value: m?.before?.toString() ?? null, before_at: m?.beforeAt ?? null, after_value: m?.after?.toString() ?? null, after_at: m?.afterAt ?? null, measure_href: m?.href ?? null,
    started_at: o.startedAt, accounts: accounts ? JSON.stringify(accounts) : null, finished_at: o.finishedAt,
  }).onConflict((oc) => oc.column("source").doNothing()).execute();
}

/** The plan (and row) a posted job came from, if any. */
async function planOfJob(jobId: string): Promise<{ id: string; projectId: string | null; seq: number | null } | null> {
  const p = await db().selectFrom("studio_plans").select(["id", "project_id", "rows"]).where(sql<boolean>`rows @> ${JSON.stringify([{ postedJobId: jobId }])}::jsonb`).executeTakeFirst();
  if (!p) return null;
  return { id: p.id, projectId: p.project_id, seq: rowsOf(p.rows).find((r) => r.postedJobId === jobId)?.seq ?? null };
}

/** Which of a finished job's checks passed: ticked by both sides or by the buyer; a job confirmed before checks were ticked one by one
 *  passed them all, since the buyer confirmed it as done. */
export function checksPassed(criteria: number, ticks: { criterion: number; byCompanyId: string }[], buyerId: string): number {
  if (!ticks.length) return criteria;
  let n = 0;
  for (let i = 0; i < criteria; i++) {
    const by = new Set(ticks.filter((t) => t.criterion === i).map((t) => t.byCompanyId));
    if (by.size >= 2 || by.has(buyerId)) n++;
  }
  return n;
}

/** Every finished brick not yet kept, kept. Returns how many were written. */
export async function collectOutcomes(limit = 500): Promise<number> {
  let n = 0;
  // 1. jobs both sides confirmed (confirmed, or paid when held money was released)
  const jobs = await db().selectFrom("jobs as j").select(["j.id", "j.company_id", "j.holder_company_id", "j.field_id", "j.job_type_code", "j.price", "j.currency", "j.accepted_at", "j.posted_at", "j.confirmed_at", "j.paid_at", "j.delivered_at", "j.deadline", "j.criteria", "j.direct", "j.visibility", "j.demo", "j.decided_by_operator", "j.project_id",
    sql<boolean>`exists (select 1 from companies dc where dc.demo and (dc.id = j.company_id or dc.id = j.holder_company_id))`.as("demo_party")])
    .where("j.state", "in", ["confirmed", "paid"]).where(sql<boolean>`not exists (select 1 from outcomes o where o.source = 'job:' || j.id::text)`).orderBy("j.confirmed_at").limit(limit).execute();
  for (const j of jobs) {
    const finished = date(j.confirmed_at) ?? date(j.paid_at) ?? new Date();
    const started = date(j.accepted_at) ?? date(j.posted_at);
    const criteria = Array.isArray(j.criteria) ? j.criteria.length : 0;
    const ticks = (await db().selectFrom("criterion_ticks").select(["criterion", "by_company_id"]).where("job_id", "=", j.id).execute()).map((t) => ({ criterion: t.criterion, byCompanyId: t.by_company_id }));
    const plan = await planOfJob(j.id);
    const measure = SITE_FIELDS.has(j.field_id) ? await websiteMeasure(j.company_id, started, finished) ?? { kind: "website" as const, unit: "out of 100", before: null, beforeAt: null, after: null, afterAt: null, href: null }
      : plan ? await planMeasure(plan.id, started, finished) : null;
    const done = date(j.delivered_at) ?? finished;
    await keep({ source: `job:${j.id}`, companyId: j.company_id, jobId: j.id, planId: plan?.id ?? null, seq: plan?.seq ?? null, fieldId: j.field_id, typeCode: j.job_type_code ?? "", doer: "people",
      doerCompanyId: j.holder_company_id, costMinor: BigInt(j.price), currency: j.currency, days: daysBetween(started, finished), onTime: j.deadline ? done <= new Date(j.deadline as unknown as string) : null,
      checksTotal: criteria, checksPassed: checksPassed(criteria, ticks, j.company_id),
      inLibrary: !j.demo && !j.demo_party && !j.direct && j.visibility !== "society" && !j.decided_by_operator && j.field_id !== CAPITAL,
      measure, startedAt: started, finishedAt: finished, projectId: j.project_id ?? plan?.projectId ?? null });
    n++;
  }
  // 2. pieces Pantara AI made
  const works = await db().selectFrom("studio_ai_works as w").innerJoin("studio_plans as p", "p.id", "w.plan_id").select(["w.id", "w.company_id", "w.plan_id", "w.seq", "w.kind", "w.credits", "w.created_at", "w.finished_at", "w.demo", "p.rows", "p.project_id"])
    .where("w.state", "=", "done").where("w.root_id", "is", null).where(sql<boolean>`not exists (select 1 from outcomes o where o.source = 'ai:' || w.id::text)`).orderBy("w.finished_at").limit(limit).execute();
  for (const w of works) {
    const row = rowsOf(w.rows).find((r) => r.seq === w.seq);
    const fieldId = row?.fieldId ?? "GN";
    if (!(await fieldExists(fieldId))) continue;
    const finished = date(w.finished_at) ?? date(w.created_at)!;
    const started = date(w.created_at);
    const measure = SITE_KINDS.has(w.kind) ? await websiteMeasure(w.company_id, started, finished) : await planMeasure(w.plan_id, started, finished);
    const criteria = row?.criteria?.length ?? 0;
    await keep({ source: `ai:${w.id}`, companyId: w.company_id, planId: w.plan_id, seq: w.seq, fieldId, typeCode: row?.typeCode ?? "", doer: "ai", credits: w.credits, days: daysBetween(started, finished),
      checksTotal: criteria, checksPassed: criteria, inLibrary: !w.demo, measure, startedAt: started, finishedAt: finished, projectId: w.project_id });
    n++;
  }
  // 3. the owner's own jobs (In-House), marked done on the plan
  const own = await sql<{ plan_id: string; company_id: string; project_id: string | null; demo: boolean; row: Row }>`
    select p.id as plan_id, p.company_id, p.project_id, c.demo, x.value as row
    from studio_plans p join companies c on c.id = p.company_id, jsonb_array_elements(p.rows) x
    where x.value->>'by' = 'you' and coalesce(x.value->>'doneAt', '') <> ''
      and not exists (select 1 from outcomes o where o.source = 'own:' || p.id::text || ':' || (x.value->>'seq'))
    limit ${limit}`.execute(db());
  for (const o of own.rows) {
    const fieldId = o.row.fieldId ?? "GN";
    if (!(await fieldExists(fieldId))) continue;
    const finished = new Date(o.row.doneAt!);
    const measure = await planMeasure(o.plan_id, null, finished);
    const criteria = o.row.criteria?.length ?? 0;
    await keep({ source: `own:${o.plan_id}:${o.row.seq}`, companyId: o.company_id, planId: o.plan_id, seq: o.row.seq, fieldId, typeCode: o.row.typeCode ?? "", doer: "in_house", days: null,
      checksTotal: criteria, checksPassed: criteria, inLibrary: !o.demo, measure, startedAt: null, finishedAt: finished, projectId: o.project_id });
    n++;
  }
  return n;
}
const known = new Set<string>();
async function fieldExists(id: string) {
  if (known.has(id)) return true;
  const f = await db().selectFrom("fields").select("id").where("id", "=", id).executeTakeFirst();
  if (f) known.add(id);
  return !!f;
}

/** After the work: the measure taken again. Returns how many outcomes got their after. */
export async function measureOutcomes(now = new Date()): Promise<number> {
  const open = await db().selectFrom("outcomes").select(["id", "company_id", "job_id", "plan_id", "measure_kind", "before_value", "started_at", "finished_at", "recheck_scan_id"])
    .where("measure_kind", "is not", null).where("after_value", "is", null).where("finished_at", ">", new Date(now.getTime() - MEASURE_DAYS * 86_400_000)).orderBy("finished_at").limit(300).execute();
  let n = 0;
  for (const o of open) {
    const finished = new Date(o.finished_at as unknown as string), started = date(o.started_at);
    const m = o.measure_kind === "website" ? await websiteMeasure(o.company_id, started, finished) : o.plan_id ? await planMeasure(o.plan_id, started, finished) : null;
    if (m && m.after !== null) {
      await tx(async (t) => {
        await t.updateTable("outcomes").set({ after_value: String(m.after), after_at: m.afterAt, measure_unit: m.unit, measure_href: m.href, ...(o.before_value === null && m.before !== null ? { before_value: String(m.before), before_at: m.beforeAt } : {}), updated_at: new Date() })
          .where("id", "=", o.id).where("after_value", "is", null).execute();
      });
      n++;
      continue;
    }
    // a website job with no check since it finished: the site is checked again for it, free, once, a day after the work
    if (o.measure_kind === "website" && !o.recheck_scan_id && now.getTime() - finished.getTime() >= RECHECK_AFTER_MS) await recheckSite(o.id, o.company_id);
  }
  await learn();
  return n;
}

/** A fresh website check of the site last checked for the company, as the weekly watch runs one: free, by a person still on the company. */
async function recheckSite(outcomeId: string, companyId: string) {
  await tx(async (t) => {
    const held = await t.selectFrom("outcomes").select("recheck_scan_id").where("id", "=", outcomeId).forUpdate().executeTakeFirst();
    if (!held || held.recheck_scan_id) return;
    const last = await t.selectFrom("visibility_scans as s").innerJoin("memberships as m", (j) => j.onRef("m.company_id", "=", "s.company_id").on("m.removed_at", "is", null))
      .select(["s.site", "s.markets", "m.person_id", sql<boolean>`m.person_id = s.requested_by`.as("same")]).where("s.company_id", "=", companyId).where("s.site", "is not", null)
      .orderBy("s.created_at", "desc").orderBy(sql`m.person_id = s.requested_by`, "desc").limit(1).executeTakeFirst();
    const site = last?.site ?? (await t.selectFrom("companies").select("website").where("id", "=", companyId).executeTakeFirst())?.website ?? null;
    const person = last?.person_id ?? (await t.selectFrom("memberships").select("person_id").where("company_id", "=", companyId).where("removed_at", "is", null).orderBy(sql`role = 'owner'`, "desc").limit(1).executeTakeFirst())?.person_id;
    if (!site || !person || !/^https?:\/\//i.test(site)) return;
    const busy = await t.selectFrom("visibility_scans").select("id").where("company_id", "=", companyId).where("site", "=", site).where("state", "in", ["queued", "running"]).executeTakeFirst();
    const id = busy?.id ?? uuidv7();
    if (!busy) {
      await t.insertInto("visibility_scans").values({ id, company_id: companyId, requested_by: person, markets: JSON.stringify(last?.markets ?? []), site, credits: 0, weekly: true }).execute();
      await enqueue("seo.scan", { scanId: id }, { tx: t });
    }
    await t.updateTable("outcomes").set({ recheck_scan_id: id, updated_at: new Date() }).where("id", "=", outcomeId).execute();
  });
}

/** It learns what works for this business: each result measured before and after becomes one line in the business memory, once. */
async function learn() {
  const ready = await db().selectFrom("outcomes as o").leftJoin("jobs as j", "j.id", "o.job_id").leftJoin("fields as f", "f.id", "o.field_id")
    .select(["o.id", "o.company_id", "o.measure_kind", "o.measure_unit", "o.before_value", "o.after_value", "o.doer", "j.code", "f.name as field"])
    .where("o.learned_at", "is", null).where("o.before_value", "is not", null).where("o.after_value", "is not", null).limit(200).execute();
  for (const o of ready) {
    await tx(async (t) => {
      const owner = await t.selectFrom("memberships").select("person_id").where("company_id", "=", o.company_id).where("removed_at", "is", null).orderBy(sql`role = 'owner'`, "desc").orderBy("created_at").limit(1).executeTakeFirst();
      const done = await t.updateTable("outcomes").set({ learned_at: new Date() }).where("id", "=", o.id).where("learned_at", "is", null).executeTakeFirst();
      if (!Number(done.numUpdatedRows) || !owner) return;
      const before = Number(o.before_value), after = Number(o.after_value);
      const what = `${o.field ?? "This"} work${o.code ? ` (${o.code})` : ""}${o.doer === "ai" ? " by Pantara AI" : o.doer === "in_house" ? " done in-house" : ""}`;
      const said = resultWords(o.measure_kind as "website" | "plan", o.measure_unit, before, after) ?? "";
      const body = `${what} ${after > before ? "moved the result up" : after < before ? "was followed by a lower result" : "left the result where it was"}. ${said}`.slice(0, 300);
      await t.insertInto("business_notes").values({ id: uuidv7(), company_id: o.company_id, kind: "fact", body, said: null, source: "plan", person_id: owner.person_id }).onConflict((oc) => oc.doNothing()).execute();
    });
  }
}

/** The library rebuilt from every outcome that may count, in one transaction: readers see the old library or the new one, never half. */
export async function rollupLibrary(): Promise<number> {
  const rows = await db().selectFrom("outcomes").select(["company_id", "field_id", "type_code", "doer", "doer_company_id", "cost_minor", "currency", "credits", "days", "on_time", "checks_total", "checks_passed", "before_value", "after_value", "measure_unit", "accounts"])
    .where("in_library", "=", true).execute();
  const input: LibraryInput[] = rows.map((r) => ({
    fieldId: r.field_id, typeCode: r.type_code, doer: r.doer as Doer, doerCompanyId: r.doer_company_id, costMinor: r.cost_minor !== null ? BigInt(r.cost_minor) : null, currency: r.currency,
    credits: r.credits, days: num(r.days), onTime: r.on_time, checksTotal: r.checks_total, checksPassed: r.checks_passed, before: num(r.before_value), after: num(r.after_value), unit: r.measure_unit,
    salesPerMonth: num((r.accounts as { salesPerMonth?: unknown } | null)?.salesPerMonth ?? null), salesOf: r.company_id,
  }));
  const stats = rollup(input);
  await tx(async (t) => {
    await sql`select pg_advisory_xact_lock(hashtext('outcomes.rollup'))`.execute(t);
    await t.deleteFrom("outcome_stats").execute();
    for (let i = 0; i < stats.length; i += 200) {
      await t.insertInto("outcome_stats").values(stats.slice(i, i + 200).map((s) => ({
        field_id: s.fieldId, type_code: s.typeCode, doer: s.doer, currency: s.currency, n: s.n, cost_p25: s.costP25?.toString() ?? null, cost_p50: s.costP50?.toString() ?? null, cost_p75: s.costP75?.toString() ?? null,
        days_p50: s.daysP50 === null ? null : String(s.daysP50), checks_pct: s.checksPct, results_n: s.resultsN, results_up: s.resultsUp, result_delta_p50: s.resultDeltaP50 === null ? null : String(s.resultDeltaP50), result_unit: s.resultUnit,
        best: JSON.stringify(s.best), accounts_n: s.accountsN, sales_p50: s.salesP50 === null ? null : String(s.salesP50),
      }))).execute();
    }
  });
  return stats.length;
}

registerJob("outcomes.collect", async () => {
  const kept = await collectOutcomes();
  const measured = await measureOutcomes();
  if (kept || measured) { log.info({ kept, measured }, "outcomes collected"); await rollupLibrary(); }
});
registerJob("outcomes.rollup", async () => { await collectOutcomes(); await measureOutcomes(); await rollupLibrary(); });
