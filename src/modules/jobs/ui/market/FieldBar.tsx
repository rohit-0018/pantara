"use client";
// The field spread (prototype · FieldBar), recut with its own legend (2026-10-28): one bar, a segment per field in its own colour,
// and under it every colour NAMED — the field, how many jobs are open in it and what they pay — so nobody has to guess what a stripe
// means. Each chip and each segment is a door into that field. Two readings, both true: where the money is and where the work is.
// Money is every open job in the viewer's currency, at the day's rate when several are open (walkthrough 2026-10-23).
// Motion (client 2026-11-30: "animate it"): the parts sweep in one after another as the bar arrives, the switch's pill slides to the side
// picked, and on a switch every part glides to its new width instead of jumping; the legend's rows rise in after the bar. Still for
// reduced motion.
import Link from "next/link";
import { useId, useState } from "react";
import { LazyMotion, domMax, m } from "motion/react";
import { Reveal } from "@/ui/motion";

const GLIDE = "transition-[flex-grow,opacity] duration-700 ease-[cubic-bezier(.16,1,.3,1)] motion-reduce:transition-none";

/** Money or Jobs: the pill slides under the side picked. `dark` is the pill on the room's dark ground. */
function Toggle({ by, setBy, dark = false }: { by: "money" | "jobs"; setBy: (k: "money" | "jobs") => void; dark?: boolean }) {
  const id = useId();
  return (
    <LazyMotion features={domMax}>
      <span role="group" aria-label="What the width means" className={`inline-flex rounded-full p-[3px] ${dark ? "" : "bg-sunk"}`} style={dark ? { background: "rgba(255,255,255,.08)" } : undefined}>
        {(["money", "jobs"] as const).map((k) => (
          <button key={k} type="button" onClick={() => setBy(k)} aria-pressed={by === k}
            className={`relative rounded-full px-3 h-7 text-[12px] font-bold cursor-pointer transition-colors duration-200 motion-reduce:transition-none ${by === k ? (dark ? "text-[#1b1420]" : "text-paper") : dark ? "" : "text-ink-2 hover:text-ink"}`}>
            {by === k && <m.span layoutId={`fieldbar-${id}`} aria-hidden className={`absolute inset-0 rounded-full ${dark ? "bg-white" : "bg-ink"}`} transition={{ type: "spring", bounce: 0.22, duration: 0.45 }} />}
            <span className="relative">{k === "money" ? "Money" : "Jobs"}</span>
          </button>
        ))}
      </span>
    </LazyMotion>
  );
}

export type BarField = { id: string; name: string; n: number; /** open money in the bar's currency, minor units as text */ money: string; hue: string; href: string; on: boolean };

/** £24k, £950, £1.2m: a legend figure, short enough to sit beside a name. */
function short(minor: number, currency: string | null): string {
  const sym = currency === "GBP" ? "£" : currency === "EUR" ? "€" : currency === "USD" ? "$" : "";
  const v = minor / 100;
  const f = v >= 1_000_000 ? `${(v / 1_000_000).toFixed(1).replace(/\.0$/, "")}m` : v >= 1_000 ? `${(v / 1_000).toFixed(1).replace(/\.0$/, "")}k` : `${Math.round(v)}`;
  return `${sym}${f}${currency === "USDC" ? " USDC" : ""}`;
}

export function FieldBar({ fields, currency, converted, side = false }: { fields: BarField[]; currency: string | null; /** jobs priced in other currencies were turned into this one at the day's rate */ converted: boolean;
  /** the Market's side column: no heading and no explainer line (the bar and its named rows say it), the switch drawn in the theme's own tokens, the legend as rows with the money set right */ side?: boolean }) {
  const [by, setBy] = useState<"money" | "jobs">(currency ? "money" : "jobs");
  const value = (f: BarField) => (by === "money" ? Number(f.money) : f.n);
  const total = fields.reduce((t, f) => t + value(f), 0);
  const shown = fields.filter((f) => value(f) > 0);
  const active = fields.find((f) => f.on);
  const toggle = currency && <Toggle by={by} setBy={setBy} />;
  // the parts grow in turn from the left once the bar is seen (ui/motion Reveal), not as the page mounts under the split
  const bar = (
    <Reveal className={`flex gap-[3px] w-full ${side ? "h-3" : "h-[10px]"}`}>
      {shown.map((f, i) => (
        <Link key={f.id} href={f.href} scroll={false} title={`${f.name} · ${f.n} open · ${short(Number(f.money), currency)}`} aria-label={`${f.name}, ${f.n} open${f.on ? " (shown)" : ""}`}
          className={`grow-x block rounded-full min-w-[6px] hover:opacity-80 ${GLIDE}`} style={{ flexGrow: value(f) / (total || 1), flexBasis: 0, background: f.hue, opacity: active && !f.on ? 0.3 : 1, "--i": i } as React.CSSProperties} />
      ))}
    </Reveal>
  );
  if (side) return (
    <div className="grid gap-3.5 w-full">
      {toggle && <div className="flex justify-end">{toggle}</div>}
      {bar}
      <ul className="grid gap-0.5 -mx-2" aria-label="What each colour is">
        {shown.map((f, i) => (
          <li key={f.id} className="arrive" style={{ "--delay": `${220 + i * 45}ms` } as React.CSSProperties}>
            <Link href={f.href} scroll={false} aria-current={f.on ? "true" : undefined} className={`grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2.5 rounded-[12px] px-2 h-9 text-[13px] transition-colors hover:bg-[color:var(--tint-brand)] ${f.on ? "bg-[color:var(--tint-brand)]" : ""}`} style={{ opacity: active && !f.on ? 0.5 : 1 }}>
              <span aria-hidden className="inline-block w-[3px] h-[11px] rounded-[2px] shrink-0" style={{ background: f.hue }} />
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
        <span>{by === "money" ? `Open money by field${converted ? `, in ${currency}` : ""}` : "Open jobs by field"}</span>
        {currency && <Toggle by={by} setBy={setBy} dark />}
      </div>
      <Reveal className="flex gap-[3px] h-[10px] w-full">
        {shown.map((f, i) => (
          <Link key={f.id} href={f.href} scroll={false} title={`${f.name} · ${f.n} open · ${short(Number(f.money), currency)}`} aria-label={`${f.name}, ${f.n} open${f.on ? " (shown)" : ""}`}
            className={`grow-x block rounded-full min-w-[6px] ${GLIDE}`} style={{ flexGrow: value(f) / (total || 1), flexBasis: 0, background: f.hue, opacity: active && !f.on ? 0.3 : 1, "--i": i } as React.CSSProperties} />
        ))}
      </Reveal>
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
