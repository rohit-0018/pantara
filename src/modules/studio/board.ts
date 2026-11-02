// A plan's board worked out once (design/29 §Board in the chat), so the canvas and the thread print the same totals, counts and bricks.
import { fmt } from "@/core/money";
import { PHASES } from "@/core/engine/cut";
import type { BoardData, PlanCard } from "@/core/agent/turns";
import type { planById } from "./queries";
import { QUIET_HUE, type FieldHue } from "./studio-queries";

type Plan = NonNullable<Awaited<ReturnType<typeof planById>>>;

export function boardOf(p: Plan, hues: Record<string, FieldHue>, types: Record<string, string>): BoardData {
  const titleOf = new Map(p.rows.map((r) => [r.seq, r.title]));
  const bricks = p.rows.map((r): PlanCard => {
    const f = hues[r.fieldId];
    return { planId: p.id, seq: r.seq, title: r.title, price: r.price === null ? null : String(r.price), currency: r.currency, fieldId: r.fieldId, fieldName: f?.name ?? r.fieldId, hue: f?.hue ?? QUIET_HUE, typeName: r.typeCode ? types[r.typeCode] ?? null : null, typeCode: r.typeCode ?? null,
      scope: r.scope ?? null, criteria: r.criteria, phase: r.phase ?? null, postedJobId: r.postedJobId ?? null,
      after: r.dependsOn.map((d) => ({ seq: d, title: titleOf.get(d) ?? "" })), unlocks: p.rows.filter((x) => x.dependsOn.includes(r.seq)).map((x) => ({ seq: x.seq, title: x.title })) };
  });
  return {
    planId: p.id, objective: p.objective, state: p.state, at: new Date(p.updated_at).toISOString(), total: p.rows.length,
    posted: p.rows.filter((r) => r.postedJobId).length, ready: p.rows.filter((r) => !r.dependsOn.length && !r.postedJobId).length,
    cost: Object.entries(p.estimate.cost ?? {}).map(([c, v]) => fmt(BigInt(v), c)).join(" · "), weeks: p.estimate.weeks ?? null,
    unpriced: p.state === "posted" ? [] : p.rows.filter((r) => !r.price && !r.postedJobId).map((r) => r.seq),
    phases: PHASES.map((phase) => ({ phase, n: p.rows.filter((r) => r.phase === phase).length })), bricks,
  };
}
