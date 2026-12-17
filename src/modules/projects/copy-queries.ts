// Real plans to start from (Checklist Part 5 item 73): finished projects whose owners allowed others to copy them, with their real costs,
// timeline and results, and who did each job so a founder can hire the same people. Only a project its owner opened to copying is read;
// a demo company's never. Signed-in members only (the pages are member pages).
import { sql } from "kysely";
import { db } from "@/core/db/client";
import type { Actor } from "@/core/session";

const DONE = new Set(["confirmed", "paid"]);
type Row = { seq: number; title: string; workTitle?: string | null; fieldId: string; typeCode?: string | null; price?: string | null; currency?: string; criteria?: string[]; scope?: string | null; phase?: string | null; dependsOn?: number[]; postedJobId?: string | null; by?: string; ai?: unknown; doneAt?: string | null; optional?: boolean; weeks?: number | null; capital?: string | null };
const rowsOf = (v: unknown) => (Array.isArray(v) ? v : []) as Row[];
const resultOf = (o: { measure_kind: string | null; measure_unit: string | null; before_value: unknown; after_value: unknown } | undefined) => {
  if (!o?.measure_kind || o.after_value === null) return null;
  const v = (x: unknown) => (o.measure_kind === "website" ? `${Number(x)}/100` : `${Number(x)}${o.measure_unit ? ` ${o.measure_unit}` : ""}`);
  return `${o.measure_kind === "website" ? "Website check" : "Result"}: ${o.before_value !== null ? `${v(o.before_value)} before, ` : ""}${v(o.after_value)} after`;
};

export type CopyBrick = {
  seq: number; title: string; fieldId: string; fieldName: string | null; finished: boolean;
  who: { kind: "company" | "ai" | "in_house" | "open"; name: string; handle: string | null; companyId: string | null };
  cost: { minor: bigint; currency: string } | null; credits: number | null; days: number | null; result: string | null;
};
export type CopyPlan = { id: string; goal: string; successMeasure: string | null; bricks: CopyBrick[] };
export type CopyProject = {
  id: string; code: string; title: string; objective: string | null; company: { name: string; handle: string };
  plans: CopyPlan[]; finished: number; all: number; cost: { minor: bigint; currency: string }[]; days: number | null; results: number; copies: number; allowedAt: Date | null;
};

/** One project as a founder copying it reads it: each plan's jobs with what they really cost, how long they took, their result and who did them. */
async function readProject(p: { id: string; code: string; title: string; objective: string | null; name: string; handle: string; copy_allowed_at: Date | null }): Promise<CopyProject> {
  const plans = await db().selectFrom("studio_plans").select(["id", "title", "objective", "success_measure", "rows"]).where("project_id", "=", p.id).orderBy("created_at").execute();
  const all = plans.flatMap((x) => rowsOf(x.rows));
  const jobIds = all.flatMap((r) => (r.postedJobId ? [r.postedJobId] : []));
  const [jobs, made, outs, fields, copies] = await Promise.all([
    jobIds.length ? db().selectFrom("jobs as j").leftJoin("companies as h", "h.id", "j.holder_company_id").select(["j.id", "j.state", "j.price", "j.currency", "j.accepted_at", "j.posted_at", "j.confirmed_at", "j.holder_company_id", "h.name as holder", "h.handle as holder_handle", "h.state as holder_state", "h.demo as holder_demo"]).where("j.id", "in", jobIds).execute() : [],
    plans.length ? db().selectFrom("studio_ai_works").select(["plan_id", "seq", "credits", "created_at", "finished_at"]).where("plan_id", "in", plans.map((x) => x.id)).where("state", "=", "done").where("root_id", "is", null).execute() : [],
    plans.length ? db().selectFrom("outcomes").select(["plan_id", "seq", "job_id", "measure_kind", "measure_unit", "before_value", "after_value", "days"]).where("plan_id", "in", plans.map((x) => x.id)).execute() : [],
    db().selectFrom("fields").select(["id", "name"]).execute(),
    db().selectFrom("projects").select(sql<number>`count(*)::int`.as("n")).where("copied_from", "=", p.id).executeTakeFirst(),
  ]);
  const fieldName = new Map(fields.map((f) => [f.id, f.name]));
  const days = (a: unknown, b: unknown) => (a && b ? Math.max(0, Math.round(((new Date(b as string).getTime() - new Date(a as string).getTime()) / 86_400_000) * 10) / 10) : null);
  const out: CopyPlan[] = plans.map((pl) => ({
    id: pl.id, goal: pl.title ?? pl.objective.split(/(?<=[.!?])\s/)[0]!.slice(0, 160), successMeasure: pl.success_measure,
    bricks: rowsOf(pl.rows).filter((r) => !r.optional).map((r): CopyBrick => {
      const j = r.postedJobId ? jobs.find((x) => x.id === r.postedJobId) : undefined;
      const w = made.find((x) => x.plan_id === pl.id && x.seq === r.seq);
      const o = outs.find((x) => (j ? x.job_id === j.id : x.plan_id === pl.id && x.seq === r.seq));
      const base = { seq: r.seq, title: r.title, fieldId: r.fieldId, fieldName: fieldName.get(r.fieldId) ?? null, result: resultOf(o) };
      if (j) {
        const finished = DONE.has(j.state);
        const named = j.holder && j.holder_state === "active" && !j.holder_demo;
        return { ...base, finished, who: named ? { kind: "company", name: j.holder!, handle: j.holder_handle, companyId: j.holder_company_id } : { kind: "open", name: finished ? "A company on Pantara" : "Not done yet", handle: null, companyId: null },
          cost: finished ? { minor: BigInt(j.price), currency: j.currency } : null, credits: null, days: finished ? days(j.accepted_at ?? j.posted_at, j.confirmed_at) : null };
      }
      if (r.by === "ai" && r.ai) return { ...base, finished: !!w, who: { kind: "ai", name: "Pantara AI", handle: null, companyId: null }, cost: null, credits: w ? w.credits : null, days: w ? days(w.created_at, w.finished_at) : null };
      if (r.by === "you") return { ...base, finished: !!r.doneAt, who: { kind: "in_house", name: "In-House", handle: null, companyId: null }, cost: null, credits: null, days: null };
      return { ...base, finished: false, who: { kind: "open", name: "Not done yet", handle: null, companyId: null }, cost: null, credits: null, days: null };
    }),
  }));
  const bricks = out.flatMap((x) => x.bricks);
  const cost = new Map<string, bigint>();
  for (const b of bricks) if (b.cost) cost.set(b.cost.currency, (cost.get(b.cost.currency) ?? 0n) + b.cost.minor);
  const starts = jobs.flatMap((j) => (j.posted_at ? [new Date(j.posted_at as unknown as string).getTime()] : [])).concat(made.map((w) => new Date(w.created_at as unknown as string).getTime()));
  const ends = jobs.flatMap((j) => (j.confirmed_at ? [new Date(j.confirmed_at as unknown as string).getTime()] : [])).concat(made.flatMap((w) => (w.finished_at ? [new Date(w.finished_at as unknown as string).getTime()] : [])));
  return {
    id: p.id, code: p.code, title: p.title, objective: p.objective, company: { name: p.name, handle: p.handle }, plans: out,
    finished: bricks.filter((b) => b.finished).length, all: bricks.length, cost: [...cost].map(([currency, minor]) => ({ currency, minor })),
    days: starts.length && ends.length ? Math.max(0, Math.round((Math.max(...ends) - Math.min(...starts)) / 86_400_000)) : null,
    results: bricks.filter((b) => b.result).length, copies: copies?.n ?? 0, allowedAt: p.copy_allowed_at,
  };
}

const allowed = () => db().selectFrom("projects as p").innerJoin("companies as c", "c.id", "p.company_id")
  .select(["p.id", "p.code", "p.title", "p.objective", "p.copy_allowed_at", "c.name", "c.handle"])
  .where("p.copy_allowed", "=", true).where("p.demo", "=", false).where("c.demo", "=", false).where("c.state", "=", "active");

/** The real plans a founder may start from: projects their owners opened to copying with at least one finished job, newest first. */
export async function copyablePlans(viewer: Pick<Actor, "personId"> | null, limit = 30): Promise<CopyProject[]> {
  if (!viewer?.personId) return [];
  const ps = await allowed().orderBy("p.copy_allowed_at", "desc").limit(limit).execute();
  return (await Promise.all(ps.map(readProject))).filter((p) => p.finished > 0);
}

/** One real plan to start from, by its project's code; null unless its owner allows copying and some of it is finished. */
export async function copyablePlan(code: string, viewer: Pick<Actor, "personId"> | null): Promise<CopyProject | null> {
  if (!viewer?.personId || !/^P-[A-Z0-9-]{2,20}$/i.test(code)) return null;
  const p = await allowed().where("p.code", "=", code).executeTakeFirst();
  if (!p) return null;
  const r = await readProject(p);
  return r.finished > 0 ? r : null;
}
