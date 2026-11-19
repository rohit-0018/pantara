// How the plan was cut, step by step: four plain facts, in the Insights tab (it was behind "How it was cut" in the head).
import { Fold } from "@/ui/PageTabs";
import type { Estimate } from "../acts/plan";
import type { shapeOf } from "../studio-queries";

type Row = { seq: number; fieldId: string; dependsOn: number[] };

export function HowCut({ plan, shape }: { plan: { path: string | null; estimate: Estimate; rows: Row[] }; shape: ReturnType<typeof shapeOf> }) {
  const used = new Set(plan.rows.map((r) => r.fieldId)).size;
  const ok = (r: Row) => plan.estimate.priced?.[r.seq] && !plan.estimate.priced[r.seq]!.thin;
  const priced = plan.rows.filter(ok).length;
  const byField = plan.rows.filter((r) => ok(r) && plan.estimate.priced![r.seq]!.basis === "field").length;
  const waiting = plan.rows.filter((r) => r.dependsOn.length).length;
  const n = plan.rows.length;
  return (
    <Fold title="How it was cut" meta={`${n} job${n === 1 ? "" : "s"} · ${used} field${used === 1 ? "" : "s"}`}>
      <ol className="grid gap-2.5 md:grid-cols-2 list-decimal pl-5 text-[13px] leading-snug text-ink-2 marker:text-ink-3 marker:font-semibold">
        <li>The sentence came out as {n} job{n === 1 ? "" : "s"} in {used} field{used === 1 ? "" : "s"}.</li>
        <li>{plan.path === "template" ? "It follows a trade that was written up, used as written." : "It was planned from your words and your answers; rows marked \"no exact kind\" are general jobs in their field."}</li>
        <li>{priced} of {n} rows are priced from the median of settled work{byField ? `, ${byField} of them from their whole field because their own type had too few` : " of the same type"}; {n - priced ? `${n - priced} had too few settlements and carry your figure or none.` : "none was short of settlements."}</li>
        <li>{waiting} of {n} wait on another row being delivered first; the chain is {shape.depth} step{shape.depth === 1 ? "" : "s"} deep.</li>
      </ol>
    </Fold>
  );
}
