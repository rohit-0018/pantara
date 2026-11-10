// jobs.look — a company opening a job it does not own is counted, by day, so the poster and other readers see how many are
// looking (SPEC §A job · 8). The count is the whole disclosure: no names, no order, nothing to game by refreshing.
import { z } from "zod";
import { defineAct, did } from "@/core/act";
import { may } from "@/core/authz";
import { canReach } from "../reach";

export const look = defineAct({
  name: "jobs.look",
  input: z.object({ jobId: z.string().uuid() }),
  requires: "company",
  async run({ input, actor, tx }) {
    may(actor, "company.act", null);
    const job = await tx.selectFrom("jobs").select(["id", "company_id", "holder_company_id", "state", "visibility", "society_id", "direct", "field_id"]).where("id", "=", input.jobId).executeTakeFirst();
    if (!job || job.company_id === actor.companyId || job.holder_company_id === actor.companyId || job.state !== "open") return did("Noted.");
    if (!(await canReach(tx, actor.companyId!, job))) return did("Noted."); // not theirs to see; nothing is counted
    await tx.insertInto("job_looks").values({ job_id: input.jobId, company_id: actor.companyId! }).onConflict((oc) => oc.doNothing()).execute();
    return did("Noted.");
  },
});
