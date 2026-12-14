// Reads for GEO's first-party outcome data (GEO spec §9.6, §26). The company's own, so every read is keyed by the viewer's company; the
// two datasets are read and returned apart, labelled as Google's own and as the company's analytics, never blended with AI answers.
import { sql } from "kysely";
import { db } from "@/core/db/client";
import { shown } from "@/core/features";
import { googleDataAccess } from "@/core/google-data-access";
import { googleDataPort, GoogleAuthLost, GoogleDataRefused, type GscSite, type Ga4Property } from "@/core/ports/google-data";
import { PERIOD_DAYS, THIN_DAYS, changeSays, minorDigits } from "./first-party";

export type FirstPartyLink = {
  email: string; state: "live" | "reconnect"; site: string | null; property: string | null; propertyName: string | null;
  syncedAt: Date | null; syncSays: string | null; by: string | null;
};

/** Whether the page shows the first-party tab: the feature is on, or the company connected before it was hidden (so it can disconnect). */
export async function firstPartyShown(companyId: string): Promise<boolean> {
  if (shown("first_party") && googleDataPort()) return true;
  return !!(await db().selectFrom("seo_google_links").select("id").where("company_id", "=", companyId).executeTakeFirst());
}

export async function firstPartyLinkOf(companyId: string): Promise<FirstPartyLink | null> {
  const l = await db().selectFrom("seo_google_links as l").leftJoin("persons as p", "p.id", "l.person_id")
    .select(["l.email", "l.state", "l.gsc_site", "l.ga4_property", "l.ga4_name", "l.synced_at", "l.sync_says", "p.name as by"])
    .where("l.company_id", "=", companyId).executeTakeFirst();
  return l ? { email: l.email, state: l.state === "reconnect" ? "reconnect" : "live", site: l.gsc_site, property: l.ga4_property, propertyName: l.ga4_name, syncedAt: l.synced_at, syncSays: l.sync_says, by: l.by } : null;
}

export type Choices = { ok: true; sites: GscSite[]; properties: Ga4Property[] } | { ok: false; says: string };
/** What the connected Google account can read, asked of Google as the page draws; nothing is stored. */
export async function firstPartyChoices(companyId: string): Promise<Choices> {
  const port = googleDataPort();
  const access = await googleDataAccess(companyId);
  if (!port || !access.ok) return { ok: false, says: access.ok ? "Not set up on Pantara yet." : access.why === "reconnect" ? "Google stopped Pantara's access. Connect again to choose." : "Connect Google first." };
  const settle = async <T,>(p: Promise<T[]>): Promise<T[] | string> => p.catch((e) => {
    if (e instanceof GoogleAuthLost) return "Google stopped Pantara's access. Connect again to choose.";
    if (e instanceof GoogleDataRefused) return e.status === 403 ? "Google refused (403): the API is not switched on for Pantara's Google project yet, or the box was unticked when connecting." : `Google refused (${e.status}).`;
    return "Google did not answer in time. Open the page again.";
  });
  const [sites, properties] = await Promise.all([settle(port.sites(access.token)), settle(port.properties(access.token))]);
  if (typeof sites === "string" && typeof properties === "string") return { ok: false, says: sites };
  return { ok: true, sites: typeof sites === "string" ? [] : sites, properties: typeof properties === "string" ? [] : properties };
}

export type Count = { now: number; before: number; change: string | null };
export type Ranked = { key: string; now: number; share: number };
export type GoogleFirstParty = {
  days: number; thin: boolean; from: string; to: string;
  impressions: Count; clicks: Count; ctr: number | null;
  /** AI features' impressions of all Search impressions on the same days: the denominator Google gives */
  share: number | null; allImpressions: number;
  pages: Ranked[]; countries: Ranked[]; devices: Ranked[];
};
export type ReferralFirstParty = {
  days: number; thin: boolean; from: string; to: string;
  sessions: Count; keyEvents: Count;
  revenue: { currency: string; minor: number; digits: number }[];
  assistants: (Ranked & { before: number; keyEvents: number })[];
  pages: Ranked[];
};

/** a YYYY-MM-DD compared as the date column it is */
const asDay = (d: string) => sql<Date>`${d}::date`;
const ymd = (d: Date) => d.toISOString().slice(0, 10);
const back = (day: string, n: number) => ymd(new Date(Date.parse(`${day}T00:00:00Z`) - n * 86_400_000));
const count = (now: number, before: number): Count => ({ now, before, change: changeSays(now, before) });
const ranked = (rows: { key: string; n: number | string | bigint }[], total: number): Ranked[] =>
  rows.map((r) => ({ key: r.key, now: Number(r.n), share: total ? Number(r.n) / total : 0 }));

/** The last PERIOD_DAYS that have data (Google's figures arrive two or three days late), against the PERIOD_DAYS before them. */
async function periodOf(companyId: string, dataset: "google_ai" | "ai_referral") {
  const last = await db().selectFrom("seo_first_party").select(sql<string>`max(day)::text`.as("d")).where("company_id", "=", companyId).where("dataset", "=", dataset).executeTakeFirst();
  if (!last?.d) return null;
  const to = last.d; const from = back(to, PERIOD_DAYS - 1);
  return { to, from, beforeTo: back(from, 1), beforeFrom: back(from, PERIOD_DAYS) };
}

export async function googleFirstPartyOf(companyId: string): Promise<GoogleFirstParty | null> {
  const p = await periodOf(companyId, "google_ai");
  if (!p) return null;
  const base = () => db().selectFrom("seo_first_party").where("company_id", "=", companyId).where("dataset", "=", "google_ai");
  const sum = (from: string, to: string) => base().where("day", ">=", asDay(from)).where("day", "<=", asDay(to))
    .select([sql<string>`coalesce(sum(impressions), 0)`.as("i"), sql<string>`coalesce(sum(clicks), 0)`.as("c"), sql<string>`count(distinct day)`.as("days")]).executeTakeFirstOrThrow();
  const by = (col: "page" | "country" | "device", limit: number) => base().where("day", ">=", asDay(p.from)).where("day", "<=", asDay(p.to)).where(col, "!=", "")
    .select([sql<string>`${sql.ref(col)}`.as("key"), sql<string>`sum(impressions)`.as("n")]).groupBy(col).orderBy(sql`sum(impressions)`, "desc").orderBy(col).limit(limit).execute();
  const [now, before, all, pages, countries, devices] = await Promise.all([
    sum(p.from, p.to), sum(p.beforeFrom, p.beforeTo),
    db().selectFrom("seo_first_party").where("company_id", "=", companyId).where("dataset", "=", "google_all").where("day", ">=", asDay(p.from)).where("day", "<=", asDay(p.to))
      .where("day", "in", base().where("day", ">=", asDay(p.from)).where("day", "<=", asDay(p.to)).select("day")).select(sql<string>`coalesce(sum(impressions), 0)`.as("i")).executeTakeFirstOrThrow(),
    by("page", 10), by("country", 6), by("device", 3),
  ]);
  const i = Number(now.i), c = Number(now.c), a = Number(all.i), days = Number(now.days);
  return {
    days, thin: days < THIN_DAYS, from: p.from, to: p.to,
    impressions: count(i, Number(before.i)), clicks: count(c, Number(before.c)), ctr: i ? c / i : null,
    share: a ? i / a : null, allImpressions: a,
    pages: ranked(pages, i), countries: ranked(countries, i), devices: ranked(devices, i),
  };
}

export async function referralFirstPartyOf(companyId: string): Promise<ReferralFirstParty | null> {
  const p = await periodOf(companyId, "ai_referral");
  if (!p) return null;
  const base = (from: string, to: string) => db().selectFrom("seo_first_party").where("company_id", "=", companyId).where("dataset", "=", "ai_referral").where("day", ">=", asDay(from)).where("day", "<=", asDay(to));
  const sum = (from: string, to: string) => base(from, to).select([sql<string>`coalesce(sum(sessions), 0)`.as("s"), sql<string>`coalesce(sum(key_events), 0)`.as("k"), sql<string>`count(distinct day)`.as("days")]).executeTakeFirstOrThrow();
  const [now, before, rev, who, whoBefore, pages] = await Promise.all([
    sum(p.from, p.to), sum(p.beforeFrom, p.beforeTo),
    base(p.from, p.to).where("currency", "is not", null).select(["currency", sql<string>`sum(revenue_minor)`.as("m")]).groupBy("currency").having(sql`sum(revenue_minor)`, ">", 0).execute(),
    base(p.from, p.to).select(["assistant as key", sql<string>`sum(sessions)`.as("n"), sql<string>`sum(key_events)`.as("k")]).groupBy("assistant").orderBy(sql`sum(sessions)`, "desc").orderBy("assistant").execute(),
    base(p.beforeFrom, p.beforeTo).select(["assistant", sql<string>`sum(sessions)`.as("n")]).groupBy("assistant").execute(),
    base(p.from, p.to).where("page", "!=", "").select(["page as key", sql<string>`sum(sessions)`.as("n")]).groupBy("page").orderBy(sql`sum(sessions)`, "desc").orderBy("page").limit(10).execute(),
  ]);
  const s = Number(now.s), days = Number(now.days);
  const prior = new Map(whoBefore.map((w) => [w.assistant, Number(w.n)]));
  return {
    days, thin: days < THIN_DAYS, from: p.from, to: p.to,
    sessions: count(s, Number(before.s)), keyEvents: count(Number(now.k), Number(before.k)),
    revenue: rev.map((r) => ({ currency: r.currency!, minor: Number(r.m), digits: minorDigits(r.currency!) })),
    assistants: who.map((w) => ({ key: w.key, now: Number(w.n), share: s ? Number(w.n) / s : 0, before: prior.get(w.key) ?? 0, keyEvents: Number(w.k) })),
    pages: ranked(pages, s),
  };
}
