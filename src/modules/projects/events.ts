// A step becoming unblocked raises one notification to whoever holds it (SPEC §Projects · 6, U2).
import { onEvent } from "@/core/events";
import { notify } from "@/core/notify";

const DONE = new Set(["confirmed", "paid"]);

for (const name of ["job.confirmed", "job.paid", "dispute.decided"]) {
  onEvent(name, async (e, tx) => {
    const done = await tx.selectFrom("jobs").select(["id", "project_id", "state"]).where("id", "=", e.subjectId).executeTakeFirst();
    if (!done?.project_id || !DONE.has(done.state)) return;
    const dependants = await tx.selectFrom("project_dependencies as d").innerJoin("jobs as j", "j.id", "d.job_id").innerJoin("projects as p", "p.id", "d.project_id")
      .select(["j.id", "j.code", "j.title", "j.holder_company_id", "j.company_id", "p.code as project_code"]).where("d.project_id", "=", done.project_id).where("d.depends_on_job_id", "=", done.id).execute();
    for (const j of dependants) {
      const still = await tx.selectFrom("project_dependencies as d").innerJoin("jobs as x", "x.id", "d.depends_on_job_id").select("x.id").where("d.job_id", "=", j.id).where("x.state", "not in", ["confirmed", "paid"]).executeTakeFirst();
      if (still) continue; // something else still blocks it
      const already = await tx.selectFrom("events").select("id").where("name", "=", "project.step_unblocked").where("subject_id", "=", j.id).executeTakeFirst();
      if (already) continue; // once, however many predecessors finish
      await tx.insertInto("events").values({ id: crypto.randomUUID(), at: new Date(), name: "project.step_unblocked", subject_type: "job", subject_id: j.id, actor_person_id: null, actor_company_id: null, data: JSON.stringify({ code: j.code, project: j.project_code }), request_id: null, op_id: null }).execute();
      const who = j.holder_company_id ?? j.company_id;
      const people = await tx.selectFrom("memberships").select("person_id").where("company_id", "=", who).where("removed_at", "is", null).where("role", "in", ["owner", "manager"]).execute();
      for (const m of people) await notify(tx, { personId: m.person_id, companyId: who, category: "projects", kind: "project.step_unblocked", title: `${j.code} is unblocked`, body: `${j.title} · everything it waited on is done.`, href: `/jobs/${j.code}` });
    }
  });
}
