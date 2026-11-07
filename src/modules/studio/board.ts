// A plan's board worked out once (design/29 §Board in the chat), so the canvas and the thread print the same totals, counts and bricks.
import { fmt } from "@/core/money";
import { PHASES } from "@/core/engine/cut";
import type { BoardData, PlanCard } from "@/core/agent/turns";
import type { planById } from "./queries";
import { QUIET_HUE, type FieldHue } from "./studio-queries";

type Plan = NonNullable<Awaited<ReturnType<typeof planById>>>;

/** A brick's rough length when settled work says nothing (client call 2026-11-04, "rough default time period for all"). */
export const PHASE_WEEKS: Record<string, number> = { ground: 2, build: 3, verify: 1, ship: 1 };

/** Weeks along the longest chain of dependencies; a missing row, or one that would close a loop, counts nothing. */
export function chainWeeks(rows: { seq: number; dependsOn: number[]; weeks: number }[]): number {
  const by = new Map(rows.map((r) => [r.seq, r])); const end = new Map<number, number>();
  const at = (seq: number, path = new Set<number>()): number => {
    const r = by.get(seq); if (!r || path.has(seq)) return 0;
    if (!end.has(seq)) end.set(seq, r.weeks + Math.max(0, ...r.dependsOn.map((d) => at(d, new Set([...path, seq])))));
    return end.get(seq)!;
  };
  return Math.max(0, ...rows.map((r) => at(r.seq)));
}

type Timed = { rows: { seq: number; dependsOn: number[]; phase?: string | null; weeks?: number | null }[]; estimate: { priced?: Record<number, { weeks?: number | null } | undefined> | null } };

/** A job's weeks: the member's own, else settled work's median, else its phase's rough default. */
const jobWeeks = (p: Timed, r: Timed["rows"][number]) => {
  const median = p.estimate.priced?.[r.seq]?.weeks;
  const settled = median && median >= 1 / 7 ? median : null; // a median under a day says nothing about the work
  return r.weeks ? { weeks: r.weeks, weeksFrom: "member" as const } : settled ? { weeks: settled, weeksFrom: "settled" as const } : { weeks: PHASE_WEEKS[r.phase ?? "build"] ?? 2, weeksFrom: "default" as const };
};

/** The plan's time from the same weeks its jobs show, along the longest chain; one figure for the canvas, the board and the plan page. */
export function planWeeks(p: Timed): { weeks: number | null; rough: boolean } {
  const each = p.rows.map((r) => jobWeeks(p, r));
  const chain = chainWeeks(p.rows.map((r, i) => ({ seq: r.seq, dependsOn: r.dependsOn, weeks: each[i]!.weeks })));
  return { weeks: chain ? Math.max(1, Math.round(chain)) : null, rough: each.some((w) => w.weeksFrom === "default") };
}

export function boardOf(p: Plan, hues: Record<string, FieldHue>, types: Record<string, string>): BoardData {
  const titleOf = new Map(p.rows.map((r) => [r.seq, r.title]));
  const bricks = p.rows.map((r): PlanCard => {
    const f = hues[r.fieldId];
    return { planId: p.id, seq: r.seq, title: r.title, price: r.price === null ? null : String(r.price), currency: r.currency, fieldId: r.fieldId, fieldName: f?.name ?? r.fieldId, hue: f?.hue ?? QUIET_HUE, typeName: r.typeCode ? types[r.typeCode] ?? null : null, typeCode: r.typeCode ?? null,
      scope: r.scope ?? null, criteria: r.criteria, phase: r.phase ?? null, postedJobId: r.postedJobId ?? null,
      after: r.dependsOn.map((d) => ({ seq: d, title: titleOf.get(d) ?? "" })), unlocks: p.rows.filter((x) => x.dependsOn.includes(r.seq)).map((x) => ({ seq: x.seq, title: x.title })),
      ...jobWeeks(p, r) };
  });
  const time = planWeeks(p);
  return {
    planId: p.id, objective: p.objective, state: p.state, at: new Date(p.updated_at).toISOString(), total: p.rows.length,
    posted: p.rows.filter((r) => r.postedJobId).length, ready: p.rows.filter((r) => !r.dependsOn.length && !r.postedJobId).length,
    cost: Object.entries(p.estimate.cost ?? {}).map(([c, v]) => fmt(BigInt(v), c)).join(" · "), weeks: time.weeks, ...(time.rough ? { roughWeeks: true } : {}),
    unpriced: p.state === "posted" ? [] : p.rows.filter((r) => !r.price && !r.postedJobId).map((r) => r.seq),
    phases: PHASES.map((phase) => ({ phase, n: p.rows.filter((r) => r.phase === phase).length })), bricks,
    fields: Object.values(hues).filter((h) => h.open !== false).map((h) => ({ id: h.id, name: h.name, solid: h.hue.solid })), ...(p.why && { why: p.why }), ...(p.assumed && { assumed: p.assumed }),
  };
}
