// The small charts on the analytics cards: thin marks with a 2px gap of the card's own ground between parts, words in ink, colour only
// on the marks, a legend beside any chart with two or more parts. Each chart names what it shows; the detail sheet lists the rows.
import type { Chart, Seg } from "./types";
import { DonutLive } from "./DonutLive";
import { CountFigure } from "@/ui/motion";

const SURFACE = "var(--color-surface)";

function Legend({ segs, max = 4, big = false }: { segs: Seg[]; max?: number; big?: boolean }) {
  const shown = segs.slice(0, max);
  return (
    <ul className={`grid min-w-0 ${big ? "gap-2.5 text-[14.5px]" : "gap-1 text-[12px]"}`}>
      {shown.map((s, i) => (
        <li key={s.label} className={`fade-in grid grid-cols-[auto_minmax(0,1fr)_auto] items-center ${big ? "gap-3" : "gap-2"}`} style={{ "--i": i } as React.CSSProperties}>
          <span aria-hidden className={big ? "size-3 rounded-[4px]" : "size-2.5 rounded-[3px]"} style={{ background: s.color }} />
          <span className="truncate text-ink-2">{s.label}</span>
          <span className={`tabular-nums whitespace-nowrap ${big ? "font-display font-[800] text-[17px] text-ink" : "text-[11.5px] text-ink-3"}`}>{s.note}</span>
        </li>
      ))}
      {segs.length > max && <li className="text-[11.5px] text-ink-3 pl-[18px]">+ {segs.length - max} more</li>}
    </ul>
  );
}

function Donut({ segs, label, size = 80, big = false }: { segs: Seg[]; label: string; size?: number; /** a card with room: the ring large, the total inside it */ big?: boolean }) {
  const stroke = big ? 22 : 12, r = (size - stroke) / 2, L = 2 * Math.PI * r, total = segs.reduce((t, s) => t + s.value, 0), gap = segs.length > 1 ? 2 : 0;
  let at = 0;
  return (
    <div className={`grid grid-cols-[auto_minmax(0,1fr)] items-center ${big ? "gap-7" : "gap-4"}`}>
      <span className="relative grid place-items-center shrink-0">
      {big && <span aria-hidden className="absolute grid justify-items-center leading-none"><b className="font-display font-[800] text-[34px] tracking-[-0.03em] text-ink tabular-nums"><CountFigure text={String(total)} ms={800} /></b><span className="text-[12px] text-ink-3 mt-1">jobs</span></span>}
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label} className="shrink-0 -rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-sunk)" strokeWidth={stroke} />
        {total > 0 && segs.map((s, i) => {
          const len = Math.max(0, (s.value / total) * L - gap); const off = at; at += (s.value / total) * L;
          // each part strokes round from its own start, in turn, as the card comes on screen (ui/motion Reveal)
          return <circle key={s.label} className="draw-seg" style={{ "--i": i } as React.CSSProperties} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={s.color} strokeWidth={stroke} strokeDasharray={`${len} ${L - len}`} strokeDashoffset={-off}><title>{`${s.label}: ${s.note}`}</title></circle>;
        })}
      </svg>
      </span>
      <Legend segs={segs} big={big} />
    </div>
  );
}

function Bar({ segs, label }: { segs: Seg[]; label: string }) {
  return (
    <div className="grid gap-2.5">
      <div role="img" aria-label={label} className="flex gap-[2px] h-2.5">
        {segs.map((s, i) => <span key={s.label} title={`${s.label}: ${s.note}`} className="grow-x h-full rounded-full min-w-1.5" style={{ flexGrow: s.value, flexBasis: 0, background: s.color, "--i": i } as React.CSSProperties} />)}
      </div>
      <Legend segs={segs} max={5} />
    </div>
  );
}

function Columns({ cols, at, label }: Extract<Chart, { kind: "columns" }>) {
  const max = Math.max(1, ...cols.map((c) => c.closed + c.held + c.rest)); const H = 56;
  const shown = cols.slice(0, 10);
  return (
    <div className="grid gap-1.5">
      <div role="img" aria-label={label} className="flex items-end gap-2 h-[56px] border-b border-line">
        {shown.map((c, i) => {
          const part = (n: number, color: string, top: boolean) => n > 0 && <span className={`grow-y ${top ? "rounded-t-[4px]" : ""}`} style={{ height: Math.max(3, (n / max) * H - 2), background: color, "--i": i } as React.CSSProperties} />;
          const parts = [[c.closed, "var(--color-verified)"], [c.held, "var(--color-held)"], [c.rest, "var(--color-ink-4)"]] as const;
          const last = parts.map(([n]) => n > 0).lastIndexOf(true);
          return (
            <span key={c.label} title={`Step ${c.label}: ${c.closed} closed, ${c.held} in hand, ${c.rest} to come`} className={`flex flex-col-reverse gap-[2px] w-full max-w-6 ${i + 1 === at ? "" : "opacity-80"}`}>
              {parts.map(([n, color], k) => <span key={k} className="contents">{part(n, color, k === last)}</span>)}
            </span>
          );
        })}
      </div>
      <div className="flex gap-2">
        {shown.map((c, i) => <span key={c.label} className={`w-full max-w-6 text-center text-[11px] tabular-nums ${i + 1 === at ? "text-ink font-semibold" : "text-ink-3"}`}>{c.label}</span>)}
      </div>
    </div>
  );
}

function Bars({ rows, label }: Extract<Chart, { kind: "bars" }>) {
  const max = Math.max(1, ...rows.map((r) => r.value)); const shown = rows.slice(0, 4);
  return (
    <div role="img" aria-label={label} className="grid gap-2">
      {shown.map((r, i) => (
        <div key={r.label} className="grid grid-cols-[minmax(0,42%)_minmax(0,1fr)_auto] items-center gap-2 text-[12px]" title={`${r.label}: ${r.note}`}>
          <span className="truncate text-ink-2">{r.label}</span>
          <span className="h-2 rounded-r-[4px] bg-sunk overflow-hidden"><span className="grow-x block h-full rounded-r-[4px]" style={{ width: r.value ? `${Math.max(4, (r.value / max) * 100)}%` : 0, background: r.color, "--i": i } as React.CSSProperties} /></span>
          <span className="text-[11.5px] text-ink-3 tabular-nums w-7 text-right">{r.note}</span>
        </div>
      ))}
      {rows.length > 4 && <span className="text-[11.5px] text-ink-3">+ {rows.length - 4} more</span>}
    </div>
  );
}

function Range({ rows, label }: Extract<Chart, { kind: "range" }>) {
  const x = (v: number) => `${Math.min(100, Math.max(0, v * 100))}%`;
  return (
    <div role="img" aria-label={label} className="grid gap-2.5">
      {rows.map((r, i) => (
        <div key={r.label} className="grid grid-cols-[minmax(0,38%)_minmax(0,1fr)] items-center gap-2.5" title={r.note}>
          <span className="text-[12px] text-ink-2 truncate">{r.label}</span>
          <span className="relative h-3">
            <span className="absolute inset-x-0 top-1/2 h-px bg-line" />
            {/* the band grows out, then the job's own price pops onto it as a small square, no dot (the wrappers carry the motion; the marks keep their centring) */}
            <span className="grow-x absolute inset-0" style={{ "--i": i } as React.CSSProperties}><span className="absolute top-1/2 -translate-y-1/2 h-2 rounded-full" style={{ left: x(r.lo), width: `calc(${x(r.hi)} - ${x(r.lo)})`, background: `color-mix(in srgb, ${r.color} 30%, transparent)` }} /></span>
            <span className="absolute top-0 bottom-0 w-px bg-ink-3" style={{ left: x(r.mid) }} />
            <span className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ left: x(r.at) }}><span className="pop block size-2.5 rounded-[3px]" style={{ background: r.color, outline: `2px solid ${SURFACE}`, "--i": i + 3 } as React.CSSProperties} /></span>
          </span>
        </div>
      ))}
    </div>
  );
}

/** The chart a card or its sheet draws. */
export function ChartView({ chart, big = false }: { chart: Chart; /** a donut drawn large, for a card with room (Home's Your work, 2026-11-24) */ big?: boolean }) {
  switch (chart.kind) {
    // the large one (Home's Your work) answers the pointer and a press (./DonutLive, user 2026-12-01); a card's small one stays still
    case "donut": return big ? <DonutLive segs={chart.segs} label={chart.label} /> : <Donut segs={chart.segs} label={chart.label} size={80} />;
    case "bar": return <Bar segs={chart.segs} label={chart.label} />;
    case "columns": return <Columns {...chart} />;
    case "bars": return <Bars {...chart} />;
    case "range": return <Range {...chart} />;
  }
}
