"use client";
import * as React from "react";
import { useBoxRect } from "./usebox";
import { Micro } from "./prim";

/* Consensus objective 7 and Wire objective 8: every chart declares the figure it
   draws, in the markup, so the redundancy check can compare the drawing with the
   sentence beside it. A rate is a line. A blocking relation is a flow with a
   stone. A count split by kind is a stacked bar. There is no fourth shape. */

export function Declares({ children }: { children: string }) {
  return (
    <Micro data-declares={children} style={{ color: "var(--color-ink-3)", fontSize: 9.5 }}>
      draws · {children}
    </Micro>
  );
}

/* A rate is a line. */
export function LineChart({
  values, labels, declares, height = 64, stroke = "var(--color-ink)", dark, band,
}: {
  values: number[]; labels: string[]; declares: string; height?: number;
  stroke?: string; dark?: boolean; band?: [number, number][];
}) {
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const span = max - min || 1;
  const w = 100;
  const pt = (v: number, i: number) => [
    (i / Math.max(1, values.length - 1)) * w,
    height - ((v - min) / span) * (height - 8) - 4,
  ];
  const d = values.map((v, i) => { const [x, y] = pt(v, i); return `${i ? "L" : "M"}${x.toFixed(2)} ${y.toFixed(2)}`; }).join("");
  const rule = dark ? "var(--color-orule)" : "var(--color-line-2)";
  /* §M10 · the rect is measured when the pointer arrives, not on every move:
     reading it per event forced a synchronous layout at pointer frequency. */
  const { ref: box, onEnter, rect } = useBoxRect<HTMLDivElement>();
  const [at, setAt] = React.useState<number | null>(null);
  const onMove = (e: React.PointerEvent) => {
    const r = rect(); if (!r) return;
    const k = Math.round(((e.clientX - r.left) / r.width) * (values.length - 1));
    setAt(Math.max(0, Math.min(values.length - 1, k)));
  };
  const px = at === null ? 0 : (at / Math.max(1, values.length - 1)) * 100;
  const py = at === null ? 0 : (pt(values[at], at)[1] / height) * 100;
  return (
    <figure style={{ margin: 0, display: "grid", gap: 6 }} data-draws={declares}>
      <div ref={box} onPointerEnter={onEnter} onPointerMove={onMove} onPointerLeave={() => setAt(null)} style={{ position: "relative", height, touchAction: "pan-y" }}>
      <svg viewBox={`0 0 ${w} ${height}`} preserveAspectRatio="none" style={{ width: "100%", height, display: "block", overflow: "visible" }} aria-label={declares}>
        <line x1="0" y1={height - 4} x2={w} y2={height - 4} stroke={rule} strokeWidth="0.5" vectorEffect="non-scaling-stroke" />
        {band && (
          <path
            d={`${band.map(([lo], i) => { const [x, y] = pt(lo, i); return `${i ? "L" : "M"}${x} ${y}`; }).join("")}${band.map(([, hi], i) => { const j = band.length - 1 - i; const [x, y] = pt(band[j][1], j); return `L${x} ${y}`; }).join("")}Z`}
            fill={dark ? "rgba(255,255,255,.07)" : "rgba(0,0,0,.055)"}
          />
        )}
        <path d={d} fill="none" stroke={stroke} strokeWidth="1.25" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
        {values.map((v, i) => { const [x, y] = pt(v, i); return <circle key={i} cx={x} cy={y} r="1.2" fill={stroke} vectorEffect="non-scaling-stroke" />; })}
      </svg>
      {at !== null && (
        <>
          <span aria-hidden style={{ position: "absolute", left: `${px}%`, top: 0, bottom: 4, width: 1, background: stroke, opacity: 0.34, pointerEvents: "none" }} />
          <span aria-hidden style={{ position: "absolute", left: `${px}%`, top: `${py}%`, width: 8, height: 8, borderRadius: "var(--r-pill)", background: stroke, outline: `2.5px solid ${dark ? "var(--color-brand-deep)" : "var(--color-paper)"}`, transform: "translate(-50%,-50%)", pointerEvents: "none" }} />
          <span style={{
            position: "absolute", left: `${px}%`, bottom: "calc(100% + 6px)",
            transform: px > 70 ? "translateX(-100%)" : px < 30 ? "none" : "translateX(-50%)",
            background: "var(--color-ink)", color: "var(--color-paper)", padding: "6px 10px", borderRadius: "var(--r-xs)",
            whiteSpace: "nowrap", pointerEvents: "none", zIndex: 3, display: "grid", gap: 1,
          }}>
            <span className="fig" style={{ fontSize: 12.5, fontWeight: 700 }}>{values[at].toLocaleString("en-GB")}</span>
            <span style={{ fontSize: 10, color: "var(--color-oink-3)" }}>{labels[at] ?? ""}</span>
          </span>
        </>
      )}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <span className="fig" style={{ fontSize: 9.5, color: dark ? "var(--color-oink-3)" : "var(--color-ink-3)" }}>{labels[0]}</span>
        <span className="fig" style={{ fontSize: 9.5, color: dark ? "var(--color-oink-3)" : "var(--color-ink-3)" }}>{labels[labels.length - 1]}</span>
      </div>
      <figcaption><Declares>{declares}</Declares></figcaption>
    </figure>
  );
}

/* A count split by kind is a stacked bar. */
export function StackedBars({
  labels, series, declares, dark, height = 90,
}: {
  labels: string[];
  series: { label: string; values: number[] }[];
  declares: string; dark?: boolean; height?: number;
}) {
  const totals = labels.map((_, i) => series.reduce((s, ser) => s + (ser.values[i] ?? 0), 0));
  const max = Math.max(...totals, 1);
  const inks = dark
    ? ["var(--color-oink)", "var(--color-oink-3)"]
    : ["var(--color-ink)", "var(--color-ink-4)"];
  return (
    <figure style={{ margin: 0, display: "grid", gap: 8 }} data-draws={declares}>
      <div style={{ display: "grid", gridTemplateColumns: `repeat(${labels.length}, 1fr)`, gap: 6, alignItems: "end", height }}>
        {labels.map((l, i) => (
          <div key={l} style={{ display: "grid", gap: 4, alignContent: "end", height: "100%" }}>
            <div style={{ display: "flex", flexDirection: "column-reverse", height: `${(totals[i] / max) * 100}%`, minHeight: 2 }}>
              {series.map((ser, k) => (
                <div key={ser.label}
                  title={`${l} · ${ser.label} ${ser.values[i]}`}
                  style={{ background: inks[k % inks.length], height: `${((ser.values[i] ?? 0) / (totals[i] || 1)) * 100}%` }} />
              ))}
            </div>
            <span className="fig" style={{ fontSize: 9.5, color: dark ? "var(--color-oink-3)" : "var(--color-ink-3)", textAlign: "center" }}>{l}</span>
          </div>
        ))}
      </div>
      <div style={{ display: "flex", gap: 12 }}>
        {series.map((ser, k) => (
          <span key={ser.label} style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
            <span style={{ width: 8, height: 8, background: inks[k % inks.length], display: "block" }} />
            <Micro as="span" style={{ color: dark ? "var(--color-oink-2)" : "var(--color-ink-3)" }}>{ser.label}</Micro>
          </span>
        ))}
      </div>
      <figcaption><Declares>{declares}</Declares></figcaption>
    </figure>
  );
}

/* A blocking relation is a flow with a stone. */
export function Flow({
  labels, values, stone, declares, dark,
}: { labels: string[]; values: number[]; stone?: string; declares: string; dark?: boolean }) {
  const total = values.reduce((s, v) => s + v, 0) || 1;
  return (
    <figure style={{ margin: 0, display: "grid", gap: 8 }} data-draws={declares}>
      <div style={{ display: "flex", height: 26, border: `1px solid ${dark ? "var(--color-orule)" : "var(--color-line)"}` }}>
        {values.map((v, i) => {
          const isStone = labels[i] === stone;
          return (
            <div key={labels[i]}
              title={`${labels[i]} · ${v}`}
              style={{
                width: `${(v / total) * 100}%`,
                background: isStone ? "var(--color-ink)" : dark ? "var(--color-block-2)" : "var(--color-sunk)",
                borderRight: i < values.length - 1 ? `1px solid ${dark ? "var(--color-orule)" : "var(--color-line)"}` : undefined,
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>
              <span className="fig" style={{ fontSize: 10, color: isStone ? "var(--color-surface)" : dark ? "var(--color-oink-2)" : "var(--color-ink-2)" }}>{v}</span>
            </div>
          );
        })}
      </div>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        {labels.map((l) => (
          <Micro key={l} as="span" style={{ color: l === stone ? "var(--color-ink)" : dark ? "var(--color-oink-3)" : "var(--color-ink-3)" }}>
            {l === stone ? `◼ ${l}` : l}
          </Micro>
        ))}
      </div>
      <figcaption><Declares>{declares}</Declares></figcaption>
    </figure>
  );
}

/* A magnitude in a table cell. Not a chart — a rule with a length. */
export function Bar({ value, max, dark, width = 52 }: { value: number; max: number; dark?: boolean; width?: number }) {
  return (
    <span style={{ display: "inline-block", width, height: 3, background: dark ? "var(--color-orule)" : "var(--color-line-2)", verticalAlign: "middle" }}>
      <span style={{ display: "block", height: "100%", width: `${Math.min(100, (value / (max || 1)) * 100)}%`, background: dark ? "var(--color-oink-2)" : "var(--color-ink-2)" }} />
    </span>
  );
}

export function Spark({ values, width = 64, height = 16, stroke = "var(--color-ink-2)" }: { values: number[]; width?: number; height?: number; stroke?: string }) {
  const max = Math.max(...values, 1), min = Math.min(...values, 0), span = max - min || 1;
  const d = values.map((v, i) => `${i ? "L" : "M"}${(i / Math.max(1, values.length - 1)) * width} ${height - ((v - min) / span) * height}`).join("");
  return (
    <svg width={width} height={height} style={{ display: "block", overflow: "visible" }} aria-hidden>
      <path d={d} fill="none" stroke={stroke} strokeWidth="1" />
    </svg>
  );
}
