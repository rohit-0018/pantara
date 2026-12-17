// Pantara AI watches and thinks (Checklist Part 5 items 54-56). Once a day it looks at what each business has connected and at Pantara's
// own checks, then compares the numbers with the goals, says what it spotted and how sure it is, and checks facts before assuming them: a
// site that blocked the check is "couldn't read", never a failure, and a result past its age is said to be old. It never acts on what it
// watched: a note is told, and anything it would do goes through the guard (core/agent/guard.ts), which refuses whatever it is not sure of.
// Pure; agent/jobs.ts reads the signals and keeps each day's notes as an `ai.watched` event.
import type { Sure } from "@/core/agent/guard";
import { stale } from "@/core/fresh";

export type Source = "website" | "ai_answers" | "google" | "socials" | "bookkeeping" | "sales";
export type ReadState = "read" | "couldnt_read" | "not_connected" | "old" | "no_numbers";
export type Reading = { source: Source; label: string; state: ReadState; says: string; at: string | null; href: string | null };
export type Thought = { key: string; kind: "goal" | "problem" | "opening"; says: string; sure: Sure; evidence: string; href: string | null };
export type Watched = { day: string; readings: Reading[]; thoughts: Thought[] };

export const SOURCE_LABEL: Record<Source, string> = { website: "Website", ai_answers: "AI answers", google: "Google profile", socials: "Socials", bookkeeping: "Bank and bookkeeping", sales: "Sales" };
export const STATE_LABEL: Record<ReadState, string> = { read: "Read", couldnt_read: "Couldn't read", not_connected: "Not connected", old: "Old", no_numbers: "Connected, no numbers yet" };
export const SURE_WORDS: Record<Sure, string> = { high: "Sure", medium: "Fairly sure", low: "Not sure" };

export type Signals = {
  now: Date;
  site: { host: string; state: "done" | "failed"; at: Date; checks: number; failed: number; score: number | null; error: string | null; couldntRead: boolean } | null;
  answers: { at: Date; share: number | null; asked: number } | null;
  google: { at: Date | null; state: string; rating: number | null; reviews: number | null } | null;
  socials: { x: boolean; whatsapp: boolean };
  goals: { planId: string; plan: string; measure: string | null; result: { count: number; unit: string } | null }[];
  cash: { weeks: number | null; source: "estimate" | "accounts" | "records" } | null;
};

const day = (d: Date) => d.toISOString().slice(0, 10);
const when = (d: Date | null) => (d ? d.toISOString() : null);

/** A goal's number and what it counts, from the owner's words: "40 bookings a month" → 40 bookings. */
export function targetOf(measure: string | null): { count: number; unit: string } | null {
  const m = measure ? /(\d[\d,]*(?:\.\d+)?)\s*%?\s*([a-z][a-z'-]*(?:\s+[a-z][a-z'-]*)?)?/i.exec(measure) : null;
  if (!m) return null;
  const count = Number(m[1]!.replace(/,/g, ""));
  return Number.isFinite(count) ? { count, unit: (m[2] ?? "").trim().toLowerCase() } : null;
}
const stem = (w: string) => w.toLowerCase().split(/\s+/)[0]!.replace(/(es|s)$/, "");

/** What it read, source by source: read, couldn't read, not connected, or old. */
export function readingsOf(s: Signals): Reading[] {
  const out: Reading[] = [];
  const site = s.site;
  if (!site) out.push({ source: "website", label: SOURCE_LABEL.website, state: "not_connected", says: "No website check yet. Run the business check, or switch on the weekly website check.", at: null, href: "/seo/site" });
  else if (site.state === "failed") out.push({ source: "website", label: SOURCE_LABEL.website, state: "couldnt_read", says: site.couldntRead ? `Couldn't read ${site.host}: ${site.error ?? "the site did not let the check in."} Nothing is said about the site from it.` : `The last check of ${site.host} did not finish on Pantara's side, so nothing is said about the site.`, at: when(site.at), href: `/seo/site?site=${encodeURIComponent(`https://${site.host}`)}` });
  else out.push({ source: "website", label: SOURCE_LABEL.website, state: stale("website", site.at, s.now) ? "old" : "read", says: `${site.checks - site.failed} of ${site.checks} checks pass on ${site.host}${site.score !== null ? ` (${site.score}/100)` : ""}.`, at: when(site.at), href: `/seo/site?site=${encodeURIComponent(`https://${site.host}`)}` });
  const a = s.answers;
  if (!a) out.push({ source: "ai_answers", label: SOURCE_LABEL.ai_answers, state: "not_connected", says: "No AI answers asked yet. Switch on the weekly AI answers to see how often assistants name you.", at: null, href: "/seo/ai" });
  else if (a.share === null) out.push({ source: "ai_answers", label: SOURCE_LABEL.ai_answers, state: "couldnt_read", says: "The last AI answers came back empty, so nothing is said about them.", at: when(a.at), href: "/seo/ai" });
  else out.push({ source: "ai_answers", label: SOURCE_LABEL.ai_answers, state: stale("aiAnswers", a.at, s.now) ? "old" : "read", says: `AI assistants named you in ${Math.round(a.share * 100)}% of ${a.asked || "the"} answers.`, at: when(a.at), href: "/seo/ai" });
  const g = s.google;
  if (!g) out.push({ source: "google", label: SOURCE_LABEL.google, state: "not_connected", says: "Pantara has not read your Google profile yet. The business check reads it.", at: null, href: "/seo/site" });
  else if (g.state === "no-key") out.push({ source: "google", label: SOURCE_LABEL.google, state: "not_connected", says: "Reading Google profiles is not switched on here yet.", at: when(g.at), href: null });
  else if (g.state === "not-found") out.push({ source: "google", label: SOURCE_LABEL.google, state: "read", says: "No Google profile was found for your business.", at: when(g.at), href: null });
  else if (g.state !== "done") out.push({ source: "google", label: SOURCE_LABEL.google, state: "couldnt_read", says: "Couldn't read your Google profile on the last check. Nothing is said about it.", at: when(g.at), href: null });
  else out.push({ source: "google", label: SOURCE_LABEL.google, state: stale("google", g.at, s.now) ? "old" : "read", says: g.rating !== null ? `Rated ${g.rating} from ${g.reviews ?? 0} reviews.` : "Your Google profile is there; it has no rating yet.", at: when(g.at), href: null });
  out.push(s.socials.x || s.socials.whatsapp
    ? { source: "socials", label: SOURCE_LABEL.socials, state: "no_numbers", says: `${[s.socials.x && "X", s.socials.whatsapp && "WhatsApp"].filter(Boolean).join(" and ")} connected. Pantara does not read their numbers yet.`, at: null, href: "/settings#connectors" }
    : { source: "socials", label: SOURCE_LABEL.socials, state: "not_connected", says: "No social account connected.", at: null, href: "/settings#connectors" });
  // bank balances and payments come through Xero or QuickBooks: not built yet, said plainly (Checklist Part 5 item 54)
  out.push({ source: "bookkeeping", label: SOURCE_LABEL.bookkeeping, state: "not_connected", says: "Not connected. Bank balances and payments will come through Xero or QuickBooks once connected; until then the money figures are your own estimates.", at: null, href: null });
  const results = s.goals.filter((x) => x.result);
  out.push(results.length
    ? { source: "sales", label: SOURCE_LABEL.sales, state: "read", says: results.map((x) => `${x.plan}: ${x.result!.count} ${x.result!.unit}`).join(" · ").slice(0, 300), at: null, href: null }
    : { source: "sales", label: SOURCE_LABEL.sales, state: "not_connected", says: "No sales recorded yet. Record what a plan brought in, or connect your sales.", at: null, href: null });
  return out;
}

/** What it makes of them: each goal against its number, the problems and openings it spotted, each with how sure it is and why. */
export function thoughtsOf(s: Signals): Thought[] {
  const out: Thought[] = [];
  for (const g of s.goals) {
    const t = targetOf(g.measure);
    if (!g.measure) continue;
    if (!t) { out.push({ key: `goal:${g.planId}`, kind: "goal", says: `${g.plan}: "${g.measure}" has no number, so Pantara cannot say whether it is on track.`, sure: "low", evidence: "The plan's success measure", href: null }); continue; }
    if (!g.result) { out.push({ key: `goal:${g.planId}`, kind: "goal", says: `${g.plan}: no result recorded yet against ${t.count}${t.unit ? ` ${t.unit}` : ""}. Pantara does not guess it.`, sure: "low", evidence: "No result recorded", href: null }); continue; }
    // the same thing counted? Checked before it is assumed (item 55.3): the units must agree, or it is said only fairly sure
    const same = !t.unit || !g.result.unit || stem(t.unit) === stem(g.result.unit);
    const on = g.result.count >= t.count;
    out.push({ key: `goal:${g.planId}`, kind: "goal", says: `${g.plan}: ${g.result.count} ${g.result.unit} against ${t.count}${t.unit ? ` ${t.unit}` : ""}, ${on ? "on track" : `${Math.round((g.result.count / Math.max(t.count, 1)) * 100)}% of the way`}.${same ? "" : " The goal and the result count different things, so this is a guess."}`,
      sure: same ? "high" : "medium", evidence: `Result recorded against "${g.measure}"`, href: null });
  }
  const site = s.site;
  if (site?.state === "done" && site.failed > 0) {
    const old = stale("website", site.at, s.now);
    out.push({ key: "site:problems", kind: "problem", says: `${site.failed} website ${site.failed === 1 ? "check fails" : "checks fail"} on ${site.host}.`, sure: old ? "medium" : site.failed >= 2 ? "high" : "medium", evidence: `Website check of ${day(site.at)}${old ? ", which is old" : ""}`, href: `/seo/site?site=${encodeURIComponent(`https://${site.host}`)}` });
  }
  if (site?.state === "failed") out.push({ key: "site:unread", kind: "problem", says: `Couldn't read ${site.host}, so Pantara says nothing about it and does nothing from it.`, sure: "low", evidence: `Website check of ${day(site.at)}`, href: null });
  const a = s.answers;
  if (a && a.share !== null && a.share < 0.3) out.push({ key: "ai:low", kind: "opening", says: `AI assistants name you in ${Math.round(a.share * 100)}% of answers: an opening to be named more.`, sure: a.asked >= 10 ? "high" : "medium", evidence: `${a.asked} AI answers, ${day(a.at)}`, href: "/seo/ai" });
  if (s.cash?.weeks !== null && s.cash?.weeks !== undefined && s.cash.weeks < 12) out.push({ key: "cash:short", kind: "problem", says: `About ${Math.max(0, Math.round(s.cash.weeks))} weeks of cash left${s.cash.source === "estimate" ? ", from your own estimates" : ""}.`, sure: s.cash.source === "estimate" ? "low" : "high", evidence: s.cash.source === "estimate" ? "Your estimates (no bank connected)" : "Your accounts", href: null });
  return out;
}

export const watchOf = (s: Signals): Watched => ({ day: day(s.now), readings: readingsOf(s), thoughts: thoughtsOf(s) });
