// SEO & GEO read for the screen (Kirill's review, 2026-11-22): a scan as a compact card, its findings by area, each market's presence,
// the loading steps of a scan in flight, and the guided check's own rules. Pure: no database and no network, so the page's server
// component and the client parts read the same answers, and every figure here is counted from a stored scan, never guessed.
import type { Finding, Proposed } from "./analyse";
import { marketOf, langName } from "./geo";

export type ScanState = "queued" | "running" | "done" | "failed";
/** What the screen needs of a visibility_scans row (seo-queries scansOf). */
export type ScanLike = {
  id: string; site: string | null; state: string; markets: string[]; error: string | null;
  findings: { findings: Finding[]; score: number; ai?: AiReadiness } | null; proposed: Proposed[];
  created_at: Date | string; done_at: Date | string | null; /** 0 queued to 4 (migration 0089); absent on an older row */ step?: number;
};

export const inFlight = (state: string) => state === "queued" || state === "running";

/** The site's host for a card ("https://devco.example/" → "devco.example"); a value that is not a URL comes back as it was. */
export function hostOf(site: string | null | undefined): string {
  if (!site) return "No address";
  try { return new URL(site).hostname.replace(/^www\./, ""); } catch { return site; }
}
/** The sites offered as "Checked before": finished, scored checks only, the weekly list's rule (latestChecksOf), newest first, three at most. */
export function recentSites(scans: { site: string | null; findings: unknown }[]): string[] {
  return [...new Set(scans.filter((s) => s.findings).map((s) => s.site).filter((x): x is string => !!x))].slice(0, 3);
}

/* ── Areas: the score broken down. Kirill still owes the full list of checks, so the areas are a table, and a check the table does
      not know lands in "Other checks" instead of disappearing. ── */
export type AreaId = "search" | "ai" | "phone" | "business" | "markets" | "other";
export const AREAS: { id: AreaId; label: string }[] = [
  { id: "search", label: "Search engines" },
  { id: "ai", label: "AI assistants" },
  { id: "phone", label: "Phone and server response" }, // "speed" read as page load, which is not measured (tester 2026-12-12)
  { id: "business", label: "Business information" }, // call 2026-12-07: completion checks for business information
  { id: "markets", label: "Markets" },
  { id: "other", label: "Other checks" },
];
const AREA_OF: Record<string, AreaId> = {
  reachable: "search", indexable: "search", canonical: "search", title: "search", description: "search", h1: "search", https: "search", robots: "search", sitemap: "search",
  schema: "ai", og: "ai", lang: "ai",
  viewport: "phone", speed: "phone",
  contact: "business", business: "business", name: "business", place: "business",
};
export const areaOf = (f: Pick<Finding, "key">): AreaId => (f.key.startsWith("geo:") ? "markets" : AREA_OF[f.key] ?? "other");

export type Area = { id: AreaId; label: string; passed: number; total: number; checks: Finding[] };
/** Each area with what passes of what was checked; a note (a market that could not be placed) is no check, so it counts nowhere. */
export function areasOf(findings: Finding[]): Area[] {
  const scored = findings.filter((f) => !f.note);
  return AREAS.map((a) => {
    const checks = scored.filter((f) => areaOf(f) === a.id);
    return { ...a, passed: checks.filter((f) => f.ok).length, total: checks.length, checks };
  }).filter((a) => a.total > 0);
}

/** The findings as the report lists them: what needs a fix first, then what passes, and the notes apart. */
export function sortFindings(findings: Finding[]): { fix: Finding[]; pass: Finding[]; notes: Finding[] } {
  return { fix: findings.filter((f) => !f.note && !f.ok), pass: findings.filter((f) => !f.note && f.ok), notes: findings.filter((f) => f.note) };
}

/* ── Market presence: for each market the member named, whether the site is there in the market's language (geo.ts), scored as half
      the site's own checks and half that language check. Said, not scored, when the scan could not judge it. ── */
export type PresenceState = "there" | "missing" | "unjudged" | "unplaced" | "unchecked";
export type Presence = { typed: string; name: string; lang: string | null; langName: string | null; state: PresenceState; score: number | null; says: string | null; key: string | null; fixes: number[] };

export function presenceOf(scan: Pick<ScanLike, "markets" | "findings" | "proposed">): Presence[] {
  const all = scan.findings?.findings ?? [];
  const site = siteChecks(all);
  const share = site.total ? site.passed / site.total : null;
  const seen = new Set<string>();
  const out: Presence[] = [];
  for (const raw of scan.markets) {
    const typed = raw.trim();
    if (!typed) continue;
    const m = marketOf(typed);
    const id = m?.name ?? typed.toLowerCase();
    if (seen.has(id)) continue; // "Brazil" and "brasil" are one market, as the scan itself counts them
    seen.add(id);
    if (!m) {
      const note = all.find((f) => f.key === `geo:?:${typed}`) ?? null;
      out.push({ typed, name: typed, lang: null, langName: null, state: scan.findings ? "unplaced" : "unchecked", score: null, says: note?.says ?? null, key: note?.key ?? null, fixes: [] });
      continue;
    }
    const key = `geo:${m.name}`;
    const f = all.find((x) => x.key === key) ?? null;
    const state: PresenceState = !f ? "unchecked" : f.note ? "unjudged" : f.ok ? "there" : "missing";
    const score = state === "there" || state === "missing" ? presenceScore(state === "there", share) : null;
    out.push({ typed, name: m.name, lang: m.lang, langName: langName(m.lang), state, score, says: f?.says ?? null, key: f ? key : null, fixes: scan.proposed.filter((p) => (p.from ?? []).includes(key)).map((p) => p.seq) });
  }
  return out;
}

/** The site's own checks (not the markets', not the notes): what a market's presence takes its first half from. */
export function siteChecks(findings: Finding[]): { passed: number; total: number } {
  const site = findings.filter((f) => !f.note && !f.key.startsWith("geo:"));
  return { passed: site.filter((f) => f.ok).length, total: site.length };
}

/** Half the site's checks, half whether it speaks the market's language; with no site checks the language decides it alone. */
export function presenceScore(served: boolean, siteShare: number | null): number {
  if (siteShare === null) return served ? 100 : 0;
  return Math.round(50 * siteShare + (served ? 50 : 0));
}

export const PRESENCE_WORD: Record<PresenceState, string> = { there: "There", missing: "Missing", unjudged: "Cannot tell", unplaced: "Not placed", unchecked: "Not checked" };

/* ── The card: what a compact card shows of one scan. ── */
export type Card = {
  id: string; site: string; host: string; state: ScanState; score: number | null; markets: string[];
  fixes: number; failing: number; checks: number; tookMs: number | null; error: string | null;
  /** the step the scan is on, 0 queued to 4 (migration 0089) */ step: number;
};
export function cardOf(s: ScanLike): Card {
  const fs = (s.findings?.findings ?? []).filter((f) => !f.note);
  const state = (["queued", "running", "done", "failed"].includes(s.state) ? s.state : "queued") as ScanState;
  const took = s.done_at ? new Date(s.done_at).getTime() - new Date(s.created_at).getTime() : null;
  return {
    id: s.id, site: s.site ?? "", host: hostOf(s.site), state, score: s.findings?.score ?? null, markets: s.markets,
    fixes: s.proposed.length, failing: fs.filter((f) => !f.ok).length, checks: fs.length,
    tookMs: took === null || Number.isNaN(took) ? null : Math.max(0, took), error: s.error, step: Number(s.step ?? 0),
  };
}

/** A card as the client draws it: the dates already written in the member's own format on the server. */
export type CardView = Card & { when: string; took: string | null; createdIso: string };

/** A finished scan's full report, everything counted from its row. */
/** The scan's AI-readiness part (GEO spec §19.2-19.5; seo/jobs aiReadiness); absent on a scan made before it. */
export type AiReadiness = { crawlers: { agent: string; provider: string; role: string; status: "pass" | "fail" | "not_tested" }[]; robots: "read" | "none" | "not_tested"; llmsTxt: boolean | null; sitemap: boolean | null; jsonLd: { types: string[]; broken: number } };
export type ReportData = {
  id: string; site: string; host: string; markets: string[]; score: number | null; when: string; took: string | null; failing: number; checks: number;
  findings: Finding[]; areas: Area[]; presence: Presence[]; proposed: Proposed[]; own: { passed: number; total: number }; ai: AiReadiness | null;
};
export function reportOf(s: ScanLike, when: string): ReportData {
  const c = cardOf(s);
  const findings = s.findings?.findings ?? [];
  return { id: s.id, site: c.site, host: c.host, markets: s.markets, score: c.score, when, took: tookWords(c.tookMs), failing: c.failing, checks: c.checks,
    findings, areas: areasOf(findings), presence: presenceOf(s), proposed: s.proposed, own: siteChecks(findings), ai: s.findings?.ai ?? null };
}

/** How long a scan took, in a few words ("under a minute", "3 min", "1 h 5 min"). */
export function tookWords(ms: number | null): string | null {
  if (ms === null) return null;
  if (ms < 60_000) return "under a minute";
  const min = Math.round(ms / 60_000);
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60), rest = min % 60;
  return rest ? `${h} h ${rest} min` : `${h} h`;
}

/* ── A scan in flight: the steps a scan goes through, and how far along it reads. The queue does not report progress, so the steps
      follow the clock while the scan runs and never claim the last one: only the finished row does. ── */
export const LOAD_STEPS = ["Reading your pages", "Checking what engines see", "Checking what AI assistants can read", "Scoring each market"] as const;
export const STEP_MS = 6000;
/** A scan waiting longer than this is said to be slow, and the page says it keeps its place. */
export const SLOW_MS = 2 * 60_000;

export type Progress = { step: number; pct: number; waiting: boolean; slow: boolean; done: boolean };
/** `at`: the step the row says the scan is on (1 to 4, migration 0089); the bar moves with the work, not with a timer alone (client call
 *  2026-11-24: 4% then done). Without it (a scan from before) the step follows the clock as it did. */
export function progressOf(state: string, elapsedMs: number, at?: number): Progress {
  const t = Math.max(0, elapsedMs);
  if (state === "done") return { step: LOAD_STEPS.length, pct: 100, waiting: false, slow: false, done: true };
  if (state !== "running") return { step: 0, pct: 4, waiting: true, slow: t > SLOW_MS, done: false }; // queued: nothing has started
  if (at && at >= 1) {
    const step = Math.min(LOAD_STEPS.length, at) - 1;
    // each step owns a quarter of the bar from 8% to 92%, eased within it while the step lasts; never 100 before the row says done
    const lo = 8 + (84 * step) / LOAD_STEPS.length, span = 84 / LOAD_STEPS.length;
    return { step, pct: Math.round(lo + span * 0.9 * (1 - Math.exp(-t / 15_000))), waiting: false, slow: t > SLOW_MS, done: false };
  }
  const pct = Math.round(10 + 82 * (1 - Math.exp(-t / 20_000))); // eases toward 92, never 100 before the row says done
  // the step is read off the bar (user 2026-11-24: the steps sat still while the figure climbed): a quarter of the way per step
  const step = Math.min(LOAD_STEPS.length - 1, Math.floor(((pct - 10) / 82) * LOAD_STEPS.length));
  return { step, pct, waiting: false, slow: t > SLOW_MS, done: false };
}

/** Elapsed time as a clock ("0:42", "12:05"). */
export function clock(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/* ── The guided check. ── */
/** At most this many markets a check (ScanInput). */
export const MAX_MARKETS = 5;
/** The site checks every scan runs before its markets (analyse.ts checklist); a test holds the two together. */
export const SITE_CHECKS = 14;
/** The checks added when the site is the website on the company's own profile (analyse.ts ownerChecks): its name, and its town when set. */
export const OWN_SITE_CHECKS = 2;

/** The address as typed, made into the URL the scan reads: a bare host gets https; anything but http(s) is refused in words. */
export function siteFrom(typed: string): { ok: true; url: string } | { ok: false; why: string } {
  const t = typed.trim();
  if (!t) return { ok: false, why: "Type your site's address." };
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(t) ? t : `https://${t}`;
  let u: URL;
  try { u = new URL(withScheme); } catch { return { ok: false, why: "That is not a web address. Try yourcompany.com." }; }
  if (!/^https?:$/.test(u.protocol)) return { ok: false, why: "Only http and https addresses can be checked." };
  if (!u.hostname.includes(".") && u.hostname !== "localhost") return { ok: false, why: "That address has no domain. Try yourcompany.com." };
  if (withScheme.length > 300) return { ok: false, why: "That address is too long." };
  return { ok: true, url: withScheme };
}

/** A market as the member typed it, placed when Pantara can; an unplaced one is kept, said and not scored (geo.ts). */
export function placeMarket(typed: string): { name: string; lang: string | null; langName: string | null } {
  const m = marketOf(typed);
  return m ? { name: m.name, lang: m.lang, langName: langName(m.lang) } : { name: typed.trim(), lang: null, langName: null };
}

/** Adds a market to the list once, however it is spelt, and never past the cap. */
export function addMarket(list: string[], typed: string): { list: string[]; why: string | null } {
  const t = typed.trim();
  if (t.length < 2) return { list, why: "Type a country or a language." };
  if (t.length > 40) return { list, why: "That is too long for a market." };
  const id = (x: string) => marketOf(x)?.name ?? x.trim().toLowerCase();
  if (list.some((x) => id(x) === id(t))) return { list, why: `${placeMarket(t).name} is already in.` };
  if (list.length >= MAX_MARKETS) return { list, why: `Up to ${MAX_MARKETS} markets a check.` };
  return { list: [...list, marketOf(t)?.name ?? t], why: null };
}

/** The markets offered as chips: the ones members name most, each a market geo.ts places. */
export const COMMON_MARKETS = ["UK", "US", "Germany", "France", "Spain", "Brazil", "India", "UAE", "Japan", "Australia"] as const;

/** What matters to the member. Not stored by the scan yet (no field for it): the screen keeps them and marks them Sample. */
export const GOALS: { id: string; label: string; reads: AreaId[] }[] = [
  { id: "google", label: "Found on Google", reads: ["search"] },
  { id: "ai", label: "Named by AI assistants", reads: ["ai"] },
  { id: "local", label: "Local customers", reads: ["business", "phone"] },
  { id: "abroad", label: "Selling abroad", reads: ["markets"] },
];

/* ── Posting the fixes. ── */
const GBP = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", maximumFractionDigits: 2 });
/** What the picked bricks come to, said before they are posted: how many, the total, and whether they become one project
 *  (seo.postProposed makes a project of more than one). */
export function picksLine(n: number, price: string, host: string): string {
  if (n === 0) return "Tick at least one brick.";
  const each = /^\d{1,8}(\.\d{1,2})?$/.test(price.trim()) ? Number(price.trim()) : null;
  const total = each && each > 0 ? ` · ${GBP.format(each * n)} in all` : "";
  return `${n} brick${n === 1 ? "" : "s"}${total} · ${n === 1 ? "posted on its own" : `one project, Visibility of ${host}`}`;
}

/** The proposed bricks grouped by what they serve, in the order the scan proposed them: the site's own fixes, then each market's
 *  distribution template (its bricks point back at that market's finding, geo:<market>). */
export function groupBricks(proposed: Proposed[]): { label: string; bricks: Proposed[] }[] {
  const groups = new Map<string, Proposed[]>();
  for (const p of proposed) {
    const market = (p.from ?? []).find((k) => k.startsWith("geo:") && !k.startsWith("geo:?:"))?.slice(4);
    const label = market ?? "The site";
    groups.set(label, [...(groups.get(label) ?? []), p]);
  }
  return [...groups.entries()].map(([label, bricks]) => ({ label, bricks }));
}

/** Pure: a scan that stopped because the site could not be read (it blocked the check, answered an error page, did not answer, or is not
 *  there) is "couldn't read", not a failure (Checklist Part 5 item 55.5): nothing about the site is claimed from it. Only Pantara's own
 *  fault, quoted with its code, is a failure. */
export const couldntRead = (error: string | null | undefined): boolean => !!error && !error.startsWith("Something went wrong while scanning.") /* analyse.ts SCAN_UNKNOWN */ && !/\bFault [A-Z0-9-]+\./.test(error);
