"use client";
// The large donut (Home's Your work) answers the pointer and a press (user 2026-12-01: "when hovered it should kind of expand as well as get
// highlighted", "same when I click this chart"): the part under the pointer, or the one pressed, steps out of the ring and thickens, the
// others step back, and the middle says that part's count and name in place of the total; its legend row lights with it. A press keeps it
// so until pressed again, or another is; the legend's rows are buttons that do the same from the keyboard. Each part still strokes round in
// turn as the card is seen (ui/motion Reveal, .draw-seg), the total counting up in the middle and the legend's rows fading in after.
import { useState } from "react";
import { CountFigure } from "@/ui/motion";
import type { Seg } from "./types";

export function DonutLive({ segs, label, size = 192 }: { segs: Seg[]; label: string; size?: number }) {
  const [hot, setHot] = useState<number | null>(null); // under the pointer, or focused in the legend
  const [kept, setKept] = useState<number | null>(null); // pressed: stays until pressed again
  const on = hot ?? kept;
  const press = (i: number) => setKept((k) => (k === i ? null : i));
  // the ring as wide as the still one (176 across), with room round it for a part to step out
  const stroke = 22, r = (size - stroke - 16) / 2, L = 2 * Math.PI * r, total = segs.reduce((t, s) => t + s.value, 0), gap = segs.length > 1 ? 2 : 0;
  const shown = on !== null ? segs[on] : null;
  let at = 0;
  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-7">
      <span className="relative grid place-items-center shrink-0">
        <span aria-hidden className="absolute grid justify-items-center leading-none pointer-events-none">
          <b key={on ?? "all"} className="donut-figure font-display font-[800] text-[34px] tracking-[-0.03em] tabular-nums" style={{ color: shown ? shown.color : "var(--color-ink)" }}>{shown ? shown.value : <CountFigure text={String(total)} ms={800} />}</b>
          <span className="text-[12px] text-ink-3 mt-1">{shown ? shown.label : "jobs"}</span>
        </span>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label} className="shrink-0 -rotate-90 overflow-visible" onPointerLeave={() => setHot(null)}>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-sunk)" strokeWidth={stroke} />
          {total > 0 && segs.map((s, i) => {
            const share = s.value / total;
            const len = Math.max(0, share * L - gap); const off = at; const mid = (at + (share * L) / 2) / L; at += share * L;
            // a part steps out along the middle of its own arc, in the ring's own turn (the svg is turned a quarter back)
            const out = on === i ? 7 : 0; const a = mid * 2 * Math.PI;
            return (
              <circle key={s.label} className="draw-seg donut-seg cursor-pointer" data-on={on === i || undefined} data-off={on !== null && on !== i || undefined}
                style={{ "--i": i, strokeWidth: on === i ? stroke + 8 : stroke, transform: `translate(${(Math.cos(a) * out).toFixed(2)}px, ${(Math.sin(a) * out).toFixed(2)}px)` } as React.CSSProperties}
                cx={size / 2} cy={size / 2} r={r} fill="none" stroke={s.color} strokeDasharray={`${len} ${L - len}`} strokeDashoffset={-off}
                onPointerEnter={() => setHot(i)} onClick={() => press(i)}>
                <title>{`${s.label}: ${s.note}`}</title>
              </circle>
            );
          })}
        </svg>
      </span>
      <ul className="grid min-w-0 gap-1 text-[14.5px]">
        {segs.slice(0, 4).map((s, i) => (
          <li key={s.label} className="fade-in" style={{ "--i": i } as React.CSSProperties}>
            <button type="button" aria-pressed={kept === i} onClick={() => press(i)} onPointerEnter={() => setHot(i)} onPointerLeave={() => setHot(null)} onFocus={() => setHot(i)} onBlur={() => setHot(null)}
              className="donut-row grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-[12px] px-2.5 py-1.5 -mx-2.5 text-left cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ink"
              data-on={on === i || undefined} data-off={on !== null && on !== i || undefined} style={{ "--seg": s.color } as React.CSSProperties}>
              <span aria-hidden className="donut-key size-3 rounded-[4px]" style={{ background: s.color }} />
              <span className="truncate text-ink-2">{s.label}</span>
              <span className="tabular-nums whitespace-nowrap font-display font-[800] text-[17px] text-ink">{s.note}</span>
            </button>
          </li>
        ))}
        {segs.length > 4 && <li className="text-[11.5px] text-ink-3 pl-[18px]">+ {segs.length - 4} more</li>}
      </ul>
    </div>
  );
}
