// A plan's board worked out once (design/29 §Board in the chat), so the canvas and the thread print the same totals, counts and bricks.
import { measuresFor } from "./terms";
import { accessNeeds } from "@/core/access-needs";
import { fmt } from "@/core/money";
import { PHASES, aiMode, ownerTaskIn, abroadIn, rowFacts } from "@/core/engine/cut";
import type { BoardData, PlanCard, PlanBasis } from "@/core/agent/turns";
import type { planById } from "./queries";
import { QUIET_HUE, type FieldHue } from "./studio-queries";
import { startUp, economicsOf } from "./startup";
import { doerOf } from "./doer";
import { planMoney, paidInMoney, paidInCredits, payIn, paySays, splitSays, type Posted, type MoneyRow } from "./money";

type Plan = NonNullable<Awaited<ReturnType<typeof planById>>>;

/** A brick's rough length when settled work says nothing (client call 2026-11-04, "rough default time period for all"). */
export const PHASE_WEEKS: Record<string, number> = { ground: 2, build: 3, verify: 1, ship: 1 };

/** Weeks along the longest chain of dependencies; a missing row, or one that would close a loop, counts nothing. */
export function chainWeeks(rows: { seq: number; dependsOn: number[]; weeks: number }[]): number {
  const by = new Map(rows.map((r) => [r.seq, r])); const end = new Map<number, number>();
  const at = (seq: number, path = new Set<number>()): number => {
    const r = by.get(seq); if (!r || path.has(seq)) return 0;
    if (!end.has(seq)) end.set(seq, r.weeks + Math.max(0, ...r.dependsOn.map((d) => at(d, new Set([...path, seq])))));
    return end.get(seq)!;
  };
  return Math.max(0, ...rows.map((r) => at(r.seq)));
}

type Timed = { rows: { seq: number; dependsOn: number[]; phase?: string | null; weeks?: number | null; price?: bigint | null; by?: "market" | "ai" | "you"; ai?: { marketWeeks: number | null } | null }[]; estimate: { priced?: Record<number, { weeks?: number | null } | undefined> | null } };

/** What a freelancer or small firm bills in a week, in whole units: a priced job's rough length is its price over this (client call 2026-11-13). */
export const WEEK_RATE = 2000;
const SIZED = { floor: { ground: 1, build: 0.5, verify: 0.5, ship: 0.5 } as Record<string, number>, cap: 12 };
/** A rough length from the job's size (its price) and phase, to the half week; its phase's default when it has no price. */
export function sizedWeeks(phase: string | null | undefined, price: bigint | null | undefined): number {
  const floor = SIZED.floor[phase ?? "build"] ?? 0.5;
  if (!price || price <= 0n) return PHASE_WEEKS[phase ?? "build"] ?? 2;
  return Math.min(SIZED.cap, Math.max(floor, Math.round((Number(price) / 100 / WEEK_RATE) * 2) / 2));
}

/** A job's weeks: the member's own, else settled work's median, else the cut's market weeks for it, else a guess from its size and phase. */
const jobWeeks = (p: Timed, r: Timed["rows"][number]) => {
  const median = p.estimate.priced?.[r.seq]?.weeks;
  const settled = median && median >= 1 / 7 ? median : null; // a median under a day says nothing about the work
  return r.weeks ? { weeks: r.weeks, weeksFrom: "member" as const } : settled ? { weeks: settled, weeksFrom: "settled" as const } : { weeks: r.ai?.marketWeeks || sizedWeeks(r.phase, r.price), weeksFrom: "default" as const };
};

/** Pantara AI makes a piece in minutes, not hours (client call 2026-11-13): a preview takes longer than a text or a drawing. */
export const aiMinutes = (mode: "full" | "preview" | undefined) => (mode === "preview" ? 5 : 2);

/** A row Pantara AI makes: it takes minutes and is paid in credits, never money (client call 2026-11-21, 01:16:30). */
export const madeByAi = (r: { by?: "market" | "ai" | "you"; ai?: unknown }) => r.by === "ai" && !!r.ai;

const wholeWeeks = (w: number) => (w ? Math.max(1, Math.round(w)) : null);

/** The plan's time from the same weeks its jobs show, along the longest chain; one figure for the canvas, the board and the plan page.
 *  `market`: the same chain with every row on the market, so the head can show what Pantara AI saves. */
export function planWeeks(p: Timed): { weeks: number | null; rough: boolean; market: number | null } {
  const each = p.rows.map((r) => jobWeeks(p, r));
  const chain = (ai: boolean) => chainWeeks(p.rows.map((r, i) => ({ seq: r.seq, dependsOn: r.dependsOn, weeks: ai && madeByAi(r) ? 0 : each[i]!.weeks })));
  return { weeks: wholeWeeks(chain(true)), rough: each.some((w) => w.weeksFrom === "default"), market: wholeWeeks(chain(false)) };
}

/** The work's money by currency, capital and Pantara AI's rows aside, and the credits those rows cost at `perPiece` each. */
export function planCost(rows: MoneyRow[], perPiece?: number, quotes?: Record<number, number>): { cost: Record<string, bigint>; credits: number | null; aiRows: number } {
  const cost: Record<string, bigint> = {};
  for (const r of rows) if (r.price && paidInMoney(r)) cost[r.currency] = (cost[r.currency] ?? 0n) + r.price; // the work alone; every total shown reads studio/money (Checklist 28)
  const credited = rows.filter(paidInCredits); const ai = credited.length;
  const each = (r: { seq?: number }) => (r.seq !== undefined ? quotes?.[r.seq] : undefined) ?? perPiece; // a row's own quote first, as the card says it
  const known = credited.map(each);
  return { cost, credits: ai && known.every((c) => c !== undefined) ? known.reduce<number>((t, c) => t + c!, 0) : null, aiRows: ai };
}

/** What the board reads beside the plan (insights.ts): whether the company may post capital, has Insights, and the insights themselves. */
export type BoardExtras = { /** each posted row's job as it stands now (studio/queries postedJobs): every total counts it at that price */ posted?: Posted; raiser: boolean; premium: boolean; insights?: NonNullable<BoardData["insights"]>; works?: Record<number, NonNullable<PlanCard["ai"]>["work"]>; aiCredits?: number; /** each row's latest quote, in credits */ quotes?: Record<number, number> };
export const CAPITAL_LOCKED = "Only an accepted raiser posts capital: pass the raiser check for your company (Settings → Verification).";

/** A row's AI marking, capital kind and settled-work suggestion, from the stored row and the plan's estimate only (client call 2026-11-07). */
type Marked = Timed["rows"][number] & { title: string; fieldId: string; currency: string; typeCode?: string | null; ai?: { kind: string; what: string | null; aiHours: number | null; marketWeeks: number | null } | null; by?: "market" | "ai" | "you"; capital?: "equity" | "raise" | null };
export function rowMarks(p: Timed & { estimate: { priced?: Record<number, { p50: string | null; n: number; thin: boolean } | undefined> | null } }, r: Marked, x?: Pick<BoardExtras, "raiser" | "works" | "aiCredits" | "quotes">): Pick<PlanCard, "ai" | "capital" | "suggested"> {
  const mode = r.ai ? aiMode(r.fieldId, r.title, rowFacts(r)) : null; const can = !!mode;
  const w = jobWeeks(p, r);
  const ai: PlanCard["ai"] = can ? { can, mode: mode!, what: r.ai!.what, by: mode === "preview" || r.by !== "ai" ? "market" : "ai", aiHours: null, marketWeeks: w.weeksFrom === "settled" ? w.weeks : r.ai!.marketWeeks ?? w.weeks, work: x?.works?.[r.seq] ?? null, ...(x?.quotes?.[r.seq] !== undefined ? { credits: x.quotes[r.seq]!, quoted: true } : x?.aiCredits !== undefined && { credits: x.aiCredits }) } : undefined;
  const capital: PlanCard["capital"] = r.fieldId === "CP" ? { kind: r.capital ?? (r.typeCode === "CAP.EQUITY" ? "equity" : "raise"), locked: !x?.raiser, why: x?.raiser ? null : CAPITAL_LOCKED } : undefined;
  const priced = p.estimate.priced?.[r.seq];
  const suggested = priced && !priced.thin && priced.p50 ? { price: priced.p50, currency: r.currency, n: priced.n } : null;
  return { ...(ai && { ai }), ...(capital && { capital }), suggested };
}

/** The member's budget against what the plan is paid in its currency, Pantara's fee in it, as every total reads it (studio/money, Checklist 28;
 *  capital rows aside, user decision 2026-11-08); null when none was said. */
export function budgetOf(p: { budget_minor?: string | null; budget_currency?: string | null; rows: (MoneyRow & { price: bigint | null })[] }, posted?: Posted): BoardData["budget"] {
  if (!p.budget_minor || !p.budget_currency) return null;
  const m = planMoney(p, posted);
  const total = payIn(m.all, p.budget_currency);
  const unpriced = m.unpriced.all; // a total with rows still empty is "so far", never "within budget"
  const work = p.rows.filter(paidInMoney);
  const apart = work.some((r) => r.currency === p.budget_currency) ? undefined : work[0]?.currency; // work only in another currency: never compared (QA 2026-12-12 #49)
  return { minor: String(p.budget_minor), currency: p.budget_currency, over: total > BigInt(p.budget_minor), totalMinor: total.toString(), unpriced, ...(apart && { apart }) };
}

/** The rows still to price: not posted, not capital, not Pantara AI's (paid in credits), not the owner's own job. */
export const toPrice = <R extends MoneyRow & { price?: unknown; postedJobId?: string | null }>(rows: R[]) => rows.filter((r) => !r.price && !r.postedJobId && paidInMoney(r)); // as boardOf's unpriced: a preview's build is paid in money (QA 16 Dec merge)
export function boardOf(p: Plan, hues: Record<string, FieldHue>, types: Record<string, string>, x?: BoardExtras): BoardData {
  const titleOf = new Map(p.rows.map((r) => [r.seq, r.title]));
  const abroad = abroadIn([p.objective, p.why, p.assumed].filter(Boolean).join(" ")); // where the owner's own tasks are done
  const bricks = p.rows.map((r): PlanCard => {
    const f = hues[r.fieldId];
    return { planId: p.id, seq: r.seq, title: r.title, price: r.price === null ? null : String(r.price), currency: r.currency, fieldId: r.fieldId, fieldName: f?.name ?? r.fieldId, ...(f?.licence && { licence: f.licence }), hue: f?.hue ?? QUIET_HUE, typeName: r.typeCode ? types[r.typeCode] ?? null : null, typeCode: r.typeCode ?? null,
      scope: r.scope ?? null, criteria: r.criteria, measures: measuresFor(r, (p as { success_measure?: string | null }).success_measure ?? null), access: accessNeeds(`${r.workTitle ?? r.title} ${r.scope ?? ""}`).map((a) => a.what), phase: r.phase ?? null, postedJobId: r.postedJobId ?? null,
      after: r.dependsOn.map((d) => ({ seq: d, title: titleOf.get(d) ?? "" })), unlocks: p.rows.filter((x) => x.dependsOn.includes(r.seq)).map((x) => ({ seq: x.seq, title: x.title })),
      doer: doerOf(r, p.rows, { licence: f?.licence }), // who does it, and why (Checklist 29)
      ...(r.route && { route: r.route }), // where it is offered first when posted (Checklist 51)
      ...(r.gate && { gate: r.gate }), ...jobWeeks(p, r), ...rowMarks(p, r, x), ...(r.by === "you" && { yours: { done: !!r.doneAt, ...(ownerTaskIn(r.title, { workTitle: r.workTitle }, abroad) ?? { ready: [], links: [] }) } }), ...((r as { optional?: boolean }).optional && { optional: true }), ...(r.from?.length && { from: r.from }), ...(r.price !== null && r.priceFrom && { priceFrom: r.priceFrom, priceSource: r.priceSource ?? null }), ...(r.fieldId === "CP" && { raise: r.raise ? { minor: r.raise, currency: r.currency } : null }) };
  });
  const time = planWeeks(p);
  const money = planCost(p.rows, x?.aiCredits, x?.quotes);
  const paid = planMoney(p, x?.posted); // the one sum every screen reads (Checklist 28)
  return {
    planId: p.id, objective: p.objective, state: p.state, at: new Date(p.updated_at).toISOString(), total: p.rows.length,
    posted: p.rows.filter((r) => r.postedJobId).length, ready: p.rows.filter((r) => !r.dependsOn.length && !r.postedJobId && !(r.fieldId === "CP" && !x?.raiser)).length,
    cost: paySays(paid.all), ...(paid.all.length ? { costSplit: splitSays(paid.all) } : {}), money: paid, start: startUp(paid.all, economicsOf(p.economics), p.budget_currency ?? "GBP"), weeks: time.weeks, ...(time.rough ? { roughWeeks: true } : {}),
    ...(time.market && (time.weeks ? time.market > time.weeks : money.aiRows > 0) ? { marketWeeks: time.market } : {}), ...(money.credits ? { credits: money.credits } : {}), ...(money.aiRows ? { aiRows: money.aiRows } : {}),
    unpriced: p.state === "posted" ? [] : p.rows.filter((r) => !r.price && !r.postedJobId && paidInMoney(r)).map((r) => r.seq), // a capital row carries a raise, not a price; Pantara AI's is paid in credits
    phases: PHASES.map((phase) => ({ phase, n: p.rows.filter((r) => r.phase === phase).length })), bricks,
    fields: Object.values(hues).filter((h) => h.open !== false).map((h) => ({ id: h.id, name: h.name, solid: h.hue.solid })), ...(p.why && { why: p.why }), ...(p.assumed && { assumed: p.assumed }), ...(p.basis ? { basis: p.basis as PlanBasis } : {}), ...(p.path === "template" && p.from_label ? { trade: p.from_label } : {}),
    budget: budgetOf(p, x?.posted),
    ...(x && { premium: x.premium, ...(x.premium && x.insights ? { insights: x.insights } : {}) }), // Insights are Premium's: without it the board says what Premium adds
  };
}
