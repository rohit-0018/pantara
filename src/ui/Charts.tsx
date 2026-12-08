"use client";
// Pantara's charts on Bklit UI (src/ui/charts, MIT): the proto.tsx shapes keep their props, these draw them with Bklit's motion and tooltips.
import { useSyncExternalStore } from "react";
import type { Transition } from "motion/react";
import Link from "next/link";
import NumberFlow, { type Format } from "@number-flow/react";
import { curveMonotoneX } from "d3-shape";
import { Gauge } from "./charts/gauge";
import { AreaChart } from "./charts/area-chart";
import { Area as AreaSeries } from "./charts/area";
import { Grid } from "./charts/grid";
import { ChartTooltip } from "./charts/tooltip";
import { BarChart } from "./charts/bar-chart";
import { Bar } from "./charts/bar";
import { AreaSparkline } from "./charts/sparkline";
import { useSeen } from "./motion";

/** A figure that counts to its value on arrival and rolls between values after; reduced motion shows it settled. */
export function Count({ value, format }: { value: number; format?: Format }) {
  return <NumberFlow value={value} format={format ?? { useGrouping: false }} locales="en-GB" willChange={false} />;
}

const noop = () => () => {};
/** Every Bklit chart enters in 900ms (its own 1100ms ran past the house's 400 to 900ms). */
const ENTER: Transition = { type: "tween", duration: 0.9, ease: [0.85, 0, 0.15, 1] };
/** True in the browser only: an arc's trigonometry differs in its last digits between Node and the browser, so it is drawn after hydration. */
const useBrowser = () => useSyncExternalStore(noop, () => true, () => false);

/** Holds a chart until it is seen (on screen, the split parted), then mounts it so its own enter motion plays in view: Bklit's charts
 *  measure in the browser, so the server draws none of them either way. Under reduced motion it mounts at once. */
export function WhenSeen({ height, className, style, children }: { height?: number; className?: string; /** the box's size while it waits, e.g. its aspect ratio */ style?: React.CSSProperties; children: React.ReactNode }) {
  const [ref, phase] = useSeen<HTMLDivElement>();
  return <div ref={ref} className={className} style={{ ...(height ? { minHeight: height } : null), ...(phase === "wait" ? style : null) }}>{phase === "wait" ? null : children}</div>;
}

/** A score on a notched arc that fills to its share, the figure counting up in the middle. */
export function GaugeDial({ value, max, size, hue }: { value: number; max: number; size: number; hue: string }) {
  const share = Math.max(0, Math.min(100, (value / (max || 1)) * 100));
  const browser = useBrowser();
  // the sweep and the count play when the dial is seen, not on load, when it is often below the fold (user 2026-12-01: "animation here as
  // well") or under the split; the figure counts up from nothing as the notches light in turn, and reduced motion shows it settled at once
  const [box, phase] = useSeen<HTMLDivElement>("0px 0px -10% 0px");
  const seen = phase !== "wait";
  return (
    <div ref={box} className="gauge-live relative" style={{ width: size, height: size }}>
      {browser && seen && <Gauge value={share} defaultLabel="" width={size} height={size} minWidth={size} totalNotches={36} glow
        enterTransition={{ type: "spring", bounce: 0, duration: 0.9 }}
        activeFill={hue} inactiveFill="var(--room-line, var(--color-line))" inactiveFillOpacity={1} />}
      <span className="absolute inset-0 grid place-items-center font-display font-[800] tracking-[-0.03em] leading-none" style={{ fontSize: size * 0.3, color: "var(--room-ink, var(--color-ink))" }}><Count value={seen ? value : 0} /></span>
    </div>
  );
}

/** A line over time with its area; each point's label names it in the tooltip. Only a run with no empty weeks comes here (proto Area keeps the breaks). */
export function TrendArea({ points, labels, height, hue, prefix = "" }: { points: number[]; labels?: string[]; height: number; hue: string; prefix?: string }) {
  const day = 86_400_000; const t0 = Date.UTC(2000, 0, 1);
  const data = points.map((v, i) => ({ date: new Date(t0 + i * day), v }));
  return (
    <WhenSeen height={height}>
      <AreaChart data={data} aspectRatio="auto" style={{ height }} margin={{ top: 8, right: 4, bottom: 4, left: 4 }} className="w-full" animationDuration={900} enterTransition={ENTER}>
        <Grid horizontal />
        <AreaSeries dataKey="v" curve={curveMonotoneX} stroke={hue} fill={hue} fillOpacity={0.22} strokeWidth={2} />
        <ChartTooltip showDatePill={false} dateLabels={labels}
          rows={(p) => [{ color: hue, label: labels?.[data.findIndex((d) => d.date === p.date)] ?? "", value: `${prefix}${(p.v as number).toLocaleString("en-GB")}` }]} />
      </AreaChart>
    </WhenSeen>
  );
}

/** One bar per item in its own hue (a field's), growing in on arrival, with a tooltip; each label below is a door when it has one. */
export function HueBars({ items, height }: { items: { label: string; value: number; hue: string; href?: string }[]; height: number }) {
  const data = items.map((it, i) => ({ k: it.label, [`s${i}`]: it.value })); // one series per item, so each bar keeps its own hue
  return (
    <div className="grid gap-1.5">
      <WhenSeen height={height} className="grid"><div style={{ height }}><BarChart data={data} xDataKey="k" stacked stackGap={0.5} aspectRatio="auto" className="h-full" margin={{ top: 6, right: 0, bottom: 0, left: 0 }} barGap={0.5} animationDuration={700} enterTransition={ENTER}>
        {items.map((it, j) => <Bar key={it.label} dataKey={`s${j}`} fill={it.hue} lineCap={6} stackGap={0.5} minBarHeight={3} />)}
        <ChartTooltip showDatePill={false} showCrosshair={false} showDots={false}
          rows={(p) => { const j = items.findIndex((it) => it.label === p.k); const it = items[j]; return it ? [{ color: it.hue, label: it.label, value: String(it.value) }] : []; }}
          content={({ point }) => { const it = items.find((o) => o.label === point.k); return it ? <span className="flex items-center gap-2 px-3 py-2 text-[12.5px]"><span className="inline-block w-[3px] h-[11px] rounded-[2px] shrink-0" style={{ background: it.hue }} />{it.label}<b className="font-mono">{it.value}</b></span> : null; }} />
      </BarChart></div></WhenSeen>
      <div className="grid font-mono text-[10.5px] text-center" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))`, color: "var(--room-ink-3, var(--color-ink-3))" }}>
        {items.map((it) => it.href ? <Link key={it.label} href={it.href} className="hover:underline truncate">{it.label}</Link> : <span key={it.label} className="truncate">{it.label}</span>)}
      </div>
    </div>
  );
}

/** A small area over a run of values already on the page (one per month); the hovered point shows its value. */
export function MonthSpark({ values, hue, label, width = 64, height = 22 }: { values: number[]; hue: string; label: string; /** "fill": the width of its box */ width?: number | "fill"; height?: number }) {
  const data = values.map((v, i) => ({ i, v }));
  return (
    <WhenSeen height={height} className={width === "fill" ? "w-full" : "inline-block"}>
      <AreaSparkline data={data} dataKey="v" width={width === "fill" ? undefined : width} height={height} color={hue} fillOpacity={0.25} strokeWidth={1.5} aria-label={label} />
    </WhenSeen>
  );
}
