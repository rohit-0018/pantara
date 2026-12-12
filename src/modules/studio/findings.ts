// A project's money checks and its findings in one place (client call 2026-12-07: "financial checks, and every finding in one place";
// design/38 §Findings). Pure: every line is counted from stored rows the page has read, an amount is never added across currencies, and a
// check with nothing to check is left out rather than passed.
import { fmt } from "@/core/money";
import { timelineOf, priceVsTypical, ENDED_JOB, type AJob, type Typical } from "./analytics";

/** fix: yours to act on now. watch: worth a look. ok: checked, nothing to do (shown among the money checks only). */
export type Tone = "fix" | "watch" | "ok";
export type Finding = { key: string; area: "Money" | "Dates" | "Pieces" | "Brief" | "Business" | "Website"; tone: Tone; label: string; sub?: string; value?: string; href?: string };
export type FJob = AJob & { holderId: string | null; holderName: string | null; hold: { state: string; minor: bigint; currency: string } | null };
export type Budget = { minor: string; currency: string; over: boolean; totalMinor: string; unpriced: number; apart?: string } | null;

const n = (k: number, one: string, many = `${one}s`) => `${k} ${k === 1 ? one : many}`;
/** Amounts by currency, in words: "£400 + 1,500 USDC". */
export function sums(rows: { minor: bigint; currency: string }[]): string {
  const by = new Map<string, bigint>();
  for (const r of rows) by.set(r.currency, (by.get(r.currency) ?? 0n) + r.minor);
  return [...by].map(([c, m]) => fmt(m, c)).join(" + ");
}
const held = (js: FJob[]) => sums(js.map((j) => j.hold!));
const only = (js: FJob[], many: string) => (js.length === 1 ? `/jobs/${js[0]!.code}` : many);
/** one supplier holding this share of the money, over at least this many taken jobs, is said */
export const SHARE = 60, SHARE_JOBS = 3;

/** What is checked about the project's money, the ones to act on first. */
export function moneyChecks(o: { code: string; jobs: FJob[]; budgets: Budget[]; /** jobs of the plan still to post without a price */ unpriced: number; toPost: number; typicalOf: (fieldId: string, currency: string) => Typical | undefined }): Finding[] {
  const out: Finding[] = [];
  const project = `/projects/${o.code}`;
  const add = (key: string, tone: Tone, label: string, f: Partial<Finding> = {}) => out.push({ key, area: "Money", tone, label, ...f });
  const live = o.jobs.filter((j) => !ENDED_JOB.has(j.state));

  // a dispute is said as one whether or not money was paid in: one with nothing held is not a payment to make (QA 2026-12-12 #42)
  const disputed = (j: FJob) => j.state === "disputed" || j.hold?.state === "frozen";
  const unpaid = live.filter((j) => j.hold?.state === "pending" && !disputed(j));
  if (unpaid.length) add("unfunded", "fix", `${n(unpaid.length, "job")} not paid in yet`, { value: held(unpaid), href: "/money#fund" });
  const tick = live.filter((j) => j.state === "delivered");
  if (tick.length) { const paid = tick.filter((j) => j.hold?.state === "held"); add("tick", "fix", `${n(tick.length, "job")} delivered, waiting on your tick`, { ...(paid.length && { value: held(paid) }), href: only(tick, project) }); }
  const frozen = live.filter(disputed), money = frozen.filter((j) => j.hold?.state === "frozen");
  if (frozen.length) add("frozen", "watch", `${n(frozen.length, "job")} in dispute`, { ...(money.length && { value: held(money) }), href: only(frozen, project) });
  const safe = live.filter((j) => j.hold?.state === "held");
  if (safe.length) add("held", "ok", `${n(safe.length, "job")} paid in and held`, { value: held(safe) });

  o.budgets.forEach((b, i) => {
    if (!b) return;
    const total = fmt(BigInt(b.totalMinor), b.currency), cap = fmt(BigInt(b.minor), b.currency);
    if (b.apart) return add(`budget-${i}`, "watch", "Budget in another currency", { sub: `Your budget is ${cap}; the work is priced in ${b.apart}, so the two are not compared`, href: project });
    if (b.over) add(`budget-${i}`, "fix", "Over your budget", { sub: `${total} planned against ${cap}`, value: `+${fmt(BigInt(b.totalMinor) - BigInt(b.minor), b.currency)}`, href: project });
    else add(`budget-${i}`, "ok" /* jobs with no price are their own line below */, b.unpriced ? "Within budget so far" : "Within your budget", { sub: `${total} planned against ${cap}${b.unpriced ? `, ${n(b.unpriced, "job")} not priced` : ""}`, href: project });
  });

  if (o.unpriced) add("unpriced", "watch", `${n(o.unpriced, "job")} without a price`, { href: project });
  else if (o.toPost) add("unpriced", "ok", "Every job to post has a price");

  const price = priceVsTypical(live, o.typicalOf);
  if (price.above) { const rows = price.rows.filter((r) => r.band === "above"); add("above", "watch", `${n(price.above, "posted job")} priced above typical`, { ...(rows.length === 1 && rows[0]!.diffPct !== null && { value: `+${rows[0]!.diffPct}%` }), href: rows.length === 1 ? `/jobs/${rows[0]!.code}` : "/prices" }); }
  else if (price.within + price.below) add("above", "ok", "Prices in line with settled work");

  // shares are read in one currency, the one with the most taken jobs: amounts in two are not comparable
  const taken = live.filter((j) => j.holderId);
  const by = new Map<string, FJob[]>();
  for (const j of taken) by.set(j.currency, [...(by.get(j.currency) ?? []), j]);
  const most = [...by.values()].sort((a, b) => b.length - a.length)[0] ?? [];
  if (most.length >= SHARE_JOBS) {
    const total = most.reduce((t, j) => t + j.price, 0n), per = new Map<string, { name: string; minor: bigint }>();
    for (const j of most) per.set(j.holderId!, { name: j.holderName ?? "One company", minor: (per.get(j.holderId!)?.minor ?? 0n) + j.price });
    const top = [...per.values()].sort((a, b) => (b.minor > a.minor ? 1 : -1))[0]!;
    const share = total > 0n ? Number((top.minor * 100n) / total) : 0;
    if (share >= SHARE) add("share", "watch", `${top.name} has most of the work`, { value: `${share}%`, href: project });
    else add("share", "ok", "Spread across suppliers", { value: `${share}% with the largest` });
  }
  return out.sort((a, b) => ORDER[a.tone] - ORDER[b.tone]);
}
const ORDER: Record<Tone, number> = { fix: 0, watch: 1, ok: 2 };

export type Check = { key: string; name: string; state: "met" | "doing" | "open"; says: string; href: string | null; planned?: boolean };
/** Everything found about the project, what to fix first: its money, dates, pieces, brief, business checks and website. */
export function findingsOf(o: {
  code: string; now: Date; money: Finding[]; jobs: FJob[]; /** pieces Pantara AI could not finish */ failed: { id: string; title: string }[]; /** brief changes waiting for a yes */ proposals: number;
  checks: Check[]; /** the latest finished check of the project's own site */ scan: { site: string; host: string; failing: string[] } | null;
}): Finding[] {
  const project = `/projects/${o.code}`;
  const out: Finding[] = o.money.filter((f) => f.tone !== "ok");
  for (const l of timelineOf(o.jobs, o.now).late) out.push({ key: `late-${l.code}`, area: "Dates", tone: "fix", label: l.title, sub: "Past its deadline", value: n(l.days, "day"), href: `/jobs/${l.code}` });
  for (const w of o.failed) out.push({ key: `piece-${w.id}`, area: "Pieces", tone: "fix", label: w.title, sub: "Pantara AI could not finish it", href: `/projects/${o.code}?open=${w.id}` });
  if (o.proposals) out.push({ key: "brief", area: "Brief", tone: "fix", label: `${n(o.proposals, "change")} to the venture brief waiting for your yes`, href: `/projects/${o.code}#venture-brief` });
  for (const c of o.checks) if (c.state === "open") out.push({ key: `check-${c.key}`, area: "Business", tone: "watch", label: c.name, sub: c.says, href: c.href ?? `${project}#business-checks` });
  o.scan?.failing.forEach((says, i) => out.push({ key: `site-${i}`, area: "Website", tone: "watch", label: says, sub: o.scan!.host, href: `/seo/site?site=${encodeURIComponent(o.scan!.site)}` }));
  return out.sort((a, b) => ORDER[a.tone] - ORDER[b.tone]);
}
