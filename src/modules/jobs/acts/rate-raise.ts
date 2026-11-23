// jobs.rateRaise — Pantara-Capital-Tab.pdf "Ratings": recommend / neutral / reject plus a comment, by an investor who viewed the raise in
// full. One rating per investing company per raise; rating again replaces it. The raiser never rates its own raise.
import { z } from "zod";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { canReach } from "../reach";
import { RAISE_FIELD } from "../raise-fee";

export const VERDICTS = ["recommend", "neutral", "reject"] as const;
export const RateRaiseInput = z.object({ jobId: z.string().uuid(), verdict: z.enum(VERDICTS), comment: z.string().trim().min(1, "Say in a sentence why.").max(1000) });

export const rateRaise = defineAct({
  name: "jobs.rateRaise",
  input: RateRaiseInput,
  requires: "company",
  async run({ input, actor, tx }) {
    may(actor, "company.act", null);
    const job = await tx.selectFrom("jobs").select(["id", "code", "visibility", "society_id", "direct", "company_id", "holder_company_id", "field_id"]).where("id", "=", input.jobId).executeTakeFirst();
    if (!job || !(await canReach(tx, actor.companyId!, job))) throw new Refused("No such job.", "not-found"); // a raise is out of reach without the investor check
    if (job.field_id !== RAISE_FIELD) throw new Refused("Only a raise is rated.", "not-a-raise");
    if (job.company_id === actor.companyId) throw new Refused("You posted this raise; investors rate it, not the raiser.", "own-raise");
    const opened = await tx.selectFrom("job_looks").select("job_id").where("job_id", "=", job.id).where("company_id", "=", actor.companyId!).executeTakeFirst();
    if (!opened) throw new Refused("Read the raise in full before you rate it.", "not-read");
    await tx.insertInto("raise_ratings").values({ job_id: job.id, company_id: actor.companyId!, person_id: actor.personId, verdict: input.verdict, comment: input.comment })
      .onConflict((oc) => oc.columns(["job_id", "company_id"]).doUpdateSet({ verdict: input.verdict, comment: input.comment, person_id: actor.personId, updated_at: new Date() })).execute();
    return did("Rated. Other checked investors see it without your name.", { href: `/jobs/${job.code}#ratings` });
  },
});
