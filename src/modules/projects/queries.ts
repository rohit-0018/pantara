// A project's state is derived from its jobs and dependencies, never stored (SPEC §Projects · 2, 5, 8, U4, U5).
import { db } from "@/core/db/client";
import type { Actor } from "@/core/session";

const DONE = new Set(["confirmed", "paid"]);

export async function projectByCode(code: string, viewer: Pick<Actor, "companyId" | "operator"> | null) {
  const p = await db().selectFrom("projects").innerJoin("companies as c", "c.id", "projects.company_id").selectAll("projects").select(["c.name as company_name", "c.handle as company_handle"]).where("projects.code", "=", code.toUpperCase()).executeTakeFirst();
  if (!p) return null;
  const members = await db().selectFrom("project_members as m").innerJoin("companies as c", "c.id", "m.company_id").select(["m.company_id", "m.part", "m.state", "c.name", "c.handle"]).where("m.project_id", "=", p.id).execute();
  const isOwner = !!viewer?.companyId && viewer.companyId === p.company_id;
  const isMember = isOwner || members.some((m) => m.company_id === viewer?.companyId && m.state === "joined");
  const invitation = members.find((m) => m.company_id === viewer?.companyId && m.state === "invited") ?? null; // an invited company reads the page and answers on it (QA row 31)
  const jobs = await db().selectFrom("project_jobs as pj").innerJoin("jobs as j", "j.id", "pj.job_id").innerJoin("fields as f", "f.id", "j.field_id").leftJoin("companies as h", "h.id", "j.holder_company_id")
    .select(["j.id", "j.code", "j.title", "j.state", "j.price", "j.currency", "j.deadline", "j.posted_at", "j.accepted_at", "j.delivered_at", "j.confirmed_at", "j.paid_at", "j.holder_company_id", "j.visibility", "pj.position", "f.name as field_name", "f.hue_room", "f.hue_deep", "h.name as holder_name", "h.handle as holder_handle"])
    .where("pj.project_id", "=", p.id).orderBy("pj.position").execute();
  const holds = viewer?.operator || isMember || !!invitation || jobs.some((j) => j.holder_company_id === viewer?.companyId);
  if (!holds) return null;
  const deps = await db().selectFrom("project_dependencies").select(["job_id", "depends_on_job_id"]).where("project_id", "=", p.id).execute();
  const byId = new Map(jobs.map((j) => [j.id, j]));
  const rows = jobs.map((j) => {
    const waitsOn = deps.filter((d) => d.job_id === j.id).map((d) => byId.get(d.depends_on_job_id)).filter((x): x is NonNullable<typeof x> => !!x);
    const blockedBy = waitsOn.filter((d) => !DONE.has(d.state));
    const derived = DONE.has(j.state) ? "done" : blockedBy.length ? "blocked" : j.state === "open" ? "open" : "running";
    return { ...j, price: BigInt(j.price), waitsOn: waitsOn.map((d) => d.code), blockedBy: blockedBy.map((d) => d.code), derived };
  });
  const cost: Record<string, bigint> = {}, committed: Record<string, bigint> = {}, remaining: Record<string, bigint> = {};
  for (const r of rows) {
    cost[r.currency] = (cost[r.currency] ?? 0n) + r.price;
    if (r.state !== "open" && r.state !== "withdrawn" && r.state !== "expired" && r.state !== "handed_back") committed[r.currency] = (committed[r.currency] ?? 0n) + r.price;
    if (!DONE.has(r.state)) remaining[r.currency] = (remaining[r.currency] ?? 0n) + r.price;
  }
  // the project is named by what can move: a chain always has later steps waiting, so "blocked" is only when nothing is held or open
  const state = rows.length === 0 ? "forming" : rows.every((r) => r.derived === "done") ? "done" : rows.some((r) => r.derived === "running") ? "running" : rows.some((r) => r.derived === "open") ? "open" : rows.some((r) => r.derived === "blocked") ? "blocked" : "forming";
  const timeline = rows.flatMap((r) => [
    r.posted_at && { at: r.posted_at, code: r.code, what: "posted" }, r.accepted_at && { at: r.accepted_at, code: r.code, what: "accepted" },
    r.delivered_at && { at: r.delivered_at, code: r.code, what: "delivered" }, r.confirmed_at && { at: r.confirmed_at, code: r.code, what: "confirmed" }, r.paid_at && { at: r.paid_at, code: r.code, what: "settled" },
  ].filter((x): x is { at: Date; code: string; what: string } => !!x)).sort((a, b) => a.at.getTime() - b.at.getTime());
  return { ...p, invitation, jobs: rows, deps, members, state, totals: { cost, committed, remaining }, timeline, isOwner, isMember };
}

export async function projectsOf(companyId: string) {
  return db().selectFrom("projects").leftJoin(db().selectFrom("project_jobs").select(["project_id", db().fn.countAll<number>().as("n")]).groupBy("project_id").as("pj"), (j) => j.onRef("pj.project_id", "=", "projects.id"))
    .select(["projects.id", "projects.code", "projects.title", "projects.created_at", "pj.n"]).where("projects.company_id", "=", companyId).orderBy("projects.created_at", "desc").execute();
}

export async function invitationsFor(companyId: string) {
  return db().selectFrom("project_members as m").innerJoin("projects as p", "p.id", "m.project_id").innerJoin("companies as c", "c.id", "p.company_id")
    .select(["p.id", "p.code", "p.title", "m.part", "m.state", "c.name as owner_name"]).where("m.company_id", "=", companyId).orderBy("m.created_at", "desc").execute();
}
