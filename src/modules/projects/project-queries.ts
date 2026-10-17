// What the Projects screens draw beyond the base queries: every project drawn as a block (its jobs in order as a chain of
// segments, the reader's own outlined, what is blocked, and the money it carries), and on a project's page the field mark each
// job card wears. State is still derived from jobs and dependencies, never stored (SPEC §Projects · 2, 5, 8, U4, U5).
import { db } from "@/core/db/client";
import type { Actor } from "@/core/session";
import { projectByCode, projectsOf, invitationsFor, heldIn } from "./queries";

const DONE = new Set(["confirmed", "paid"]);
export type ChainLink = "done" | "running" | "open" | "blocked";
export type Segment = { code: string; title: string; state: string; link: ChainLink; mine: boolean };
export type Block = {
  id: string; code: string; title: string; hue: string; segments: Segment[]; total: number; done: number; blocked: number; mine: number;
  cost: Record<string, bigint>; owner_name?: string; part?: string;
};

const linkOf = (state: string, blocked: boolean): ChainLink => (DONE.has(state) ? "done" : blocked ? "blocked" : state === "open" ? "open" : "running");

async function blocksOf(ids: string[], companyId: string): Promise<Map<string, Omit<Block, "id" | "code" | "title">>> {
  const out = new Map<string, Omit<Block, "id" | "code" | "title">>();
  if (!ids.length) return out;
  const [jobs, deps] = await Promise.all([
    db().selectFrom("project_jobs as pj").innerJoin("jobs as j", "j.id", "pj.job_id").innerJoin("fields as f", "f.id", "j.field_id")
      .select(["pj.project_id", "pj.position", "j.id", "j.code", "j.title", "j.state", "j.price", "j.currency", "j.holder_company_id", "f.hue_solid"])
      .where("pj.project_id", "in", ids).orderBy("pj.project_id").orderBy("pj.position").execute(),
    db().selectFrom("project_dependencies").select(["project_id", "job_id", "depends_on_job_id"]).where("project_id", "in", ids).execute(),
  ]);
  const stateOf = new Map(jobs.map((j) => [j.id, j.state]));
  for (const pid of ids) {
    const js = jobs.filter((j) => j.project_id === pid);
    const ds = deps.filter((d) => d.project_id === pid);
    const segments = js.map((j) => {
      const blocked = !DONE.has(j.state) && ds.some((d) => d.job_id === j.id && !DONE.has(stateOf.get(d.depends_on_job_id) ?? ""));
      return { code: j.code, title: j.title, state: j.state, link: linkOf(j.state, blocked), mine: j.holder_company_id === companyId };
    });
    const cost: Record<string, bigint> = {};
    for (const j of js) cost[j.currency] = (cost[j.currency] ?? 0n) + BigInt(j.price);
    out.set(pid, {
      hue: js[0]?.hue_solid ?? "var(--color-brand)", segments, total: js.length,
      done: segments.filter((s) => s.link === "done").length, blocked: segments.filter((s) => s.link === "blocked").length, mine: segments.filter((s) => s.mine).length, cost,
    });
  }
  return out;
}

/** Every project the company runs, has joined or holds a step in, as blocks, and the invitations it still has to answer. */
export async function projectBoard(companyId: string) {
  const [owned, memberships, held] = await Promise.all([projectsOf(companyId), invitationsFor(companyId), heldIn(companyId)]);
  const member = memberships.filter((m) => m.state === "joined");
  // a step held without joining still puts the company in the project; a joined one is listed once
  const joined: { id: string; code: string; title: string; owner_name: string; part?: string }[] = [...member, ...held.filter((h) => !member.some((m) => m.id === h.id))];
  const blocks = await blocksOf([...owned.map((p) => p.id), ...joined.map((p) => p.id)], companyId);
  const empty = { hue: "var(--color-brand)", segments: [], total: 0, done: 0, blocked: 0, mine: 0, cost: {} };
  const yours: Block[] = owned.map((p) => ({ id: p.id, code: p.code, title: p.title, ...(blocks.get(p.id) ?? empty) }));
  const theirs: Block[] = joined.map((p) => ({ id: p.id, code: p.code, title: p.title, owner_name: p.owner_name, part: p.part, ...(blocks.get(p.id) ?? empty) }));
  const all = [...yours, ...theirs];
  return {
    yours, theirs, invites: memberships.filter((m) => m.state === "invited"),
    figures: { projects: all.length, jobs: all.reduce((t, b) => t + b.total, 0), blocked: all.reduce((t, b) => t + b.blocked, 0), done: all.reduce((t, b) => t + b.done, 0) },
  };
}

/** One project's page: the base read, with each job's field mark and its link in the chain. */
export async function projectView(code: string, viewer: Pick<Actor, "companyId" | "operator"> | null) {
  const p = await projectByCode(code, viewer);
  if (!p) return null;
  const ids = p.jobs.map((j) => j.id);
  const marks = ids.length ? await db().selectFrom("jobs as j").innerJoin("fields as f", "f.id", "j.field_id").select(["j.id", "f.id as field_id", "f.hue_solid"]).where("j.id", "in", ids).execute() : [];
  const markOf = new Map(marks.map((m) => [m.id, m]));
  const jobs = p.jobs.map((j) => ({ ...j, field_id: markOf.get(j.id)?.field_id ?? "", hue_solid: markOf.get(j.id)?.hue_solid ?? j.hue_deep, link: j.derived as ChainLink, mine: !!viewer?.companyId && j.holder_company_id === viewer.companyId }));
  const count = (l: ChainLink) => jobs.filter((j) => j.link === l).length;
  return { ...p, jobs, chain: { done: count("done"), running: count("running"), open: count("open"), blocked: count("blocked") } };
}
export type ProjectView = NonNullable<Awaited<ReturnType<typeof projectView>>>;
