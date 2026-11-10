// "The plan, drawn" (legacy/src/components/CutPlan.tsx): one column per step, read from what each row waits on — can start now, after
// step 1, after step 2 — each job a tile in its field's hue with its kind and title. The columns scroll inside their own box on a phone.
import type { PlanRow } from "../schema";
import { QUIET_HUE, type FieldHue, type shapeOf } from "../studio-queries";

export function PlanDrawn<Row extends PlanRow>({ rows, shape, hues, typeName, weeks }: { rows: Row[]; shape: ReturnType<typeof shapeOf<Row>>; hues: Record<string, FieldHue>; typeName: (code: string) => string; weeks: number | null }) {
  if (!rows.length) return null;
  const cols = shape.perStep.filter((c) => c.length);
  return (
    <section className="grid gap-3 min-w-0" aria-labelledby="drawn-h">
      <div className="flex items-baseline justify-between gap-3 flex-wrap">
        <h2 id="drawn-h" className="text-[11.5px] uppercase tracking-[0.12em] font-bold text-ink-2">The plan, drawn</h2>
        <span className="text-[13px] text-ink-2"><b className="text-ink">{shape.depth}</b> step{shape.depth === 1 ? "" : "s"} deep · <b className="text-ink">{shape.atOnce}</b> at once · {weeks === null ? "weeks not measured yet" : <><b className="text-ink">{weeks}</b> weeks</>}</span>
      </div>
      <div className="overflow-x-auto overscroll-x-contain pb-1" tabIndex={0} role="group" aria-label={`The plan in ${cols.length} steps; scroll sideways to see all of it`}>
        <ol className="grid gap-3" style={{ gridTemplateColumns: `repeat(${cols.length}, minmax(168px, 1fr))`, minWidth: cols.length * 180 }}>
          {cols.map((col, i) => (
            <li key={i} className="grid gap-2 content-start">
              <span className="text-[12px] font-semibold text-ink-2">{i === 0 ? "can start now" : `after step ${i}`}</span>
              {col.map((r) => {
                const h = hues[r.fieldId]?.hue ?? QUIET_HUE;
                return (
                  <div key={r.seq} className="relative rounded-[12px] pl-3.5 pr-3 py-2.5 grid gap-1 overflow-hidden" style={{ background: h.room, color: h.deep }}>
                    <span aria-hidden className="absolute left-0 top-0 bottom-0 w-[3px]" style={{ background: h.solid }} />
                    <span className="flex items-center gap-1.5 text-[11px] font-mono min-w-0"><span className="shrink-0 whitespace-nowrap">#{r.seq}</span><span className="truncate">{r.gap ? "no exact kind" : r.typeCode ? typeName(r.typeCode) : "any type"}</span>{r.phase && <span className="ml-auto shrink-0 font-sans font-semibold">{r.phase}</span>}</span>
                    <span className="text-[12.5px] font-semibold leading-[1.3] line-clamp-2">{r.title}</span>
                  </div>
                );
              })}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
