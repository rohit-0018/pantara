// projects.repriceJobs: one price change across a project's jobs (design/29 §Projects).
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { fmt } from "@/core/money";
import { RepriceInput } from "../schema";
import { bump, stays } from "../reprice";

export const repriceJobs = defineAct({
  name: "projects.repriceJobs",
  input: RepriceInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const p = await tx.selectFrom("projects").select(["id", "code", "company_id"]).where("id", "=", input.projectId).forUpdate().executeTakeFirst();
    if (!p) throw new Refused("No such project.", "not-found");
    may(actor, "job.poster", { companyId: p.company_id });
    const ids = (await tx.selectFrom("project_jobs").select("job_id").where("project_id", "=", p.id).execute()).map((r) => r.job_id);
    const jobs = ids.length ? await tx.selectFrom("jobs").select(["id", "code", "price", "currency", "state", "holder_company_id"]).where("id", "in", ids).where("company_id", "=", p.company_id).orderBy("id").forUpdate().execute() : [];
    const changed: { code: string; from: string; to: string }[] = []; const left: { code: string; why: string }[] = [];
    for (const j of jobs) {
      const hold = await tx.selectFrom("holds").select(["state", "rail_ref"]).where("job_id", "=", j.id).where("state", "in", ["pending", "held", "frozen"]).executeTakeFirst() ?? null;
      const to = bump(BigInt(j.price), input.percent);
      const why = stays(j, hold) ?? (to === null ? "the new price would be out of range" : null);
      if (why || to === null) { left.push({ code: j.code, why: why! }); continue; }
      await tx.updateTable("jobs").set({ price: to }).where("id", "=", j.id).execute();
      await emit({ name: "job.edited", subjectType: "job", subjectId: j.id, data: { code: j.code, changed: { price: { from: j.price.toString(), to: to.toString() } } } });
      changed.push({ code: j.code, from: fmt(BigInt(j.price), j.currency), to: fmt(to, j.currency) });
    }
    if (!changed.length) throw new Refused(left.length ? `No job in this project can change: ${left.map((l) => `${l.code} (${l.why})`).join(", ")}.` : "This project has no jobs to change.", "nothing-to-change");
    const dir = input.percent > 0 ? "up" : "down";
    return did(`${changed.length} job${changed.length === 1 ? "" : "s"} priced ${dir} ${Math.abs(input.percent)}%.${left.length ? ` Left as they are: ${left.map((l) => `${l.code} (${l.why})`).join(", ")}.` : ""}`, { href: `/projects/${p.code}`, shows: { changed, left } });
  },
});
