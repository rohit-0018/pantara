// A step becoming unblocked raises one notification to whoever holds it (SPEC §Projects · 6, U2): when what it waited on is done, and
// when the owner takes away what blocked it (a dependency or a job removed, gap P2-13). Once per blocked spell, not once ever: a step
// blocked again by a new dependency is told again when that clears.
import { onEvent } from "@/core/events";
import { notify } from "@/core/notify";
import type { Tx } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";

const DONE = new Set(["confirmed", "paid"]);
const OVER = ["confirmed", "paid", "withdrawn", "expired", "handed_back"]; // a step that is over is never "unblocked"

/** Tell the holder (or the poster, while nobody holds it) of each step that nothing undone blocks any more. */
export async function tellUnblocked(tx: Tx, jobIds: string[]) {
  if (!jobIds.length) return;
  const steps = await tx.selectFrom("jobs as j").innerJoin("projects as p", "p.id", "j.project_id").select(["j.id", "j.code", "j.title", "j.holder_company_id", "j.company_id", "p.code as project_code"])
    .where("j.id", "in", [...new Set(jobIds)]).where("j.state", "not in", OVER).execute();
  for (const j of steps) {
    const still = await tx.selectFrom("project_dependencies as d").innerJoin("jobs as x", "x.id", "d.depends_on_job_id").select("x.id").where("d.job_id", "=", j.id).where("x.state", "not in", ["confirmed", "paid"]).executeTakeFirst();
    if (still) continue; // something else still blocks it
    const last = await tx.selectFrom("events").select(["name"]).where("subject_id", "=", j.id).where("name", "in", ["project.step_unblocked", "project.step_blocked"]).orderBy("at", "desc").orderBy("id", "desc").limit(1).executeTakeFirst();
    if (last?.name === "project.step_unblocked") continue; // told already since it was last blocked, however many predecessors finish
    await tx.insertInto("events").values({ id: uuidv7(), at: new Date(), name: "project.step_unblocked", subject_type: "job", subject_id: j.id, actor_person_id: null, actor_company_id: null, data: JSON.stringify({ code: j.code, project: j.project_code }), request_id: null, op_id: null }).execute();
    const who = j.holder_company_id ?? j.company_id;
    const people = await tx.selectFrom("memberships").select("person_id").where("company_id", "=", who).where("removed_at", "is", null).where("role", "in", ["owner", "manager"]).execute();
    for (const m of people) await notify(tx, { personId: m.person_id, companyId: who, category: "projects", kind: "project.step_unblocked", title: `${j.code} is unblocked`, body: `${j.title} · nothing it waits on is left undone.`, href: `/jobs/${j.code}` });
  }
}

for (const name of ["job.confirmed", "job.paid", "dispute.decided"]) {
  onEvent(name, "projects.unblock", async (e, tx) => {
    const done = await tx.selectFrom("jobs").select(["id", "project_id", "state"]).where("id", "=", e.subjectId).executeTakeFirst();
    if (!done?.project_id || !DONE.has(done.state)) return;
    const dependants = await tx.selectFrom("project_dependencies").select("job_id").where("project_id", "=", done.project_id).where("depends_on_job_id", "=", done.id).execute();
    await tellUnblocked(tx, dependants.map((d) => d.job_id));
  });
}
