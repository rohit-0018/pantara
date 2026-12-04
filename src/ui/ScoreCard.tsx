"use client";
// The Trust Score card (client 2026-12-03, of the white tile floating beside Join: "let's keep this design everywhere in our platform"): a
// white card, the figure in a green ring that fills to its share, the name of the score under it. One design wherever a score shows (Home,
// Settings, a record's history, the Race). The ring fills once the card comes into view; with reduced motion it stands full at once.
import { useEffect, useRef, useState } from "react";
import { clsx } from "clsx";

const SIZES = { sm: { ring: 56, stroke: 6, figure: 19, pad: "px-3.5 py-3", w: 112 }, md: { ring: 76, stroke: 8, figure: 26, pad: "px-5 py-4", w: 148 }, lg: { ring: 112, stroke: 10, figure: 38, pad: "px-6 py-5", w: 196 } } as const;

export function ScoreCard({ value, max = 100, label = "Trust Score", sub, size = "md", hue = "var(--color-verified)", bare = false, className }: {
  value: number; max?: number; /** the score's name, under the ring */ label?: React.ReactNode; /** a quiet line under the name */ sub?: React.ReactNode;
  size?: keyof typeof SIZES; /** the ring's colour */ hue?: string;
  /** drawn without its own card, for a panel that is already the card (a record's score: client 2026-12-04, "a box within a box, it can just be one box") */ bare?: boolean;
  className?: string;
}) {
  const s = SIZES[size];
  const r = (s.ring - s.stroke) / 2, c = 2 * Math.PI * r;
  const share = Math.max(0, Math.min(1, max > 0 ? value / max : 0));
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e?.isIntersecting) { setOn(true); io.disconnect(); } }, { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} role="img" aria-label={`${typeof label === "string" ? label : "Score"}: ${value} out of ${max}`}
      className={clsx("grid justify-items-center gap-1.5 text-center", !bare && "rounded-[18px] bg-surface shadow-[0_0_0_1px_var(--color-line),var(--lift-2)]", !bare && s.pad, className)} style={bare ? undefined : { width: s.w }}>
      <span className="relative grid place-items-center" style={{ width: s.ring, height: s.ring }}>
        <svg aria-hidden width={s.ring} height={s.ring} viewBox={`0 0 ${s.ring} ${s.ring}`} className="absolute inset-0 -rotate-90">
          <circle cx={s.ring / 2} cy={s.ring / 2} r={r} fill="none" stroke="var(--color-sunk)" strokeWidth={s.stroke} />
          <circle cx={s.ring / 2} cy={s.ring / 2} r={r} fill="none" stroke={hue} strokeWidth={s.stroke} strokeLinecap="round"
            strokeDasharray={`${(on ? share * c : 0).toFixed(1)} ${c.toFixed(1)}`} className="transition-[stroke-dasharray] duration-[1400ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none" />
        </svg>
        <b className="relative font-display font-[800] tracking-[-0.03em] text-ink tabular-nums" style={{ fontSize: s.figure }}>{value}</b>
      </span>
      <span className="text-[11.5px] font-semibold text-ink-2 leading-tight">{label}</span>
      {sub && <span className="text-[11px] text-ink-3 leading-tight">{sub}</span>}
    </div>
  );
}
