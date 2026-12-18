// The outcomes library (Checklist Part 5 items 60, 72): for every kind of brick (field and job type), what it really cost, how long it took,
// who did it best and what result it got. Pure: the background aggregation (outcomes/jobs.ts) reads the finished bricks and keeps what
// these functions give. Nothing here sees a buyer: a library row is field, type, who did it and numbers. A figure from fewer than three
// outcomes is kept as thin and never shown as a number (k-anonymity, as Prices does: one or two jobs would give a business's price away).
import { quantile } from "@/core/stats";

export const FEW = 3;
export type Doer = "people" | "ai" | "in_house";

/** A figure as every screen draws it: the value, how many outcomes it rests on, whether that is too few to say, and where it came from. */
export type Figure<V = number> = { value: V | null; n: number; thin: boolean; source: string };

/** One finished brick as the library reads it: no title, no description, no buyer beyond whose accounts its sales are. */
export type LibraryInput = {
  fieldId: string; typeCode: string; doer: Doer; doerCompanyId: string | null;
  costMinor: bigint | null; currency: string | null; credits: number | null; days: number | null; onTime: boolean | null;
  checksTotal: number; checksPassed: number;
  before: number | null; after: number | null; unit: string | null;
  /** the business's own monthly sales, only when its owner said yes */ salesPerMonth: number | null;
  /** whose sales those are, only to count businesses (QA 18 Dec E-OUT2) */ salesOf?: string | null;
};

export type Best = { companyId: string; n: number; onTimePct: number | null; checksPct: number | null; deltaP50: number | null };
export type StatRow = {
  fieldId: string; typeCode: string; doer: Doer; currency: string; n: number;
  costP25: bigint | null; costP50: bigint | null; costP75: bigint | null; daysP50: number | null; checksPct: number | null;
  resultsN: number; resultsUp: number; resultDeltaP50: number | null; resultUnit: string | null;
  best: Best[]; accountsN: number; salesP50: number | null;
};

const median = (xs: number[]): number | null => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b), m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
};
const pct = (num: number, den: number): number | null => (den > 0 ? Math.round((num / den) * 100) : null);
const big = (xs: bigint[]) => [...xs].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
/** The money a library row is in: credits and the owner's own work have no currency. */
export const currencyOf = (r: Pick<LibraryInput, "doer" | "currency">) => (r.doer === "people" ? r.currency ?? "" : "");

/** One group's figures. Thin groups keep their count and nothing else, so a single business's price or result is never stored. */
export function statOf(key: { fieldId: string; typeCode: string; doer: Doer; currency: string }, rows: LibraryInput[]): StatRow {
  const n = rows.length;
  const empty: StatRow = { ...key, n, costP25: null, costP50: null, costP75: null, daysP50: null, checksPct: null, resultsN: 0, resultsUp: 0, resultDeltaP50: null, resultUnit: null, best: [], accountsN: 0, salesP50: null };
  if (n < FEW) return empty;
  const costs = big(rows.flatMap((r) => (key.doer === "ai" ? (r.credits !== null ? [BigInt(r.credits)] : []) : r.costMinor !== null ? [r.costMinor] : [])));
  const days = rows.flatMap((r) => (r.days !== null ? [r.days] : []));
  const total = rows.reduce((s, r) => s + r.checksTotal, 0), passed = rows.reduce((s, r) => s + r.checksPassed, 0);
  // a result is a measure taken before and after in the same unit; the median change is said only from three of them
  const measured = rows.filter((r) => r.before !== null && r.after !== null);
  const unit = measured.length ? mostCommon(measured.map((r) => r.unit ?? "")) : null;
  const same = measured.filter((r) => (r.unit ?? "") === unit);
  const deltas = same.map((r) => r.after! - r.before!);
  const sales = rows.flatMap((r) => (r.salesPerMonth !== null ? [r.salesPerMonth] : []));
  const businesses = new Set(rows.flatMap((r) => (r.salesPerMonth !== null ? [r.salesOf ?? null] : []))).size; // three businesses, as consent promises (QA 18 Dec E-OUT2)
  return {
    ...empty,
    costP25: costs.length >= FEW ? quantile(costs, 0.25) : null, costP50: costs.length >= FEW ? quantile(costs, 0.5) : null, costP75: costs.length >= FEW ? quantile(costs, 0.75) : null,
    daysP50: days.length >= FEW ? round1(median(days)!) : null,
    checksPct: pct(passed, total),
    resultsN: same.length, resultsUp: deltas.filter((d) => d > 0).length, resultDeltaP50: same.length >= FEW ? round1(median(deltas)!) : null, resultUnit: same.length ? unit || null : null,
    best: key.doer === "people" ? bestOf(rows) : [],
    accountsN: businesses, salesP50: businesses >= FEW ? round1(median(sales)!) : null,
  };
}

const round1 = (x: number) => Math.round(x * 10) / 10;
function mostCommon(xs: string[]): string {
  const c = new Map<string, number>();
  for (const x of xs) c.set(x, (c.get(x) ?? 0) + 1);
  return [...c].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]![0];
}

/** Who did this kind of work best: companies with two or more outcomes of it, ranked by checks passed, then on time, then the result, then
 *  how many. Only the doers are named here, never the businesses they worked for; their record already shows the work. */
export function bestOf(rows: LibraryInput[], top = 5): Best[] {
  const by = new Map<string, LibraryInput[]>();
  for (const r of rows) if (r.doerCompanyId) by.set(r.doerCompanyId, [...(by.get(r.doerCompanyId) ?? []), r]);
  const out: Best[] = [];
  for (const [companyId, rs] of by) {
    if (rs.length < 2) continue;
    const timed = rs.filter((r) => r.onTime !== null);
    const deltas = rs.filter((r) => r.before !== null && r.after !== null).map((r) => r.after! - r.before!);
    out.push({ companyId, n: rs.length, onTimePct: pct(timed.filter((r) => r.onTime).length, timed.length), checksPct: pct(rs.reduce((s, r) => s + r.checksPassed, 0), rs.reduce((s, r) => s + r.checksTotal, 0)), deltaP50: deltas.length ? round1(median(deltas)!) : null });
  }
  const z = (x: number | null) => x ?? -1;
  return out.sort((a, b) => z(b.checksPct) - z(a.checksPct) || z(b.onTimePct) - z(a.onTimePct) || z(b.deltaP50) - z(a.deltaP50) || b.n - a.n || a.companyId.localeCompare(b.companyId)).slice(0, top);
}

/** The whole library from every finished brick that may count: one row per field, type, doer and currency, and one per field with every type
 *  ('' as the type), so a type with too few of its own falls back to its field. */
export function rollup(rows: LibraryInput[]): StatRow[] {
  const groups = new Map<string, { key: { fieldId: string; typeCode: string; doer: Doer; currency: string }; rows: LibraryInput[] }>();
  const add = (key: { fieldId: string; typeCode: string; doer: Doer; currency: string }, r: LibraryInput) => {
    const k = `${key.fieldId}|${key.typeCode}|${key.doer}|${key.currency}`;
    const g = groups.get(k) ?? { key, rows: [] };
    g.rows.push(r); groups.set(k, g);
  };
  for (const r of rows) {
    const currency = currencyOf(r);
    add({ fieldId: r.fieldId, typeCode: "", doer: r.doer, currency }, r);
    if (r.typeCode) add({ fieldId: r.fieldId, typeCode: r.typeCode, doer: r.doer, currency }, r);
  }
  return [...groups.values()].map((g) => statOf(g.key, g.rows)).sort((a, b) => a.fieldId.localeCompare(b.fieldId) || a.typeCode.localeCompare(b.typeCode) || a.doer.localeCompare(b.doer) || a.currency.localeCompare(b.currency));
}

/** A kept row as a Figure: thin rows give no value, whatever is stored. */
export function figureOf<V>(value: V | null, n: number, source: string): Figure<V> {
  return n < FEW || value === null ? { value: null, n, thin: true, source } : { value, n, thin: false, source };
}

/** Days between two moments, to a tenth; null when either is missing or the order is wrong. */
export function daysBetween(from: Date | null, to: Date | null): number | null {
  if (!from || !to) return null;
  const d = (to.getTime() - from.getTime()) / 86_400_000;
  return d < 0 ? null : round1(d);
}

/** The number in a plan's success measure ("40 bookings a month" → 40), or null when it has none. */
export function measureTarget(s: string | null | undefined): number | null {
  const m = /(\d[\d,]*(?:\.\d+)?)/.exec(s ?? "");
  return m ? Number(m[1]!.replace(/,/g, "")) : null;
}

/** The result in words, for a receipt and a note: "Website check: 52/100 before, 78/100 after." */
export function resultWords(kind: "website" | "plan" | null, unit: string | null, before: number | null, after: number | null): string | null {
  if (!kind || (before === null && after === null)) return null;
  const v = (x: number) => (kind === "website" ? `${x}/100` : `${fmtNumber(x)}${unit ? ` ${unit}` : ""}`);
  const what = kind === "website" ? "Website check" : "Success measure";
  if (after === null) return `${what}: ${v(before!)} before. Measured again after the work.`;
  return `${what}: ${before !== null ? `${v(before)} before, ` : ""}${v(after)} after.`;
}
const fmtNumber = (x: number) => (Number.isInteger(x) ? x.toLocaleString("en-GB") : x.toFixed(1));
