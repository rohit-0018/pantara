"use client";
// A chart in the thread (design/29 §Charts, client call 2026-11-03): one series in the brand hue, thin marks with rounded data ends, a tooltip on
// hover and focus, and a table view. What each job pays opens the job on the board; prices show the middle half and median of settled work;
// bars are the assistant's own reads (money, score, deliveries, suppliers), one bar per row it read, a row with a page opening it.
import { useId, useState } from "react";
import { useSeen } from "@/ui/motion";
import Link from "next/link";
import { BarChart } from "@/ui/charts/bar-chart";
import { Bar } from "@/ui/charts/bar";
import { BarYAxis } from "@/ui/charts/bar-y-axis";
import { Grid } from "@/ui/charts/grid";
import { ChartTooltip } from "@/ui/charts/tooltip/chart-tooltip";
import { WhenSeen } from "@/ui/Charts";
import type { ChartData } from "@/core/agent/turns";
import { fmt } from "@/core/money";
import { OnBoard } from "../CanvasJobs";

const MARK = "var(--color-brand-hi)"; // validated against the surface (dataviz validator, light: all checks pass)
const BAND = "var(--color-brand-lo)";
const money = (v: string, c: string) => fmt(BigInt(v), c);
/** Marks draw in by transform/opacity (client call 2026-11-07) once the chart is seen (on screen, the split parted: ui/motion), not when an
 *  older answer mounts off screen; `entered` is false only while it waits, `moving` true once it plays (the transition is on only then, so
 *  the wait never animates). The server and reduced motion show it drawn. */
function useEntered<T extends Element>() {
  const [ref, phase] = useSeen<T>();
  return { ref, entered: phase !== "wait", moving: phase === "go" };
}

export function ChartPart({ chart, canvasPlanId }: { chart: ChartData; /** the plan the canvas shows: a bar opens its job there */ canvasPlanId?: string }) {
  const [table, setTable] = useState(false);
  const id = useId();
  return (
    <figure className="grid gap-3 max-w-[560px] rounded-[18px] border border-line bg-surface px-4 py-3.5" aria-labelledby={`${id}-t`}>
      <figcaption className="flex items-baseline justify-between gap-3">
        <span id={`${id}-t`} className="text-[13.5px] font-semibold text-ink">{chart.title}</span>
        <button type="button" onClick={() => setTable((t) => !t)} aria-pressed={table} className="shrink-0 text-[12px] font-semibold text-ink-2 underline underline-offset-2 hover:no-underline">{table ? "Show the chart" : "Show as table"}</button>
      </figcaption>
      {chart.kind === "plan_cost" ? <PlanCost chart={chart} table={table} open={chart.planId === canvasPlanId} /> : chart.kind === "bars" ? <Bars chart={chart} table={table} /> : <Prices chart={chart} table={table} />}
    </figure>
  );
}

function Tip({ children }: { children: React.ReactNode }) {
  return <span role="tooltip" className="pointer-events-none absolute left-0 top-full mt-0.5 z-10 rounded-[10px] bg-ink text-paper px-2.5 py-1.5 text-[11.5px] leading-snug whitespace-nowrap shadow-[0_8px_24px_-10px_rgba(29,19,32,0.5)]">{children}</span>;
}

function PlanCost({ chart, table, open }: { chart: Extract<ChartData, { kind: "plan_cost" }>; table: boolean; open: boolean }) {
  const [on, setOn] = useState<number | null>(null);
  const { ref, entered, moving } = useEntered<HTMLOListElement>();
  const max = chart.bars.reduce((m, b) => (b.value && BigInt(b.value) > m ? BigInt(b.value) : m), 0n);
  const other = chart.otherCurrency.length ? <p className="text-[11.5px] text-ink-3">Not shown: #{chart.otherCurrency.join(", #")}, another currency</p> : null;
  if (table) return (
    <>
      <table className="text-[12.5px] w-full">
        <thead><tr className="text-left text-ink-3"><th className="font-semibold py-1">Job</th><th className="font-semibold">Field</th><th className="font-semibold text-right">Pays</th></tr></thead>
        <tbody>{chart.bars.map((b) => <tr key={b.seq} className="border-t border-line-2"><td className="py-1.5 pr-2">#{b.seq} {b.title}</td><td className="text-ink-2 pr-2">{b.fieldName}</td><td className="text-right font-mono">{b.value ? money(b.value, chart.currency) : "No price yet"}</td></tr>)}</tbody>
      </table>
      {other}
    </>
  );
  return (
    <>
      <ol ref={ref} className="grid gap-1.5" aria-label="What each job pays">
        {chart.bars.map((b) => {
          const pct = b.value && max > 0n ? Math.max(2, Number((BigInt(b.value) * 1000n) / max) / 10) : 0;
          const tip = <Tip><b className="font-semibold">#{b.seq} {b.title}</b><br />{b.value ? money(b.value, chart.currency) : "No price yet"} · {b.fieldName}{b.phase ? ` · ${b.phase}` : ""}</Tip>;
          const row = (
            <span className="relative grid grid-cols-[minmax(0,9.5rem)_minmax(0,1fr)_auto] items-center gap-2.5 py-1 text-left">
              <span className="truncate text-[12px] text-ink-2"><span className="font-mono text-ink-3">#{b.seq}</span> {b.title}</span>
              <span className="h-3 rounded-full bg-sunk/40 border-l border-line relative">
                {b.value ? <span className={`absolute inset-y-0 left-0 origin-left rounded-full ${moving ? "transition-[transform,opacity] duration-[700ms] ease-[cubic-bezier(.16,1,.3,1)] motion-reduce:transition-none" : ""}`} style={{ width: `${pct}%`, background: MARK, transform: entered ? "scaleX(1)" : "scaleX(0)", transitionDelay: entered ? `${Math.min(b.seq, 12) * 40}ms` : "0ms", opacity: on === null || on === b.seq ? 1 : 0.45 }} />
                  : <span className="absolute inset-y-0.5 left-0 w-10 rounded-[4px] border border-dashed border-ink-3" />}
              </span>
              <span className={`text-[12px] font-mono whitespace-nowrap ${b.value ? "text-ink" : "text-ink-3"}`}>{b.value ? money(b.value, chart.currency) : "No price"}</span>
              {on === b.seq && tip}
            </span>
          );
          const hover = { onMouseEnter: () => setOn(b.seq), onMouseLeave: () => setOn(null), onFocus: () => setOn(b.seq), onBlur: () => setOn(null) };
          return (
            <li key={b.seq} {...(open ? {} : hover)} tabIndex={open ? undefined : 0} aria-label={`Job ${b.seq}, ${b.title}: ${b.value ? money(b.value, chart.currency) : "no price yet"}`} className="rounded-[10px] focus-visible:outline-2 focus-visible:outline-ink">
              {open ? <span {...hover} className="block"><OnBoard seq={b.seq} className="block w-full rounded-[10px] hover:bg-sunk/50 focus-visible:outline-2 focus-visible:outline-ink">{row}</OnBoard></span> : row}
            </li>
          );
        })}
      </ol>
      <div className="flex justify-between text-[11px] text-ink-3 font-mono pl-[10.1rem] pr-[3.5rem]" aria-hidden><span>0</span><span>{fmt(max / 2n, chart.currency)}</span><span>{fmt(max, chart.currency)}</span></div>
      {other}
    </>
  );
}

function Prices({ chart, table }: { chart: Extract<ChartData, { kind: "prices" }>; table: boolean }) {
  const [on, setOn] = useState<string | null>(null);
  const { ref, entered, moving } = useEntered<HTMLOListElement>();
  const turn = (i: number, extra = 0) => ({ transitionDelay: entered ? `${i * 50 + extra}ms` : "0ms" });
  const c = chart.currency;
  const top = chart.rows.reduce((m, r) => (r.p75 && BigInt(r.p75) > m ? BigInt(r.p75) : m), chart.marker ? BigInt(chart.marker.value) : 0n);
  const x = (v: string) => (top > 0n ? Number((BigInt(v) * 1000n) / top) / 10 : 0);
  const mark = chart.marker;
  if (table) return (
    <table className="text-[12.5px] w-full">
      <thead><tr className="text-left text-ink-3"><th className="font-semibold py-1">Field</th><th className="font-semibold text-right">Settled</th><th className="font-semibold text-right">Middle half</th><th className="font-semibold text-right">Median</th></tr></thead>
      <tbody>{chart.rows.map((r) => <tr key={r.fieldId} className="border-t border-line-2"><td className="py-1.5 pr-2">{r.fieldName}{r.mine && mark ? ` (${mark.label}: ${money(mark.value, c)})` : ""}</td><td className="text-right">{r.n}</td><td className="text-right font-mono">{r.p25 && r.p75 ? `${money(r.p25, c)}–${money(r.p75, c)}` : "Too few"}</td><td className="text-right font-mono">{r.p50 ? money(r.p50, c) : "—"}</td></tr>)}</tbody>
    </table>
  );
  return (
    <>
      <ol ref={ref} className="grid gap-1" aria-label="Settled prices by field">
        {chart.rows.map((r, i) => {
          const said = r.p25 && r.p50 && r.p75 ? `middle half ${money(r.p25, c)} to ${money(r.p75, c)}, median ${money(r.p50, c)}, from ${r.n} settled jobs` : `only ${r.n} settled, too few to show a range`;
          return (
            <li key={r.fieldId} tabIndex={0} onMouseEnter={() => setOn(r.fieldId)} onMouseLeave={() => setOn(null)} onFocus={() => setOn(r.fieldId)} onBlur={() => setOn(null)}
              aria-label={`${r.fieldName}: ${said}${r.mine && mark ? `; ${mark.label} pays ${money(mark.value, c)}` : ""}`}
              style={turn(i)}
              className={`relative grid grid-cols-[minmax(0,8rem)_minmax(0,1fr)] items-center gap-2.5 py-1 rounded-[10px] ${moving ? "transition-[opacity,transform] duration-500 ease-out motion-reduce:transition-none" : ""} focus-visible:outline-2 focus-visible:outline-ink ${entered ? "opacity-100 translate-y-0" : "opacity-0 translate-y-1"} ${r.mine ? "font-semibold" : ""}`}>
              <span className="truncate text-[12px] text-ink-2">{r.fieldName} <span className="font-normal text-ink-3">· {r.n}</span></span>
              {r.p25 && r.p50 && r.p75 ? (
                <svg aria-hidden viewBox="0 0 100 16" preserveAspectRatio="none" className="h-4 w-full overflow-visible">
                  <line x1="0" x2="100" y1="8" y2="8" stroke="var(--color-line)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
                  {/* the middle half grows from its low end, then the median drops onto it */}
                  <rect x={x(r.p25)} width={Math.max(0.8, x(r.p75) - x(r.p25))} y="3" height="10" rx="5" fill={BAND} opacity={on === null || on === r.fieldId ? 0.9 : 0.4}
                    className={moving ? "transition-transform duration-[700ms] ease-[cubic-bezier(.16,1,.3,1)] motion-reduce:transition-none" : ""} style={{ transformBox: "fill-box", transformOrigin: "left center", transform: entered ? "none" : "scaleX(0)", ...turn(i, 120) }} />
                  <line x1={x(r.p50)} x2={x(r.p50)} y1="1" y2="15" stroke="var(--color-ink)" strokeWidth="2" vectorEffect="non-scaling-stroke"
                    className={moving ? "transition-opacity duration-300 motion-reduce:transition-none" : ""} style={{ opacity: entered ? 1 : 0, ...turn(i, 520) }} />
                  {r.mine && mark && <line x1={x(mark.value)} x2={x(mark.value)} y1="0" y2="16" stroke={MARK} strokeWidth="3" strokeDasharray="3 2" vectorEffect="non-scaling-stroke" />}
                </svg>
              ) : <span className="text-[11.5px] text-ink-3">Too few settled to show a range</span>}
              {on === r.fieldId && <Tip><b className="font-semibold">{r.fieldName}</b><br />{said.replace(/^./, (s) => s.toUpperCase())}{r.mine && mark ? <><br />{mark.label} pays {money(mark.value, c)}</> : null}</Tip>}
            </li>
          );
        })}
      </ol>
      <div className="flex items-center justify-between gap-3 text-[11px] text-ink-3 pl-[8.6rem]">
        <span>0</span><span className="font-mono">{fmt(top, c)}</span>
      </div>
      <p className="flex flex-wrap gap-x-4 gap-y-1 text-[11.5px] text-ink-3">
        <span className="inline-flex items-center gap-1.5"><span aria-hidden className="inline-block w-4 h-2.5 rounded-[2px]" style={{ background: BAND }} />Middle half of settled prices</span>
        <span className="inline-flex items-center gap-1.5"><span aria-hidden className="inline-block w-0.5 h-3 bg-ink" />Median</span>
        {mark && <span className="inline-flex items-center gap-1.5"><span aria-hidden className="inline-block w-0.5 h-3" style={{ background: MARK }} />{mark.label}: {money(mark.value, c)}</span>}
      </p>
    </>
  );
}

type BarsData = Extract<ChartData, { kind: "bars" }>;
/** A bar's figure in words: money in its currency, points out of the row's max, or a count. */
function said(chart: BarsData, r: BarsData["rows"][number]) {
  return chart.unit === "money" ? money(r.value, chart.currency ?? "GBP") : chart.unit === "points" ? `${r.value}${r.max ? `/${r.max}` : ""}` : r.value;
}

function Bars({ chart, table }: { chart: BarsData; table: boolean }) {
  const foot = chart.foot ? <p className="text-[11.5px] text-ink-3">{chart.foot}</p> : null;
  if (table) return (
    <>
      <table className="text-[12.5px] w-full">
        <tbody>{chart.rows.map((r, i) => <tr key={i} className="border-t border-line-2 first:border-t-0"><td className="py-1.5 pr-2">{r.href ? <Link href={r.href} className="underline underline-offset-2 hover:no-underline">{r.label}</Link> : r.label}{r.note ? <span className="text-ink-3"> · {r.note}</span> : null}</td><td className="text-right font-mono whitespace-nowrap">{said(chart, r)}</td></tr>)}</tbody>
      </table>
      {foot}
    </>
  );
  // drawn by Bklit UI's bar chart (src/ui/charts, MIT): one series in the brand hue; a score's part also gets the rest of its reach as a
  // quiet track stacked after it, so each bar reads against what it can reach. The figures in the tooltip are the rows' own, in words.
  const points = chart.unit === "points";
  const short = (l: string) => (l.length > 18 ? `${l.slice(0, 17)}…` : l);
  const left = Math.min(200, 28 + 6.8 * Math.max(...chart.rows.map((r, i) => `${short(r.label)} (${i + 1}) · ${said(chart, r)}`.length)));
  const data = chart.rows.map((r, i) => {
    const v = chart.unit === "money" ? Number(BigInt(r.value)) / 100 : Number(r.value);
    // the figure rides on the label, so the chart reads without a hover; the tooltip says the whole label and any note
    return { name: `${short(r.label)}${chart.rows.findIndex((x) => short(x.label) === short(r.label)) === i ? "" : ` (${i + 1})`} · ${said(chart, r)}`, value: v, ...(points && { rest: Math.max(0, Number(r.max ?? r.value) - v) }), i };
  });
  return (
    <>
      <div className="w-full" role="img" aria-label={`${chart.title}: ${chart.rows.map((r) => `${r.label} ${said(chart, r)}`).join("; ")}`}>
        {/* mounted once seen, so Bklit's own grow plays in view (ui/Charts WhenSeen) */}
        <WhenSeen className="w-full" style={{ aspectRatio: `520 / ${Math.max(96, 40 * data.length + 16)}` }}>
        <BarChart data={data} xDataKey="name" orientation="horizontal" stacked={points} stackGap={points ? 2 : 0} barGap={0.35} aspectRatio={`520 / ${Math.max(96, 40 * data.length + 16)}`} margin={{ top: 8, right: 12, bottom: 8, left }} animationDuration={700}>
          <Grid vertical horizontal={false} />
          <Bar dataKey="value" fill="var(--chart-line-primary)" lineCap={points ? 4 : "round"} />
          {points && <Bar dataKey="rest" fill="var(--color-sunk)" lineCap={4} animate={false} />}
          <BarYAxis />
          <ChartTooltip showDatePill={false} rows={(p) => { const r = chart.rows[Number(p.i)]; return r ? [{ color: "var(--chart-line-primary)", label: r.label, value: `${said(chart, r)}${r.note ? ` · ${r.note}` : ""}` }] : []; }} />
        </BarChart>
        </WhenSeen>
      </div>
      {chart.rows.some((r) => r.href) && <p className="flex flex-wrap gap-x-3 gap-y-1 text-[11.5px]">{chart.rows.filter((r) => r.href).map((r, i) => <Link key={i} href={r.href!} className="text-ink-2 underline underline-offset-2 hover:no-underline">{short(r.label)}</Link>)}</p>}
      {foot}
    </>
  );
}
