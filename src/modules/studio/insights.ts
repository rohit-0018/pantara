// Insights from stored rows only; Premium means a paid plan, as no plan carries an Insights flag (client call 2026-11-07).
import { madeByAi } from "./board";
import type { Posted } from "./queries";
import { db } from "@/core/db/client";
import { sql } from "kysely";
import { fmt, takeRate, toDecimalString, noFeeOnTop } from "@/core/money";
import { halfWeeks } from "@/core/when";
import { viewer } from "@/core/session";
import { deliverySql } from "@/core/settled";
import { LINE } from "@/modules/network/queries";
import { planFor } from "@/core/plans";
import { isHouse } from "@/core/plan-shape";
import { market, FEW, type Viewer } from "@/modules/jobs/queries";
import type { BoardData } from "@/core/agent/turns";
import { capitalLock } from "./acts/plan";
import { rowMarks, aiMinutes, type BoardExtras } from "./board";
import { aiWorksOf, aiWorkPrice, aiQuotesOf } from "./ai-queries";
import { planById } from "./queries";

type Plan = NonNullable<Awaited<ReturnType<typeof planById>>>;
type Insight = NonNullable<BoardData["insights"]>[number];
export type MarketSeen = { code: string; title: string; field_id: string; price: bigint; currency: string };
export type WireSeen = { id: string; body: string; field_id: string | null; company_name: string };

/** Pure: the insights from the plan and what was read beside it, at most a few of each kind; a line that only restates a job is not one (client call 2026-11-13). */
export function insightsOf(p: Plan, fieldName: Record<string, string>, jobs: MarketSeen[], posts: WireSeen[]): Insight[] {
  const out: Insight[] = [];
  for (const r of p.rows) {
    const s = rowMarks(p, r).suggested;
    if (s && s.n >= FEW) out.push({ kind: "price", label: `${r.title}: typically ${fmt(s.price, s.currency)}`, detail: `The middle price of ${s.n} settled jobs ${p.estimate.priced?.[r.seq]?.basis === "field" ? `in ${fieldName[r.fieldId] ?? r.fieldId}` : "of this kind"}.`, href: `/prices?field=${r.fieldId}` });
  }
  for (const j of jobs.slice(0, 3)) out.push({ kind: "market", label: j.title, detail: `Open on the Market in ${fieldName[j.field_id] ?? j.field_id}, ${fmt(j.price, j.currency)}.`, href: `/jobs/${j.code}` });
  for (const w of posts.slice(0, 3)) out.push({ kind: "wire", label: w.body.replace(/\s+/g, " ").slice(0, 90), detail: `${w.company_name} on the Wire${w.field_id ? `, in ${fieldName[w.field_id] ?? w.field_id}` : ""}.`, href: `/wire/${w.id}` });
  for (const r of p.rows) {
    const ai = rowMarks(p, r).ai;
    if (ai && ai.mode !== "preview" && ai.marketWeeks && !r.postedJobId) out.push({ kind: "time", label: `${r.title}: about ${aiMinutes(ai.mode)} minutes with Pantara AI`, detail: `Against about ${halfWeeks(ai.marketWeeks)} week${halfWeeks(ai.marketWeeks) === 1 ? "" : "s"} on the Market (estimate).`, href: null });
  }
  return out;
}

/** What the board reads beside a plan: raiser, premium, and (for Premium) the insights, with visibility applied in SQL. */
export async function boardExtras(p: Plan): Promise<BoardExtras> {
  const viewer: Viewer = { personId: p.person_id, companyId: p.company_id, operator: false };
  const fieldIds = [...new Set(p.rows.map((r) => r.fieldId))];
  const [plan, lock, made, aiCredits, quotes] = await Promise.all([planFor(db(), p.company_id), capitalLock(db(), p.company_id), aiWorksOf(p.id, p.company_id), aiWorkPrice(p.company_id), aiQuotesOf(p.id, p.company_id)]);
  const premium = isHouse(plan.code); const works = Object.fromEntries(made);
  if (!premium || !fieldIds.length) return { raiser: !lock, premium, works, aiCredits, quotes };
  const [names, jobs, posts] = await Promise.all([
    db().selectFrom("fields").select(["id", "name"]).where("id", "in", fieldIds).execute(),
    market({ fields: fieldIds, limit: 30 }, viewer), // a wider read, so demo and own jobs left out below never crowd real ones out (design/38 #27)
    // a Wire post is read by anyone while its company is active (feed/queries readable); demonstration rows are left out
    db().selectFrom("posts as p").innerJoin("companies as c", "c.id", "p.company_id").select(["p.id", "p.body", "p.field_id", "c.name as company_name"])
      .where("p.field_id", "in", fieldIds).where("p.parent_id", "is", null).where("p.deleted_at", "is", null).where("p.demo", "=", false).where("c.demo", "=", false)
      .where("c.state", "=", "active").where("p.company_id", "<>", p.company_id).orderBy("p.created_at", "desc").limit(3).execute(),
  ]);
  const seen = jobs.rows.filter((j) => !j.demo && j.company_id !== p.company_id).slice(0, 8);
  return { raiser: !lock, premium, works, aiCredits, quotes, insights: insightsOf(p, Object.fromEntries(names.map((f) => [f.id, f.name])), seen, posts) };
}

export type PriceReading = { seq: number; title: string; fieldId: string; currency: string; plan: string | null; suggested: string | null; n: number; /** the plan's price against settled work, in whole percent (negative: cheaper); null without both */ pct: number | null };
export type NetworkReading = { seq: number; title: string; fieldName: string; companyId: string; name: string; handle: string; n: number; worked: boolean; invite: string };
export type CostReading = { currency: string; jobs: string; fee: string; pay: string; n: number };
export type Readings = { prices: PriceReading[]; network: NetworkReading[]; cost: CostReading[]; unpriced: number };

// still to post on the market: not posted, not a raise, not made by Pantara AI (paid in credits, not in money; design/38 #4, as the board's planCost)
const open = (p: Pick<Plan, "rows">) => (r: Plan["rows"][number]) => !r.postedJobId && r.fieldId !== "CP" && !paidInCredits(p, r) && r.by !== "you"; // the owner's own job is never posted (QA 2026-12-14 A)

/** Pure: every priced job's price beside what settled work in its field came to, the sample size, or none when too few (client call 2026-11-13). */
export function priceReadings(p: Plan): PriceReading[] {
  // the rows still to post; a posted job is compared once, in Analytics, against its field's settled prices (design/38 #8)
  // a piece Pantara AI makes for credits has no market price to compare (tester 2026-12-12 #5): the same rows as `open`
  return p.rows.filter(open(p)).map((r) => {
    const e = p.estimate.priced?.[r.seq]; const s = rowMarks(p, r).suggested;
    const plan = r.price === null ? null : String(r.price);
    // rounded, not cut: integer division read −0.9% as "in line" and +19.9% as +19% (design/38 #8)
    const pct = s && plan && BigInt(s.price) > 0n ? Math.round(((Number(BigInt(plan)) - Number(BigInt(s.price))) * 100) / Number(BigInt(s.price))) : null;
    return { seq: r.seq, title: r.title, fieldId: r.fieldId, currency: r.currency, plan, suggested: s?.price ?? null, n: s?.n ?? e?.n ?? 0, pct };
  });
}

type MoneyRow = Plan["rows"][number] & { /** a posted job paid outside Pantara */ hold?: string | null };
/** Pure: priced rows summed per currency: the prices, Pantara's fee on each job (charged per job, so summed, never taken on the total), the sum. */
function costOf(rows: MoneyRow[]): CostReading[] {
  const by = new Map<string, { jobs: bigint; fee: bigint; n: number }>();
  for (const r of rows.filter((x) => x.price)) {
    const jobs = BigInt(r.price!), at = by.get(r.currency) ?? { jobs: 0n, fee: 0n, n: 0 };
    by.set(r.currency, { jobs: at.jobs + jobs, fee: at.fee + (noFeeOnTop(r.currency, r.hold ?? undefined) ? 0n : takeRate(jobs)), n: at.n + 1 });
  }
  return [...by].map(([currency, v]) => ({ currency, jobs: String(v.jobs), fee: String(v.fee), pay: String(v.jobs + v.fee), n: v.n }));
}

/** Pure: what posting the plan's unposted jobs now would cost, per currency: the prices, Pantara's fee on each job, and the sum. */
export function costReadings(p: Plan): { cost: CostReading[]; unpriced: number } {
  return { cost: costOf(p.rows.filter(open(p))), unpriced: p.rows.filter((r) => open(p)(r) && !r.price).length };
}

/** Whether a row is paid in credits, not money: Pantara AI makes it (`madeByAi`), exactly as the board's planCost and the budget count it, so
 *  the Studio never quotes a total the board does not show (review of PR #56). postPlan still posts a preview beside its market build, which
 *  the board does not count either: that difference is the board's, tracked on its own (work list, 2026-12-08). */
export const paidInCredits = (_p: Pick<Plan, "rows">, r: Plan["rows"][number]) => madeByAi(r);
/** Pure: the rows with each posted one at its job's current price, currency and payment, and one whose job ended or is not found left out. */
export function asPosted(rows: Plan["rows"], posted?: Posted): MoneyRow[] {
  if (!posted) return rows;
  return rows.flatMap((r) => { if (!r.postedJobId) return [r]; const j = posted.get(r.postedJobId); return j ? [{ ...r, price: j.price, currency: j.currency, hold: j.hold }] : []; });
}
export type PlanMoney = { /** every market job, posted ones at their job's current price */ all: CostReading[]; /** the unposted ones: what posting now costs */ toPost: CostReading[]; /** unpriced market jobs: all of them, and the unposted ones (the board's count) */ unpriced: { all: number; toPost: number }; /** rows Pantara AI makes, paid in credits */ aiRows: number };
/** Pure: the plan's money as the Studio reads it (client chat 2026-12-07): it added the row prices itself, Pantara AI's included, so it said
 *  £1,782 where the plan's market work came to less, and it had no fee to quote. Same rows and fee as the board and Insights. */
export function planMoney(p: Plan, posted?: Posted): PlanMoney {
  // a job paid in money: not a raise (its fee is the raise's own) and not paid in credits, posted or not
  const rows = asPosted(p.rows, posted).filter((r) => r.fieldId !== "CP" && !paidInCredits(p, r) && r.by !== "you");
  const post = costReadings(p);
  return { all: costOf(rows), toPost: post.cost, unpriced: { all: rows.filter((r) => !r.price).length, toPost: post.unpriced }, aiRows: p.rows.filter((r) => paidInCredits(p, r)).length };
}

/** Up to two companies per open job's field that delivered settled work there and are in the company's network or worked with it. */
export async function networkReadings(p: Plan, fieldName: Record<string, string>): Promise<NetworkReading[]> {
  const rows = p.rows.filter(open(p)); const ids = [...new Set(rows.map((r) => r.fieldId))];
  if (!ids.length) return [];
  const me = p.company_id;
  const found = await sql<{ field_id: string; id: string; name: string; handle: string; n: number; worked: boolean }>`
    with near as (
      select case when company_id = ${me}::uuid then holder_company_id else company_id end as id, true as worked
      from jobs where ${LINE} and (company_id = ${me}::uuid or holder_company_id = ${me}::uuid)
      union all
      select case when from_company_id = ${me}::uuid then to_company_id else from_company_id end, false
      from vouches where state = 'confirmed' and (from_company_id = ${me}::uuid or to_company_id = ${me}::uuid)
    ), known as (select id, bool_or(worked) as worked from near group by id)
    select j.field_id, c.id, c.name, c.handle, count(*)::int as n, k.worked
    from jobs j join known k on k.id = j.holder_company_id join companies c on c.id = j.holder_company_id
    where ${deliverySql("j")} and j.field_id in (${sql.join(ids)}) and c.state = 'active' and c.id <> ${me}::uuid
    group by j.field_id, c.id, c.name, c.handle, k.worked order by n desc, c.name`.execute(db());
  return rows.flatMap((r) => found.rows.filter((f) => f.field_id === r.fieldId).slice(0, 2).map((f) => ({
    seq: r.seq, title: r.title, fieldName: fieldName[r.fieldId] ?? r.fieldId, companyId: f.id, name: f.name, handle: f.handle, n: Number(f.n), worked: f.worked,
    invite: `/jobs/new?invite=${f.id}&field=${r.fieldId}${r.price ? `&price=${toDecimalString(r.price)}&currency=${r.currency}` : ""}`,
  })));
}

/** What Insights reads from stored rows beside the plan, for the signed-in company's own plan only; null for a stranger's. */
export async function readingsFor(planId: string, loaded?: Plan | null): Promise<Readings | null> {
  const actor = await viewer();
  if (!actor?.companyId) return null;
  // the plan the page already read, when it is this company's; else read with the viewer: today's prices, not the cut's (design/38 #2, #20)
  const p = loaded && loaded.id === planId && loaded.company_id === actor.companyId ? loaded : await planById(planId, actor.companyId, actor);
  if (!p) return null;
  const ids = [...new Set(p.rows.map((r) => r.fieldId))]; // a plan with every row taken out has none, and "in ()" is not SQL
  const names = ids.length ? await db().selectFrom("fields").select(["id", "name"]).where("id", "in", ids).execute() : [];
  const { cost, unpriced } = costReadings(p);
  return { prices: priceReadings(p), network: await networkReadings(p, Object.fromEntries(names.map((f) => [f.id, f.name]))), cost, unpriced };
}
