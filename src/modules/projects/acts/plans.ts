// projects.setPlan / projects.newPlan: a plan is one goal inside the business (Checklist 36, 40-41, 53). The owner or a manager names its
// goal, says how success is measured, sets it to repeat weekly or monthly, gives it a due date and says which plans it waits on (the
// arrows on the plans map). A new plan starts empty inside the project; its bricks come from the Studio, an Idea or the map.
import { z } from "zod";
import { sql } from "kysely";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { plainWords } from "@/core/plain";
import { markSwitchedOn } from "@/core/switch-credits";
import { UNTICKED } from "@/core/tick-words";
import type { Tx } from "@/core/db/client";
import type { Actor } from "@/core/session";
import { roleIn } from "../role-queries";

const Day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "A date like 2027-01-31.");
export const SetPlanInput = z.object({
  planId: z.string().uuid(),
  title: z.string().trim().min(1).max(120).nullish(),
  successMeasure: z.string().trim().min(1).max(160).nullish(),
  cadence: z.enum(["once", "weekly", "monthly"]).optional(),
  dueOn: Day.nullish(),
  waitsOn: z.array(z.string().uuid()).max(12).optional(),
});
export const NewPlanInput = z.object({ projectId: z.string().uuid(), goal: z.string().trim().min(3, "Say the goal in a few words.").max(400), cadence: z.enum(["once", "weekly", "monthly"]).default("once"), successMeasure: z.string().trim().max(160).optional() });

/** The plan and its project, held: the project's company, an owner or a manager (job.poster). */
export async function ownPlanInProject(tx: Tx, actor: Actor, planId: string) {
  const p = await tx.selectFrom("studio_plans").select(["id", "company_id", "project_id", "objective", "cadence"]).where("id", "=", planId).forUpdate().executeTakeFirst();
  if (!p || !p.project_id) throw new Refused("No such plan in a project.", "not-found");
  may(actor, "job.poster", { companyId: p.company_id });
  const r = await roleIn(p.project_id, actor, tx); // named members and viewers do not run the project (Checklist 96)
  may(actor, "project.run", { role: r?.role ?? null, closed: r?.closed });
  return p as typeof p & { project_id: string };
}

/** Whether `from` waiting on `to` would close a loop through the waits already kept. */
async function loops(tx: Tx, from: string, to: string[]): Promise<boolean> {
  if (!to.length) return false;
  const r = await sql<{ hit: boolean }>`with recursive up(id) as (select unnest(${to}::uuid[]) union select w.waits_on from studio_plan_waits w join up on w.plan_id = up.id) select exists (select 1 from up where id = ${from}::uuid) as hit`.execute(tx);
  return !!r.rows[0]?.hit;
}

export const setPlan = defineAct({
  name: "projects.setPlan",
  input: SetPlanInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const p = await ownPlanInProject(tx, actor, input.planId);
    if (input.waitsOn) {
      const waits = [...new Set(input.waitsOn.filter((w) => w !== p.id))];
      const same = waits.length ? await tx.selectFrom("studio_plans").select("id").where("id", "in", waits).where("project_id", "=", p.project_id).execute() : [];
      if (same.length !== waits.length) throw new Refused("A plan can only wait on another plan of the same project.", "other-project");
      if (await loops(tx, p.id, waits)) throw new Refused("That would make the plans wait on each other in a circle.", "loop");
      await tx.deleteFrom("studio_plan_waits").where("plan_id", "=", p.id).execute();
      if (waits.length) await tx.insertInto("studio_plan_waits").values(waits.map((w) => ({ plan_id: p.id, waits_on: w }))).execute();
    }
    const set = {
      ...(input.title !== undefined && { title: input.title ? plainWords(input.title) || input.title : null }),
      ...(input.successMeasure !== undefined && { success_measure: input.successMeasure || null }),
      ...(input.cadence && { cadence: input.cadence, period_start: input.cadence === "once" ? null : sql<string>`coalesce(period_start, current_date)` }),
      ...(input.dueOn !== undefined && { due_on: input.dueOn || null }),
    };
    if (input.cadence && input.cadence !== "once") await markSwitchedOn(tx, p.company_id, "repeating_plan", actor.personId);
    if (Object.keys(set).length) await tx.updateTable("studio_plans").set({ ...set, updated_at: sql`now()` }).where("id", "=", p.id).execute();
    await emit({ name: "plan.changed", subjectType: "project", subjectId: p.project_id, data: { ...input, planId: p.id } });
    const says = input.cadence && input.cadence !== p.cadence ? (input.cadence === "once" ? "The plan no longer repeats." : `The plan repeats ${input.cadence}: its jobs come round again each ${input.cadence === "weekly" ? "week" : "month"}.`) : "Plan saved.";
    return did(says, { shows: { planId: p.id } });
  },
});

export const newPlan = defineAct({
  name: "projects.newPlan",
  input: NewPlanInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const pr = await tx.selectFrom("projects").select(["id", "code", "company_id"]).where("id", "=", input.projectId).forUpdate().executeTakeFirst();
    if (!pr) throw new Refused("No such project.", "not-found");
    may(actor, "job.poster", { companyId: pr.company_id });
    const r = await roleIn(pr.id, actor, tx);
    may(actor, "project.run", { role: r?.role ?? null, closed: r?.closed });
    const id = uuidv7(), goal = plainWords(input.goal) || input.goal;
    await tx.insertInto("studio_plans").values({ id, company_id: pr.company_id, person_id: actor.personId, project_id: pr.id, objective: goal, state: "draft", path: "manual", cadence: input.cadence, period_start: input.cadence === "once" ? null : sql<string>`current_date`, success_measure: input.successMeasure || null }).execute();
    if (input.cadence !== "once") await markSwitchedOn(tx, pr.company_id, "repeating_plan", actor.personId);
    await emit({ name: "plan.started", subjectType: "project", subjectId: pr.id, data: { planId: id, goal, cadence: input.cadence } });
    return did(`New plan: ${goal}. Add its jobs from the Studio or the plan's page.`, { href: `/projects/${pr.code}/plans/${id}`, shows: { planId: id } });
  },
});

// projects.setRepeatPosting (Checklist Part 5 item 58.2): a repeating plan's new period is added unposted, waiting for the owner; only when an
// owner switches this on does Pantara post its jobs on its own (studio.repeatPost), as that owner, and only within the limits: under the
// pot's per-item limit and inside what is left of the plan's pot. Off is the start; an owner alone switches it.
/** confirmed: the owner's tick (Checklist 54). A repeating plan that posts on its own posts under it, as a Rule that starts work does. */
export const SetRepeatPostingInput = z.object({ planId: z.string().uuid(), on: z.boolean(), confirmed: z.boolean().optional() });
export const setRepeatPosting = defineAct({
  name: "projects.setRepeatPosting",
  input: SetRepeatPostingInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const p = await tx.selectFrom("studio_plans").select(["id", "company_id", "project_id", "cadence", "auto_post"]).where("id", "=", input.planId).forUpdate().executeTakeFirst();
    if (!p || !p.project_id) throw new Refused("No such plan in a project.", "not-found");
    may(actor, "plan.autoPost", { companyId: p.company_id });
    if (input.on && p.cadence === "once") throw new Refused("Only a plan that repeats posts its new jobs on its own. Set it to repeat first.", "not-repeating");
    if (input.on && !input.confirmed) throw new Refused(`${UNTICKED} Each new period's jobs are posted under this tick.`, "unconfirmed");
    if (p.auto_post === input.on) return did(input.on ? "It already posts its new jobs on its own, within your limits." : "It already waits for you.", { shows: { planId: p.id, on: input.on } });
    await tx.updateTable("studio_plans").set({ auto_post: input.on, auto_post_by: input.on ? actor.personId : null, auto_held_why: null, updated_at: sql`now()` }).where("id", "=", p.id).execute();
    await emit({ name: "plan.auto_post_set", subjectType: "project", subjectId: p.project_id, data: { planId: p.id, on: input.on } });
    return did(input.on ? "Each new period's jobs are posted on their own, within your limits; anything over them waits on your to-do list." : "Each new period's jobs wait for you to post them.", { shows: { planId: p.id, on: input.on } });
  },
});
