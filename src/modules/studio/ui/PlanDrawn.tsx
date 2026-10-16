// The plan, drawn (legacy/src/app/make "The plan, drawn", components/Gantt): the cut as columns of when each job can start, a
// strip along the longest chain with one bar per job at its step, and the rows laid into the four phases a cut is written in
// (design/19: ground, build, verify, ship). Blocks wear their field's room with its solid as the rule; no colour is invented.
import { PHASE_WORDS, type Phase } from "@/core/engine/cut";
import { H, Label } from "@/ui/proto";
import { QUIET_HUE, type FieldHue, type shapeOf } from "../studio-queries";

type Row = { seq: number; title: string; fieldId: string; typeCode?: string | null; dependsOn: number[]; phase?: Phase | null };

function Block({ r, fields }: { r: Row; fields: Record<string, FieldHue> }) {
  const h = fields[r.fieldId]?.hue ?? QUIET_HUE;
  return (
    <div className="rounded-[14px] px-3 py-2.5 grid gap-0.5 min-w-0" style={{ background: h.room, color: h.deep, boxShadow: `inset 3px 0 0 ${h.solid}` }}>
      <span className="font-mono text-[10.5px] truncate">#{r.seq} · {r.typeCode || r.fieldId}</span>
      <span className="text-[12.5px] font-semibold leading-[1.3] break-words">{r.title}</span>
      {r.dependsOn.length > 0 && <span className="text-[11px]">after #{r.dependsOn.join(", #")}</span>}
    </div>
  );
}

export function PlanDrawn({ rows, fields, shape, weeks }: { rows: Row[]; fields: Record<string, FieldHue>; shape: ReturnType<typeof shapeOf<Row>>; weeks: number | null }) {
  if (!rows.length) return null;
  const cols = Math.min(shape.depth, 4);
  return (
    <section className="grid gap-5">
      <H sub="When each job can start: a job opens once every row it waits on is delivered." right={<span className="text-[13px] text-ink-2"><b className="text-ink">{shape.depth}</b> step{shape.depth === 1 ? "" : "s"} deep · <b className="text-ink">{shape.atOnce}</b> at once · {weeks === null ? "weeks: too few to say" : <><b className="text-ink">{weeks}</b> wk</>}</span>}>The plan, drawn</H>
      <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-[repeat(var(--cols),minmax(0,1fr))]" style={{ ["--cols" as string]: cols }}>
        {shape.perStep.map((step, i) => (
          <div key={i} className="grid gap-2 content-start min-w-0">
            <Label>{i === 0 ? "Can start now" : `After step ${i}`}</Label>
            {step.map((r) => <Block key={r.seq} r={r} fields={fields} />)}
          </div>
        ))}
      </div>
      <div className="rounded-[20px] bg-surface p-5 grid gap-2">
        <Label>Along the longest chain</Label>
        <div className="grid gap-1.5" role="img" aria-label={`${rows.length} jobs across ${shape.depth} steps`}>
          {rows.map((r) => { const s = shape.steps[r.seq] ?? 0; const h = fields[r.fieldId]?.hue ?? QUIET_HUE; return (
            <div key={r.seq} className="grid grid-cols-[34px_1fr] items-center gap-2" title={`#${r.seq} ${r.title}`}>
              <span className="font-mono text-[11px] text-ink-3">#{r.seq}</span>
              <span className="relative h-3 rounded-full bg-sunk">
                <span className="absolute top-0 h-3 rounded-full" style={{ left: `${(s / shape.depth) * 100}%`, width: `${100 / shape.depth}%`, background: h.solid }} />
              </span>
            </div>
          ); })}
        </div>
        <div className="flex justify-between font-mono text-[10.5px] text-ink-3 pl-[42px]"><span>now</span><span>step {shape.depth}</span></div>
      </div>
      {shape.phased && (
        <div className="grid gap-3">
          <Label>By phase</Label>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {shape.phases.map((p) => (
              <div key={p.phase} className="rounded-[20px] bg-sunk p-4 grid gap-2 content-start min-w-0">
                <div className="flex items-baseline justify-between gap-2"><span className="font-display font-[800] text-[17px] tracking-[-0.02em] capitalize">{p.phase}</span><span className="font-mono text-[12px] text-ink-3">{p.rows.length}</span></div>
                <p className="text-[12px] text-ink-2 leading-[1.4]">{PHASE_WORDS[p.phase]}</p>
                {p.rows.length ? p.rows.map((r) => <Block key={r.seq} r={r} fields={fields} />) : <span className="text-[12px] text-ink-3">No job in this phase.</span>}
              </div>
            ))}
          </div>
          {shape.unphased.length > 0 && <p className="text-[12.5px] text-ink-2">No phase on {shape.unphased.map((r) => `#${r.seq}`).join(", ")}.</p>}
        </div>
      )}
    </section>
  );
}
