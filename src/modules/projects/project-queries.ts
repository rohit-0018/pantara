// What the Projects screens draw beyond the base queries: every project drawn as a block (its jobs in order as a chain of
// segments, the reader's own outlined, what is blocked, and the money it carries), and on a project's page the field mark each
// job card wears. State is still derived from jobs and dependencies, never stored (SPEC §Projects · 2, 5, 8, U4, U5).
import { aiMode, rowFacts } from "@/core/engine/cut";
import { db } from "@/core/db/client";
import { redactForViewer } from "@/core/visibility";
import { visibleTo, CAPITAL_FIELD, type Viewer } from "@/modules/jobs/queries";
import type { PlanFigures } from "./plan-figures";
import { runPlan } from "./ui/map-model";
import { projectByCode, projectsOf, invitationsFor, heldIn } from "./queries";
import { stepsOf } from "./steps";

const DONE = new Set(["confirmed", "paid"]);
const ENDED = new Set(["withdrawn", "expired", "handed_back"]);
// "ended": a withdrawn, expired or handed-back step, drawn but out of the count (queries.ts derives it; the chain had no word for it and
// the project page failed, walkthrough 2026-10-23 R5)
export type ChainLink = "done" | "running" | "open" | "blocked" | "ended";
export type Segment = { code: string; title: string; state: string; link: ChainLink; mine: boolean };
export type Block = {
  id: string; code: string; title: string; hue: string; segments: Segment[]; total: number; done: number; blocked: number; mine: number;
  cost: Record<string, bigint>; owner_name?: string; owner_face?: string | null; part?: string; /** steps this reader may not see: counted, never drawn (P2-12) */ unseen: number;
  /** the owner's plans: bricks not posted yet and Pantara AI's pieces (design/35 cycle 2) */ plan?: PlanFigures;
};

const linkOf = (state: string, blocked: boolean): ChainLink => (DONE.has(state) ? "done" : ENDED.has(state) ? "ended" : blocked ? "blocked" : state === "open" ? "open" : "running");

async function blocksOf(ids: string[], companyId: string, viewer: Viewer): Promise<Map<string, Omit<Block, "id" | "code" | "title">>> {
  const out = new Map<string, Omit<Block, "id" | "code" | "title">>();
  if (!ids.length) return out;
  const [all, deps, seen] = await Promise.all([
    db().selectFrom("project_jobs as pj").innerJoin("jobs as j", "j.id", "pj.job_id").innerJoin("fields as f", "f.id", "j.field_id")
      .select(["pj.project_id", "pj.position", "j.id", "j.code", "j.title", "j.state", "j.price", "j.currency", "j.holder_company_id", "f.hue_solid"])
      .where("pj.project_id", "in", ids).orderBy("pj.project_id").orderBy("pj.position").execute(),
    db().selectFrom("project_dependencies").select(["project_id", "job_id", "depends_on_job_id"]).where("project_id", "in", ids).execute(),
    // a step is drawn only to a reader its job's visibility allows (P2-12); the owner posted every step, so it sees them all
    db().selectFrom("project_jobs as pj").innerJoin("jobs", "jobs.id", "pj.job_id").select("jobs.id").where("pj.project_id", "in", ids).where(visibleTo(viewer)).execute(),
  ]);
  const sees = new Set(seen.map((x) => x.id));
  const stateOf = new Map(all.map((j) => [j.id, j.state]));
  const jobs = all.filter((j) => sees.has(j.id));
  for (const pid of ids) {
    const js = jobs.filter((j) => j.project_id === pid);
    const ds = deps.filter((d) => d.project_id === pid);
    const segments = js.map((j) => {
      const blocked = !DONE.has(j.state) && ds.some((d) => d.job_id === j.id && !DONE.has(stateOf.get(d.depends_on_job_id) ?? ""));
      return { code: j.code, title: j.title, state: j.state, link: linkOf(j.state, blocked), mine: j.holder_company_id === companyId };
    });
    const cost: Record<string, bigint> = {};
    for (const j of js) if (!ENDED.has(j.state)) cost[j.currency] = (cost[j.currency] ?? 0n) + BigInt(j.price); // an ended step costs nothing, as on the project's page
    out.set(pid, {
      hue: js[0]?.hue_solid ?? "var(--color-brand)", segments, total: js.filter((j) => !ENDED.has(j.state)).length, /* an ended step is not work to do (design/38 #6) */ unseen: all.filter((j) => j.project_id === pid).length - js.length,
      done: segments.filter((s) => s.link === "done").length, blocked: segments.filter((s) => s.link === "blocked").length, mine: segments.filter((s) => s.mine).length, cost,
    });
  }
  return out;
}

/** Each project's plans, as the list and the head count them (design/35 cycle 2): the bricks not posted yet, Pantara AI's pieces and how
 *  many are made, and what the bricks come to. Only this company's own plans; read from the stored rows, as the board reads them
 *  (studio/board: a row is Pantara AI's when it may be and `by` is "ai"). */
export async function planCountsOf(projectIds: string[], companyId: string): Promise<Map<string, PlanFigures>> {
  const out = new Map<string, PlanFigures>();
  if (!projectIds.length) return out;
  const plans = await db().selectFrom("studio_plans").select(["id", "project_id", "rows"]).where("project_id", "in", projectIds).where("company_id", "=", companyId).execute();
  if (!plans.length) return out;
  const made = await db().selectFrom("studio_ai_works").select(["plan_id", "seq", "state"]).where("plan_id", "in", plans.map((p) => p.id)).where("company_id", "=", companyId).where("state", "in", ["done", "running", "failed"]).execute();
  for (const p of plans) {
    const f = out.get(p.project_id!) ?? { toPost: 0, ready: 0, capital: 0, ai: { total: 0, made: 0, making: 0 }, failed: 0, unpriced: 0, names: { making: [], made: [], waiting: [] }, planned: {} };
    for (const r of (Array.isArray(p.rows) ? p.rows : []) as { seq: number; title?: string; price?: string | null; currency?: string; postedJobId?: string | null; by?: string; ai?: unknown; fieldId?: string; typeCode?: string | null; scope?: string | null; workTitle?: string | null }[]) {
      if (r.postedJobId) continue;
      // Pantara AI's as the board reads it (studio/board rowMarks): it may make the row, not as a preview, and the row is set to it (design/38 #5)
      const mode = r.ai ? aiMode(r.fieldId ?? "", r.title ?? "", rowFacts({ typeCode: r.typeCode, ai: r.ai as { kind?: string }, scope: r.scope, workTitle: r.workTitle })) : null;
      if (r.ai && r.by === "ai" && mode && mode !== "preview") {
        f.ai.total++;
        const w = made.filter((m) => m.plan_id === p.id && m.seq === r.seq);
        if (w.some((m) => m.state === "running")) f.ai.making++; else if (w.some((m) => m.state === "done")) f.ai.made++; else if (w.some((m) => m.state === "failed")) f.failed++; // a newer run in hand reads as making (design/38 #5)
      } else if (r.fieldId !== CAPITAL_FIELD) {
        f.toPost++;
        if (!r.price || BigInt(r.price) <= 0n) f.unpriced++;
        if (r.price && BigInt(r.price) > 0n) { const c = r.currency ?? "GBP"; f.planned[c] = (f.planned[c] ?? 0n) + BigInt(r.price); }
      } else f.capital++;
    }
    // ready by Run's own rule (runPlan): priced, and waiting on no piece Pantara AI has still to make, as the project page counts it
    const all = (Array.isArray(p.rows) ? p.rows : []) as { seq: number; title?: string; price?: string | null; postedJobId?: string | null; by?: string; ai?: unknown; fieldId?: string; typeCode?: string | null; scope?: string | null; workTitle?: string | null; dependsOn?: number[] }[];
    f.ready += runPlan(all.map((r) => {
      const mode = r.ai ? aiMode(r.fieldId ?? "", r.title ?? "", rowFacts({ typeCode: r.typeCode, ai: r.ai as { kind?: string }, scope: r.scope, workTitle: r.workTitle })) : null;
      const w = made.filter((m) => m.plan_id === p.id && m.seq === r.seq);
      const state = w.some((m) => m.state === "running") ? "running" : w.some((m) => m.state === "done") ? "done" : w.some((m) => m.state === "failed") ? "failed" : null;
      return { seq: r.seq, after: (r.dependsOn ?? []).map((seq) => ({ seq })), postedJobId: r.postedJobId ?? null, price: r.price ?? null, capital: r.fieldId === CAPITAL_FIELD ? {} : null,
        ai: r.ai && r.by === "ai" && mode ? { by: "ai", mode, can: true, work: state ? { state } : null } : null };
    }) as Parameters<typeof runPlan>[0]).post.length;
    out.set(p.project_id!, f);
  }
  return out;
}

/** Every project the company runs, has joined or holds a step in, as blocks, and the invitations it still has to answer. */
export async function projectBoard(companyId: string, viewer: Viewer) {
  const [owned, memberships, held] = await Promise.all([projectsOf(companyId), invitationsFor(companyId), heldIn(companyId)]);
  const member = memberships.filter((m) => m.state === "joined");
  // a step held without joining still puts the company in the project; a joined one is listed once
  const joined: { id: string; code: string; title: string; owner_name: string; owner_face: string | null; part?: string }[] = [...member, ...held.filter((h) => !member.some((m) => m.id === h.id))];
  const [blocks, planned] = await Promise.all([blocksOf([...owned.map((p) => p.id), ...joined.map((p) => p.id)], companyId, viewer), planCountsOf(owned.map((p) => p.id), companyId)]);
  const empty = { hue: "var(--color-brand)", segments: [], total: 0, done: 0, blocked: 0, mine: 0, cost: {}, unseen: 0 };
  const yours: Block[] = owned.map((p) => ({ id: p.id, code: p.code, title: p.title, ...(blocks.get(p.id) ?? empty), ...(planned.get(p.id) && { plan: planned.get(p.id) }) }));
  const theirs: Block[] = joined.map((p) => ({ id: p.id, code: p.code, title: p.title, owner_name: p.owner_name, owner_face: p.owner_face, part: p.part, ...(blocks.get(p.id) ?? empty) }));
  const all = [...yours, ...theirs];
  return {
    yours, theirs, invites: memberships.filter((m) => m.state === "invited"),
    figures: { projects: all.length, jobs: all.reduce((t, b) => t + b.total, 0), blocked: all.reduce((t, b) => t + b.blocked, 0), done: all.reduce((t, b) => t + b.done, 0) },
  };
}

/** One project's page: the base read, with each job's field mark, its link in the chain, its step and what it frees (legacy block page). */
export async function projectView(code: string, viewer: Viewer) {
  const p = await projectByCode(code, viewer);
  if (!p) return null;
  const ids = p.jobs.map((j) => j.id);
  const marks = ids.length ? await db().selectFrom("jobs as j").innerJoin("fields as f", "f.id", "j.field_id").select(["j.id", "f.id as field_id", "f.hue_solid", "j.payment_terms"]).where("j.id", "in", ids).execute() : [];
  const markOf = new Map(marks.map((m) => [m.id, m]));
  const pct = (t: unknown) => { const v = Number((t as { upfrontPct?: unknown } | null)?.upfrontPct ?? 0); return Number.isFinite(v) && v > 0 ? Math.min(100, Math.round(v)) : 0; };
  const base = p.jobs.map((j) => ({ ...j, field_id: markOf.get(j.id)?.field_id ?? "", hue_solid: markOf.get(j.id)?.hue_solid ?? j.hue_deep, link: j.derived as ChainLink, mine: !!viewer?.companyId && j.holder_company_id === viewer.companyId, upfrontPct: pct(markOf.get(j.id)?.payment_terms) }));
  const order = stepsOf(base, p.deps);
  const jobs = order.rows;
  const count = (l: ChainLink) => jobs.filter((j) => j.link === l).length;
  return { ...p, jobs, steps: order.steps, deep: order.deep, figures: order.figures, upfront: order.upfront, chain: { done: count("done"), running: count("running"), open: count("open"), blocked: count("blocked"), ended: count("ended") } };
}
export type ProjectView = NonNullable<Awaited<ReturnType<typeof projectView>>>;

/** The trust score of the company that runs a project, as this viewer may see it: null where the company keeps it from them, the same
 *  rule as its record (core/visibility, score audience). Kirill 2026-11-22: the project's head shows it. */
export async function ownerScore(companyId: string, viewer: Viewer): Promise<number | null> {
  const row = await db().selectFrom("companies").select(["id", "score"]).where("id", "=", companyId).executeTakeFirst();
  if (!row) return null;
  const [seen] = await redactForViewer(db(), viewer, [{ id: row.id, score: row.score }]);
  return seen?.score ?? null;
}
