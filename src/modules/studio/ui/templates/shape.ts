// A platform template as the Studio's start screen shows it (Kirill 2026-11-22): what it is, what it would cost, how long it takes and how
// much of the work it covers. No prices are stored on a template, so cost and time are estimates: from settled work where a field has
// enough of it, else a band per brick by phase. Coverage is the share of its bricks Pantara can take on today (client call 2026-11-24: the
// template's match confidence shown as "60% coverage" read as 40% of the work missing). Pure: the query reads, this shapes.
import type { CutRow, Question } from "@/core/ports/engine";
import { sceneOf, type SceneKind } from "./scene";

export type Basis = "settled" | "mixed" | "estimate";
export type TemplateCard = {
  label: string; title: string;
  field: { id: string; name: string; solid: string; deep: string };
  bricks: number; aiBricks: number;
  /** the fields its bricks fall in, most bricks first */ spread: { id: string; name: string; solid: string; n: number }[];
  /** each option's rows by number only (never their contents): the template rows it takes out and how many it adds, so the review counts the jobs */
  questions: { id: string; ask: string; options: { value: string; label: string; out?: number[]; plus?: number }[]; multi?: boolean; why?: string }[];
  /** the member's plan's ceiling on jobs a brief is broken into, and the plan that lifts it (design/32): the review says when it bites */
  cap?: { max: number; plan: string; up: string };
  cost: { low: number; high: number; currency: string; basis: Basis; n: number; say: string };
  weeks: { low: number; high: number; basis: Basis; say: string };
  /** 0 to 100 */ coverage: number;
  /** the drawing its head wears, by kind of business (scene.ts) */ scene: SceneKind;
};
/** What settled work says for one field in one currency: the middle half of its prices and its median duration. */
export type Typical = { p25: bigint | null; p50: bigint | null; p75: bigint | null; weeks: number | null; thin: boolean; n: number };
type Hue = { name: string; solid: string; deep: string };
export type TemplateRow = { label: string; title: string; field_id: string; rows: unknown; questions: unknown; confidence: number | string };

// a brick with no settled work behind it: a band in minor units by phase (sample figures until there is settled work), and its weeks
const BAND: Record<string, [number, number]> = { ground: [60_000, 180_000], build: [150_000, 450_000], verify: [90_000, 260_000], ship: [50_000, 150_000] };
const WEEKS: Record<string, number> = { ground: 2, build: 4, verify: 2, ship: 1 };
const band = (phase?: string) => BAND[phase ?? ""] ?? [80_000, 240_000];
const weeksOf = (phase?: string) => WEEKS[phase ?? ""] ?? 2;

// the order a new business meets them in: starting out first, deep protocol work last; an unknown one after these, surest first
const ORDER = ["company-start", "payments-product", "token-launch", "nft-collection", "app-surface", "wallet-product", "raise", "research-report", "data-product",
  "swimming-pool", "dao-setup", "rwa-tokenisation", "stablecoin-issue", "dex-launch", "lending-market", "validator-business", "developer-platform", "bridge-build",
  "settlement-layer", "audit-and-ship", "incident-recovery"];

export const byOrder = (a: { label: string; coverage: number; title: string }, z: { label: string; coverage: number; title: string }) => {
  const i = ORDER.indexOf(a.label), j = ORDER.indexOf(z.label);
  if (i >= 0 || j >= 0) return (i < 0 ? ORDER.length : i) - (j < 0 ? ORDER.length : j);
  return z.coverage - a.coverage || a.title.localeCompare(z.title);
};

/** "£4.2k", as the cards print money: whole currency units, a thousand as k and a million as m, the same on every machine. */
export function compact(minor: number, currency: string): string {
  let sym = currency + " ";
  try { sym = new Intl.NumberFormat("en-GB", { style: "currency", currency, currencyDisplay: "narrowSymbol" }).formatToParts(0).find((p) => p.type === "currency")?.value ?? sym; } catch { /* an unknown code is written out */ }
  const v = Math.round(minor / 100);
  const short = (n: number, unit: string) => `${n >= 100 ? Math.round(n) : (Math.round(n * 10) / 10).toFixed(1).replace(/\.0$/, "")}${unit}`;
  return sym + (v >= 1_000_000 ? short(v / 1_000_000, "m") : v >= 1000 ? short(v / 1000, "k") : String(v));
}

/** The estimate for a template's rows: cost as the sum of each brick's band, time as its longest chain of bricks. Capital rows are a raise,
 *  never a cost (as the plan's own estimate); a dependency on a row not in the cut is ignored, a loop is cut. */
export function estimateOf(rows: CutRow[], currency: string, typical: (field: string) => Typical | undefined) {
  let low = 0, high = 0, settled = 0, priced = 0;
  const behind = new Map<string, number>();
  const dur = new Map<number, number>();
  for (const r of rows) {
    const t = typical(r.field);
    const known = !!t && !t.thin && t.p50 !== null;
    if (r.field !== "CP") {
      priced++;
      if (known) { low += Number(t.p25 ?? t.p50); high += Number(t.p75 ?? t.p50); settled++; behind.set(r.field, t.n); }
      else { const [a, b] = band(r.phase); low += a; high += b; }
    }
    dur.set(r.seq, known && t.weeks ? Math.max(0.5, t.weeks) : weeksOf(r.phase));
  }
  const bySeq = new Map(rows.map((r) => [r.seq, r]));
  const memo = new Map<number, number>();
  const chain = (seq: number, seen: Set<number>): number => {
    if (memo.has(seq)) return memo.get(seq)!;
    if (seen.has(seq)) return 0;
    seen.add(seq);
    const deps = (bySeq.get(seq)?.dependsOn ?? []).filter((d) => d !== seq && bySeq.has(d));
    const v = (dur.get(seq) ?? 0) + (deps.length ? Math.max(...deps.map((d) => chain(d, seen))) : 0);
    memo.set(seq, v);
    return v;
  };
  const path = rows.length ? Math.max(...rows.map((r) => chain(r.seq, new Set()))) : 0;
  const wLow = Math.max(1, Math.round(path * 0.8)), wHigh = Math.max(wLow + 1, Math.round(path * 1.35));
  const basis: Basis = priced === 0 || settled === 0 ? "estimate" : settled === priced ? "settled" : "mixed";
  const n = [...behind.values()].reduce((a, v) => a + v, 0);
  return {
    cost: { low, high, currency, basis, n, say: priced ? `${compact(low, currency)} to ${compact(high, currency)}` : "Raise only" },
    weeks: { low: wLow, high: wHigh, basis, say: `${wLow} to ${wHigh} wks` },
  };
}

/** Pure: the share, 0 to 100, of a template's bricks that can be done on Pantara today: Pantara AI makes it, or its kind of work is open in
 *  an open field (a general job in an open field counts). A template is written whole, so 100 unless a field or kind of work is closed. */
export function coverageOf(rows: CutRow[], open: { fields: Set<string>; types: Set<string> }): number {
  if (!rows.length) return 0;
  const can = rows.filter((r) => !!r.ai || (open.fields.has(r.field) && (open.types.has(r.typeCode) || !!(r as { gap?: boolean }).gap))).length;
  return Math.round((can / rows.length) * 100);
}

/** One template row and the catalogue's hues as the card the start screen draws. */
export function toCard(t: TemplateRow, hues: Record<string, Hue | undefined>, typical: (field: string) => Typical | undefined, currency: string, questions: Question[], open?: { fields: Set<string>; types: Set<string> }): TemplateCard {
  const rows = (Array.isArray(t.rows) ? t.rows : []) as CutRow[];
  const hue = hues[t.field_id] ?? { name: t.field_id, solid: "#98a2b3", deep: "#5b6472" };
  const counts = new Map<string, number>();
  for (const r of rows) counts.set(r.field, (counts.get(r.field) ?? 0) + 1);
  const spread = [...counts].sort((a, z) => z[1] - a[1] || a[0].localeCompare(z[0])).map(([id, n]) => ({ id, n, name: hues[id]?.name ?? id, solid: hues[id]?.solid ?? "#98a2b3" }));
  return {
    label: t.label, title: t.title, field: { id: t.field_id, name: hue.name, solid: hue.solid, deep: hue.deep },
    bricks: rows.length, aiBricks: rows.filter((r) => r.ai).length, spread,
    questions: questions.map((q) => ({ id: q.id, ask: q.ask, options: q.options.map((o) => ({ value: o.value, label: o.label, ...(o.drop?.length ? { out: o.drop } : {}), ...(o.add?.length ? { plus: o.add.length } : {}) })), ...(q.multi ? { multi: true } : {}), ...(q.why ? { why: q.why } : {}) })),
    ...estimateOf(rows, currency, typical),
    coverage: open ? coverageOf(rows, open) : Math.max(0, Math.min(100, Math.round(Number(t.confidence) * 100))), // the confidence only where nothing says what is open
    scene: sceneOf(t.label, t.field_id, t.title),
  };
}
