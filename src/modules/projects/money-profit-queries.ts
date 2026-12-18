// The read behind Money & profit (Checklist 42, 66): the project's estimates, its plans' start-up figures, what each plan brought in, the
// money paid out on its jobs and its capital raises, handed to the one pure model (money-profit.ts). The project's own company only, in
// the WHERE of every read; anyone else reads null.
import { sql } from "kysely";
import { db } from "@/core/db/client";
import type { Actor } from "@/core/session";
import type { CostReading } from "@/core/agent/turns";
import { economicsOf } from "@/modules/studio/startup";
import { projectPlans, postedOf } from "./pot-queries";
import { workspaceOf } from "./workspace-queries";
import { planFigures } from "./plan-figures";
import { moneyProfit, type MoneyProfit, type EstimatesRow } from "./money-profit";

const CAPITAL = "CP";

/** `given`: the project's one total and weeks to open when the page has them already (planFigures), so they are not read twice. */
export async function moneyProfitOf(viewer: Actor | null, projectId: string, given?: { work: CostReading[]; weeks: number | null }, now = new Date()): Promise<(MoneyProfit & { projectId: string; code: string; plansList: { id: string; title: string }[] }) | null> {
  const co = viewer?.companyId;
  if (!co) return null;
  const p = await db().selectFrom("projects").select(["id", "code", "created_at"]).where("id", "=", projectId).where("company_id", "=", co).executeTakeFirst();
  if (!p) return null;
  const [row, plans, results, linked] = await Promise.all([
    db().selectFrom("project_estimates").selectAll().where("project_id", "=", p.id).where("company_id", "=", co).executeTakeFirst(),
    projectPlans(db(), p.id, co),
    db().selectFrom("plan_results").select(["plan_id", "count", "unit"]).where("project_id", "=", p.id).where("company_id", "=", co).execute(),
    db().selectFrom("jobs").select("id").where("company_id", "=", co).where((eb) => eb.or([eb("project_id", "=", p.id), eb.exists(eb.selectFrom("project_jobs as pj").select("pj.job_id").whereRef("pj.job_id", "=", "jobs.id").where("pj.project_id", "=", p.id))])).execute(),
  ]);
  const planOf = new Map<string, string>();
  for (const pl of plans) for (const id of postedOf(pl.rows)) planOf.set(id, pl.id);
  const ids = [...new Set([...linked.map((j) => j.id), ...planOf.keys()])];
  const [jobs, paid] = ids.length ? await Promise.all([
    db().selectFrom("jobs").select(["id", "code", "title", "price", "currency", "state", "field_id"]).where("id", "in", ids).where("company_id", "=", co).execute(),
    // money paid out: a released hold, with what was paid in on top of it and released too
    db().selectFrom("holds as h").innerJoin("jobs as j", "j.id", "h.job_id").select(["h.job_id", "h.state", "h.amount", "h.payee_minor", "h.fee_minor", "h.currency", "h.released_at", "h.updated_at"])
      .select(sql<string>`(select coalesce(sum(x.amount), 0) from hold_extras x where x.hold_id = h.id and x.state = 'released')`.as("extra"))
      .where("h.job_id", "in", ids).where("j.company_id", "=", co).where("h.state", "in", ["released", "split"]).execute(), // a split spent what did not come back (QA 18 Dec E-MON2)
  ]) : [[], []];

  const form: EstimatesRow | null = row ? { currency: row.currency, item: row.item, priceMinor: big(row.price_minor), unitCostMinor: big(row.unit_cost_minor), fixedMonthlyMinor: big(row.fixed_monthly_minor), salesPerMonth: row.sales_per_month === null ? null : Number(row.sales_per_month), cashMinor: big(row.cash_minor), feeBp: row.fee_bp } : null;
  // the plan whose start-up figures the project reads: the first that has any, as plan-figures picks it
  const econ = plans.map((x) => economicsOf(x.economics)).find((e) => e && Object.keys(e.figures).length) ?? null;
  const fig = given ?? await (async () => { const f = planFigures(await workspaceOf(p.id, viewer!), jobs.map((j) => ({ id: j.id, price: j.price, currency: j.currency, state: j.state }))); return { work: f.money, weeks: f.weeks }; })();
  const byPlan = new Map(results.map((r) => [r.plan_id, { count: Number(r.count), unit: r.unit }]));
  const read = moneyProfit({
    now, startedAt: p.created_at, weeksToOpen: fig.weeks, fallbackCurrency: "GBP", form, econ, work: fig.work,
    raises: jobs.filter((j) => j.field_id === CAPITAL).map((j) => ({ code: j.code, title: j.title, state: j.state, price: BigInt(j.price), currency: j.currency })),
    spent: paid.map((h) => ({ at: h.released_at ?? h.updated_at, amount: h.state === "split" ? BigInt(h.payee_minor ?? 0) + BigInt(h.fee_minor ?? 0) : BigInt(h.amount) + BigInt(h.extra ?? 0), currency: h.currency, planId: planOf.get(h.job_id) ?? null })),
    plans: plans.map((x) => ({ id: x.id, title: x.objective, result: byPlan.get(x.id) ?? null })),
  });
  return { ...read, projectId: p.id, code: p.code, plansList: plans.map((x) => ({ id: x.id, title: x.objective })) };
}
const big = (v: string | number | bigint | null) => (v === null ? null : BigInt(v));
