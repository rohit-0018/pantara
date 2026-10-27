// "The plan, drawn" (legacy/src/components/CutPlan.tsx): one column per step, read from what each row waits on — can start now, after
// step 1, after step 2 — each job a small tile in its field's hue. The columns scroll inside their own box on a phone.
import type { PlanRow } from "../schema";
import { QUIET_HUE, type FieldHue, type shapeOf } from "../studio-queries";

export function PlanDrawn<Row extends PlanRow>({ rows, shape, hues }: { rows: Row[]; shape: ReturnType<typeof shapeOf<Row>>; hues: Record<string, FieldHue> }) {
  if (!rows.length) return null;
  const cols = shape.perStep.filter((c) => c.length);
  return (
    <div className="min-w-0">
      <div className="overflow-x-auto overscroll-x-contain pb-1" tabIndex={0} role="group" aria-label={`The plan, drawn: ${cols.length} steps; scroll sideways to see all of it`}>
        <ol className="grid gap-2" style={{ gridTemplateColumns: `repeat(${cols.length}, minmax(150px, 1fr))`, minWidth: cols.length * 160 }}>
          {cols.map((col, i) => (
            <li key={i} className="grid gap-2 content-start">
              <span className="text-[11.5px] font-semibold text-ink-3">{i === 0 ? "Can start now" : `After step ${i}`}</span>
              {col.map((r) => {
                const h = hues[r.fieldId]?.hue ?? QUIET_HUE;
                return (
                  <div key={r.seq} className="relative rounded-[12px] pl-3.5 pr-3 py-2 grid gap-0.5 overflow-hidden" style={{ background: h.room, color: h.deep }}>
                    <span aria-hidden className="absolute left-0 top-0 bottom-0 w-[3px]" style={{ background: h.solid }} />
                    <span className="font-mono text-[11px]">#{r.seq}</span>
                    <span className="text-[12.5px] font-semibold leading-[1.3] line-clamp-2">{r.title}</span>
                  </div>
                );
              })}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
