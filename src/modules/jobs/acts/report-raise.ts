// jobs.reportRaise — Pantara-Capital-Tab.pdf "Reviews and reports": any investor can report a raise that is deceiving or seriously wrong.
// Pantara reviews it (admin.decideReport); an upheld report takes the raise down and counts against the raiser's Trust Score (records
// rules 5). One open report per investing company per raise; the raiser never reports its own.
import { z } from "zod";
import { sql } from "kysely";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { fileReport } from "@/core/reports";
import { shortRef } from "@/core/ids";
import { canReach } from "../reach";
import { RAISE_FIELD } from "../raise-fee";

export const ReportRaiseInput = z.object({ jobId: z.string().uuid(), reason: z.string().trim().min(10, "Say what is deceiving or wrong, in a sentence or two.").max(2000) });

export const reportRaise = defineAct({
  name: "jobs.reportRaise",
  input: ReportRaiseInput,
  requires: "company",
  rate: { gate: "reports", subject: (_, a) => a.personId }, // reports keep their own budget (24 L-17)
  async run({ input, actor, tx, emit }) {
    may(actor, "company.act", null);
    const job = await tx.selectFrom("jobs").select(["id", "code", "title", "visibility", "society_id", "direct", "company_id", "holder_company_id", "field_id", "state"]).where("id", "=", input.jobId).executeTakeFirst();
    if (!job || !(await canReach(tx, actor.companyId!, job))) throw new Refused("No such job.", "not-found"); // out of reach without the investor check
    if (job.field_id !== RAISE_FIELD) throw new Refused("Only a raise is reported here; report anything else from Help.", "not-a-raise");
    if (job.company_id === actor.companyId) throw new Refused("You posted this raise; withdraw it instead of reporting it.", "own-raise");
    const open = await tx.selectFrom("reports").select("id").where("kind", "=", "job").where("subject_id", "=", job.id).where("by_company_id", "=", actor.companyId!)
      .where("state", "in", ["open", "in_review"]).executeTakeFirst();
    if (open) throw new Refused("Your company already reported this raise; Pantara is reviewing it.", "already-reported");
    const id = await fileReport(tx, actor, "job", job.id, input.reason, { code: job.code, title: job.title.slice(0, 200), raise: true }, job.company_id);
    await emit({ name: "raise.reported", subjectType: "job", subjectId: job.id, data: { reportId: id } });
    const others = await tx.selectFrom("reports").select(sql<number>`count(distinct by_company_id)::int`.as("n")).where("kind", "=", "job").where("subject_id", "=", job.id).executeTakeFirstOrThrow();
    return did(`Reported (${shortRef("RP", id)}). Pantara reviews it; a deceiving raise is taken down and counts against the raiser.`, { href: `/jobs/${job.code}`, shows: { reportId: id, reporters: others.n } });
  },
});
