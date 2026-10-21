// Converting a figure for display, with no database: safe in the browser (src/ui/Approx.tsx) and on the server (src/core/fx.ts).
/** Per euro, by currency; USDC is read as the dollar. */
export type Rates = Record<string, number>;

/** minor units of `from` in `to`, rounded to whole units (an estimate never shows pennies); null when either rate is missing. */
export function convertMinor(minor: bigint | number | string, from: string, to: string, rates: Rates): bigint | null {
  if (from === to) return BigInt(minor);
  const a = rates[from], b = rates[to];
  if (!a || !b) return null;
  const units = Math.round((Number(BigInt(minor)) / 100 / a) * b);
  return BigInt(units) * 100n;
}
