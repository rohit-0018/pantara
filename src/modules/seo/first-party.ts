// GEO's first-party outcome data (GEO spec §9.6, §26): what Google itself reports for the company's site in its AI features, and the
// visits AI assistants sent, from the company's own Search Console and GA4. Kept apart from the simulated AI answers, never merged into
// them (§9.6 "Do not mix it with prompt simulation"). Pure shaping here; the sync that writes is in jobs.ts.
import type { Ga4Row, GscRow } from "@/core/ports/google-data";

/** How long a sync reads back: Google revises recent days, so each sync replaces the whole window. */
export const FIRST_PARTY_DAYS = 90;
/** Search Console's generative AI data starts here (Search Console API reference, scope generativeAi). */
export const GSC_AI_FROM = "2026-05-18";
/** The span the page compares, against the one before it. */
export const PERIOD_DAYS = 28;
/** Fewer days with data than this in a period, and a figure is "too few to say". */
export const THIN_DAYS = 7;

/** AI assistants by the source GA4 records for a visit: the referring host, or the utm_source an assistant adds (ChatGPT adds
 *  utm_source=chatgpt.com). GA4 has no AI channel of its own (Data API schema, 2026-12), so the list is ours, and the page says so. */
export const AI_SOURCES: { name: string; re: RegExp }[] = [
  { name: "ChatGPT", re: /(^|\.)(chatgpt\.com|chat\.openai\.com)$|^chatgpt$|^openai$/i },
  { name: "Perplexity", re: /(^|\.)perplexity\.ai$|^perplexity$/i },
  { name: "Gemini", re: /(^|\.)(gemini\.google\.com|bard\.google\.com)$|^gemini$/i },
  { name: "Copilot", re: /(^|\.)copilot\.microsoft\.com$|^copilot$/i },
  { name: "Claude", re: /(^|\.)claude\.ai$|^claude$/i },
  { name: "DeepSeek", re: /(^|\.)(chat\.)?deepseek\.com$|^deepseek$/i },
  { name: "Meta AI", re: /(^|\.)meta\.ai$/i },
  { name: "Grok", re: /(^|\.)grok\.com$|^grok$/i },
  { name: "Mistral", re: /(^|\.)chat\.mistral\.ai$/i },
  { name: "You.com", re: /(^|\.)you\.com$/i },
];
/** The filter GA4 is asked with (RE2, partial match); each row is then named by `assistantOf`, and a row no assistant claims is dropped. */
export const AI_SOURCE_FILTER = "chatgpt|openai|perplexity|gemini\\.google|bard\\.google|copilot|claude|deepseek|meta\\.ai|grok|mistral|you\\.com";

export function assistantOf(source: string): string | null {
  const s = source.trim().toLowerCase();
  return AI_SOURCES.find((a) => a.re.test(s))?.name ?? null;
}

const ymd = (d: Date) => d.toISOString().slice(0, 10);
/** The days a sync reads: the last FIRST_PARTY_DAYS up to yesterday; Search Console's AI data no earlier than it exists. */
export function syncWindow(now = new Date()): { start: string; end: string; aiStart: string } {
  const end = new Date(now.getTime() - 86_400_000);
  const start = ymd(new Date(end.getTime() - (FIRST_PARTY_DAYS - 1) * 86_400_000));
  return { start, end: ymd(end), aiStart: start < GSC_AI_FROM ? GSC_AI_FROM : start };
}

/** A currency's minor units, as Intl knows them (JPY 0, GBP 2, KWD 3); an unknown code is taken as 2. */
export function minorDigits(currency: string): number {
  try { return new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits ?? 2; } catch { return 2; }
}

export type FirstPartyRow = {
  dataset: "google_ai" | "google_all" | "ai_referral"; day: string; page: string; country: string; device: string; assistant: string;
  impressions: number; clicks: number; sessions: number; key_events: number; revenue_minor: number; currency: string | null;
};
const blank = { page: "", country: "", device: "", assistant: "", impressions: 0, clicks: 0, sessions: 0, key_events: 0, revenue_minor: 0, currency: null };
const cut = (s: string, n: number) => s.slice(0, n);
const isDay = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);

/** Search Console rows asked with dimensions [date, page, country, device] (google_ai) or [date] (google_all). */
export function gscRows(dataset: "google_ai" | "google_all", rows: GscRow[]): FirstPartyRow[] {
  return rows.filter((r) => isDay(r.keys[0] ?? "")).map((r) => ({
    ...blank, dataset, day: r.keys[0]!, impressions: Math.round(r.impressions), clicks: Math.round(r.clicks),
    ...(dataset === "google_ai" ? { page: cut(r.keys[1] ?? "", 1000), country: cut((r.keys[2] ?? "").toLowerCase(), 10), device: cut((r.keys[3] ?? "").toLowerCase(), 20) } : {}),
  }));
}

/** GA4 rows [date YYYYMMDD, sessionSource, landingPage]: only sources an assistant claims, summed per day, assistant and page. */
export function ga4Rows(rows: Ga4Row[], currency: string | null): FirstPartyRow[] {
  const digits = currency ? minorDigits(currency) : 2;
  const out = new Map<string, FirstPartyRow>();
  for (const r of rows) {
    const [d, source, page] = r.dims;
    const who = assistantOf(source);
    if (!who || !/^\d{8}$/.test(d)) continue;
    const day = `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}`;
    const key = `${day}\u0000${who}\u0000${page}`;
    const row = out.get(key) ?? { ...blank, dataset: "ai_referral" as const, day, assistant: who, page: cut(page, 1000), currency: currency ? currency.toUpperCase().slice(0, 3) : null };
    row.sessions += Math.round(r.sessions);
    row.key_events = Math.round((row.key_events + r.keyEvents) * 100) / 100;
    row.revenue_minor += Math.round(r.revenue * 10 ** digits);
    out.set(key, row);
  }
  return [...out.values()];
}

/** A change between two periods in words a reader can check: never a percentage off a base too small to mean anything. */
export function changeSays(now: number, before: number): string | null {
  if (before < 20 && now < 20) return null;
  if (before === 0) return "new this period";
  const pct = Math.round(((now - before) / before) * 100);
  return pct === 0 ? "same as the 28 days before" : `${pct > 0 ? "up" : "down"} ${Math.abs(pct)}% on the 28 days before`;
}
