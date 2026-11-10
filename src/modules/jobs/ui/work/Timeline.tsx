// Every dated job on this side on one axis of time, now as a rule down it (the prototype's RunOut lane, without motion).
import Link from "next/link";
import type { WorkBoard } from "../../work-queries";
import { Radar, radarDays } from "./Radar";

export function Timeline({ t, due, now }: { t: NonNullable<WorkBoard["timeline"]>; due?: Map<string, number>; now?: number }) {
  const clamp = (p: number) => Math.min(94, Math.max(6, p));
  const ends: number[] = []; // a dot takes the first lane whose last dot is 5% of the axis away (16px on a phone)
  const lane = new Map(t.dots.map((d, i) => [i, d.pct] as const).sort((a, b) => a[1] - b[1]).map(([i, pct]) => { let l = ends.findIndex((e) => pct - e >= 5); if (l < 0) l = ends.length; ends[l] = pct; return [i, l] as const; }));
  return (
    <div className="grid gap-2">
      {due && now !== undefined && <div className="pb-3"><Radar t={t} days={radarDays(t, due, now)} /></div>}
      <div className="flex gap-4 flex-wrap text-[11.5px] text-ink-2">
        <span className="inline-flex items-center gap-1.5"><span aria-hidden className="w-2 h-2 rounded-full bg-ink-2" />still running</span>
        <span className="inline-flex items-center gap-1.5"><span aria-hidden className="w-2 h-2 rounded-full border-2 border-ink-3" />ticked, waiting on money</span>
      </div>
      <div className="relative rounded-[14px] bg-sunk" style={{ height: Math.max(58, 20 + ends.length * 15) }}>
        <span aria-hidden className="absolute top-1.5 bottom-1.5 w-[2px] bg-ink rounded-full" style={{ left: `${t.nowPct}%` }} />
        {t.dots.map((d, i) => (
          <Link key={d.code} href={`/jobs/${d.code}`} aria-label={`${d.code} ${d.title}`} title={`${d.code} · ${d.title}`}
            className="absolute -translate-x-1/2 rounded-full hover:scale-125 transition-transform"
            style={d.first
              ? { left: `${d.pct}%`, top: 6 + lane.get(i)! * 15 - 3, width: 16, height: 16, border: `2px solid ${d.overdue ? "var(--color-disputed)" : "var(--color-brand)"}`, background: "var(--color-surface)", boxShadow: `inset 0 0 0 3px var(--color-surface), inset 0 0 0 8px ${d.overdue ? "var(--color-disputed)" : "var(--color-brand)"}` }
              : { left: `${d.pct}%`, top: 6 + lane.get(i)! * 15, width: 10, height: 10, background: d.filled ? d.hue : "transparent", border: d.filled ? undefined : `2px solid ${d.hue}` }} />
        ))}
      </div>
      <div className="relative h-8 text-[11px] text-ink-3">
        {t.left && <span className="absolute left-0 top-0">{t.left}</span>}
        <span className="absolute top-0 -translate-x-1/2 grid justify-items-center leading-tight" style={{ left: `${clamp(t.nowPct)}%` }}><b className="text-ink tracking-[0.12em] text-[10.5px]">NOW</b><span className="text-ink-2">today</span></span>
        {t.right && <span className="absolute right-0 top-0">{t.right}</span>}
      </div>
    </div>
  );
}
