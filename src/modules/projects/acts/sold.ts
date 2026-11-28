// projects.addSold / projects.removeSold — a brick the company sells, overviewed inside its own project (client call 2026-11-26, 40:14).
// Only a job the project's own company holds, and only the project's company may attach or take it off. Nothing about the job changes:
// it stays in its buyer's project and on the buyer's terms; this project only reads it.
import { z } from "zod";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";

const SoldInput = z.object({ projectId: z.string().uuid(), jobId: z.string().uuid() });
export const SOLD_MAX = 200;

export const addSold = defineAct({
  name: "projects.addSold",
  input: SoldInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const p = await tx.selectFrom("projects").select(["id", "company_id", "title"]).where("id", "=", input.projectId).where("company_id", "=", actor.companyId!).forUpdate().executeTakeFirst();
    if (!p) throw new Refused("No such project.", "not-found");
    may(actor, "job.poster", { companyId: p.company_id });
    const j = await tx.selectFrom("jobs").select(["id", "code", "title", "holder_company_id"]).where("id", "=", input.jobId).executeTakeFirst();
    if (!j || j.holder_company_id !== p.company_id) throw new Refused("Only a job your company holds can be added as a brick you sell.", "not-yours");
    const n = Number((await tx.selectFrom("project_sold_jobs").select((eb) => eb.fn.countAll().as("n")).where("project_id", "=", p.id).executeTakeFirst())?.n ?? 0);
    if (n >= SOLD_MAX) throw new Refused(`A project overviews at most ${SOLD_MAX} bricks you sell.`, "full");
    const added = await tx.insertInto("project_sold_jobs").values({ project_id: p.id, job_id: j.id, added_by: actor.personId }).onConflict((oc) => oc.doNothing()).returning("job_id").executeTakeFirst();
    if (added) await emit({ name: "project.sold_added", subjectType: "project", subjectId: p.id, data: { jobId: j.id, code: j.code } });
    return did(added ? `${j.title} is in ${p.title}'s bricks you sell.` : `${j.title} is already there.`, { shows: { jobId: j.id } });
  },
});

export const removeSold = defineAct({
  name: "projects.removeSold",
  input: SoldInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const p = await tx.selectFrom("projects").select(["id", "company_id"]).where("id", "=", input.projectId).where("company_id", "=", actor.companyId!).executeTakeFirst();
    if (!p) throw new Refused("No such project.", "not-found");
    may(actor, "job.poster", { companyId: p.company_id });
    const gone = await tx.deleteFrom("project_sold_jobs").where("project_id", "=", p.id).where("job_id", "=", input.jobId).returning("job_id").executeTakeFirst();
    if (gone) await emit({ name: "project.sold_removed", subjectType: "project", subjectId: p.id, data: { jobId: input.jobId } });
    return did(gone ? "Taken off the bricks you sell; the job itself is unchanged." : "It was not there.", {});
  },
});
