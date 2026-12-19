// A project's budget pots, as the owner reads them (Checklist 45): each pot's size and what is committed, held, spent and left, the credits
// its plan used from the allowance, and the project's total. The project's own company only, in the WHERE of every read.
import { sql } from "kysely";
import { db, type Tx } from "@/core/db/client";
import type { Actor } from "@/core/session";
import { potFigures, periodOf, type PotFigures, type PotJob } from "./pots";

export type PotView = {
  id: string; name: string; planId: string | null; planTitle: string | null; period: "month" | "once"; carryOver: boolean;
  currency: string; askAbove: bigint; figures: PotFigures; /** credits Pantara AI used for the pot's plans in its period */ credits: number;
  /** made by "Make it a project" from the plan's total (Checklist 31): counts for nothing until the owner keeps it; absent: kept */ suggested?: boolean;
};
export type PotChange = { id: string; at: Date; name: string; says: string; who: string | null; undone: boolean };

/** The plans that belong to a project, as the project page reads them: its project_id, or a project conversation that cut them. */
type Q = ReturnType<typeof db> | Tx;
export async function projectPlans(q: Q, projectId: string, companyId: string) {
  return q.selectFrom("studio_plans as p").select(["p.id", "p.objective", "p.rows", "p.economics"]).where("p.company_id", "=", companyId)
    .where((eb) => eb.or([eb("p.project_id", "=", projectId), eb.exists(eb.selectFrom("assistant_threads as t").select("t.id").whereRef("t.company_id", "=", "p.company_id").where("t.project_id", "=", projectId).where(sql<boolean>`p.id = any(t.plan_ids)`))]))
    .orderBy("p.created_at").execute();
}
export const postedOf = (rows: unknown) => (Array.isArray(rows) ? rows : []).flatMap((r: { postedJobId?: string | null }) => (r?.postedJobId ? [r.postedJobId] : []));

export async function potsOf(projectId: string, actor: Actor | null, now = new Date()) {
  const co = actor?.companyId;
  if (!co) return null;
  const own = await db().selectFrom("projects").select("id").where("id", "=", projectId).where("company_id", "=", co).executeTakeFirst();
  if (!own) return null;
  const read = await potsFor(db(), projectId, co, now);
  return { ...read, changes: await potChanges(projectId) };
}

/** The pots of one project of one company, read through q (a transaction when a listener checks them as a job is posted). */
export async function potsFor(q: Q, projectId: string, co: string, now = new Date()) {
  const [pots, plans, linked, limits] = await Promise.all([
    q.selectFrom("project_pots").selectAll().where("project_id", "=", projectId).where("company_id", "=", co).orderBy("created_at").execute(),
    projectPlans(q, projectId, co),
    q.selectFrom("jobs").select("id").where("company_id", "=", co).where((eb) => eb.or([eb("project_id", "=", projectId), eb.exists(eb.selectFrom("project_jobs as pj").select("pj.job_id").whereRef("pj.job_id", "=", "jobs.id").where("pj.project_id", "=", projectId))])).execute(),
    q.selectFrom("company_limits").select(["managers_up_to_minor", "currency"]).where("company_id", "=", co).executeTakeFirst(),
  ]);
  // each plan pot takes its plan's posted jobs; the rest pot takes every other job of the project
  const byPlan = new Map(plans.map((p) => [p.id, postedOf(p.rows)]));
  const covered = new Set(pots.flatMap((p) => (p.plan_id ? byPlan.get(p.plan_id) ?? [] : [])));
  const all = new Set([...linked.map((j) => j.id), ...[...byPlan.values()].flat()]);
  const potJobs = (planId: string | null) => (planId ? byPlan.get(planId) ?? [] : [...all].filter((id) => !covered.has(id)));
  const ids = [...all];
  const rows = ids.length ? await q.selectFrom("jobs as j").leftJoin("holds as h", (j) => j.onRef("h.job_id", "=", "j.id").on("h.state", "<>", "failed"))
    .select(["j.id", "j.price", "j.currency", "j.state", "j.posted_at", "h.state as hold_state", "h.amount as hold_amount", "h.payee_minor", "h.fee_minor"])
    // money paid in on top (a rise, a bonus) follows its hold; what was given back is off the hold and its extras already (QA 15 Dec Q15-5)
    .select(sql<string>`(select coalesce(sum(x.amount), 0) from hold_extras x where x.hold_id = h.id and x.state in ('held', 'released'))`.as("extra"))
    .where("j.id", "in", ids).where("j.company_id", "=", co).execute() : [];
  const jobs = new Map<string, PotJob>(rows.map((r) => [r.id, { price: BigInt(r.price), currency: r.currency, state: r.state, postedAt: r.posted_at, hold: r.hold_state ? { state: r.hold_state, amount: r.hold_state === "split" ? BigInt(r.payee_minor ?? 0) + BigInt(r.fee_minor ?? 0) : BigInt(r.hold_amount ?? 0) + BigInt(r.extra ?? 0) } : null }]));
  // credits per plan, in the pot's period: what Pantara AI's pieces cost from the allowance (item 45.5)
  const planIds = plans.map((p) => p.id);
  const credits = planIds.length ? await q.selectFrom("studio_ai_works").select(["plan_id", "created_at", "credits"]).where("company_id", "=", co).where("plan_id", "in", planIds).where("state", "<>", "failed").execute() : [];
  const potPlans = (planId: string | null) => (planId ? [planId] : planIds.filter((id) => !pots.some((p) => p.plan_id === id)));
  const titles = new Map(plans.map((p) => [p.id, p.objective]));

  const views: (PotView & { warnedFor: string | null; periodNow: string })[] = pots.map((p) => {
    const pot = { sizeMinor: BigInt(p.size_minor), currency: p.currency, period: p.period as "month" | "once", carryOver: p.carry_over, createdAt: p.created_at };
    const period = periodOf(pot, now), mine = new Set(potPlans(p.plan_id));
    return {
      warnedFor: p.warned_for, periodNow: period, id: p.id, name: p.name, planId: p.plan_id, planTitle: p.plan_id ? titles.get(p.plan_id) ?? null : null, period: pot.period, carryOver: p.carry_over, currency: p.currency, askAbove: BigInt(p.ask_above_minor),
      suggested: p.suggested,
      figures: potFigures(pot, potJobs(p.plan_id).flatMap((id) => (jobs.has(id) ? [jobs.get(id)!] : [])), now),
      credits: credits.filter((c) => c.plan_id && mine.has(c.plan_id) && (period === "once" || c.created_at.toISOString().slice(0, 7) === period)).reduce((t, c) => t + c.credits, 0),
    };
  });
  // the project page shows the total, per currency (item 14)
  const total: Record<string, { size: bigint; used: bigint; left: bigint }> = {};
  for (const v of views) { if (v.suggested) continue; const t = (total[v.currency] ??= { size: 0n, used: 0n, left: 0n }); t.size += v.figures.size + v.figures.carried; t.used += v.figures.used; t.left += v.figures.left; }
  return {
    pots: views, total,
    /** plans with no pot yet, for the form; a rest pot is offered while there is none */
    free: plans.filter((p) => !pots.some((x) => x.plan_id === p.id)).map((p) => ({ id: p.id, title: p.objective })), hasRest: pots.some((p) => p.plan_id === null),
    managersUpTo: limits ? { minor: BigInt(limits.managers_up_to_minor), currency: limits.currency } : { minor: 0n, currency: "GBP" },
  };
}

const CHANGE_NAMES = ["pot.set", "pot.removed", "pot.undone", "pot.kept"];
/** The last changes to the project's pots and limits, each with who made it, so the owner can undo it (item 15). */
async function potChanges(projectId: string): Promise<PotChange[]> {
  const rows = await db().selectFrom("events as e").leftJoin("persons as p", "p.id", "e.actor_person_id").leftJoin("companies as c", "c.id", "e.actor_company_id").select(["e.id", "e.at", "e.name", "e.data", sql<string | null>`coalesce(p.name, c.name)`.as("who")]) // as Activity names them: the person, else their company (QA 15 Dec L-P3)
    .where("e.subject_type", "=", "project").where("e.subject_id", "=", projectId).where("e.name", "in", CHANGE_NAMES).orderBy("e.at", "desc").orderBy("e.id", "desc").limit(8).execute();
  const undone = new Set(rows.flatMap((r) => (r.name === "pot.undone" ? [String((r.data as { eventId?: string }).eventId)] : [])));
  return rows.map((r) => { const d = r.data as { name?: string; before?: unknown }; return { id: r.id, at: r.at, name: r.name, says: potWords(r.name, d), who: r.who, undone: undone.has(r.id) }; });
}
export function potWords(name: string, d: { name?: string; before?: unknown; after?: unknown }) {
  const pot = d.name ? `“${d.name}”` : "a pot";
  return name === "pot.kept" ? `Kept the suggested pot ${pot}` : name === "pot.removed" ? `Removed the pot ${pot}` : name === "pot.undone" ? `Undid a change to ${pot}` : d.before ? `Changed the pot ${pot}` : `Set up the pot ${pot}`;
}
