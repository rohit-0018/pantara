// Project roles (Checklist 96-97, design/58): who a person is on one project, read from stored rows. One owner per project (project_roles);
// a person named on the project has the role written there; anyone else from the project's company reads as its company role says (an owner
// or a manager runs it as a manager, a viewer reads); a joined company is "company". People hired from the Market are not on the project:
// they hold a job and read its page. Pantara AI is never a role; it acts within the owner's rules.
import { sql } from "kysely";
import { db, type Db } from "@/core/db/client";
import type { Actor } from "@/core/session";
import type { ProjectRole, ProjectSubject } from "@/core/authz";

export const SECTIONS = ["plans", "memory", "money", "activity", "files"] as const;
export type Section = (typeof SECTIONS)[number];
export const SECTION_LABEL: Record<Section, string> = { plans: "Plans", memory: "Business memory", money: "Money", activity: "Activity", files: "Documents" };

export const ROLE_LABEL: Record<ProjectRole, string> = { owner: "Owner", manager: "Manager", member: "Member", viewer: "Viewer", company: "Invited company" };
export const ROLE_DOES: Record<ProjectRole, string> = {
  owner: "Can do everything. Only the owner changes how the project pays, raises limits, adds or removes managers, and hands over or closes the project.",
  manager: "Runs the project day to day: plans and bricks, posting and approving jobs, the to-do list and inviting people, within the owner's limits.",
  member: "Works on the bricks given to them, uses the chat and suggests new jobs. Sees the plans and the business memory, and prices only on their own bricks.",
  viewer: "Reads what the owner shares and can comment. Changes nothing.",
  company: "Sees only what is shared with it and its own bricks, and can add its own people to those bricks.",
};

export type RoleRead = ProjectSubject & { projectId: string; companyId: string; code: string; title: string; ownerId: string | null; sections: Section[]; explicit: boolean };

/** This person's role on the project, with the sections shared with them and whether the project is closed. null when there is no project. */
export async function roleIn(projectId: string, actor: Pick<Actor, "personId" | "companyId" | "role"> | null, t: Db = db()): Promise<RoleRead | null> {
  const p = await t.selectFrom("projects").select(["id", "code", "title", "company_id", "closed_at"]).where("id", "=", projectId).executeTakeFirst();
  if (!p) return null;
  const [named, owner, joined] = await Promise.all([
    actor?.personId ? t.selectFrom("project_roles").select(["role", "sections"]).where("project_id", "=", p.id).where("person_id", "=", actor.personId).executeTakeFirst() : undefined,
    t.selectFrom("project_roles as r").select("r.person_id").where("r.project_id", "=", p.id).where("r.role", "=", "owner") // an owner who left the company is none (QA 18 Dec E-CR2)
      .where((eb) => eb.exists(eb.selectFrom("memberships as m").select("m.person_id").whereRef("m.person_id", "=", "r.person_id").where("m.company_id", "=", p.company_id).where("m.removed_at", "is", null).where("m.role", "in", ["owner", "manager"]))).executeTakeFirst(),
    actor?.companyId && actor.companyId !== p.company_id ? t.selectFrom("project_members").select("sections").where("project_id", "=", p.id).where("company_id", "=", actor.companyId).where("state", "=", "joined").executeTakeFirst() : undefined,
  ]);
  const base = { projectId: p.id, companyId: p.company_id, code: p.code, title: p.title, ownerId: owner?.person_id ?? null, closed: !!p.closed_at };
  const own = actor?.companyId === p.company_id;
  // a named role holds only for a person still on the project's company, or one named from outside it; a manager acts for the company,
  // so a named manager who lost their company role reads as a viewer
  if (named) {
    const role = (!owner && own && actor?.role === "owner" ? "owner" : named.role) as ProjectRole;
    const fits = role === "owner" || role === "manager" ? own && (actor?.role === "owner" || actor?.role === "manager") : true;
    return { ...base, role: fits ? role : own ? "viewer" : null, sections: named.sections as Section[], explicit: true };
  }
  // a project with no owner named yet is its company's owners' (a row made before 0167 found none to name)
  if (own) return { ...base, role: actor?.role === "owner" && !owner ? "owner" : actor?.role === "owner" || actor?.role === "manager" ? "manager" : "viewer", sections: actor?.role === "viewer" ? [...SECTIONS] : [], explicit: false };
  if (joined) return { ...base, role: "company", sections: joined.sections as Section[], explicit: false };
  return { ...base, role: null, sections: [], explicit: false };
}

/** The bricks given to this person or to their company on the project: plan rows as "planId:seq", jobs by id. */
export async function handsOf(projectId: string, actor: Pick<Actor, "personId" | "companyId">, t: Db = db()): Promise<{ rows: Set<string>; jobs: Set<string> }> {
  const hands = await t.selectFrom("project_brick_hands").select(["plan_id", "seq", "job_id"]).where("project_id", "=", projectId)
    .where((eb) => eb.or([eb("person_id", "=", actor.personId), ...(actor.companyId ? [eb("company_id", "=", actor.companyId)] : [])])).execute();
  const rows = new Set(hands.filter((h) => h.plan_id).map((h) => `${h.plan_id}:${h.seq}`));
  // a plan row given to someone is the same brick once posted: its job is theirs too
  const posted = rows.size ? await t.selectFrom("studio_plans").select(["id", "rows"]).where("id", "in", [...new Set(hands.filter((h) => h.plan_id).map((h) => h.plan_id!))]).execute() : [];
  const jobs = new Set(hands.filter((h) => h.job_id).map((h) => h.job_id!));
  for (const p of posted) for (const r of (Array.isArray(p.rows) ? p.rows : []) as { seq: number; postedJobId?: string | null }[]) if (r.postedJobId && rows.has(`${p.id}:${r.seq}`)) jobs.add(r.postedJobId);
  return { rows, jobs };
}

export type PersonOnProject = { personId: string; name: string; email: string | null; role: ProjectRole; sections: Section[]; named: boolean; bricks: number; company: string | null };

/** Everyone on the project, for its Members panel: the owner first, then managers, members, viewers; then the invited companies. Emails only
 *  to those who run the project. */
export async function peopleOn(projectId: string, viewer: Pick<Actor, "personId" | "companyId" | "role">): Promise<{ me: RoleRead; people: PersonOnProject[]; companies: { id: string; name: string; state: string; sections: Section[]; bricks: number }[] } | null> {
  const me = await roleIn(projectId, viewer);
  if (!me?.role) return null;
  const runs = me.role === "owner" || me.role === "manager";
  const [named, team, companies, hands] = await Promise.all([
    db().selectFrom("project_roles as r").innerJoin("persons as p", "p.id", "r.person_id").select(["p.id", "p.name", "p.email", "r.role", "r.sections",
      sql<string | null>`(select c.name from memberships m join companies c on c.id = m.company_id where m.person_id = p.id and m.removed_at is null order by m.created_at limit 1)`.as("company")])
      .where("r.project_id", "=", projectId).execute(),
    db().selectFrom("memberships as m").innerJoin("persons as p", "p.id", "m.person_id").select(["p.id", "p.name", "p.email", "m.role"]).where("m.company_id", "=", me.companyId).where("m.removed_at", "is", null).orderBy("m.created_at").execute(),
    db().selectFrom("project_members as pm").innerJoin("companies as c", "c.id", "pm.company_id").select(["c.id", "c.name", "pm.state", "pm.sections"]).where("pm.project_id", "=", projectId).where("pm.state", "in", ["invited", "joined"]).execute(),
    db().selectFrom("project_brick_hands").select(["person_id", "company_id"]).where("project_id", "=", projectId).execute(),
  ]);
  const count = (k: "person_id" | "company_id", id: string) => hands.filter((h) => h[k] === id).length;
  const people: PersonOnProject[] = named.map((n) => ({ personId: n.id, name: n.name ?? n.email.split("@")[0]!, email: runs ? n.email : null, role: n.role as ProjectRole, sections: n.sections as Section[], named: true, bricks: count("person_id", n.id), company: n.company }));
  for (const t of team) if (!named.some((n) => n.id === t.id)) people.push({ personId: t.id, name: t.name ?? t.email.split("@")[0]!, email: runs ? t.email : null, role: t.role === "viewer" ? "viewer" : "manager", sections: [], named: false, bricks: count("person_id", t.id), company: null });
  const order: Record<ProjectRole, number> = { owner: 0, manager: 1, member: 2, viewer: 3, company: 4 };
  people.sort((a, b) => order[a.role] - order[b.role] || a.name.localeCompare(b.name));
  return { me, people, companies: companies.map((c) => ({ id: c.id, name: c.name, state: c.state, sections: c.sections as Section[], bricks: count("company_id", c.id) })) };
}
