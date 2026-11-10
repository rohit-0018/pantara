// The timeline as a radar scope: now at the centre, one blip per dated job at its days left, overdue on the ring inside the 0.
import { daysTo } from "@/modules/jobs/job-queries";
import type { WorkBoard } from "../../work-queries";
import "./work-depth.css";

type T = NonNullable<WorkBoard["timeline"]>;
const MAX = 12;
const RINGS = [7, 14, 30] as const;
const OVER_R = 24, IN_R = 32, OUT_R = 100; // viewBox units of 220: the hub, the 0 and the 30-day ring
const radius = (d: number) => IN_R + (OUT_R - IN_R) * Math.min(d, 30) / 30;

/** Each dot's days left, by the same daysTo the cards use; a dot whose row is not on the page is read off the axis' own scale. */
export function radarDays(t: T, due: Map<string, number>, now: number) {
  const ref = t.dots.find((d) => due.has(d.code) && Math.abs(d.pct - t.nowPct) > 0.5);
  const per = ref ? (due.get(ref.code)! - now) / (ref.pct - t.nowPct) : null;
  // ponytail: an axis-derived deadline can land a day off right at midnight; exact when the row is on the page
  return new Map(t.dots.flatMap((d) => {
    const at = due.get(d.code) ?? (per === null ? null : now + (d.pct - t.nowPct) * per);
    return at === null ? [] : [[d.code, daysTo(new Date(at), new Date(now))] as const];
  }));
}

export function Radar({ t, days }: { t: T; days: Map<string, number> }) {
  const shown = t.dots.filter((d) => days.has(d.code)).slice(0, MAX);
  if (shown.length === 0) return null;
  return (
    <div aria-hidden className="wk-radar">
      <span className="wk-radar-arm" />
      <svg viewBox="0 0 220 220" className="wk-radar-grid">
        <line x1="110" y1="8" x2="110" y2="212" /><line x1="8" y1="110" x2="212" y2="110" />
        <circle cx="110" cy="110" r={OVER_R} className="wk-ring-over" />
        {RINGS.map((d) => <circle key={d} cx="110" cy="110" r={radius(d)} />)}
      </svg>
      {shown.map((d, i) => {
        const n = days.get(d.code)!;
        const over = d.overdue || n < 0;
        const r = over ? OVER_R : n > 30 ? OUT_R + 5 : radius(n);
        const a = (-90 + (i * 360) / shown.length) * (Math.PI / 180);
        const x = 50 + (r * Math.cos(a)) / 2.2, y = 50 + (r * Math.sin(a)) / 2.2;
        return (
          <span key={d.code} className="wk-blip" data-tone={over ? "over" : d.filled ? "run" : "paid"} data-first={d.first || undefined}
            style={{ left: `${x}%`, top: `${y}%`, "--i": i } as React.CSSProperties} />
        );
      })}
    </div>
  );
}
