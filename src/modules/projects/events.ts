// A step becoming unblocked raises one notification to whoever holds it (SPEC §Projects · 6, U2): when what it waited on is done, and
// when the owner takes away what blocked it (a dependency or a job removed, gap P2-13). Once per blocked spell, not once ever: a step
// blocked again by a new dependency is told again when that clears.
import { onEvent } from "@/core/events";
import { notifyCompany } from "@/core/notify";
import type { Tx } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { fmt } from "@/core/money";
import { potsFor } from "./pot-queries";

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
    await notifyCompany(tx, who, { category: "projects", kind: "project.step_unblocked", title: `${j.code} is unblocked · ${j.title.slice(0, 40)}`, body: `${j.title} · nothing it waits on is left undone.`, href: `/jobs/${j.code}` });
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

// A pot at 80% warns the owner once a period (Checklist 45.4): checked when a job is posted, alone (job.posted, its project_id) or from a
// plan (studio.posted, after the plan's rows carry the job). A job's price and Pantara's fee count from posting (item 11).
export async function warnPots(tx: Tx, projectId: string) {
  const p = await tx.selectFrom("projects").select(["id", "code", "title", "company_id"]).where("id", "=", projectId).executeTakeFirst();
  if (!p) return;
  const { pots } = await potsFor(tx, p.id, p.company_id);
  for (const pot of pots) {
    if (!pot.figures.warn || pot.warnedFor === pot.periodNow) continue;
    await tx.updateTable("project_pots").set({ warned_for: pot.periodNow }).where("id", "=", pot.id).execute();
    const pct = Math.round(pot.figures.share * 100);
    await notifyCompany(tx, p.company_id, { category: "projects", kind: "pot.warning", title: `${pot.name} is at ${pct}%`, body: `${p.title} · ${pot.name} has ${fmt(pot.figures.left < 0n ? 0n : pot.figures.left, pot.currency)} left${pot.period === "month" ? " this month" : ""}.`, href: `/projects/${p.code}#pots` }, { roles: ["owner"] });
  }
}
onEvent("job.posted", "projects.potWarning", async (e, tx) => {
  const j = await tx.selectFrom("jobs").select("project_id").where("id", "=", e.subjectId).executeTakeFirst();
  if (j?.project_id) await warnPots(tx, j.project_id);
});
onEvent("studio.posted", "projects.potWarningPlan", async (e, tx) => {
  const code = (e.data as { project?: string | null } | null)?.project;
  if (!code) return;
  const p = await tx.selectFrom("projects").select("id").where("code", "=", code).executeTakeFirst();
  if (p) await warnPots(tx, p.id);
});
