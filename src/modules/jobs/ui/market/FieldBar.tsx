"use client";
// The field spread (prototype · FieldBar), recut with its own legend (2026-10-28): one bar, a segment per field in its own colour,
// and under it every colour NAMED — the field, how many jobs are open in it and what they pay — so nobody has to guess what a stripe
// means. Each chip and each segment is a door into that field. Two readings, both true: where the money is and where the work is.
// Money is every open job in the viewer's currency, at the day's rate when several are open (walkthrough 2026-10-23).
import Link from "next/link";
import { useState } from "react";

export type BarField = { id: string; name: string; n: number; /** open money in the bar's currency, minor units as text */ money: string; hue: string; href: string; on: boolean };

/** £24k, £950, £1.2m: a legend figure, short enough to sit beside a name. */
function short(minor: number, currency: string | null): string {
  const sym = currency === "GBP" ? "£" : currency === "EUR" ? "€" : currency === "USD" ? "$" : "";
  const v = minor / 100;
  const f = v >= 1_000_000 ? `${(v / 1_000_000).toFixed(1).replace(/\.0$/, "")}m` : v >= 1_000 ? `${(v / 1_000).toFixed(1).replace(/\.0$/, "")}k` : `${Math.round(v)}`;
  return `${sym}${f}${currency === "USDC" ? " USDC" : ""}`;
}

export function FieldBar({ fields, currency, converted, side = false }: { fields: BarField[]; currency: string | null; /** jobs priced in other currencies were turned into this one at the day's rate */ converted: boolean;
  /** the Market's side column: no explainer line (the heading says it), the switch drawn in the theme's own tokens, the legend as rows with the money set right */ side?: boolean }) {
  const [by, setBy] = useState<"money" | "jobs">(currency ? "money" : "jobs");
  const value = (f: BarField) => (by === "money" ? Number(f.money) : f.n);
  const total = fields.reduce((t, f) => t + value(f), 0);
  const shown = fields.filter((f) => value(f) > 0);
  const active = fields.find((f) => f.on);
  const toggle = currency && (
    <span role="group" aria-label="What the width means" className="inline-flex rounded-full p-[3px] bg-sunk">
      {(["money", "jobs"] as const).map((k) => (
        <button key={k} type="button" onClick={() => setBy(k)} aria-pressed={by === k} className={`rounded-full px-3 h-7 text-[12px] font-bold cursor-pointer ${by === k ? "bg-ink text-paper" : "text-ink-2 hover:text-ink"}`}>{k === "money" ? "Money" : "Jobs"}</button>
      ))}
    </span>
  );
  const bar = (
    <div className={`flex gap-[3px] w-full ${side ? "h-3" : "h-[10px]"}`}>
      {shown.map((f) => (
        <Link key={f.id} href={f.href} scroll={false} title={`${f.name} · ${f.n} open · ${short(Number(f.money), currency)}`} aria-label={`${f.name}, ${f.n} open${f.on ? " (shown)" : ""}`}
          className="block rounded-full min-w-[6px] transition-opacity hover:opacity-80" style={{ flexGrow: value(f) / (total || 1), flexBasis: 0, background: f.hue, opacity: active && !f.on ? 0.3 : 1 }} />
      ))}
    </div>
  );
  if (side) return (
    <div className="grid gap-3.5 w-full">
      <div className="flex items-center justify-between gap-3"><h2 className="font-display font-[800] text-[18px] tracking-[-0.03em]">By field</h2>{toggle}</div>
      {bar}
      <ul className="grid gap-0.5 -mx-2" aria-label="What each colour is">
        {shown.map((f) => (
          <li key={f.id}>
            <Link href={f.href} scroll={false} aria-current={f.on ? "true" : undefined} className={`grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2.5 rounded-[12px] px-2 h-9 text-[13px] transition-colors hover:bg-[color-mix(in_srgb,var(--color-brand)_12%,transparent)] ${f.on ? "bg-[color-mix(in_srgb,var(--color-brand)_14%,transparent)]" : ""}`} style={{ opacity: active && !f.on ? 0.5 : 1 }}>
              <span aria-hidden className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: f.hue }} />
              <span className="font-semibold truncate">{f.name} <span className="font-normal text-ink-3">{f.n}</span></span>
              <span className="font-mono text-[12.5px] font-semibold text-ink-2">{short(Number(f.money), currency ?? "GBP")}</span>
            </Link>
          </li>
        ))}
      </ul>
      {by === "money" && converted && <p className="text-[11.5px] text-ink-3">In {currency} at today&apos;s rate.</p>}
    </div>
  );
  return (
    <div className="grid gap-3 w-full">
      <div className="flex items-center gap-3 flex-wrap justify-between text-[12.5px]" style={{ color: "var(--room-ink-2, var(--color-ink-2))" }}>
        <span>What is open, by field. {by === "money" ? <>Each width is that field&apos;s open money{converted ? `, in ${currency} at today's rate` : ""}.</> : "Each width is that field's open jobs."} Press one to see only that field.</span>
        {currency && (
          <span role="group" aria-label="What the width means" className="inline-flex rounded-full p-[3px]" style={{ background: "rgba(255,255,255,.08)" }}>
            {(["money", "jobs"] as const).map((k) => (
              <button key={k} type="button" onClick={() => setBy(k)} aria-pressed={by === k} className="rounded-full px-3 h-7 text-[12px] font-bold cursor-pointer" style={by === k ? { background: "#fff", color: "#1b1420" } : { color: "inherit" }}>{k}</button>
            ))}
          </span>
        )}
      </div>
      <div className="flex gap-[3px] h-[10px] w-full">
        {shown.map((f) => (
          <Link key={f.id} href={f.href} scroll={false} title={`${f.name} · ${f.n} open · ${short(Number(f.money), currency)}`} aria-label={`${f.name}, ${f.n} open${f.on ? " (shown)" : ""}`}
            className="block rounded-full min-w-[6px]" style={{ flexGrow: value(f) / (total || 1), flexBasis: 0, background: f.hue, opacity: active && !f.on ? 0.3 : 1 }} />
        ))}
      </div>
      {/* the legend: every colour above, named, with its own two figures; the same door as its segment */}
      <ul className="flex gap-x-4 gap-y-1.5 flex-wrap" aria-label="What each colour is">
        {shown.map((f) => (
          <li key={f.id}>
            <Link href={f.href} scroll={false} aria-current={f.on ? "true" : undefined} className="inline-flex items-baseline gap-1.5 text-[12.5px] hover:underline" style={{ opacity: active && !f.on ? 0.45 : 1 }}>
              <span aria-hidden className="w-2.5 h-2.5 rounded-[3px] shrink-0 self-center" style={{ background: f.hue }} />
              <span className="font-semibold" style={{ color: "var(--room-ink, var(--color-ink))" }}>{f.name}</span>
              <span style={{ color: "var(--room-ink-3, var(--color-ink-3))" }}>{f.n} open · {short(Number(f.money), currency ?? "GBP")}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
