// projects.create / addJob / removeJob / reorder / setDependency / removeDependency / inviteCompany / respondToInvite — SPEC §Projects · 1, 3, 4, 7, U1, U3
import { defineAct, did } from "@/core/act";
import { Refused, isDbError } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7, nextSequence, publicCode } from "@/core/ids";
import { notifyCompany } from "@/core/notify";
import type { Tx } from "@/core/db/client";
import type { Actor } from "@/core/session";
import { underCap, openProjectsOf, openProjectsNeeded, intoProject } from "@/core/plans";
import { tellUnblocked } from "../events";
import { CreateProjectInput, UpdateBriefInput, FromPlanInput, FromPiecesInput, ProjectJobInput, ReorderInput, DependencyInput, InviteInput, RespondInput, NEED_PROFILE } from "../schema";
import { headline } from "@/core/text";
import { plainWords } from "@/core/plain";
import type { BusinessProfile } from "../profile";
import { roleIn } from "../role-queries";

async function own(tx: Tx, actor: Actor, projectId: string) {
  const p = await tx.selectFrom("projects").selectAll().where("id", "=", projectId).forUpdate().executeTakeFirst();
  if (!p) throw new Refused("No such project.", "not-found");
  may(actor, "job.poster", { companyId: p.company_id });
  const r = await roleIn(p.id, actor, tx); // a member or a viewer named on the project does not run it, whatever their company role (Checklist 96)
  may(actor, "project.run", { role: r?.role ?? null, closed: r?.closed });
  return p;
}

export type Brief = { existingBusiness?: boolean; context?: string; profile?: BusinessProfile; references?: string[]; collaboratorIds?: string[] };

/** Only people who are members of the actor's own company can collaborate (client call 2026-11-07); no invitation is sent. */
async function keepCollaborators(tx: Tx, actor: Actor, projectId: string, ids: string[]) {
  const want = [...new Set(ids)];
  if (want.length) {
    const ok = await tx.selectFrom("memberships").select("person_id").where("company_id", "=", actor.companyId!).where("removed_at", "is", null).where("person_id", "in", want).execute();
    if (ok.length !== want.length) throw new Refused("A collaborator must be a member of your company.", "not-a-member");
  }
  await tx.deleteFrom("project_collaborators").where("project_id", "=", projectId).execute();
  for (const personId of want) await tx.insertInto("project_collaborators").values({ project_id: projectId, person_id: personId }).execute();
}

/** Make a project and attach jobs (used by the form and the Studio in one transaction). */
export async function createProject(tx: Tx, actor: Actor, input: { title: string; objective?: string; jobIds: string[] } & Brief) {
  may(actor, "job.post", null);
  await underCap(tx, actor.companyId!, "projects", () => openProjectsOf(tx, actor.companyId!), "open projects at once", openProjectsNeeded);
  const id = uuidv7();
  const code = publicCode("P", "RJ", await nextSequence(tx, "projects"));
  await tx.insertInto("projects").values({ id, code, company_id: actor.companyId!, title: plainWords(input.title) || input.title, objective: input.objective ? plainWords(input.objective) || input.objective : null, existing_business: !!input.existingBusiness, business_context: input.existingBusiness ? input.context || null : null, business_profile: input.existingBusiness && input.profile ? JSON.stringify(input.profile) : null, reference_links: JSON.stringify(input.references ?? []) }).execute();
  await keepCollaborators(tx, actor, id, input.collaboratorIds ?? []);
  for (const [i, jobId] of input.jobIds.entries()) await attach(tx, actor, id, jobId, i);
  return { id, code };
}

async function attach(tx: Tx, actor: Actor, projectId: string, jobId: string, position: number) {
  const job = await tx.selectFrom("jobs").select(["id", "company_id", "project_id", "state"]).where("id", "=", jobId).executeTakeFirst();
  if (!job || job.company_id !== actor.companyId) throw new Refused("Only your own jobs can go in your project.", "not-yours");
  if (job.project_id && job.project_id !== projectId) throw new Refused("That job is already in another project.", "in-project");
  if (job.state === "open" && job.project_id !== projectId) await intoProject(tx, actor.companyId!, projectId); // an open job opens the project
  await tx.insertInto("project_jobs").values({ project_id: projectId, job_id: jobId, position }).onConflict((oc) => oc.columns(["project_id", "job_id"]).doUpdateSet({ position })).execute();
  await tx.updateTable("jobs").set({ project_id: projectId }).where("id", "=", jobId).execute();
}

export const create = defineAct({
  name: "projects.create",
  input: CreateProjectInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const p = await createProject(tx, actor, input);
    await emit({ name: "project.created", subjectType: "project", subjectId: p.id, data: { code: p.code, jobs: input.jobIds.length } });
    return did(`Project ${p.code} made with ${input.jobIds.length} job${input.jobIds.length === 1 ? "" : "s"}.`, { href: `/projects/${p.code}`, shows: p });
  },
});

export const fromPlan = defineAct({
  name: "projects.fromPlan",
  input: FromPlanInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "job.post", null);
    const plan = await tx.selectFrom("studio_plans").select(["id", "objective", "project_id"]).where("id", "=", input.planId).where("company_id", "=", actor.companyId!).forUpdate().executeTakeFirst();
    if (!plan) throw new Refused("No such plan.", "not-found");
    if (plan.project_id) {
      const done = await tx.selectFrom("projects").select(["id", "code"]).where("id", "=", plan.project_id).executeTakeFirstOrThrow();
      return did(`Project ${done.code} is open.`, { href: `/projects/${done.code}`, shows: done });
    }
    // an empty project the plan's rows join when they are posted (studio.postPlan reads plan.project_id)
    const made = await createProject(tx, actor, { title: headline(plan.objective), objective: plan.objective, jobIds: [] });
    await tx.updateTable("studio_plans").set({ project_id: made.id }).where("id", "=", plan.id).execute();
    await emit({ name: "project.created", subjectType: "project", subjectId: made.id, data: { code: made.code, jobs: 0, studioPlanId: plan.id } });
    return did(`Project ${made.code} made from the plan.`, { href: `/projects/${made.code}`, shows: made });
  },
});

export const fromPieces = defineAct({
  name: "projects.fromPieces",
  input: FromPiecesInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "job.post", null);
    const ids = [...new Set(input.planIds)];
    const plans = await tx.selectFrom("studio_plans").select(["id", "objective", "project_id"]).where("id", "in", ids).where("company_id", "=", actor.companyId!)
      .where("person_id", "=", actor.personId).where("path", "=", "piece").orderBy("created_at").forUpdate().execute();
    if (plans.length !== ids.length) throw new Refused("Only pieces Pantara AI made for you can go in the project.", "not-found");
    const homes = [...new Set(plans.map((p) => p.project_id).filter((x): x is string => !!x))];
    if (homes.length > 1 || (homes.length === 1 && plans.some((p) => !p.project_id))) throw new Refused("Some of these pieces are already in another project.", "in-project");
    if (homes.length === 1) {
      const done = await tx.selectFrom("projects").select(["id", "code"]).where("id", "=", homes[0]!).executeTakeFirstOrThrow();
      return did(`They are already together in project ${done.code}.`, { href: `/projects/${done.code}`, shows: done });
    }
    const made = await createProject(tx, actor, { title: input.title, objective: plans.map((p) => p.objective).join("; ").slice(0, 4000), jobIds: [] });
    await tx.updateTable("studio_plans").set({ project_id: made.id }).where("id", "in", ids).where("company_id", "=", actor.companyId!).execute();
    await emit({ name: "project.created", subjectType: "project", subjectId: made.id, data: { code: made.code, jobs: 0, pieces: ids.length } });
    return did(`Project ${made.code} made with ${ids.length} piece${ids.length === 1 ? "" : "s"}.`, { href: `/projects/${made.code}`, shows: made });
  },
});

export const updateBrief = defineAct({
  name: "projects.updateBrief",
  input: UpdateBriefInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const p = await own(tx, actor, input.projectId);
    if (input.existingBusiness && !input.profile && !(p.existing_business && !p.business_profile)) throw new Refused(NEED_PROFILE, "input", { field: "profile" });
    await tx.updateTable("projects").set({ existing_business: input.existingBusiness, business_context: input.existingBusiness ? input.context || null : null, business_profile: input.existingBusiness && input.profile ? JSON.stringify(input.profile) : null, reference_links: JSON.stringify(input.references), updated_at: new Date() }).where("id", "=", p.id).execute();
    await keepCollaborators(tx, actor, p.id, input.collaboratorIds);
    await emit({ name: "project.changed", subjectType: "project", subjectId: p.id, data: { brief: true } });
    return did("Project details saved.", { href: `/projects/${p.code}` });
  },
});

export const addJob = defineAct({
  name: "projects.addJob",
  input: ProjectJobInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const p = await own(tx, actor, input.projectId);
    const n = await tx.selectFrom("project_jobs").select((eb) => eb.fn.countAll<number>().as("n")).where("project_id", "=", p.id).executeTakeFirstOrThrow();
    await attach(tx, actor, p.id, input.jobId, Number(n.n));
    await emit({ name: "project.changed", subjectType: "project", subjectId: p.id, data: { added: input.jobId } });
    return did("Added to the project.", { href: `/projects/${p.code}` });
  },
});

export const removeJob = defineAct({
  name: "projects.removeJob",
  input: ProjectJobInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const p = await own(tx, actor, input.projectId);
    // steps that waited on this job while it was undone are free once it leaves the project (gap P2-13)
    const waited = await tx.selectFrom("project_dependencies as d").innerJoin("jobs as x", "x.id", "d.depends_on_job_id").select("d.job_id").where("d.project_id", "=", p.id).where("d.depends_on_job_id", "=", input.jobId).where("x.state", "not in", ["confirmed", "paid"]).execute();
    await tx.deleteFrom("project_dependencies").where("project_id", "=", p.id).where((eb) => eb.or([eb("job_id", "=", input.jobId), eb("depends_on_job_id", "=", input.jobId)])).execute();
    await tx.deleteFrom("project_jobs").where("project_id", "=", p.id).where("job_id", "=", input.jobId).execute();
    await tx.updateTable("jobs").set({ project_id: null }).where("id", "=", input.jobId).where("project_id", "=", p.id).execute();
    await emit({ name: "project.changed", subjectType: "project", subjectId: p.id, data: { removed: input.jobId } });
    await tellUnblocked(tx, waited.map((w) => w.job_id));
    return did("Removed from the project; the job itself is untouched.", { href: `/projects/${p.code}` });
  },
});

export const reorder = defineAct({
  name: "projects.reorder",
  input: ReorderInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const p = await own(tx, actor, input.projectId);
    for (const [i, jobId] of input.jobIds.entries()) await tx.updateTable("project_jobs").set({ position: i }).where("project_id", "=", p.id).where("job_id", "=", jobId).execute();
    await emit({ name: "project.changed", subjectType: "project", subjectId: p.id, data: { order: input.jobIds } });
    return did("Order saved.", { href: `/projects/${p.code}` });
  },
});

export const setDependency = defineAct({
  name: "projects.setDependency",
  input: DependencyInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const p = await own(tx, actor, input.projectId);
    if (input.jobId === input.dependsOnJobId) throw new Refused("A job cannot wait on itself.", "self");
    const inProject = await tx.selectFrom("project_jobs").select("job_id").where("project_id", "=", p.id).where("job_id", "in", [input.jobId, input.dependsOnJobId]).execute();
    if (inProject.length !== 2) throw new Refused("Both jobs must be in this project.", "not-in-project");
    try {
      await tx.insertInto("project_dependencies").values({ project_id: p.id, job_id: input.jobId, depends_on_job_id: input.dependsOnJobId }).onConflict((oc) => oc.doNothing()).execute();
    } catch (e) {
      if (isDbError(e, { code: "23514", constraint: "project_dependencies_cycle" })) throw new Refused("That would make a loop. Pick a job that does not already wait on this one.", "cycle");
      throw e;
    }
    await emit({ name: "project.changed", subjectType: "project", subjectId: p.id, data: { dependency: [input.jobId, input.dependsOnJobId] } });
    // waiting on something undone starts a new blocked spell: the step is told again when it clears (gap P2-13)
    const on = await tx.selectFrom("jobs").select("state").where("id", "=", input.dependsOnJobId).executeTakeFirstOrThrow();
    if (!["confirmed", "paid"].includes(on.state)) await emit({ name: "project.step_blocked", subjectType: "job", subjectId: input.jobId, data: { project: p.code, on: input.dependsOnJobId } });
    return did("Dependency set.", { href: `/projects/${p.code}` });
  },
});

export const removeDependency = defineAct({
  name: "projects.removeDependency",
  input: DependencyInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const p = await own(tx, actor, input.projectId);
    const on = await tx.selectFrom("jobs").select("state").where("id", "=", input.dependsOnJobId).executeTakeFirst();
    const r = await tx.deleteFrom("project_dependencies").where("project_id", "=", p.id).where("job_id", "=", input.jobId).where("depends_on_job_id", "=", input.dependsOnJobId).executeTakeFirst();
    await emit({ name: "project.changed", subjectType: "project", subjectId: p.id, data: { undepend: [input.jobId, input.dependsOnJobId] } });
    // taking away an undone dependency may be what frees the step: it is told as if the dependency were done (gap P2-13)
    if (Number(r.numDeletedRows) && on && !["confirmed", "paid"].includes(on.state)) await tellUnblocked(tx, [input.jobId]);
    return did("Dependency removed.", { href: `/projects/${p.code}` });
  },
});

/** Days a company that declined a project is left alone before it may be invited into it again (27 S-9). */
export const REINVITE_DAYS = 30;

export const inviteCompany = defineAct({
  name: "projects.inviteCompany",
  input: InviteInput,
  requires: "company",
  rate: { gate: "invites", subject: (_, a) => a.companyId! },
  async run({ input, actor, tx, emit }) {
    const p = await own(tx, actor, input.projectId);
    if (input.companyId === actor.companyId) throw new Refused("That is your own company.", "self");
    const target = await tx.selectFrom("companies").select(["id", "name", "state"]).where("id", "=", input.companyId).executeTakeFirst();
    if (!target || target.state !== "active") throw new Refused("That company cannot join right now.", "bad-company");
    // a company that said no is not asked again, with a fresh note, for a while (27 S-9; SPEC §Messages · U1 consent)
    const no = await tx.selectFrom("events").select("at").where("name", "=", "project.declined").where("subject_type", "=", "project").where("subject_id", "=", p.id).where("actor_company_id", "=", target.id).orderBy("at", "desc").executeTakeFirst();
    const again = no ? new Date(new Date(no.at).getTime() + REINVITE_DAYS * 86400_000) : null;
    if (again && again > new Date()) throw new Refused(`${target.name} declined ${p.title}. It can be asked again from ${again.toISOString().slice(0, 10)}, or it can ask you to join.`, "declined");
    await tx.insertInto("project_members").values({ project_id: p.id, company_id: target.id, part: input.part, invited_by: actor.personId })
      .onConflict((oc) => oc.columns(["project_id", "company_id"]).doUpdateSet({ part: input.part, state: "invited", invited_by: actor.personId })).execute();
    const ev = await emit({ name: "project.invited", subjectType: "project", subjectId: p.id, data: { companyId: target.id, part: input.part } });
    await notifyCompany(tx, target.id, { category: "projects", kind: "project.invited", title: `${actor.companyName ?? "A company"} invites you into ${p.title}`, body: `Your part: ${input.part}`, href: `/projects/${p.code}`, names: [actor.companyName, p.title], eventId: ev.id });
    return did(`${target.name} invited as "${input.part}".`, { href: `/projects/${p.code}` });
  },
});

export const respondToInvite = defineAct({
  name: "projects.respondToInvite",
  input: RespondInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.edit", null);
    const m = await tx.selectFrom("project_members").selectAll().where("project_id", "=", input.projectId).where("company_id", "=", actor.companyId!).forUpdate().executeTakeFirst();
    if (!m) throw new Refused("No invitation to this project.", "not-found");
    if (m.state !== "invited") throw new Refused(`You already ${m.state}.`, "already-decided");
    await tx.updateTable("project_members").set({ state: input.decision === "join" ? "joined" : "left" }).where("project_id", "=", m.project_id).where("company_id", "=", m.company_id).execute();
    const p = await tx.selectFrom("projects").select(["code", "title", "company_id"]).where("id", "=", m.project_id).executeTakeFirstOrThrow();
    const ev = await emit({ name: input.decision === "join" ? "project.joined" : "project.declined", subjectType: "project", subjectId: m.project_id, data: { companyId: actor.companyId } });
    // the company that invited them hears the answer (26 N-18)
    const joined = input.decision === "join";
    await notifyCompany(tx, p.company_id, { category: "projects", kind: joined ? "project.joined" : "project.declined", title: `${actor.companyName ?? "A company"} ${joined ? "joined" : "declined"} ${p.title}`, body: joined ? `Their part: ${m.part}` : `The part "${m.part}" is open to offer to somebody else.`, href: `/projects/${p.code}`, names: [actor.companyName, p.title], eventId: ev.id });
    return did(input.decision === "join" ? "You are in the project." : "Declined.", { href: input.decision === "join" ? `/projects/${p.code}` : "/work" });
  },
});
