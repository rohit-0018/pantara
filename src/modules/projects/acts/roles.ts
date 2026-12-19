// Project roles (Checklist 96-97, design/58): projects.addPerson / removePerson / share / handOver / close / reopen / handBrick / unhandBrick /
// editBrick / suggestJob / decideSuggestion / comment. Each reads the actor's role on the project (role-queries roleIn) with the project's
// row locked, asks may() with it, writes and tells the Activity who did it. The owner is one person; managers run the project within the
// owner's limits; members work on the bricks given to them; viewers read what is shared and comment; an invited company works on its own
// bricks and adds its own people to them. People hired from the Market are not added here: they hold a job. Pantara AI is never a role.
import { z } from "zod";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may, type ProjectRole } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { notify, notifyCompany } from "@/core/notify";
import type { Tx } from "@/core/db/client";
import type { Actor } from "@/core/session";
import { roleIn, handsOf, SECTIONS, ROLE_LABEL, SECTION_LABEL, type RoleRead } from "../role-queries";

const id = z.string().uuid();
const Sections = z.array(z.enum(SECTIONS)).max(SECTIONS.length).default([]);

/** The project's row locked, and the actor's role on it. A project the actor is not on is not told apart from none. */
async function onProject(tx: Tx, actor: Actor, projectId: string): Promise<RoleRead> {
  const p = await tx.selectFrom("projects").select("id").where("id", "=", projectId).forUpdate().executeTakeFirst();
  const r = p ? await roleIn(p.id, actor, tx) : null;
  if (!r?.role) throw new Refused("No such project.", "not-found");
  return r;
}
const nameOf = async (tx: Tx, personId: string) => { const p = await tx.selectFrom("persons").select(["name", "email"]).where("id", "=", personId).executeTakeFirst(); return p ? p.name ?? p.email.split("@")[0]! : "Someone"; };
const listOf = (s: string[]) => (s.length ? s.map((x) => SECTION_LABEL[x as keyof typeof SECTION_LABEL] ?? x).join(", ") : "nothing beyond its own bricks");
const href = (r: RoleRead) => `/projects/${r.code}#people`;

export const addPerson = defineAct({
  name: "projects.addPerson",
  input: z.object({ projectId: id, email: z.string().trim().toLowerCase().email("Give the email they use on Pantara."), role: z.enum(["manager", "member", "viewer"]), sections: Sections }),
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const r = await onProject(tx, actor, input.projectId);
    may(actor, "project.people", { role: r.role, closed: r.closed, target: input.role });
    const person = await tx.selectFrom("persons").select(["id", "name", "email"]).where("email", "=", input.email).executeTakeFirst();
    if (!person) throw new Refused(`Nobody on Pantara uses ${input.email}. Ask them to join first, then add them.`, "no-person", { field: "email" });
    if (person.id === r.ownerId) throw new Refused("That is the project's owner.", "owner");
    const was = await tx.selectFrom("project_roles").select("role").where("project_id", "=", r.projectId).where("person_id", "=", person.id).forUpdate().executeTakeFirst();
    const m = await tx.selectFrom("memberships").select("role").where("person_id", "=", person.id).where("company_id", "=", r.companyId).where("removed_at", "is", null).executeTakeFirst();
    const now = was ? (was.role as ProjectRole) : m ? (await roleIn(r.projectId, { personId: person.id, companyId: r.companyId, role: m.role as Actor["role"] }, tx))?.role : null; // unnamed, a company manager reads as one (QA 18 Dec E-CR1)
    if (now) may(actor, "project.people", { role: r.role, closed: r.closed, target: now }); // taking a manager down is the owner's too
    // a manager acts for the company: they must already be an owner or a manager on it
    if (input.role === "manager") {
      if (!m || m.role === "viewer") throw new Refused("A manager acts for the company, so they must be an owner or a manager on its account first. Add them as a member instead.", "not-company");
    }
    const sections = input.role === "viewer" ? input.sections : [];
    await tx.insertInto("project_roles").values({ project_id: r.projectId, person_id: person.id, role: input.role, sections, added_by: actor.personId })
      .onConflict((oc) => oc.columns(["project_id", "person_id"]).doUpdateSet({ role: input.role, sections })).execute();
    const name = person.name ?? person.email.split("@")[0]!;
    const ev = await emit({ name: "project.person_added", subjectType: "project", subjectId: r.projectId, data: { personId: person.id, name, role: input.role, before: was?.role ?? null } });
    if (person.id !== actor.personId) await notify(tx, { personId: person.id, category: "projects", kind: "project.person_added", title: `You are a ${ROLE_LABEL[input.role].toLowerCase()} on ${r.title}`, body: input.role === "viewer" ? `You can read ${listOf(sections)} and comment.` : null, href: `/projects/${r.code}`, names: [r.title], eventId: ev.id });
    return did(was ? `${name} is now a ${ROLE_LABEL[input.role].toLowerCase()}.` : `${name} added as a ${ROLE_LABEL[input.role].toLowerCase()}.`, { href: href(r) });
  },
});

export const removePerson = defineAct({
  name: "projects.removePerson",
  input: z.object({ projectId: id, personId: id }),
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const r = await onProject(tx, actor, input.projectId);
    const was = await tx.selectFrom("project_roles").select("role").where("project_id", "=", r.projectId).where("person_id", "=", input.personId).forUpdate().executeTakeFirst();
    may(actor, "project.people", { role: r.role, closed: r.closed, target: (was?.role ?? "member") as ProjectRole });
    if (!was) throw new Refused("They are not named on this project.", "not-found");
    await tx.deleteFrom("project_roles").where("project_id", "=", r.projectId).where("person_id", "=", input.personId).execute();
    await tx.deleteFrom("project_brick_hands").where("project_id", "=", r.projectId).where("person_id", "=", input.personId).execute();
    const name = await nameOf(tx, input.personId);
    await emit({ name: "project.person_removed", subjectType: "project", subjectId: r.projectId, data: { personId: input.personId, name, role: was.role } });
    return did(`${name} is off the project. Bricks given to them go back to the managers.`, { href: href(r) });
  },
});

export const share = defineAct({
  name: "projects.share",
  input: z.object({ projectId: id, personId: id.optional(), companyId: id.optional(), sections: Sections }).refine((x) => !!x.personId !== !!x.companyId, "Share with one viewer or one company."),
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const r = await onProject(tx, actor, input.projectId);
    may(actor, "project.own", { role: r.role, closed: r.closed });
    if (input.personId) {
      const row = await tx.selectFrom("project_roles").select("role").where("project_id", "=", r.projectId).where("person_id", "=", input.personId).forUpdate().executeTakeFirst();
      if (row?.role !== "viewer") throw new Refused("Sections are shared with viewers; members see the plans and the business memory already.", "not-viewer");
      await tx.updateTable("project_roles").set({ sections: input.sections }).where("project_id", "=", r.projectId).where("person_id", "=", input.personId).execute();
    } else {
      const row = await tx.selectFrom("project_members").select("state").where("project_id", "=", r.projectId).where("company_id", "=", input.companyId!).forUpdate().executeTakeFirst();
      if (!row || row.state === "left") throw new Refused("That company is not on the project.", "not-found");
      await tx.updateTable("project_members").set({ sections: input.sections }).where("project_id", "=", r.projectId).where("company_id", "=", input.companyId!).execute();
    }
    const who = input.personId ? await nameOf(tx, input.personId) : (await tx.selectFrom("companies").select("name").where("id", "=", input.companyId!).executeTakeFirstOrThrow()).name;
    await emit({ name: "project.shared", subjectType: "project", subjectId: r.projectId, data: { personId: input.personId ?? null, companyId: input.companyId ?? null, name: who, sections: input.sections } });
    return did(`${who} now sees ${listOf(input.sections)}.`, { href: href(r) });
  },
});

export const handOver = defineAct({
  name: "projects.handOver",
  input: z.object({ projectId: id, personId: id }),
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const r = await onProject(tx, actor, input.projectId);
    may(actor, "project.own", { role: r.role, closed: r.closed });
    if (input.personId === actor.personId) throw new Refused("You own it already.", "self");
    const m = await tx.selectFrom("memberships").select("role").where("person_id", "=", input.personId).where("company_id", "=", r.companyId).where("removed_at", "is", null).executeTakeFirst();
    if (!m || m.role === "viewer") throw new Refused("The new owner pays and signs for the company, so they must be an owner or a manager on its account.", "not-company");
    // the old owner stays on as a manager; the one-owner index holds the swap to one row at a time
    await tx.deleteFrom("project_roles").where("project_id", "=", r.projectId).where("role", "=", "owner").execute();
    await tx.insertInto("project_roles").values({ project_id: r.projectId, person_id: input.personId, role: "owner", added_by: actor.personId })
      .onConflict((oc) => oc.columns(["project_id", "person_id"]).doUpdateSet({ role: "owner", sections: [] })).execute();
    await tx.insertInto("project_roles").values({ project_id: r.projectId, person_id: actor.personId, role: "manager", added_by: actor.personId })
      .onConflict((oc) => oc.columns(["project_id", "person_id"]).doUpdateSet({ role: "manager" })).execute();
    const name = await nameOf(tx, input.personId);
    const ev = await emit({ name: "project.handed_over", subjectType: "project", subjectId: r.projectId, data: { personId: input.personId, name } });
    await notify(tx, { personId: input.personId, category: "projects", kind: "project.handed_over", title: `${r.title} is yours now`, body: "You are its owner: you decide how it pays, its limits and who manages it.", href: `/projects/${r.code}`, names: [r.title], eventId: ev.id });
    return did(`${name} owns ${r.title} now. You stay on as a manager.`, { href: href(r) });
  },
});

/** Where a job is with work or money still on it: a project closes only when none is. */
const BUSY = ["accepted", "delivered", "disputed"];

export const close = defineAct({
  name: "projects.close",
  input: z.object({ projectId: id }),
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const r = await onProject(tx, actor, input.projectId);
    may(actor, "project.own", { role: r.role, closed: r.closed });
    const busy = await tx.selectFrom("project_jobs as pj").innerJoin("jobs as j", "j.id", "pj.job_id").select("j.code").where("pj.project_id", "=", r.projectId)
      .where((eb) => eb.or([eb("j.state", "in", BUSY), eb.exists(eb.selectFrom("holds as h").select("h.job_id").whereRef("h.job_id", "=", "j.id").where("h.state", "in", ["pending", "held", "frozen"]))])).execute();
    if (busy.length) throw new Refused(`${r.title} cannot close while ${busy.map((b) => b.code).join(", ")} ${busy.length === 1 ? "is" : "are"} being worked on or ${busy.length === 1 ? "has" : "have"} money held. Finish ${busy.length === 1 ? "it" : "them"} first.`, "in-progress");
    await tx.updateTable("projects").set({ closed_at: new Date(), closed_by: actor.personId }).where("id", "=", r.projectId).execute();
    const ev = await emit({ name: "project.closed", subjectType: "project", subjectId: r.projectId, data: { code: r.code } });
    const told = await tx.selectFrom("project_members").select("company_id").where("project_id", "=", r.projectId).where("state", "=", "joined").execute();
    for (const m of told) await notifyCompany(tx, m.company_id, { category: "projects", kind: "project.closed", title: `${r.title} is closed`, body: "It can still be read; nothing more is done in it.", href: `/projects/${r.code}`, names: [r.title], eventId: ev.id });
    return did(`${r.title} is closed. Everyone on it can still read it; you can open it again.`, { href: `/projects/${r.code}` });
  },
});

export const reopen = defineAct({
  name: "projects.reopen",
  input: z.object({ projectId: id }),
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const r = await onProject(tx, actor, input.projectId);
    may(actor, "project.own", { role: r.role, closed: false });
    if (!r.closed) return did(`${r.title} is open.`, { href: `/projects/${r.code}` });
    await tx.updateTable("projects").set({ closed_at: null, closed_by: null }).where("id", "=", r.projectId).execute();
    await emit({ name: "project.reopened", subjectType: "project", subjectId: r.projectId, data: { code: r.code } });
    return did(`${r.title} is open again.`, { href: `/projects/${r.code}` });
  },
});

const Brick = { projectId: id, planId: id.optional(), seq: z.number().int().min(1).max(60).optional(), jobId: id.optional() };
const oneBrick = (x: { planId?: string; seq?: number; jobId?: string }) => (x.planId && x.seq ? !x.jobId : !!x.jobId && !x.planId && !x.seq);
const ONE_BRICK = "Name one brick: a plan's row or a job.";

/** The brick on this project, as its title: a plan's row (the plan must be the project's) or a job in it. */
async function brickOf(tx: Tx, projectId: string, b: { planId?: string; seq?: number; jobId?: string }, lock = false) {
  if (b.jobId) {
    const j = await tx.selectFrom("project_jobs as pj").innerJoin("jobs as j", "j.id", "pj.job_id").select(["j.id", "j.title"]).where("pj.project_id", "=", projectId).where("j.id", "=", b.jobId).executeTakeFirst();
    if (!j) throw new Refused("That job is not in this project.", "not-found");
    return { title: j.title, plan: null };
  }
  const q = tx.selectFrom("studio_plans").select(["id", "rows", "company_id"]).where("id", "=", b.planId!).where("project_id", "=", projectId);
  const plan = await (lock ? q.forUpdate() : q).executeTakeFirst();
  const row = plan && ((Array.isArray(plan.rows) ? plan.rows : []) as { seq: number; title: string; postedJobId?: string | null }[]).find((x) => x.seq === b.seq);
  if (!plan || !row) throw new Refused("That brick is not in this project's plans.", "not-found");
  return { title: row.title, plan, row };
}

export const handBrick = defineAct({
  name: "projects.handBrick",
  input: z.object({ ...Brick, personId: id.optional(), companyId: id.optional() }).refine(oneBrick, ONE_BRICK).refine((x) => !!x.personId !== !!x.companyId, "Give it to one person or one company."),
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const r = await onProject(tx, actor, input.projectId);
    const b = await brickOf(tx, r.projectId, input);
    if (r.role === "company") {
      // an invited company adds its own people, and only to its own bricks
      const mine = await handsOf(r.projectId, actor, tx);
      const its = input.jobId ? mine.jobs.has(input.jobId) : mine.rows.has(`${input.planId}:${input.seq}`);
      const own = !!input.personId && !!(await tx.selectFrom("memberships").select("person_id").where("person_id", "=", input.personId).where("company_id", "=", actor.companyId!).where("removed_at", "is", null).executeTakeFirst());
      may(actor, "project.people", { role: r.role, closed: r.closed, target: "member", ownPeople: its && own });
    } else {
      may(actor, "project.run", { role: r.role, closed: r.closed });
      if (input.personId) {
        const on = await roleIn(r.projectId, { personId: input.personId, companyId: null, role: null }, tx);
        const team = await tx.selectFrom("memberships").select("person_id").where("person_id", "=", input.personId).where("company_id", "=", r.companyId).where("removed_at", "is", null).executeTakeFirst();
        if (!on?.role && !team) throw new Refused("Add them to the project first, then give them bricks.", "not-on-project");
        if (on?.role === "viewer") throw new Refused("A viewer changes nothing. Make them a member first, then give them bricks.", "viewer");
      } else {
        const m = await tx.selectFrom("project_members").select("state").where("project_id", "=", r.projectId).where("company_id", "=", input.companyId!).executeTakeFirst();
        if (m?.state !== "joined") throw new Refused("That company has not joined the project.", "not-on-project");
      }
    }
    await tx.insertInto("project_brick_hands").values({ id: uuidv7(), project_id: r.projectId, plan_id: input.jobId ? null : input.planId!, seq: input.jobId ? null : input.seq!, job_id: input.jobId ?? null, person_id: input.personId ?? null, company_id: input.companyId ?? null, added_by: actor.personId })
      .onConflict((oc) => oc.doNothing()).execute();
    const who = input.personId ? await nameOf(tx, input.personId) : (await tx.selectFrom("companies").select("name").where("id", "=", input.companyId!).executeTakeFirstOrThrow()).name;
    const ev = await emit({ name: "project.brick_handed", subjectType: "project", subjectId: r.projectId, data: { title: b.title, name: who, personId: input.personId ?? null, companyId: input.companyId ?? null } });
    if (input.personId && input.personId !== actor.personId) await notify(tx, { personId: input.personId, category: "projects", kind: "project.brick_handed", title: `"${b.title}" is given to you`, body: r.title, href: `/projects/${r.code}#people`, names: [b.title, r.title], eventId: ev.id });
    return did(`"${b.title}" is given to ${who}.`, { href: href(r) });
  },
});

export const unhandBrick = defineAct({
  name: "projects.unhandBrick",
  input: z.object({ projectId: id, handId: id }),
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const r = await onProject(tx, actor, input.projectId);
    const h = await tx.selectFrom("project_brick_hands").selectAll().where("id", "=", input.handId).where("project_id", "=", r.projectId).forUpdate().executeTakeFirst();
    // an invited company takes back what it gave its own people; the rest is the managers'
    const theirs = r.role === "company" && !!h?.person_id && !!(await tx.selectFrom("memberships").select("person_id").where("person_id", "=", h.person_id).where("company_id", "=", actor.companyId!).where("removed_at", "is", null).executeTakeFirst());
    if (r.role === "company") may(actor, "project.people", { role: r.role, closed: r.closed, target: "member", ownPeople: theirs });
    else may(actor, "project.run", { role: r.role, closed: r.closed });
    if (!h) throw new Refused("That brick is not given to anyone.", "not-found");
    await tx.deleteFrom("project_brick_hands").where("id", "=", h.id).execute();
    const b = await brickOf(tx, r.projectId, { planId: h.plan_id ?? undefined, seq: h.seq ?? undefined, jobId: h.job_id ?? undefined }).catch(() => ({ title: "A brick" }));
    await emit({ name: "project.brick_unhanded", subjectType: "project", subjectId: r.projectId, data: { title: b.title } });
    return did(`"${b.title}" is taken back.`, { href: href(r) });
  },
});

export const editBrick = defineAct({
  name: "projects.editBrick",
  input: z.object({ projectId: id, planId: id, seq: z.number().int().min(1).max(60), title: z.string().trim().min(3).max(160).optional(), scope: z.string().trim().max(600).nullable().optional(), criteria: z.array(z.string().trim().min(1).max(300)).min(1).max(20).optional() }),
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const r = await onProject(tx, actor, input.projectId);
    const hands = await handsOf(r.projectId, actor, tx);
    may(actor, "project.brick", { role: r.role, closed: r.closed, hand: hands.rows.has(`${input.planId}:${input.seq}`) });
    const b = await brickOf(tx, r.projectId, input, true);
    if (!b.plan || !b.row) throw new Refused("That brick is not in this project's plans.", "not-found");
    if (b.row.postedJobId) throw new Refused("It is posted: what it asks is on its job page now, changed there by the people running the project.", "posted");
    const rows = (b.plan.rows as Record<string, unknown>[]).map((x) => (x.seq === input.seq ? { ...x, ...(input.title && { title: input.title, workTitle: null }), ...(input.scope !== undefined && { scope: input.scope }), ...(input.criteria && { criteria: input.criteria }) } : x));
    await tx.updateTable("studio_plans").set({ rows: JSON.stringify(rows), updated_at: new Date() }).where("id", "=", b.plan.id).execute();
    const changed = [input.title && "its title", input.scope !== undefined && "its draft", input.criteria && "its checklist"].filter(Boolean) as string[];
    await emit({ name: "project.brick_edited", subjectType: "project", subjectId: r.projectId, data: { title: input.title ?? b.title, planId: b.plan.id, seq: input.seq, changed } });
    return did(`"${input.title ?? b.title}" saved${changed.length ? `: ${changed.join(", ")}` : ""}.`, { href: `/projects/${r.code}/plans/${b.plan.id}#brick-${input.seq}` });
  },
});

export const suggestJob = defineAct({
  name: "projects.suggestJob",
  input: z.object({ projectId: id, title: z.string().trim().min(3).max(160), why: z.string().trim().max(400).optional() }),
  requires: "company",
  rate: { gate: "invites", subject: (_, a) => a.personId },
  async run({ input, actor, tx, emit }) {
    const r = await onProject(tx, actor, input.projectId);
    may(actor, "project.suggest", { role: r.role, closed: r.closed });
    const sid = uuidv7();
    await tx.insertInto("project_job_suggestions").values({ id: sid, project_id: r.projectId, by_person_id: actor.personId, title: input.title, why: input.why || null }).execute();
    const ev = await emit({ name: "project.job_suggested", subjectType: "project", subjectId: r.projectId, data: { suggestionId: sid, title: input.title } });
    if (r.ownerId && r.ownerId !== actor.personId) await notify(tx, { personId: r.ownerId, category: "projects", kind: "project.job_suggested", title: `A job is suggested for ${r.title}`, body: input.title, quoted: true, href: `/projects/${r.code}#todo`, names: [r.title], eventId: ev.id });
    return did(r.role === "owner" || r.role === "manager" ? "Suggested. It is on the to-do list." : "Suggested. It waits on the to-do list for the owner or a manager.", { href: `/projects/${r.code}` });
  },
});

export const decideSuggestion = defineAct({
  name: "projects.decideSuggestion",
  input: z.object({ suggestionId: id, decision: z.enum(["take", "dismiss"]) }),
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const s = await tx.selectFrom("project_job_suggestions").selectAll().where("id", "=", input.suggestionId).forUpdate().executeTakeFirst();
    if (!s) throw new Refused("No such suggestion.", "not-found");
    const r = await onProject(tx, actor, s.project_id);
    may(actor, "project.run", { role: r.role, closed: r.closed });
    if (s.state !== "waiting") return did(`Already ${s.state === "taken" ? "added" : "set aside"}.`, { href: `/projects/${r.code}#todo` });
    let where = `/projects/${r.code}#todo`;
    if (input.decision === "take") {
      // it joins the project's newest plan as a brick to price and post, in that plan's first field
      const plan = await tx.selectFrom("studio_plans").select(["id", "rows"]).where("project_id", "=", r.projectId).orderBy("created_at", "desc").forUpdate().executeTakeFirst();
      const rows = (Array.isArray(plan?.rows) ? plan.rows : []) as { seq: number; fieldId?: string; currency?: string }[];
      if (!plan || !rows.length) throw new Refused("Make a plan for the project first; the suggestion joins it as a brick.", "no-plan");
      const seq = Math.max(...rows.map((x) => x.seq)) + 1;
      if (seq > 60) throw new Refused("That plan is full. Start another plan and add it there.", "full");
      await tx.updateTable("studio_plans").set({ rows: JSON.stringify([...rows, { seq, title: s.title, fieldId: rows[0]!.fieldId, currency: rows[0]!.currency ?? "GBP", criteria: [], scope: s.why, dependsOn: [], by: "market", price: null }]), updated_at: new Date() }).where("id", "=", plan.id).execute();
      where = `/projects/${r.code}/plans/${plan.id}#brick-${seq}`;
    }
    await tx.updateTable("project_job_suggestions").set({ state: input.decision === "take" ? "taken" : "dismissed", decided_by: actor.personId }).where("id", "=", s.id).execute();
    const ev = await emit({ name: "project.suggestion_decided", subjectType: "project", subjectId: r.projectId, data: { suggestionId: s.id, title: s.title, decision: input.decision } });
    if (s.by_person_id !== actor.personId) await notify(tx, { personId: s.by_person_id, category: "projects", kind: "project.suggestion_decided", title: input.decision === "take" ? `Your suggestion is in ${r.title}` : `Your suggestion was set aside`, body: s.title, quoted: true, href: `/projects/${r.code}`, names: [r.title], eventId: ev.id });
    return did(input.decision === "take" ? `"${s.title}" is a brick now: price it and post it from its plan.` : `"${s.title}" set aside.`, { href: where });
  },
});

export const comment = defineAct({
  name: "projects.comment",
  input: z.object({ projectId: id, body: z.string().trim().min(1, "Write something first.").max(1000) }),
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const r = await onProject(tx, actor, input.projectId);
    may(actor, "project.comment", { role: r.role, closed: r.closed });
    const cid = uuidv7();
    await tx.insertInto("project_comments").values({ id: cid, project_id: r.projectId, by_person_id: actor.personId, body: input.body }).execute();
    const ev = await emit({ name: "project.commented", subjectType: "project", subjectId: r.projectId, data: { commentId: cid } });
    if (r.ownerId && r.ownerId !== actor.personId) await notify(tx, { personId: r.ownerId, category: "projects", kind: "project.commented", title: `${actor.personName ?? "Someone"} commented on ${r.title}`, body: input.body.slice(0, 200), quoted: true, href: `/projects/${r.code}#people`, names: [actor.personName, r.title], eventId: ev.id });
    return did("Comment added.", { href: href(r) });
  },
});
