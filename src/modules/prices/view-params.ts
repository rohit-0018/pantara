// A saved Prices view, read back into the page's own query keys. The view stores its size in minor units as sizeMin/sizeMax
// (schema.ts StatsParams); the page reads min/max in major units, so a view opened by ?view= kept every condition but the size (P4-4).
import type { StatsParams } from "./queries";

export type PricesSP = { field?: string; days?: string; min?: string; max?: string; currency?: string; view?: string };
type Stored = { field?: string; days?: number | string; sizeMin?: string; sizeMax?: string; currency?: string; min?: string; max?: string };

const major = (minor: string | undefined) => {
  if (!minor || !/^\d+$/.test(minor)) return undefined;
  const v = BigInt(minor), whole = v / 100n, frac = v % 100n;
  return frac === 0n ? whole.toString() : `${whole}.${frac.toString().padStart(2, "0")}`;
};

/** The page's keys for a stored view: sizeMin/sizeMax (minor) become min/max (major); a view saved in the page's own keys passes through. */
export function spOfView(params: unknown): PricesSP {
  const p = (params ?? {}) as Stored;
  const out: PricesSP = { field: p.field, days: p.days === undefined ? undefined : String(p.days), min: major(p.sizeMin) ?? p.min, max: major(p.sizeMax) ?? p.max, currency: p.currency };
  return Object.fromEntries(Object.entries(out).filter(([, v]) => v !== undefined && v !== "")) as PricesSP;
}

/** The figures' own params for a stored view: numbers and minor units, as stats() reads them. */
export function statsOfView(params: unknown): StatsParams {
  const p = (params ?? {}) as Stored;
  const big = (v: string | undefined) => (v && /^\d+$/.test(v) ? BigInt(v) : undefined);
  const days = p.days === undefined ? undefined : Number(p.days);
  return { field: p.field, days: Number.isFinite(days) ? days : undefined, sizeMin: big(p.sizeMin), sizeMax: big(p.sizeMax), currency: p.currency };
}
