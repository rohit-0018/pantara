// What the owner confirms for each job before it is posted (Checklist 54, design/53): the checklist, what is handed over, how success is
// measured, the price and the deadline, as Pantara AI suggested them and the owner kept or changed them. Pure, shared by postPlan and the sheet.
import type { Terms } from "@/core/readiness";

type MeasuredRow = { measures?: string[] | null; gate?: { measure: string; pass: string } | null };

/** The measures a row is posted with: the owner's own, else Pantara AI's suggestion from the row's test of demand or the plan's own measure. */
export function measuresFor(r: MeasuredRow, planMeasure: string | null): string[] {
  if (r.measures) return r.measures; // the owner's own, even none: a suggestion taken out stays out
  if (r.gate) return [`${r.gate.measure}: at least ${r.gate.pass.replace(/^at least\s+/i, "")}`.slice(0, 200)];
  return planMeasure ? [`Counts towards the plan's goal: ${planMeasure}`.slice(0, 200)] : [];
}

/** The terms of a job body as confirmed: what a dispute is judged on. */
export function termsOf(b: { title: string; description: string; criteria: { text: string }[]; measures: string[]; price: bigint | string; currency: string; deadline?: Date | null }): Terms {
  return { title: b.title, deliverables: b.description, criteria: b.criteria.map((c) => c.text), measures: b.measures, price: b.price.toString(), currency: b.currency, deadline: b.deadline ? b.deadline.toISOString().slice(0, 10) : null };
}
