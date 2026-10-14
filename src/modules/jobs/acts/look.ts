// jobs.look — a company opening a job it does not own is counted, by day, so the poster and other readers see how many are
// looking (SPEC §A job · 8). The count is the whole disclosure: no names, no order, nothing to game by refreshing.
import { z } from "zod";
import { defineAct, did } from "@/core/act";
import { may } from "@/core/authz";

export const look = defineAct({
  name: "jobs.look",
  input: z.object({ jobId: z.string().uuid() }),
  requires: "company",
  async run({ input, actor, tx }) {
    may(actor, "company.act", null);
    const job = await tx.selectFrom("jobs").select(["company_id", "holder_company_id", "state"]).where("id", "=", input.jobId).executeTakeFirst();
    if (!job || job.company_id === actor.companyId || job.holder_company_id === actor.companyId || job.state !== "open") return did("Noted.");
    await tx.insertInto("job_looks").values({ job_id: input.jobId, company_id: actor.companyId! }).onConflict((oc) => oc.doNothing()).execute();
    return did("Noted.");
  },
});
