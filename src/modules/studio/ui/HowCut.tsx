// How the plan was cut, in the Insights tab (it was behind "How it was cut" in the head). 2026-12-08 (the owner: no explainer text): the
// four facts it said in sentences, as figures in one hairline strip (Societies' At a glance), where it came from as a chip.
import type { Estimate } from "../acts/plan";
import type { shapeOf } from "../studio-queries";
import { CHIP, FIG, H2, STRIP } from "./plan-type";

type Row = { seq: number; fieldId: string; dependsOn: number[] };

export function HowCut({ plan, shape }: { plan: { path: string | null; estimate: Estimate; rows: Row[] }; shape: ReturnType<typeof shapeOf> }) {
  const used = new Set(plan.rows.map((r) => r.fieldId)).size;
  const ok = (r: Row) => plan.estimate.priced?.[r.seq] && !plan.estimate.priced[r.seq]!.thin;
  const priced = plan.rows.filter(ok).length;
  const byField = plan.rows.filter((r) => ok(r) && plan.estimate.priced![r.seq]!.basis === "field").length;
  const waiting = plan.rows.filter((r) => r.dependsOn.length).length;
  const n = plan.rows.length;
  const figs = [
    { label: used === 1 ? "Field" : "Fields", value: used },
    { label: "Priced from settled work", value: priced, of: n },
    { label: "Wait on another", value: waiting, of: n },
    { label: shape.depth === 1 ? "Step deep" : "Steps deep", value: shape.depth },
  ];
  return (
    <section aria-labelledby="cut-h" className="scroll-rise grid gap-3.5 min-w-0">
      <div className="flex items-center gap-2 flex-wrap">
        <h2 id="cut-h" className={H2}>How it was cut</h2>
        <span className={`${CHIP} bg-sunk text-ink-2`}>{plan.path === "template" ? "From a written-up trade" : "Written for your words"}</span>
        {byField > 0 && <span className={`${CHIP} bg-sunk text-ink-2`}>{byField} priced by field</span>}
      </div>
      <ul className={`${STRIP} grid-cols-2 md:grid-cols-4`}>
        {figs.map((f) => (
          <li key={f.label} className="bg-surface grid gap-1 content-start px-4 py-3.5 min-w-0">
            <b className={`${FIG} text-[22px] text-ink`}>{f.value}{f.of !== undefined && <span className="text-[0.6em] font-semibold text-ink-3"> of {f.of}</span>}</b>
            <span className="text-[12px] leading-tight text-ink-2">{f.label}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
