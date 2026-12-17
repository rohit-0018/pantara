// The plans of one project as the plans map reads them (Checklist 40-41): each plan's goal, cadence, success measure, due date and the
// plans it waits on. The project's own company only; the plans are the ones the project page shows (agent/queries projectPlanIds).
import { db } from "@/core/db/client";
import type { Actor } from "@/core/session";
import { projectPlanIds } from "@/modules/agent/queries";
import type { Cadence, PlanMeta } from "./plans-map";

/** The live holds on a plan's jobs (the plan page's map shows which are funded). Only jobs of the viewer's own company. */
export async function holdsOfJobs(jobIds: string[], actor: Actor): Promise<{ job_id: string; state: string }[]> {
  if (!jobIds.length || !actor.companyId) return [];
  return db().selectFrom("holds as h").innerJoin("jobs as j", "j.id", "h.job_id").select(["h.job_id", "h.state"]).where("h.job_id", "in", jobIds).where("j.company_id", "=", actor.companyId).where("h.state", "<>", "failed").execute();
}

export async function plansMetaOf(projectId: string, actor: Actor): Promise<PlanMeta[]> {
  if (!actor.companyId) return [];
  const ids = await projectPlanIds(projectId, actor);
  if (!ids.length) return [];
  const [rows, waits] = await Promise.all([
    db().selectFrom("studio_plans").select(["id", "title", "objective", "cadence", "success_measure", "due_on"]).where("id", "in", ids).where("company_id", "=", actor.companyId).execute(),
    db().selectFrom("studio_plan_waits").select(["plan_id", "waits_on"]).where("plan_id", "in", ids).execute(),
  ]);
  const at = new Map(ids.map((id, i) => [id, i]));
  return rows.sort((a, b) => (at.get(a.id) ?? 0) - (at.get(b.id) ?? 0)).map((r) => ({
    id: r.id, title: r.title, objective: r.objective, cadence: r.cadence as Cadence, successMeasure: r.success_measure,
    dueOn: r.due_on ? new Date(r.due_on as unknown as string).toISOString().slice(0, 10) : null,
    waitsOn: waits.filter((w) => w.plan_id === r.id && ids.includes(w.waits_on)).map((w) => w.waits_on),
  }));
}

/** One plan's meta, for its own page: the project's company only. */
export async function planMetaOf(planId: string, actor: Actor): Promise<(PlanMeta & { projectId: string | null }) | null> {
  if (!actor.companyId) return null;
  const r = await db().selectFrom("studio_plans").select(["id", "title", "objective", "cadence", "success_measure", "due_on", "project_id", "auto_post", "auto_held_why"]).where("id", "=", planId).where("company_id", "=", actor.companyId).executeTakeFirst();
  if (!r) return null;
  const waits = await db().selectFrom("studio_plan_waits").select("waits_on").where("plan_id", "=", planId).execute();
  return { id: r.id, title: r.title, objective: r.objective, cadence: r.cadence as Cadence, successMeasure: r.success_measure, dueOn: r.due_on ? new Date(r.due_on as unknown as string).toISOString().slice(0, 10) : null, waitsOn: waits.map((w) => w.waits_on), projectId: r.project_id, autoPost: r.auto_post, autoHeldWhy: r.auto_held_why };
}
