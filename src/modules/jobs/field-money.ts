// The field bar's money reading: every open job counted, each currency turned into the viewer's at the day's stored rate (the same
// rates as every ≈ figure). It summed one currency and left the rest out, so one field read as 100% of the market (walkthrough 2026-10-23).
import { convertMinor, type Rates } from "@/core/fx-pure";

/** A field's open money in `to`, minor units; a currency with no rate stays out and is counted in `missed`. */
export function fieldMoneyIn(money: { currency: string; total: bigint }[], to: string, rates: Rates): { total: bigint; missed: number } {
  let total = 0n, missed = 0;
  for (const m of money) { const v = convertMinor(m.total, m.currency, to, rates); if (v === null) missed++; else total += v; }
  return { total, missed };
}
