// jobs.setPipeline — an investor's own deal pipeline on a raise (Capital Tab: Investor Pro "full: notes, stages, reminders"; 0118): where it
// stands for them, a note for their own use, and a day to be reminded. Read only by the investor's company; the raiser never sees it.
import { z } from "zod";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { investorTier, trustOf, raiseInPlanSql } from "@/core/trust";
import { sql } from "kysely";

export const PIPELINE_STAGES = ["watching", "talking", "diligence", "backed", "passed"] as const;
export const STAGE_WORDS: Record<(typeof PIPELINE_STAGES)[number], string> = { watching: "Watching", talking: "Talking", diligence: "Diligence", backed: "Backed", passed: "Passed" };

export const SetPipelineInput = z.object({ jobId: z.string().uuid(), stage: z.enum(PIPELINE_STAGES), note: z.string().trim().max(4000).default(""), remindOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional() });

export const setPipeline = defineAct({
  name: "jobs.setPipeline",
  input: SetPipelineInput,
  requires: "company",
  async run({ input, actor, tx }) {
    may(actor, "company.act", null);
    if ((await investorTier(tx, actor.companyId!)) !== "investor_pro") throw new Refused("Notes, stages and reminders are part of Investor Pro; on Investor, save the raise to your watch list.", "plan", { href: "/premium#investor" });
    if (!(await trustOf(tx, actor.personId, actor.companyId!)).investorPassed) throw new Refused("Pass the investor check first.", "investor-check", { href: "/settings#verification" });
    const job = await tx.selectFrom("jobs").select(["id", "code"]).where("id", "=", input.jobId).where("field_id", "=", "CP").where(raiseInPlanSql(actor.companyId!, sql.ref("jobs.price"))).executeTakeFirst();
    if (!job) throw new Refused("No such raise you may read.", "not-found");
    if (input.remindOn && input.remindOn <= new Date().toISOString().slice(0, 10)) throw new Refused("Pick a reminder day after today.", "input", { field: "remindOn" });
    await tx.insertInto("raise_pipeline").values({ company_id: actor.companyId!, job_id: job.id, stage: input.stage, note: input.note, remind_on: input.remindOn ?? null, reminded_at: null, updated_by: actor.personId })
      .onConflict((oc) => oc.columns(["company_id", "job_id"]).doUpdateSet({ stage: input.stage, note: input.note, remind_on: input.remindOn ?? null, reminded_at: null, updated_by: actor.personId, updated_at: new Date() })).execute();
    return did(`${job.code}: ${STAGE_WORDS[input.stage]}${input.remindOn ? `, reminder on ${input.remindOn}` : ""}. Only your company sees this.`, { href: `/jobs/${job.code}#pipeline` });
  },
});
