// The charts the assistant's read tools draw beside their words (design/09 §Charts): built here from the very rows the tool read, so a bar is
// always a figure Pantara holds and never one the model wrote. Pure: rows in, ChartData out; null where a chart would say nothing (one bar,
// all zero, too thin), and the words alone answer.
import type { ChartData } from "@/core/agent/turns";

type Bars = Extract<ChartData, { kind: "bars" }>;
type Prices = Extract<ChartData, { kind: "prices" }>;
type Row = Bars["rows"][number];

/** The currency most of these sums are in (ties: the larger total), and whether any other currency was left off its axis. */
export function mainCurrency(sums: Record<string, bigint>[]): { currency: string | null; others: string[] } {
  const n = new Map<string, { k: number; v: bigint }>();
  for (const s of sums) for (const [c, v] of Object.entries(s)) if (v !== 0n) { const x = n.get(c) ?? { k: 0, v: 0n }; n.set(c, { k: x.k + 1, v: x.v + (v < 0n ? -v : v) }); }
  const ranked = [...n].sort((a, b) => b[1].k - a[1].k || (b[1].v > a[1].v ? 1 : b[1].v < a[1].v ? -1 : 0));
  return { currency: ranked[0]?.[0] ?? null, others: ranked.slice(1).map(([c]) => c) };
}

const otherFoot = (others: string[]) => others.length ? `Amounts in ${others.join(", ")} are in the words, not on this axis.` : undefined;

/** The Money page's buckets in one currency: only the ones with money in them. */
export function moneyChart(buckets: { label: string; sums: Record<string, bigint>; href?: string }[]): Bars | null {
  const { currency, others } = mainCurrency(buckets.map((b) => b.sums));
  if (!currency) return null;
  const rows: Row[] = buckets.flatMap((b) => { const v = b.sums[currency] ?? 0n; return v > 0n ? [{ label: b.label, value: v.toString(), ...(b.href && { href: b.href }) }] : []; });
  if (rows.length < 2) return null;
  return { kind: "bars", unit: "money", currency, title: `Your money, ${currency}`, rows, ...(otherFoot(others) && { foot: otherFoot(others) }) };
}

/** A score's parts, each out of what it can reach. */
export function scoreChart(score: number, parts: { label: string; points: number; max: number }[]): Bars {
  return { kind: "bars", unit: "points", title: `Score ${score}/100, part by part`, rows: parts.map((p) => ({ label: p.label, value: String(Math.max(0, p.points)), max: String(p.max) })),
    ...(parts.some((p) => p.points < 0) && { foot: "A part below zero is drawn at zero; its points are in the words." }) };
}

/** Money summed by a label (a field, a company), in the currency most rows are in, largest first, at most `top` bars. */
export function moneyBy(title: (currency: string) => string, rows: { label: string; minor: bigint; currency: string; href?: string }[], top = 8): Bars | null {
  const { currency, others } = mainCurrency(rows.map((r) => ({ [r.currency]: r.minor })));
  if (!currency) return null;
  const by = new Map<string, { v: bigint; href?: string }>();
  for (const r of rows) if (r.currency === currency) { const x = by.get(r.label); by.set(r.label, { v: (x?.v ?? 0n) + r.minor, href: x?.href ?? r.href }); }
  const out = [...by].sort((a, b) => (b[1].v > a[1].v ? 1 : b[1].v < a[1].v ? -1 : 0));
  if (out.length < 2) return null;
  const left = out.length > top ? `${out.length - top} more not drawn.` : "";
  const foot = [left, otherFoot(others) ?? ""].filter(Boolean).join(" ");
  return { kind: "bars", unit: "money", currency, title: title(currency), rows: out.slice(0, top).map(([label, x]) => ({ label, value: x.v.toString(), ...(x.href && { href: x.href }) })), ...(foot && { foot }) };
}

/** A count per label (deliveries per supplier), as given. */
export function countBars(title: string, rows: { label: string; n: number; href?: string; note?: string }[]): Bars | null {
  const shown = rows.filter((r) => r.n > 0);
  if (shown.length < 2) return null;
  return { kind: "bars", unit: "count", title, rows: shown.map((r) => ({ label: r.label, value: String(r.n), ...(r.href && { href: r.href }), ...(r.note && { note: r.note }) })) };
}

/** Settled prices per field (the middle half and the median), from the same typical-price rows the words are said from. */
export function pricesFrom(rows: { fieldId: string; fieldName: string; n: number; p25: bigint | null; p50: bigint | null; p75: bigint | null; currency: string; thin: boolean }[]): Prices | null {
  const currency = rows[0]?.currency;
  if (!currency || rows.some((r) => r.currency !== currency) || rows.every((r) => r.thin || r.p50 === null)) return null;
  return { kind: "prices", currency, title: `What settled work paid, ${currency}`,
    rows: rows.map((r) => ({ fieldId: r.fieldId, fieldName: r.fieldName, n: r.n, ...(r.thin ? { p25: null, p50: null, p75: null } : { p25: r.p25?.toString() ?? null, p50: r.p50?.toString() ?? null, p75: r.p75?.toString() ?? null }), mine: false })) };
}
