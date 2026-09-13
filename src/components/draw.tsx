"use client";
import * as React from "react";
import { motion, useInView, useMotionValue, useSpring, useTransform, useReducedMotion, animate } from "motion/react";

/* Complaint 1: figures are drawn, not written.
   Complaint 3: everything that can move, moves — and stops moving when the
   viewer has asked for reduced motion. */

const FIG_SPRING = { stiffness: 120, damping: 20, restDelta: 0.01 };

/* Arrival that cannot fail. useInView alone leaves a figure at zero whenever the
   element never intersects — inside a horizontal shelf, in a print or screenshot
   pass, or when the viewport is taller than the page. The timer guarantees the
   real number is always reached. */
function useArrived(ref: React.RefObject<Element | null>, delay = 900) {
  const inView = useInView(ref, { once: true, margin: "0px 0px -8% 0px" });
  const [late, setLate] = React.useState(false);
  React.useEffect(() => {
    const t = setTimeout(() => setLate(true), delay);
    return () => clearTimeout(t);
  }, [delay]);
  return inView || late;
}

/** A number that springs to its value on arrival, and again when it changes. */
export function SpringNum({
  value, decimals = 0, prefix, suffix, size = 28, weight = 700, tone, compact, display,
}: { value: number; decimals?: number; prefix?: string; suffix?: string; size?: number; weight?: number; tone?: string; compact?: boolean; display?: boolean }) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const inView = useArrived(ref);
  const reduced = useReducedMotion();
  const mv = useMotionValue(reduced ? value : 0);
  const spring = useSpring(mv, FIG_SPRING);
  const [text, setText] = React.useState(reduced ? fmt(value, decimals, compact) : fmt(0, decimals, compact));

  React.useEffect(() => { if (inView) mv.set(value); }, [inView, value, mv]);
  React.useEffect(() => spring.on("change", (v) => setText(fmt(v, decimals, compact))), [spring, decimals, compact]);

  return (
    <span ref={ref} className={display ? "display" : "fig"} style={{
      fontSize: size, fontWeight: weight, color: tone,
      letterSpacing: display ? "-0.05em" : "-0.035em",
      lineHeight: display ? 0.92 : undefined,
      whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums",
    }}>
      {prefix && <span style={{ fontSize: size * 0.66, opacity: 0.6 }}>{prefix}</span>}
      {text}
      {suffix && <span style={{ fontSize: size * 0.56, opacity: 0.6, marginLeft: 1 }}>{suffix}</span>}
    </span>
  );
}

function fmt(v: number, d: number, compact?: boolean) {
  if (compact) {
    if (Math.abs(v) >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}m`;
    if (Math.abs(v) >= 1_000) return `${(v / 1_000).toFixed(Math.abs(v) >= 100_000 ? 0 : 1)}k`;
  }
  return v.toLocaleString("en-GB", { minimumFractionDigits: d, maximumFractionDigits: d });
}

/** A standing, drawn: an arc for the score and a lighter arc for its interval. */
export function Dial({
  score, lo, hi, size = 132, tone = "var(--color-verified)", label, sub, empty,
}: { score: number; lo: number; hi: number; size?: number; tone?: string; label?: string; sub?: string; empty?: boolean }) {
  const ref = React.useRef<SVGSVGElement>(null);
  const inView = useArrived(ref);
  const reduced = useReducedMotion();
  const r = size / 2 - 11;
  const c = 2 * Math.PI * r;
  const SWEEP = 0.76;                 /* three-quarter dial, gap at the bottom */
  const arc = (p: number) => c * SWEEP * Math.max(0, Math.min(1, p));
  const rot = `rotate(${90 + (1 - SWEEP) * 180} ${size / 2} ${size / 2})`;

  return (
    <div style={{ display: "grid", placeItems: "center", position: "relative", width: size, height: size }}>
      <svg ref={ref} width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ display: "block", position: "absolute", inset: 0 }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-sunk)" strokeWidth="11" strokeLinecap="round"
          strokeDasharray={`${arc(1)} ${c}`} transform={rot} />
        {!empty && (
          <>
            {/* the credible interval, drawn as a wider, lighter band */}
            <motion.circle
              cx={size / 2} cy={size / 2} r={r} fill="none" stroke={tone} strokeOpacity={0.26} strokeWidth="11" strokeLinecap="round"
              strokeDasharray={`${arc(hi / 100)} ${c}`} transform={rot}
              initial={{ strokeDashoffset: reduced ? 0 : arc(hi / 100) }}
              animate={inView ? { strokeDashoffset: 0 } : {}}
              transition={{ duration: reduced ? 0 : 0.9, ease: [0.16, 1, 0.3, 1] }}
            />
            <motion.circle
              cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-paper)" strokeWidth="11" strokeLinecap="butt"
              strokeDasharray={`${arc(lo / 100)} ${c}`} transform={rot} opacity={0}
            />
            <motion.circle
              cx={size / 2} cy={size / 2} r={r} fill="none" stroke={tone} strokeWidth="11" strokeLinecap="round"
              strokeDasharray={`${arc(score / 100)} ${c}`} transform={rot}
              initial={{ strokeDashoffset: reduced ? 0 : arc(score / 100) }}
              animate={inView ? { strokeDashoffset: 0 } : {}}
              transition={{ duration: reduced ? 0 : 1.1, ease: [0.16, 1, 0.3, 1], delay: reduced ? 0 : 0.08 }}
            />
          </>
        )}
      </svg>
      <div style={{ display: "grid", justifyItems: "center", gap: 1, position: "relative" }}>
        {empty ? (
          <span style={{ fontSize: 13, fontWeight: 650, color: "var(--color-ink-4)" }}>No record</span>
        ) : (
          <>
            <SpringNum value={score} size={size * 0.29} weight={700} />
            {label && <span className="label" style={{ fontSize: 11 }}>{label}</span>}
          </>
        )}
      </div>
      {sub && !empty && (
        <span className="fig" style={{ position: "absolute", bottom: 2, fontSize: 10.5, color: "var(--color-ink-3)" }}>{sub}</span>
      )}
    </div>
  );
}

/** A split, drawn. Segments carry their own colour and animate in width. */
export function StackBar({
  parts, height = 12, radius = 99, showLegend, total,
}: { parts: { label: string; value: number; hue: string }[]; height?: number; radius?: number; showLegend?: boolean; total?: number }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const inView = useArrived(ref);
  const reduced = useReducedMotion();
  const sum = (total ?? parts.reduce((s, p) => s + p.value, 0)) || 1;
  return (
    <div ref={ref} style={{ display: "grid", gap: 10 }}>
      <div style={{ display: "flex", gap: 3, height, borderRadius: radius, overflow: "hidden", background: "var(--color-sunk)" }}>
        {parts.map((p, i) => (
          <motion.div key={p.label + i}
            title={`${p.label} · ${p.value}`}
            initial={{ width: reduced ? `${(p.value / sum) * 100}%` : 0 }}
            animate={inView ? { width: `${(p.value / sum) * 100}%` } : {}}
            transition={{ duration: reduced ? 0 : 0.7, ease: [0.16, 1, 0.3, 1], delay: reduced ? 0 : i * 0.07 }}
            style={{ background: p.hue, borderRadius: radius, minWidth: p.value > 0 ? 4 : 0 }}
          />
        ))}
      </div>
      {showLegend && (
        <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
          {parts.filter((p) => p.value > 0).map((p) => (
            <span key={p.label} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12 }}>
              <span style={{ width: 8, height: 8, borderRadius: 99, background: p.hue }} />
              <span style={{ color: "var(--color-ink-2)" }}>{p.label}</span>
              <span className="fig" style={{ fontWeight: 600 }}>{p.value}</span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

/** A deadline, drawn: a bar that depletes toward the day it bites. */
export function Deplete({ elapsed, total, overdue, height = 6, hue }: { elapsed: number; total: number; overdue?: boolean; height?: number; hue?: string }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const inView = useArrived(ref);
  const reduced = useReducedMotion();
  const p = Math.max(0, Math.min(1, 1 - elapsed / Math.max(1, total)));
  const colour = hue ?? (overdue ? "var(--color-disputed)" : p < 0.25 ? "var(--color-delivered)" : "var(--color-held)");
  return (
    <div ref={ref} style={{ height, borderRadius: 99, background: "var(--color-sunk)", overflow: "hidden", width: "100%" }}>
      <motion.div
        initial={{ width: reduced ? `${overdue ? 100 : p * 100}%` : 0 }}
        animate={inView ? { width: `${overdue ? 100 : p * 100}%` } : {}}
        transition={{ duration: reduced ? 0 : 0.8, ease: [0.16, 1, 0.3, 1] }}
        style={{ height: "100%", background: colour, borderRadius: 99 }}
      />
    </div>
  );
}

/** A rate, drawn. Area + line, drawn on arrival. */
export function Area({
  values, height = 70, hue = "var(--color-brand)", labels, flat,
}: { values: number[]; height?: number; hue?: string; labels?: string[]; flat?: boolean }) {
  const ref = React.useRef<SVGSVGElement>(null);
  const inView = useArrived(ref);
  const reduced = useReducedMotion();
  const w = 300;
  const max = Math.max(...values, 1), min = Math.min(...values, 0), span = max - min || 1;
  const pt = (v: number, i: number): [number, number] => [
    (i / Math.max(1, values.length - 1)) * w,
    height - ((v - min) / span) * (height - 10) - 5,
  ];
  const line = values.map((v, i) => { const [x, y] = pt(v, i); return `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`; }).join(" ");
  const area = `${line} L${w} ${height} L0 ${height} Z`;
  const id = React.useId();
  return (
    <div style={{ display: "grid", gap: 6 }}>
      <svg ref={ref} viewBox={`0 0 ${w} ${height}`} preserveAspectRatio="none" style={{ width: "100%", height, display: "block", overflow: "visible" }}>
        <defs>
          <linearGradient id={`g${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={hue} stopOpacity="0.26" />
            <stop offset="100%" stopColor={hue} stopOpacity="0" />
          </linearGradient>
        </defs>
        {!flat && (
          <motion.path d={area} fill={`url(#g${id})`}
            initial={{ opacity: reduced ? 1 : 0 }} animate={inView ? { opacity: 1 } : {}}
            transition={{ duration: reduced ? 0 : 0.6, delay: reduced ? 0 : 0.25 }} />
        )}
        <motion.path d={line} fill="none" stroke={hue} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          initial={{ pathLength: reduced ? 1 : 0 }} animate={inView ? { pathLength: 1 } : {}}
          transition={{ duration: reduced ? 0 : 1, ease: [0.16, 1, 0.3, 1] }} />
      </svg>
      {labels && (
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span className="fig" style={{ fontSize: 10.5, color: "var(--color-ink-3)" }}>{labels[0]}</span>
          <span className="fig" style={{ fontSize: 10.5, color: "var(--color-ink-3)" }}>{labels[labels.length - 1]}</span>
        </div>
      )}
    </div>
  );
}

/** A count split by kind, drawn as columns. */
export function Columns({
  items, height = 110, showValues,
}: { items: { label: string; value: number; hue: string }[]; height?: number; showValues?: boolean }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const inView = useArrived(ref);
  const reduced = useReducedMotion();
  const max = Math.max(...items.map((i) => i.value), 1);
  return (
    <div ref={ref} style={{ display: "grid", gridTemplateColumns: `repeat(${items.length}, minmax(0,1fr))`, gap: 8 }}>
      {items.map((it, i) => (
        <div key={it.label} style={{ display: "flex", flexDirection: "column", gap: 6 }} title={`${it.label} · ${it.value}`}>
          {showValues && <span className="fig" style={{ fontSize: 11, textAlign: "center", color: "var(--color-ink-2)" }}>{it.value}</span>}
          <div style={{ height, display: "flex", alignItems: "flex-end" }}>
            <motion.div
              initial={{ height: reduced ? `${(it.value / max) * 100}%` : "0%" }}
              animate={inView ? { height: `${Math.max(3, (it.value / max) * 100)}%` } : {}}
              transition={{ duration: reduced ? 0 : 0.65, ease: [0.16, 1, 0.3, 1], delay: reduced ? 0 : i * 0.05 }}
              style={{ background: it.hue, borderRadius: 8, width: "100%", minHeight: 4 }}
            />
          </div>
          <span className="label" style={{ fontSize: 10.5, textAlign: "center" }}>{it.label}</span>
        </div>
      ))}
    </div>
  );
}

/** Arrival. Every page and every shelf uses this. */
export function Reveal({
  children, delay = 0, y = 14, className, style,
}: { children: React.ReactNode; delay?: number; y?: number; className?: string; style?: React.CSSProperties }) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className={className} style={style}
      initial={{ opacity: 0, y: reduced ? 0 : y }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduced ? 0.18 : 0.52, ease: [0.16, 1, 0.3, 1], delay }}
    >{children}</motion.div>
  );
}

/** Staggered arrival for a list or grid of tiles. */
export function Stagger({ children, gap = 0.04, className, style }: { children: React.ReactNode; gap?: number; className?: string; style?: React.CSSProperties }) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className={className} style={style}
      initial="hide" animate="show"
      variants={{ show: { transition: { staggerChildren: reduced ? 0 : gap } } }}
    >{children}</motion.div>
  );
}

export function StaggerItem({ children, className, style, y = 12 }: { children: React.ReactNode; className?: string; style?: React.CSSProperties; y?: number }) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className={className} style={style}
      variants={{
        hide: { opacity: 0, y: reduced ? 0 : y },
        show: { opacity: 1, y: 0, transition: { duration: reduced ? 0.16 : 0.46, ease: [0.16, 1, 0.3, 1] } },
      }}
    >{children}</motion.div>
  );
}
