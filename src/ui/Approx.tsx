"use client";
// The member's currency beside a figure in another one (Settings, "Currency"): "≈ $10.8k", at the day's reference rate. Given once, high
// in the tree, so every figure below reads it; a figure already in the member's currency, or with no rate yet, says nothing more.
import { createContext, useContext } from "react";
import { convertMinor, type Rates } from "@/core/fx-pure";
import { affix, fmt } from "@/core/money";

const Fx = createContext<{ to: string; rates: Rates } | null>(null);

export function FxProvider({ to, rates, children }: { to: string; rates: Rates; children: React.ReactNode }) {
  return <Fx.Provider value={{ to, rates }}>{children}</Fx.Provider>;
}

// past ten thousand an estimate is said short ($10.8k), as the product's headline figures are; under it, whole units ($1,240)
function short(minor: bigint, currency: string): string {
  if (minor < 1_000_000n) return fmt(minor, currency);
  const { before, after } = affix(currency);
  const k = Number(minor / 100n) / 1000;
  return k >= 1000 ? `${before}${(k / 1000).toFixed(1).replace(/\.0$/, "")}m${after}` : `${before}${k.toFixed(1).replace(/\.0$/, "")}k${after}`;
}

/** "≈ $10,780" when the viewer's currency is another one, else nothing. */
export function Approx({ minor, currency, className, style }: { minor: bigint | number | string; currency: string; className?: string; style?: React.CSSProperties }) {
  const fx = useContext(Fx);
  if (!fx || fx.to === currency) return null;
  const v = convertMinor(minor, currency, fx.to, fx.rates);
  if (v === null) return null;
  return <span className={className ?? (style ? "whitespace-nowrap" : "text-[0.8em] font-normal text-ink-3 whitespace-nowrap")} style={style} title="About, at the day's ECB reference rate. The figure before it is the one held and paid."> ≈ {short(v, fx.to)}</span>;
}

/** Totals in several currencies, each with what it is about in the viewer's: "£4,000 ≈ $5,340 · €900 ≈ $1,010". */
export function Sums({ by, sep = " · ", none = "—" }: { by: Record<string, bigint | string>; sep?: string; none?: string }) {
  const e = Object.entries(by).filter(([, v]) => BigInt(v) !== 0n);
  if (!e.length) return <>{none}</>;
  return <>{e.map(([c, v], i) => <span key={c}>{i > 0 && sep}<Amount minor={v} currency={c} /></span>)}</>;
}

/** A figure as text in its own currency, then about what it is in the viewer's. */
export function Amount({ minor, currency }: { minor: bigint | number | string; currency: string }) {
  return <>{fmt(minor, currency)}<Approx minor={minor} currency={currency} /></>;
}
