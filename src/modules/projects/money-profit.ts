// Money & profit for one project (Checklist 42, 66; design/48-money-profit.md), pure. The one function every place reads these numbers
// from: the cost to start and what is raised against it, sales, costs and profit each month (the plan beside what happened), when it pays
// for itself, weeks of cash left, profit per item after fees, and what each plan spent and brought in. Every number carries where it came
// from: the bank or accounts (none connected yet, so never a number), the owner's estimate, or Pantara's records.
import { fmt } from "@/core/money";
import { monthOf, perItem, weeksOfCash } from "@/core/cashflow";
import type { CostReading } from "@/core/agent/turns";
import { startUp, paybackDate, salesIn, type Economics } from "@/modules/studio/startup";

export type Source = "accounts" | "estimate" | "records";
export const SOURCE_SAYS: Record<Source, string> = { accounts: "From your bank or accounts (Xero or QuickBooks)", estimate: "Estimate", records: "From Pantara's records" };
export const CONNECT_ACCOUNTS = "Connect Xero or QuickBooks for actual sales";

/** A figure as <Figure> renders it: a null value is not known, never 0. */
export type Money = { value: bigint | null; currency: string; source: Source; n?: number; thin: boolean };
const money = (value: bigint | null, currency: string, source: Source, n?: number): Money => ({ value, currency, source, thin: value === null, ...(n !== undefined && { n }) });

/** The owner's estimates form as kept (project_estimates); a null figure was not given. */
export type EstimatesRow = { currency: string; item: string | null; priceMinor: bigint | null; unitCostMinor: bigint | null; fixedMonthlyMinor: bigint | null; salesPerMonth: number | null; cashMinor: bigint | null; feeBp: number | null };
/** The form merged over the plan's start-up figures (studio economics): the form wins; what it leaves blank is read from the plan. */
export type Estimates = EstimatesRow & { firstSales: number | null; rampMonths: number; depositMinor: bigint | null; stockMinor: bigint | null; /** figures read from the plan, not the form */ fromPlan: string[] };

export function estimatesOf(form: EstimatesRow | null, econ: Economics | null, fallbackCurrency: string): Estimates {
  const currency = form?.currency ?? econ?.currency ?? fallbackCurrency;
  const f = econ && econ.currency === currency ? econ.figures : {}; // a plan priced in another currency is not mixed in
  const m = (k: keyof typeof f) => (f[k] ? BigInt(f[k]!.value.split(".")[0]!) : null);
  const c = (k: keyof typeof f) => (f[k] ? Number(f[k]!.value) : null);
  const fromPlan: string[] = [];
  const pick = <T>(own: T | null | undefined, plan: T | null, name: string): T | null => { if (own !== null && own !== undefined) return own; if (plan !== null) fromPlan.push(name); return plan; };
  const planFixed = f.rent || f.otherMonthly ? (m("rent") ?? 0n) + (m("otherMonthly") ?? 0n) : null;
  const sales = pick(form?.salesPerMonth, c("settledSales"), "salesPerMonth");
  const salesFromPlan = form?.salesPerMonth === null || form?.salesPerMonth === undefined;
  return {
    currency, item: form?.item ?? econ?.item ?? null,
    priceMinor: pick(form?.priceMinor, m("price"), "priceMinor"), unitCostMinor: pick(form?.unitCostMinor, m("unitCost"), "unitCostMinor"),
    fixedMonthlyMinor: pick(form?.fixedMonthlyMinor, planFixed, "fixedMonthlyMinor"), salesPerMonth: sales,
    cashMinor: form?.cashMinor ?? null, feeBp: form?.feeBp ?? null,
    // the plan's ramp from first sales to settled ones holds only while its own settled figure is the one used
    firstSales: salesFromPlan ? c("firstSales") : null, rampMonths: salesFromPlan ? Math.max(1, Math.round(c("rampMonths") ?? 1)) : 1,
    depositMinor: m("deposit"), stockMinor: m("stock"), fromPlan,
  };
}

const count = (n: number) => String(Math.round(n * 1000) / 1000);
/** The estimates as the start-up model reads them, the payment fee folded into the cost per item, so payback is after fees too. */
export function economicsFor(e: Estimates): Economics {
  const figures: Economics["figures"] = {};
  const put = (k: keyof Economics["figures"], v: bigint | number | null) => { if (v !== null) figures[k] = { value: typeof v === "bigint" ? String(v) : count(v), by: "founder" }; };
  const fee = e.priceMinor !== null ? perItem({ priceMinor: e.priceMinor, unitCostMinor: 0n, feeBp: e.feeBp ?? 0 }).fee : 0n;
  put("price", e.priceMinor); put("unitCost", e.unitCostMinor === null ? null : e.unitCostMinor + fee); put("otherMonthly", e.fixedMonthlyMinor);
  put("settledSales", e.salesPerMonth); put("firstSales", e.firstSales); put("rampMonths", e.rampMonths > 1 ? e.rampMonths : null);
  put("deposit", e.depositMinor); put("stock", e.stockMinor);
  return { currency: e.currency, item: e.item, figures };
}

export type Raise = { code: string; title: string; state: string; price: bigint; currency: string };
export type Spend = { at: Date; amount: bigint; currency: string; planId: string | null };
export type PlanIn = { id: string; title: string; result: { count: number; unit: string } | null };
export type MoneyProfitIn = {
  now: Date; /** the project began */ startedAt: Date; /** weeks of work before it opens */ weeksToOpen: number | null; fallbackCurrency: string;
  form: EstimatesRow | null; econ: Economics | null; /** the project's jobs with Pantara's fee (plan-figures' one total) */ work: CostReading[];
  /** capital jobs of the project */ raises: Raise[]; /** money paid out on the project's jobs, from the rail's holds */ spent: Spend[]; plans: PlanIn[];
};

export type MonthRow = { month: string; open: boolean; ahead: boolean; plan: { sales: Money; costs: Money; profit: Money }; actual: { sales: Money; costs: Money; profit: Money } };
export type PlanRow = { id: string; title: string; spent: Money; result: { count: number; unit: string } | null; each: Money | null; says: string };
export type MoneyProfit = {
  currency: string; item: string | null; estimates: Estimates;
  start: { total: Money; work: Money; deposit: Money; stock: Money; runway: Money; runwayMonths: number; missing: string[] };
  raise: { raising: false } | { raising: true; target: Money; raised: Money; needed: Money; jobs: Raise[] };
  months: MonthRow[]; payback: { month: number | null; date: Date | null; never: string | null; source: Source };
  cash: { cash: Money; weeklyBurn: Money; weeks: number | null; says: string; source: Source };
  perItem: { price: Money; cost: Money; fee: Money; profit: Money; pct: number | null; feePct: number } | null;
  plans: PlanRow[]; accounts: { connected: false; says: string }; /** money in another currency than the estimates', not counted */ otherCurrency: number;
};

const RAISED = new Set(["confirmed", "paid"]), ENDED = new Set(["withdrawn", "expired", "cancelled", "handed_back", "draft"]);
const monthKey = (d: Date) => d.toISOString().slice(0, 7);
const addMonths = (d: Date, n: number) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, 1));
const monthsBetween = (a: Date, b: Date) => (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + (b.getUTCMonth() - a.getUTCMonth());
const BACK = 5, AHEAD = 2; // the months shown: up to five before this one, this one, and two ahead

export function moneyProfit(i: MoneyProfitIn): MoneyProfit {
  const e = estimatesOf(i.form, i.econ, i.fallbackCurrency), cur = e.currency;
  const s = startUp(i.work, economicsFor(e), cur);
  const est = (v: bigint | string | null) => money(v === null ? null : BigInt(v), cur, "estimate");
  const workN = i.work.find((w) => w.currency === cur)?.n;
  const start = { total: est(s.total), work: money(BigInt(s.work), cur, "records", workN), deposit: est(e.depositMinor), stock: est(e.stockMinor), runway: est(s.runwayMonths ? s.runway : null), runwayMonths: s.runwayMonths,
    missing: [...(e.priceMinor === null ? ["price of one item"] : []), ...(e.unitCostMinor === null ? ["cost per item"] : []), ...(e.fixedMonthlyMinor === null ? ["fixed costs a month"] : []), ...(e.salesPerMonth === null ? ["items sold a month"] : []), ...(e.cashMinor === null ? ["cash in the bank"] : []), ...(e.feeBp === null ? ["payment fee"] : [])] };

  const raises = i.raises.filter((r) => r.currency === cur && !ENDED.has(r.state));
  const sum = (rs: Raise[]) => rs.reduce((t, r) => t + r.price, 0n);
  const closed = raises.filter((r) => RAISED.has(r.state));
  const raise: MoneyProfit["raise"] = raises.length ? { raising: true, target: money(sum(raises), cur, "records", raises.length), raised: money(sum(closed), cur, "records", closed.length), needed: start.total, jobs: raises } : { raising: false };

  // month 1 is the month it opens: the project's start plus its weeks of work; before that nothing is sold and the spend is the cost to start
  const opens = new Date(i.startedAt.getTime() + (i.weeksToOpen ?? 0) * 7 * 86400_000), first = addMonths(opens, 0);
  const known = e.priceMinor !== null && e.unitCostMinor !== null && e.salesPerMonth !== null;
  const planFor = (m: number) => {
    if (!known) return null;
    if (m < 1) return { sales: 0n, costs: 0n, profit: 0n };
    return monthOf({ priceMinor: e.priceMinor!, unitCostMinor: e.unitCostMinor!, feeBp: e.feeBp ?? 0, fixedMonthlyMinor: e.fixedMonthlyMinor ?? 0n, units: salesIn(m, e.firstSales ?? e.salesPerMonth!, e.salesPerMonth!, e.rampMonths) });
  };
  const inCur = i.spent.filter((x) => x.currency === cur);
  const nowMonth = addMonths(i.now, 0), from = addMonths(nowMonth, -BACK), began = addMonths(i.startedAt, 0);
  const months: MonthRow[] = [];
  for (let d = began > from ? began : from; d <= addMonths(nowMonth, AHEAD); d = addMonths(d, 1)) {
    const m = monthsBetween(first, d) + 1, p = planFor(m), key = monthKey(d), ahead = d > nowMonth;
    const paid = inCur.filter((x) => monthKey(x.at) === key);
    months.push({ month: key, open: m >= 1, ahead,
      plan: { sales: est(p?.sales ?? null), costs: est(p?.costs ?? null), profit: est(p?.profit ?? null) },
      // what happened: costs from Pantara's records; sales and so profit only from accounts, none connected yet
      actual: { sales: money(null, cur, "accounts"), costs: money(ahead ? null : paid.reduce((t, x) => t + x.amount, 0n), cur, "records", paid.length), profit: money(null, cur, "accounts") } });
  }

  const burnMonth = planFor(Math.max(1, monthsBetween(first, nowMonth) + 1));
  const w = burnMonth && e.cashMinor !== null ? weeksOfCash({ cashMinor: e.cashMinor, monthlySalesMinor: burnMonth.sales, monthlyCostsMinor: burnMonth.costs }) : null;
  const cash = { cash: est(e.cashMinor), weeklyBurn: est(w ? w.weeklyBurn : null), weeks: w?.weeks ?? null, source: "estimate" as const,
    says: w?.says ?? (e.cashMinor === null ? "Say how much cash is in the bank to see how many weeks it lasts." : "Say the price, cost per item and items sold a month to see how fast the cash goes.") };

  const item = e.priceMinor !== null && e.unitCostMinor !== null ? perItem({ priceMinor: e.priceMinor, unitCostMinor: e.unitCostMinor, feeBp: e.feeBp ?? 0 }) : null;

  const plans = i.plans.map((p): PlanRow => {
    const mine = inCur.filter((x) => x.planId === p.id), spent = mine.reduce((t, x) => t + x.amount, 0n);
    const hundredths = p.result ? BigInt(Math.round(p.result.count * 100)) : 0n;
    const each = p.result && hundredths > 0n && spent > 0n ? money((spent * 100n + hundredths / 2n) / hundredths, cur, "records") : null;
    const says = `${p.title}: ${fmt(spent, cur)}${p.result ? ` → ${p.result.count} ${p.result.unit}${each ? `, ${fmt(each.value!, cur)} each` : ""}` : ", nothing recorded yet as brought in"}`;
    return { id: p.id, title: p.title, spent: money(spent, cur, "records", mine.length), result: p.result, each, says };
  });

  return {
    currency: cur, item: e.item, estimates: e, start, raise, months,
    payback: { month: s.paybackMonth, date: paybackDate(s, i.weeksToOpen, i.startedAt), never: s.never, source: "estimate" }, cash,
    perItem: item && { price: est(item.price), cost: est(item.cost), fee: est(item.fee), profit: est(item.profit), pct: item.pct, feePct: (e.feeBp ?? 0) / 100 },
    plans, accounts: { connected: false, says: CONNECT_ACCOUNTS }, otherCurrency: i.spent.length - inCur.length,
  };
}
