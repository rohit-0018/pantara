// Templates get better as real projects finish (Checklist 32). A confirmed job posted from a plan cut from a template is one outcome of that
// template's job (studio/events.ts keeps it); once three have finished, the next plan cut from the template prices that job at their middle
// price, and says so. Pure: the figures come in, nothing is read or written here.
import { isFixedFee, LEARNED_SOURCE } from "@/core/engine/cut";
import type { TemplateRow } from "./template-row";

/** Finished outcomes a template job needs before it prices from them: fewer is one project's luck. */
export const LEARN_AFTER = 3;

export type Outcome = { row_title: string; currency: string; price: bigint | string | number; days: number | string | null };
export type Learned = { n: number; p50: bigint; currency: string; days: number | null };

const key = (title: string, currency: string) => `${title.trim().toLowerCase()}|${currency}`;
const middle = <T,>(xs: T[], cmp: (a: T, z: T) => number): T => [...xs].sort(cmp)[Math.floor((xs.length - 1) / 2)]!;

/** Each template job's finished figures by title and currency: how many, the middle price and the middle days from taken to confirmed. */
export function learnedOf(outcomes: Outcome[]): Map<string, Learned> {
  const by = new Map<string, Outcome[]>();
  for (const o of outcomes) by.set(key(o.row_title, o.currency), [...(by.get(key(o.row_title, o.currency)) ?? []), o]);
  return new Map([...by].map(([k, xs]) => {
    const days = xs.map((x) => (x.days === null ? null : Number(x.days))).filter((d): d is number => d !== null && Number.isFinite(d));
    return [k, { n: xs.length, currency: xs[0]!.currency, p50: middle(xs.map((x) => BigInt(x.price)), (a, z) => (a < z ? -1 : a > z ? 1 : 0)), days: days.length ? middle(days, (a, z) => a - z) : null }];
  }));
}

/** The figures for one template job, in one currency, once enough have finished. */
export const learnedFor = (learned: Map<string, Learned>, title: string, currency: string): Learned | null => {
  const l = learned.get(key(title, currency));
  return l && l.n >= LEARN_AFTER ? l : null;
};

/** The words a learned price carries as its source, wherever the price is shown ("Estimate, from 4 finished projects on this template"). */
export const learnedSource = (n: number) => `${n} finished projects on this template`;
export const isLearned = (source: string | null | undefined) => !!source && LEARNED_SOURCE.test(source);

/** The template's jobs, as stored (whole units, the cut's own reading), with each learned price as its estimate. An official fee stays the
 *  fee; any other estimate gives way. */
export function withLearned<R extends Pick<TemplateRow, "title" | "estimate" | "estimateSource">>(rows: R[], learned: Map<string, Learned>, currency: string): R[] {
  return rows.map((r) => {
    if (isFixedFee(r.estimateSource)) return r;
    const l = learnedFor(learned, r.title, currency);
    return l ? { ...r, estimate: Number(l.p50) / 100, estimateSource: learnedSource(l.n) } : r;
  });
}
