// Who's on it (Checklist 49): the owner as CEO, Pantara AI, the company's own team with their roles, and every company working on the
// project now (holding one of its jobs) or invited to it, each with their record. People hired from the Market are not project members
// (Checklist 97); they show here as the company that holds the job. Read from stored rows; the project's own company sees the team.
import { db } from "@/core/db/client";
import type { Actor } from "@/core/session";

export type WhoRow = { key: string; name: string; role: string; does: string; href: string | null; score: number | null };

const ROLE: Record<string, string> = { owner: "Owner (CEO)", manager: "Manager", viewer: "Viewer" };
const WORKING = ["accepted", "delivered", "disputed"];

export async function whoOf(project: { id: string; company_id: string }, actor: Actor): Promise<WhoRow[]> {
  const own = actor.companyId === project.company_id;
  const [co, team, holders, invited] = await Promise.all([
    db().selectFrom("companies").select(["name", "handle", "score"]).where("id", "=", project.company_id).executeTakeFirst(),
    own ? db().selectFrom("memberships as m").innerJoin("persons as p", "p.id", "m.person_id").select(["p.id", "p.name", "p.email", "m.role"]).where("m.company_id", "=", project.company_id).where("m.removed_at", "is", null).orderBy("m.created_at").execute() : [],
    db().selectFrom("jobs as j").innerJoin("project_jobs as pj", "pj.job_id", "j.id").innerJoin("companies as c", "c.id", "j.holder_company_id")
      .select(["c.id", "c.name", "c.handle", "c.score", "j.title"]).where("pj.project_id", "=", project.id).where("j.state", "in", WORKING).where("j.holder_company_id", "<>", project.company_id).execute(),
    db().selectFrom("project_members as pm").innerJoin("companies as c", "c.id", "pm.company_id").select(["c.id", "c.name", "c.handle", "c.score", "pm.state", "pm.part"]).where("pm.project_id", "=", project.id).where("pm.state", "in", ["invited", "joined"]).execute(),
  ]);
  const handle = co?.handle ?? null;
  const out: WhoRow[] = [];
  const owners = team.filter((t) => t.role === "owner");
  if (owners.length) for (const o of owners) out.push({ key: `p:${o.id}`, name: o.name ?? o.email.split("@")[0]!, role: ROLE.owner!, does: "Decides, signs off and holds the money.", href: handle ? `/record/${handle}/people/${o.id}` : null, score: null });
  else out.push({ key: "owner", name: co?.name ?? "The owner", role: ROLE.owner!, does: "Decides, signs off and holds the money.", href: handle ? `/record/${handle}` : null, score: co?.score ?? null });
  out.push({ key: "ai", name: "Pantara AI", role: "Acts within your rules", does: "Makes pieces, writes briefs and suggests ideas; it never signs, hires or spends past your limits.", href: null, score: null });
  for (const t of team.filter((x) => x.role !== "owner")) out.push({ key: `p:${t.id}`, name: t.name ?? t.email.split("@")[0]!, role: ROLE[t.role] ?? t.role, does: t.role === "manager" ? "Runs the project day to day, within your limits." : "Reads what is shared.", href: handle ? `/record/${handle}/people/${t.id}` : null, score: null });
  const byCo = new Map<string, { name: string; handle: string | null; score: number | null; jobs: string[] }>();
  for (const h of holders) { const c = byCo.get(h.id) ?? { name: h.name, handle: h.handle, score: h.score, jobs: [] }; c.jobs.push(h.title); byCo.set(h.id, c); }
  for (const [id, c] of byCo) out.push({ key: `c:${id}`, name: c.name, role: "Working now", does: c.jobs.length === 1 ? `Doing "${c.jobs[0]}".` : `Doing ${c.jobs.length} jobs.`, href: c.handle ? `/record/${c.handle}` : null, score: c.score });
  for (const m of invited.filter((x) => !byCo.has(x.id))) out.push({ key: `i:${m.id}`, name: m.name, role: m.state === "invited" ? "Invited company" : "Company on the project", does: m.part ? `Part: ${m.part}.` : "Sees what is shared with it.", href: m.handle ? `/record/${m.handle}` : null, score: m.score });
  return out;
}
