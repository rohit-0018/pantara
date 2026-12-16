// The charts the Studio draws in the thread (design/29 §Charts, client call 2026-11-03): worked out here from stored rows, so every bar and
// range is a figure Pantara holds, never one the model wrote.
import type { Actor } from "@/core/session";
import type { ChartData } from "@/core/agent/turns";
import { fmt } from "@/core/money";
import { stats } from "@/modules/prices/queries";
import type { planById } from "@/modules/studio/queries";
import type { FieldHue } from "@/modules/studio/studio-queries";
import { planMoney, paidInMoney, payIn } from "@/modules/studio/money";

type Plan = NonNullable<Awaited<ReturnType<typeof planById>>>;

/** What each job of a plan pays, in the plan's order; the axis is one currency, the one most rows are in. */
export function planCostChart(p: Plan, hues: Record<string, FieldHue>): Extract<ChartData, { kind: "plan_cost" }> {
  const counts = new Map<string, number>();
  for (const r of p.rows) counts.set(r.currency, (counts.get(r.currency) ?? 0) + 1);
  const currency = [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "GBP";
  const mine = p.rows.filter((r) => r.currency === currency && paidInMoney(r)); // the jobs paid in money, as every total counts them (studio/money)
  const total = payIn(planMoney(p).all, currency); // the board's own total, Pantara's fee in it (Checklist 28)
  return {
    kind: "plan_cost", planId: p.id, title: `What each job pays: ${fmt(total, currency)} in all with Pantara's fee`, currency, total: total.toString(),
    bars: mine.map((r) => ({ seq: r.seq, title: r.title, value: r.price === null || r.price === 0n ? null : r.price.toString(), fieldName: hues[r.fieldId]?.name ?? r.fieldId, phase: r.phase ?? null })),
    otherCurrency: p.rows.filter((r) => r.currency !== currency).map((r) => r.seq),
  };
}

/** What settled work paid in each field over the last year: the middle half and the median, with this plan row's own price marked.
 *  The viewer's visibility applies (stats), so a room or direct job it may not see is never in a range. */
export async function pricesChart(actor: Actor, o: { currency: string; fields?: string[]; row?: { fieldId: string; price: bigint | null; label: string } }): Promise<Extract<ChartData, { kind: "prices" }> | null> {
  const all = await stats({ currency: o.currency, days: 365 }, actor);
  const want = new Set([...(o.fields ?? []), ...(o.row ? [o.row.fieldId] : [])]);
  const rows = all.filter((s) => !want.size || want.has(s.fieldId));
  if (!rows.length) return null;
  return {
    kind: "prices", currency: o.currency, title: `What settled work paid in the last year, ${o.currency}`,
    rows: rows.map((s) => ({ fieldId: s.fieldId, fieldName: s.fieldName, n: s.n, p25: s.p25?.toString() ?? null, p50: s.p50?.toString() ?? null, p75: s.p75?.toString() ?? null, mine: !!o.row && o.row.fieldId === s.fieldId })),
    ...(o.row?.price ? { marker: { label: o.row.label, value: o.row.price.toString(), fieldId: o.row.fieldId } } : {}),
  };
}
