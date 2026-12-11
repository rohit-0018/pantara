// The Studio, read the prototype's way (legacy/src/app/make, legacy/src/app/analyst): your cuts with what each comes to, and one
// plan drawn as its dependency chain and its phases. Everything here is read from studio_plans, the fields' own hues and the
// estimate the act stored; the shape of a cut (how deep, how many at once) is counted from the rows' own dependsOn.
import { db } from "@/core/db/client";
import { PHASES, type Phase } from "@/core/engine/cut";
import type { Hue } from "@/ui/proto";
import type { Estimate } from "./acts/plan";
import { creditsOf } from "./queries";

export type FieldHue = { id: string; name: string; open?: boolean; /** the licence a company must hold to take its jobs */ licence?: string | null; hue: Hue };
type ShapeRow = { seq: number; dependsOn: number[]; phase?: Phase | null; price?: bigint | string | null };

/** The field catalogue as hues, keyed by id; a field the catalogue no longer has falls back to a quiet grey. */
export async function fieldHues(): Promise<Record<string, FieldHue>> {
  const rows = await db().selectFrom("fields").select(["id", "name", "open", "requires_licence_kind", "hue_solid", "hue_room", "hue_deep"]).orderBy("position").execute();
  return Object.fromEntries(rows.map((f) => [f.id, { id: f.id, name: f.name, open: f.open, licence: f.requires_licence_kind, hue: { solid: f.hue_solid, room: f.hue_room, deep: f.hue_deep } }]));
}
export const QUIET_HUE: Hue = { solid: "var(--color-mute)", room: "var(--color-mute-room)", deep: "var(--color-mute-deep)" };

/** How a cut is shaped: each row's step (0 = can start now), how deep the chain runs, the most rows that can run at once, the rows
 *  in each phase, and the rows that carry no price yet. A dependency on a row that is not in the cut is ignored, a loop is cut. */
export function shapeOf<R extends ShapeRow>(rows: R[]) {
  const bySeq = new Map(rows.map((r) => [r.seq, r]));
  const memo = new Map<number, number>();
  const step = (seq: number, seen: Set<number>): number => {
    if (memo.has(seq)) return memo.get(seq)!;
    if (seen.has(seq)) return 0;
    seen.add(seq);
    const deps = (bySeq.get(seq)?.dependsOn ?? []).filter((d) => bySeq.has(d) && d !== seq);
    const s = deps.length ? 1 + Math.max(...deps.map((d) => step(d, seen))) : 0;
    memo.set(seq, s);
    return s;
  };
  const steps = Object.fromEntries(rows.map((r) => [r.seq, step(r.seq, new Set())])) as Record<number, number>;
  const depth = rows.length ? Math.max(...Object.values(steps)) + 1 : 0;
  const perStep = Array.from({ length: depth }, (_, i) => rows.filter((r) => steps[r.seq] === i));
  const atOnce = Math.max(0, ...perStep.map((s) => s.length));
  const phased = rows.some((r) => r.phase);
  const phases = PHASES.map((p) => ({ phase: p, rows: rows.filter((r) => r.phase === p) }));
  const unphased = rows.filter((r) => !r.phase);
  const unpriced = rows.filter((r) => r.price === null || r.price === undefined || r.price === "" || BigInt(r.price) <= 0n).map((r) => r.seq);
  return { steps, depth, perStep, atOnce, phased, phases, unphased, unpriced };
}

/** Your cuts with what each comes to, the credits a cut costs, and the hues to draw their rows in. */
export async function studioDesk(companyId: string) {
  const [plans, credits, fields] = await Promise.all([
    db().selectFrom("studio_plans").leftJoin("projects", "projects.id", "studio_plans.project_id")
      .select(["studio_plans.id", "studio_plans.objective", "studio_plans.state", "studio_plans.path", "studio_plans.from_label", "studio_plans.refusal_reason", "studio_plans.created_at", "studio_plans.updated_at", "studio_plans.rows", "studio_plans.estimate", "projects.code as project_code"])
      .where("studio_plans.company_id", "=", companyId).orderBy("studio_plans.updated_at", "desc").limit(50).execute(),
    creditsOf(companyId),
    fieldHues(),
  ]);
  const cuts = plans.map((p) => {
    const rows = ((p.rows ?? []) as { seq: number; fieldId: string; dependsOn?: number[]; phase?: Phase | null; price?: string | null }[]).map((r) => ({ ...r, dependsOn: r.dependsOn ?? [] }));
    const est = (p.estimate ?? {}) as Partial<Estimate>;
    return { ...p, rows, estimate: est, shape: shapeOf(rows) };
  });
  const count = (s: string) => cuts.filter((c) => c.state === s).length;
  return { cuts, credits, fields, counts: { draft: count("draft"), posted: count("posted"), refused: count("refused") } };
}
export type StudioDesk = Awaited<ReturnType<typeof studioDesk>>;

/** The trades written up for cutting, the platform's and this company's own: offered on the desk as sentences to start from. */
export async function writtenTrades(companyId: string) {
  return db().selectFrom("cut_templates").select(["label", "title", "field_id"])
    .where((eb) => eb.or([eb("source", "=", "platform"), eb("company_id", "=", companyId)])).orderBy("label").limit(12).execute();
}

/** The same rows cut three ways (legacy/src/lib/making.ts "shapes"): as one job, every row in a line, and as the cut has them (only
 *  the waits the rows carry). The price does not change with the shape; steps and "at once" are counted from the rows. Weeks are the
 *  rows' own medians from settled work, added along the chain, and only when every row has one: one row short and no shape says. A
 *  single job of the whole has no settled record to measure, so it carries none. */
export function cutShapes<R extends ShapeRow>(rows: R[], priced: Record<number, { weeks?: number | null } | undefined>) {
  const s = shapeOf(rows);
  const weekOf = new Map(rows.map((r) => [r.seq, priced[r.seq]?.weeks ?? null]));
  const known = rows.length > 0 && [...weekOf.values()].every((w) => typeof w === "number" && w > 0);
  const round = (w: number) => Math.round(w * 10) / 10;
  let wide: number | null = null;
  if (known) {
    const memo = new Map<number, number>();
    const bySeq = new Map(rows.map((r) => [r.seq, r]));
    const chain = (seq: number, seen: Set<number>): number => {
      if (memo.has(seq)) return memo.get(seq)!;
      if (seen.has(seq)) return 0;
      seen.add(seq);
      const deps = (bySeq.get(seq)?.dependsOn ?? []).filter((d) => bySeq.has(d) && d !== seq);
      const v = weekOf.get(seq)! + (deps.length ? Math.max(...deps.map((d) => chain(d, seen))) : 0);
      memo.set(seq, v); return v;
    };
    wide = round(Math.max(...rows.map((r) => chain(r.seq, new Set()))));
  }
  const line = known ? round([...weekOf.values()].reduce<number>((t, w) => t + (w ?? 0), 0)) : null;
  return {
    one: { jobs: 1, steps: 1, atOnce: 1, weeks: null },
    line: { jobs: rows.length, steps: rows.length, atOnce: rows.length ? 1 : 0, weeks: line },
    cut: { jobs: rows.length, steps: s.depth, atOnce: s.atOnce, weeks: wide },
    /** the cut already runs one after another: "in order" and "as cut" are the same shape */
    inLine: s.depth === rows.length,
  };
}
