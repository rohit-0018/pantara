// A saved search as the Market address it stands for. The search is stored in the act's own keys (priceMin in minor units,
// paymentKind, dueBefore); the Market reads its address keys (min in major units, pay, due, cur). One translation, used by the Saved
// page and by the notification a new match sends (C.md C7: the notification linked the stored keys, which the Market ignores).

export type SavedSearchParams = { q?: string; field?: string; state?: string; priceMin?: string; priceMax?: string; paymentKind?: string; dueBefore?: string; currency?: string };

/** 30050 minor units → "300.50"; whole amounts drop the pence ("300"). Two decimals everywhere (core/money). */
export function majorUnits(minor: string): string {
  const n = BigInt(minor); const pence = n % 100n;
  return pence === 0n ? (n / 100n).toString() : `${n / 100n}.${pence.toString().padStart(2, "0")}`;
}

export function marketHref(p: SavedSearchParams): string {
  const u = new URLSearchParams();
  const pairs: [string, string | undefined][] = [["q", p.q], ["field", p.field], ["state", p.state], ["pay", p.paymentKind], ["due", p.dueBefore], ["cur", p.currency ?? (p.priceMin || p.priceMax ? "GBP" : undefined)], // a range saved before searches kept a currency was read in pounds
    ["min", p.priceMin ? majorUnits(p.priceMin) : undefined], ["max", p.priceMax ? majorUnits(p.priceMax) : undefined]];
  for (const [k, v] of pairs) if (v) u.set(k, v);
  return `/market${u.size ? `?${u}` : ""}`;
}

/** A saved field filter as the Market reads it: one code, or several (?field=PR,SC from the field picker or onboarding), matched as any of
 *  them. Stored as the address had it, so a search with two fields was evaluated as one field "PR,SC" and never matched (walkthrough 2026-10-23). */
export function fieldsOf(field?: string): { field?: string; fields?: string[] } {
  const codes = (field ?? "").split(",").map((f) => f.trim()).filter(Boolean);
  return codes.length > 1 ? { fields: codes.slice(0, 12) } : codes.length ? { field: codes[0] } : {};
}

/** The same search however it was set: empty keys dropped, fields in one order, so "SC,PR" and "PR,SC" are one search (saving it twice is refused). */
export function searchKey(p: SavedSearchParams): string {
  const field = (p.field ?? "").split(",").map((f) => f.trim()).filter(Boolean).sort().join(",");
  const keys = Object.entries({ ...p, field }).filter(([, v]) => v !== undefined && v !== "").sort(([a], [b]) => a.localeCompare(b));
  return JSON.stringify(keys);
}
