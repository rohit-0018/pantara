// A project's Insights as sections (Kirill, call 2026-11-26: "Please build the Insights page for a project"), read from what the backend
// already keeps: the interest in the project's posted jobs (projects/workspace-queries projectInsightsOf), and per Studio plan of the
// project the readings beside it (studio/insights readingsFor: who you know, what posting costs, prices against settled work) and the
// board's insights (boardExtras: Pantara AI's time, the Market and the Wire around it). Nothing is made up: a section with no rows says so.
// Pure and server-side; the page draws the strings that come out.
import { fmt } from "@/core/money";
import type { BoardData } from "@/core/agent/turns";
import type { IconName } from "@/ui/icons";
import type { Readings } from "../../insights";
import type { Row } from "../analytics/types";
import { S, short } from "../analytics/format";

type Insight = NonNullable<BoardData["insights"]>[number];
/** projects/workspace-queries Insights, the counts this page reads */
export type Interest = { posted: number; views: number; viewers: number; viewsWeek: number; saved: number; questions: number; offers: number };
export type PlanReading = { planId: string; readings: Readings | null; insights: Insight[] };
export type InsightSection = {
  key: string; title: string; icon: IconName; /** a colour token, for the section's tile */ accent: string;
  figure: string; unit: string; rows: Row[]; empty: string; move?: { label: string; href: string };
};

const C = { interest: "var(--color-open)", people: "var(--color-verified)", money: "var(--color-brand)", price: "var(--color-d-fe)", time: "var(--color-held)", around: "var(--color-d-in)" };
const pctTag = (p: number | null) => (p === null ? undefined : p === 0 ? "In line" : `${p > 0 ? "+" : ""}${p}%`);

function interest(i: Interest, code: string): InsightSection {
  const base = { key: "interest", title: "Interest", icon: "eye" as const, accent: C.interest, move: { label: "Open project", href: `/projects/${code}` } };
  const opens = (i as { mapOpens?: number }).mapOpens ?? 0;
  // the plan read on the project's map counts before anything is posted (0117; client call 2026-11-07, 16:18)
  if (!i.posted) return opens ? { ...base, figure: String(opens), unit: opens === 1 ? "brick opened" : "bricks opened", rows: [{ label: "Bricks opened on the map, by other companies", value: String(opens), color: C.interest }], empty: "" }
    : { ...base, figure: "0", unit: "jobs posted", rows: [], empty: "Nothing posted yet, and nobody has opened its bricks." };
  const rows: Row[] = [
    { label: "Companies that looked", value: String(i.viewers), color: C.interest },
    { label: "Views this week", value: String(i.viewsWeek), color: C.interest },
    { label: "Saved", value: String(i.saved), color: C.people },
    { label: "Questions", value: String(i.questions), color: C.price },
    { label: "Offers", value: String(i.offers), color: C.money },
    ...(opens ? [{ label: "Plan bricks opened on the map", value: String(opens), color: C.interest }] : []),
  ];
  return { ...base, figure: String(i.views), unit: i.views === 1 ? "view" : "views", rows, empty: "" };
}

function people(plans: PlanReading[]): InsightSection {
  const seen = new Set<string>();
  const rows: Row[] = [];
  for (const p of plans) for (const x of p.readings?.network ?? []) {
    const k = `${p.planId}:${x.seq}:${x.companyId}`;
    if (seen.has(k)) continue;
    seen.add(k);
    rows.push({ label: x.name, sub: `${x.title} · ${S(x.n, "settled job")} in ${x.fieldName}`, tag: x.worked ? "Worked with you" : "In your network", value: "Invite", color: C.people, href: x.invite });
  }
  const n = new Set(plans.flatMap((p) => (p.readings?.network ?? []).map((x) => x.companyId))).size;
  return { key: "people", title: "Who you know", icon: "people", accent: C.people, figure: String(n), unit: n === 1 ? "company" : "companies", rows,
    empty: "Nobody you know has done this work yet.", move: { label: "Find companies", href: "/directory" } };
}

function posting(plans: PlanReading[]): InsightSection {
  const by = new Map<string, { jobs: bigint; fee: bigint; pay: bigint; n: number }>();
  for (const p of plans) for (const c of p.readings?.cost ?? []) {
    const at = by.get(c.currency) ?? { jobs: 0n, fee: 0n, pay: 0n, n: 0 };
    by.set(c.currency, { jobs: at.jobs + BigInt(c.jobs), fee: at.fee + BigInt(c.fee), pay: at.pay + BigInt(c.pay), n: at.n + c.n });
  }
  const unpriced = plans.reduce((t, p) => t + (p.readings?.unpriced ?? 0), 0);
  const rows: Row[] = [...by].map(([currency, v]) => ({ label: S(v.n, "job"), sub: `${fmt(v.jobs, currency)} for the work · ${fmt(v.fee, currency)} fee`, value: fmt(v.pay, currency), color: C.money }));
  if (unpriced) rows.push({ label: `${S(unpriced, "job")} not priced yet`, value: "No price", color: "var(--color-ink-4)" });
  const [first] = [...by];
  // the work's price is the figure, as the project's card says it; the fee beside it, never folded in (user 2026-11-29: £3k on the card, £3.4k here)
  return { key: "posting", title: "Posting now", icon: "money", accent: C.money, figure: first ? short(first[1].jobs, first[0]) : "0", unit: first ? `for the work + ${short(first[1].fee, first[0])} fee` : "to post", rows,
    empty: "Nothing left to post." };
}

function prices(plans: PlanReading[]): InsightSection {
  const all = plans.flatMap((p) => (p.readings?.prices ?? []).map((r) => ({ ...r, planId: p.planId })));
  const known = all.filter((r) => r.suggested !== null);
  const rows: Row[] = known.map((r) => ({ label: r.title, sub: `Typical ${fmt(BigInt(r.suggested!), r.currency)} · ${S(r.n, "settled job")}`, value: r.plan ? fmt(BigInt(r.plan), r.currency) : "No price",
    tag: pctTag(r.pct), color: C.price, href: `/prices?field=${r.fieldId}` }));
  return { key: "prices", title: "Prices", icon: "chart", accent: C.price, figure: String(known.length), unit: `of ${all.length} compared`, rows,
    empty: "Too few settled jobs to compare yet." };
}

function time(plans: PlanReading[]): InsightSection {
  const rows: Row[] = plans.flatMap((p) => p.insights.filter((x) => x.kind === "time").map((x) => ({ label: x.label, sub: x.detail, color: C.time })));
  return { key: "time", title: "Pantara AI time", icon: "bolt", accent: C.time, figure: String(rows.length), unit: rows.length === 1 ? "job it could make faster" : "jobs it could make faster", rows, // eligible, not made (design/38 #9)
    empty: "Nothing here Pantara AI can make faster." };
}

function around(plans: PlanReading[]): InsightSection {
  const seen = new Set<string>();
  const rows: Row[] = plans.flatMap((p) => p.insights).filter((x) => x.kind === "market" || x.kind === "wire").filter((x) => { const k = x.href ?? x.label; if (seen.has(k)) return false; seen.add(k); return true; })
    .map((x) => ({ label: x.label, sub: x.detail, tag: x.kind === "wire" ? "Wire" : "Market", color: C.around, ...(x.href ? { href: x.href } : {}) }));
  return { key: "around", title: "Around the project", icon: "market", accent: C.around, figure: String(rows.length), unit: "jobs and posts", rows, /* jobs open on the Market and Wire posts in its fields (design/38 #27) */ empty: "Nothing open around it yet." };
}

/** The six sections in the order they are read: who looked, who can do it, what it costs, what it is worth, the time saved, what is near. */
export function insightSections(o: { code: string; interest: Interest; plans: PlanReading[] }): InsightSection[] {
  return [interest(o.interest, o.code), people(o.plans), posting(o.plans), prices(o.plans), time(o.plans), around(o.plans)];
}

/** The sections' names, for the page without House: what Insights reads, with no figure beside any of them. */
export const INSIGHT_TITLES = ["Interest", "Who you know", "Posting now", "Prices", "Pantara AI time", "Around the project"];

export type Headline = { text: string; href?: string; tone: "good" | "money" | "time" | "people" | "watch" };

/** What matters now, in a line each, from the same rows as the sections (Kirill, call 2026-11-07, 16:18: "approximate headline … the price of
 *  bricks, someone launched something or someone's looking for something … someone that you know"): at most four, the useful first. */
export function headlines(o: { code: string; interest: Interest; plans: PlanReading[] }): Headline[] {
  const out: Headline[] = [];
  const time = o.plans.flatMap((p) => p.insights.filter((x) => x.kind === "time"));
  if (time.length) out.push({ tone: "time", text: `Pantara AI could make ${S(time.length, "of these jobs", "of these jobs")} in minutes instead of waiting on the Market.`, href: `/projects/${o.code}` });
  const by = new Map<string, { jobs: bigint; fee: bigint; n: number }>();
  for (const p of o.plans) for (const c of p.readings?.cost ?? []) { const at = by.get(c.currency) ?? { jobs: 0n, fee: 0n, n: 0 }; by.set(c.currency, { jobs: at.jobs + BigInt(c.jobs), fee: at.fee + BigInt(c.fee), n: at.n + c.n }); }
  const [cur] = [...by];
  if (cur) out.push({ tone: "money", text: `Posting the ${S(cur[1].n, "job")} left costs ${fmt(cur[1].jobs, cur[0])} for the work, plus a ${fmt(cur[1].fee, cur[0])} fee.`, href: `/projects/${o.code}` });
  const people = new Set(o.plans.flatMap((p) => (p.readings?.network ?? []).map((x) => x.companyId))).size;
  if (people) out.push({ tone: "people", text: `${S(people, "company", "companies")} you know ${people === 1 ? "has" : "have"} done this kind of work before.`, href: "/directory" });
  const priced = o.plans.flatMap((p) => p.readings?.prices ?? []).filter((r) => r.pct !== null && r.pct !== 0);
  const over = priced.filter((r) => (r.pct ?? 0) > 0).length, under = priced.length - over;
  if (priced.length) out.push({ tone: "watch", text: over ? `${S(over, "job")} priced above what similar work settled for${under ? `, ${under} below` : ""}.` : `${S(under, "job")} priced below what similar work settled for.` });
  if (o.interest.viewsWeek || o.interest.offers) out.push({ tone: "good", text: o.interest.offers ? `${S(o.interest.offers, "offer")} on your posted jobs${o.interest.viewsWeek ? `, and ${S(o.interest.viewsWeek, "view")} this week` : ""}.` : `${S(o.interest.viewsWeek, "view")} on your posted jobs this week.`, href: `/projects/${o.code}` });
  const around = o.plans.flatMap((p) => p.insights).filter((x) => x.kind === "market");
  if (around.length) out.push({ tone: "watch", text: `${S(around.length, "job")} like these ${around.length === 1 ? "is" : "are"} open on the Market right now.` });
  return out.slice(0, 4);
}
