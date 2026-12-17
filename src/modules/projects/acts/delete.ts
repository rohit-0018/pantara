// projects.delete: the company that runs a project removes it (client call 2026-11-13: "there's no delete button"). Refused while a job is
// held by anybody or money is held on one; otherwise the project goes and its jobs, plans and conversations stay as they were, unattached.
import { z } from "zod";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { afterCommit } from "@/core/db/client";
import { storage } from "@/core/ports/storage";
import { log } from "@/core/log";
import { notifyCompany } from "@/core/notify";
import { roleIn } from "../role-queries";

const DeleteProjectInput = z.object({ projectId: z.string().uuid() });
/** Where a job is with nobody holding it and no money on it: it can leave the project and keep living. */
const LOOSE = ["draft", "open", "withdrawn", "expired"];

export const deleteProject = defineAct({
  name: "projects.delete",
  input: DeleteProjectInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const p = await tx.selectFrom("projects").selectAll().where("id", "=", input.projectId).where("company_id", "=", actor.companyId!).forUpdate().executeTakeFirst(); // another company's project is never locked nor told apart from none
    if (!p) throw new Refused("No such project.", "not-found");
    may(actor, "job.poster", { companyId: p.company_id });
    const r = await roleIn(p.id, actor, tx); // deleting goes further than closing: the owner's alone (Checklist 96)
    may(actor, "project.own", { role: r?.role ?? null });
    const jobs = await tx.selectFrom("project_jobs as pj").innerJoin("jobs as j", "j.id", "pj.job_id").select(["j.id", "j.code", "j.state", "j.holder_company_id"]).where("pj.project_id", "=", p.id).orderBy("j.id").forUpdate().execute(); // jobs locked by id, as reprice and accept lock them
    const taken = jobs.filter((j) => !LOOSE.includes(j.state) || j.holder_company_id);
    const funded = await tx.selectFrom("holds").select("job_id").where("job_id", "in", jobs.map((j) => j.id).concat(["00000000-0000-0000-0000-000000000000"])).where("state", "in", ["pending", "held", "frozen"]).execute();
    if (taken.length || funded.length) {
      const codes = [...new Set([...taken.map((j) => j.code), ...jobs.filter((j) => funded.some((f) => f.job_id === j.id)).map((j) => j.code)])];
      throw new Refused(`${p.title} cannot be deleted while ${codes.join(", ")} ${codes.length === 1 ? "is" : "are"} held by a company or ${codes.length === 1 ? "has" : "have"} money held. Finish or close ${codes.length === 1 ? "it" : "them"} first, or keep the project and take out the jobs that are still open.`, "in-progress");
    }
    const told = await tx.selectFrom("project_members").select(["company_id", "part", "state"]).where("project_id", "=", p.id).where("state", "in", ["invited", "joined"]).execute();
    const docs = await tx.selectFrom("project_documents as d").innerJoin("files as f", "f.id", "d.file_id").select(["f.id", "f.storage_key"]).where("d.project_id", "=", p.id).execute();
    await tx.deleteFrom("project_dependencies").where("project_id", "=", p.id).execute();
    await tx.deleteFrom("project_jobs").where("project_id", "=", p.id).execute();
    await tx.deleteFrom("project_members").where("project_id", "=", p.id).execute();
    await tx.deleteFrom("studio_pins").where("kind", "=", "project").where("ref_id", "=", p.id).execute();
    await tx.updateTable("jobs").set({ project_id: null }).where("project_id", "=", p.id).execute();
    await tx.updateTable("studio_plans").set({ project_id: null }).where("project_id", "=", p.id).execute();
    await tx.deleteFrom("projects").where("id", "=", p.id).execute(); // documents and collaborators cascade; project conversations are kept, no longer about a project (ON DELETE SET NULL)
    if (docs.length) await tx.deleteFrom("files").where("id", "in", docs.map((d) => d.id)).execute();
    for (const d of docs) afterCommit(tx, () => storage().remove(d.storage_key).catch((e) => log.error({ err: String(e) }, "stored file left after project deletion")));
    const ev = await emit({ name: "project.deleted", subjectType: "project", subjectId: p.id, data: { code: p.code, jobs: jobs.length } });
    // the companies in it hear it went, as they heard they were asked in (review 2026-11-17)
    for (const m of told) await notifyCompany(tx, m.company_id, { category: "projects", kind: "project.deleted", title: `${actor.companyName ?? "A company"} deleted ${p.title}`, body: m.state === "joined" ? `Your part, ${m.part}, ended with it.` : "Its invitation is withdrawn.", href: `/record/${actor.companyHandle}`, names: [actor.companyName, p.title], eventId: ev.id });
    const n = jobs.length;
    return did(`${p.title} is deleted. ${n ? `Its ${n} job${n === 1 ? "" : "s"} stay${n === 1 ? "s" : ""} as ${n === 1 ? "a single job" : "single jobs"}, any plans and conversations stay in the Studio, and its documents are removed.` : "Its plans and conversations stay in the Studio."}`, { href: "/projects" });
  },
});
