// studio.doIdea / studio.dismissIdea: an Idea from Pantara AI acted on (Checklist 48). "Do it" shows a short confirm card first (the
// project page); confirmed, the idea's job joins a plan of the project, or a new plan for it, and the idea is done. When its cost is within
// the owner's limits (the plan's pot lets Pantara AI spend that much per item and has it left, Checklist 45.3) it goes ahead at once: a
// Pantara AI piece is quoted and started by the caller, a job is ready to post. Otherwise it waits on the to-do list for the owner's yes.
// The studio module composes the projects module's pots, as it may (CLAUDE.md: studio is an aggregator).
import { z } from "zod";
import { sql } from "kysely";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { toDecimalString } from "@/core/money";
import { fitsPot } from "@/modules/projects/pots";
import { potsFor } from "@/modules/projects/pot-queries";
import { addRow } from "./plan";

export const DoIdeaInput = z.object({ ideaId: z.string().uuid(), /** the project's plan it joins; "new" starts a plan for it */ planId: z.union([z.string().uuid(), z.literal("new")]).optional(), /** the owner's yes from the to-do list, past the limits */ approve: z.boolean().optional() });
const IdeaId = z.object({ ideaId: z.string().uuid() });

export type DoIdeaShows = { planId: string; seq: number; within: boolean; ai: boolean; projectCode: string };

export const doIdea = defineAct({
  name: "studio.doIdea",
  input: DoIdeaInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const i = await tx.selectFrom("project_ideas as i").innerJoin("projects as p", "p.id", "i.project_id")
      .select(["i.id", "i.state", "i.project_id", "i.move", "i.row_title", "i.field_id", "i.cost_minor", "i.currency", "i.expected", "i.who", "i.noticed", "i.key", "p.company_id", "p.code"])
      .where("i.id", "=", input.ideaId).forUpdate().executeTakeFirst();
    if (!i) throw new Refused("No such idea.", "not-found");
    may(actor, "job.poster", { companyId: i.company_id });
    if (i.state === "done" || i.state === "dismissed") throw new Refused(i.state === "done" ? "This idea is done already." : "This idea was set aside.", "decided");
    let planId = input.planId && input.planId !== "new" ? input.planId : null;
    if (input.planId === "new") {
      planId = uuidv7();
      await tx.insertInto("studio_plans").values({ id: planId, company_id: i.company_id, person_id: actor.personId, project_id: i.project_id, objective: i.move, state: "draft", path: "manual" }).execute();
      await emit({ name: "plan.started", subjectType: "project", subjectId: i.project_id, data: { planId, goal: i.move, cadence: "once", idea: i.id } });
    }
    const ai = i.who === "ai";
    // within the limits: the pot that covers the plan lets Pantara AI spend this per item and has it left; a credits piece fits the allowance
    const pots = await potsFor(tx, i.project_id, i.company_id);
    const pot = pots.pots.find((p) => p.planId === planId) ?? pots.pots.find((p) => !p.planId && !p.suggested) ?? null;
    const cost = i.cost_minor != null ? BigInt(i.cost_minor) : null;
    const otherMoney = !!pot && pot.currency !== i.currency; // a pot in another currency covers nothing (QA 18 Dec E-PP4)
    const within = ai || (!!pot && !otherMoney && cost !== null && fitsPot({ sizeMinor: pot.figures.size, currency: pot.currency, period: pot.period, carryOver: pot.carryOver, createdAt: new Date(), askAboveMinor: pot.askAbove }, pot.figures, cost).ok);
    if (!within && actor.role !== "owner") { // only the owner's yes goes past the limits (QA 18 Dec E-PP3)
      await tx.updateTable("project_ideas").set({ state: "waiting", plan_id: planId }).where("id", "=", i.id).execute();
      return did(`${otherMoney ? `The pot ${pot!.name} is in ${pot!.currency}; the job is in ${i.currency}. So it` : "It is over the limits, so it"} waits on the owner's to-do list.`, { href: `/projects/${i.code}#todo` });
    }
    const added = await addRow(tx, actor, emit, { projectId: i.project_id, ...(planId && { planId }), title: i.row_title, fieldId: i.field_id, ...(cost !== null && { price: toDecimalString(cost), currency: i.currency as never }), scope: `${i.move}. ${i.noticed}`.slice(0, 600), criteria: [i.expected.slice(0, 300)] });
    if (!added.ok) return added;
    const shows = added.shows as { planId: string; seq: number };
    if (ai) { // a piece Pantara AI makes: its row is set to Pantara AI; the caller quotes and starts it
      const p = await tx.selectFrom("studio_plans").select("rows").where("id", "=", shows.planId).forUpdate().executeTakeFirstOrThrow();
      const rows = (p.rows as { seq: number; by?: string; ai?: unknown }[]).map((r) => (r.seq === shows.seq ? { ...r, by: "ai", ai: { can: true, mode: "full", what: i.row_title, by: "ai" } } : r));
      await tx.updateTable("studio_plans").set({ rows: JSON.stringify(rows), updated_at: sql`now()` }).where("id", "=", shows.planId).execute();
    }
    await tx.updateTable("project_ideas").set({ state: "done", plan_id: shows.planId, decided_by: actor.personId, decided_at: sql`now()` }).where("id", "=", i.id).execute();
    await emit({ name: "idea.done", subjectType: "project", subjectId: i.project_id, data: { ideaId: i.id, planId: shows.planId, seq: shows.seq, within, move: i.move } });
    return did<DoIdeaShows>(ai ? `Added to the plan: Pantara AI starts "${i.row_title}" now.` : within ? `Added to the plan, within your limits: "${i.row_title}" is ready to post.` : `Added to the plan: "${i.row_title}". Post it when you are ready.`,
      { href: `/projects/${i.code}/plans/${shows.planId}`, shows: { planId: shows.planId, seq: shows.seq, within, ai, projectCode: i.code } });
  },
});

export const dismissIdea = defineAct({
  name: "studio.dismissIdea",
  input: IdeaId,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const i = await tx.selectFrom("project_ideas as i").innerJoin("projects as p", "p.id", "i.project_id").select(["i.id", "i.state", "i.project_id", "i.move", "p.company_id"]).where("i.id", "=", input.ideaId).forUpdate().executeTakeFirst();
    if (!i) throw new Refused("No such idea.", "not-found");
    may(actor, "job.poster", { companyId: i.company_id });
    if (i.state === "done") throw new Refused("This idea is done already.", "decided");
    await tx.updateTable("project_ideas").set({ state: "dismissed", decided_by: actor.personId, decided_at: sql`now()` }).where("id", "=", i.id).execute();
    await emit({ name: "idea.dismissed", subjectType: "project", subjectId: i.project_id, data: { ideaId: i.id, move: i.move } });
    return did("Set aside. Pantara AI will not suggest it again unless something changes.", {});
  },
});
