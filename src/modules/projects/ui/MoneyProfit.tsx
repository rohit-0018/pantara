// Money & profit on a project (Checklist 42, 66): the cost to start and what is raised against it, sales, costs and profit each month with
// the plan beside what happened, when it pays for itself, weeks of cash left, profit per item after fees, and what each plan spent and
// brought in. Every number reads from the one model (money-profit.ts) and says where it came from. The estimates form fills what no
// accounts give yet; every figure from it is marked Estimate.
import { ActForm } from "@/ui/ActForm";
import { WhyNot } from "@/ui/WhyNot";
import { Figure } from "@/ui/prim";
import { fmt, toInputString, CURRENCIES } from "@/core/money";
import { setEstimatesAction, setPlanResultAction } from "@/app/_actions/projects";
import { SOURCE_SAYS, type Money, type MoneyProfit as Read } from "../money-profit";

type Gate = { ok: true } | { ok: false; why: string };
export type MoneyProfitRead = Read & { projectId: string; code: string };

const shown = (m: Money) => (m.value === null ? "Not known" : fmt(m.value, m.currency));
const monthName = (key: string) => new Date(`${key}-01T00:00:00Z`).toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });
const monthYear = (d: Date) => d.toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

/** The Fold's one line: what it costs to start and when it pays for itself. */
export function moneyLine(r: Read): string {
  const start = r.start.total.value !== null && r.start.total.value > 0n ? `${fmt(r.start.total.value, r.currency)} to start` : "No estimates yet";
  return r.payback.month !== null ? `${start} · pays for itself in month ${r.payback.month}` : start;
}

function From({ m }: { m: Pick<Money, "source"> }) {
  return <span className={`text-[11px] ${m.source === "estimate" ? "text-ink-3 italic" : "text-ink-3"}`}>{SOURCE_SAYS[m.source]}</span>;
}
function Cell({ m, none }: { m: Money; none?: string }) {
  return <td className="py-1.5 pr-3 text-right tabular-nums whitespace-nowrap">{m.value === null ? <span className="text-ink-3">{none ?? "Not known"}</span> : <span className={m.value < 0n ? "text-ink" : ""}>{fmt(m.value, m.currency)}</span>}</td>;
}

const field = "rounded-[10px] border border-line bg-paper px-2.5 py-1.5 text-[13px] min-w-0";
const box = (name: string, label: string, value: string, hint?: string) => (
  <label className="grid gap-1"><span className="text-[12.5px] font-semibold">{label}</span><input name={name} defaultValue={value} inputMode="decimal" className={field} />{hint && <span className="text-[11.5px] text-ink-3">{hint}</span>}</label>
);

function EstimatesForm({ r }: { r: MoneyProfitRead }) {
  const e = r.estimates, m = (v: bigint | null) => (v === null ? "" : toInputString(v));
  return (
    <ActForm action={setEstimatesAction} submit="Keep these estimates" tone="dark" keep className="grid gap-2.5 pt-3">
      <input type="hidden" name="projectId" value={r.projectId} />
      <p className="text-[12.5px] text-ink-2">Until Xero, QuickBooks or your sales are connected, these are your own estimates, and everything worked out from them says so. Blank: not given.{e.fromPlan.length > 0 && " Figures already in your plan are filled in; change them here."}</p>
      <div className="grid gap-2.5 sm:grid-cols-2">
        <label className="grid gap-1"><span className="text-[12.5px] font-semibold">What you sell, in a few words</span><input name="item" defaultValue={e.item ?? ""} maxLength={80} placeholder="cup of coffee" className={field} /></label>
        <label className="grid gap-1"><span className="text-[12.5px] font-semibold">Currency</span><select name="currency" defaultValue={e.currency} className={field}>{CURRENCIES.filter((c) => c !== "USDC").map((c) => <option key={c}>{c}</option>)}</select></label>
        {box("price", "Price of one item", m(e.priceMinor))}
        {box("unitCost", "Cost to make one item", m(e.unitCostMinor))}
        {box("fixedMonthly", "Fixed costs a month", m(e.fixedMonthlyMinor), "Rent, staff, bills, insurance")}
        {box("salesPerMonth", "Items sold a month", e.salesPerMonth === null ? "" : String(e.salesPerMonth))}
        {box("cash", "Cash in the bank now", m(e.cashMinor))}
        {box("feePct", "Card or payment fee, % of the price", e.feeBp === null ? "" : String(e.feeBp / 100), "For example 2.9")}
      </div>
    </ActForm>
  );
}

function Raise({ r }: { r: Read }) {
  if (!r.raise.raising) return <p className="text-[13px] text-ink-2">Not raising: no capital brick in this project.</p>;
  const x = r.raise;
  return (
    <p className="text-[13px] text-ink">
      Raised <b>{shown(x.raised)}</b> of {shown(x.needed)} needed to start <From m={x.needed} /> · raising {shown(x.target)} in {x.jobs.map((j) => j.code).join(", ")} <From m={x.raised} />
    </p>
  );
}

export function MoneyProfit({ read: r, gate }: { read: MoneyProfitRead; gate: Gate }) {
  const item = r.item ?? "item";
  const p = r.perItem;
  const pays = r.payback.month !== null ? `Month ${r.payback.month}` : "Not known";
  return (
    <section id="money" aria-labelledby="money-h" className="rounded-[20px] border border-line bg-surface p-4 md:p-5 grid gap-4 min-w-0">
      <h2 id="money-h" className="text-[14px] font-semibold text-ink">Money &amp; profit</h2>

      <div className="grid gap-4 grid-cols-2 md:grid-cols-4">
        <Figure label="Cost to start, everything included" value={shown(r.start.total)} source={SOURCE_SAYS[r.start.total.source]} />
        <Figure label={r.payback.date ? `Pays for itself, about ${monthYear(r.payback.date)}` : "Pays for itself"} value={pays} source={SOURCE_SAYS.estimate} />
        <Figure label="Weeks of cash left" value={r.cash.weeklyBurn.value === null ? "Not known" : r.cash.weeks === null ? "Not running down" : String(r.cash.weeks)} source={SOURCE_SAYS.estimate} />
        <Figure label={`Profit on each ${item}, after fees`} value={p ? shown(p.profit) : "Not known"} source={SOURCE_SAYS.estimate} />
      </div>
      {r.payback.never && <p className="text-[13px] text-ink">{r.payback.never}</p>}
      <p className="text-[12.5px] text-ink-2">{r.cash.says}{r.cash.weeklyBurn.value ? ` Spending runs at ${shown(r.cash.weeklyBurn)} a week more than sales bring in.` : ""} <From m={r.cash.cash} /></p>

      <div className="grid gap-1.5 border-t border-line pt-3">
        <h3 className="text-[13px] font-semibold">Cost to start</h3>
        <ul className="grid gap-1 text-[13px]">
          <li className="flex justify-between gap-3"><span className="text-ink-2">The jobs, with Pantara&rsquo;s fee <From m={r.start.work} /></span><span className="tabular-nums">{shown(r.start.work)}</span></li>
          {r.start.deposit.value !== null && <li className="flex justify-between gap-3"><span className="text-ink-2">Deposit <From m={r.start.deposit} /></span><span className="tabular-nums">{shown(r.start.deposit)}</span></li>}
          {r.start.stock.value !== null && <li className="flex justify-between gap-3"><span className="text-ink-2">First stock <From m={r.start.stock} /></span><span className="tabular-nums">{shown(r.start.stock)}</span></li>}
          {r.start.runwayMonths > 0 && <li className="flex justify-between gap-3"><span className="text-ink-2">Cash for the first {r.start.runwayMonths === 1 ? "month" : `${r.start.runwayMonths} months`}, until it breaks even <From m={r.start.runway} /></span><span className="tabular-nums">{shown(r.start.runway)}</span></li>}
        </ul>
        <Raise r={r} />
      </div>

      <div className="grid gap-1.5 border-t border-line pt-3 min-w-0">
        <h3 className="text-[13px] font-semibold">Each month: the plan beside what happened</h3>
        <p className="text-[12px] text-ink-3">Plan: {SOURCE_SAYS.estimate}. Costs that happened: {SOURCE_SAYS.records}, money paid out on this project&rsquo;s jobs. {r.accounts.says}.</p>
        <div className="overflow-x-auto">
          <table className="text-[12.5px] w-full min-w-[560px]">
            <thead className="text-ink-3 text-left"><tr><th className="py-1 pr-3 font-medium">Month</th><th className="py-1 pr-3 font-medium text-right">Sales, plan</th><th className="py-1 pr-3 font-medium text-right">Costs, plan</th><th className="py-1 pr-3 font-medium text-right">Profit, plan</th><th className="py-1 pr-3 font-medium text-right">Sales, actual</th><th className="py-1 pr-3 font-medium text-right">Costs, actual</th><th className="py-1 pr-3 font-medium text-right">Profit, actual</th></tr></thead>
            <tbody>{r.months.map((m) => (
              <tr key={m.month} className="border-t border-line">
                <td className="py-1.5 pr-3 whitespace-nowrap">{monthName(m.month)}{!m.open && <span className="text-ink-3"> · before opening</span>}{m.ahead && <span className="text-ink-3"> · ahead</span>}</td>
                <Cell m={m.plan.sales} /><Cell m={m.plan.costs} /><Cell m={m.plan.profit} />
                <Cell m={m.actual.sales} none="Not connected" /><Cell m={m.actual.costs} none={m.ahead ? "" : undefined} /><Cell m={m.actual.profit} none="Not connected" />
              </tr>
            ))}</tbody>
          </table>
        </div>
      </div>

      <div className="grid gap-1 border-t border-line pt-3 text-[13px]">
        <h3 className="text-[13px] font-semibold">Each {item} sold</h3>
        {p ? (
          <ul className="grid gap-1">
            <li className="flex justify-between gap-3"><span className="text-ink-2">Price</span><span className="tabular-nums">{shown(p.price)}</span></li>
            <li className="flex justify-between gap-3"><span className="text-ink-2">Cost to make</span><span className="tabular-nums">{shown(p.cost)}</span></li>
            <li className="flex justify-between gap-3"><span className="text-ink-2">Card or payment fee ({p.feePct}%)</span><span className="tabular-nums">{shown(p.fee)}</span></li>
            <li className="flex justify-between gap-3 font-semibold"><span>Profit, after fees{p.pct !== null && ` (${p.pct}%)`}</span><span className="tabular-nums">{shown(p.profit)}</span></li>
            <li><From m={p.profit} /></li>
          </ul>
        ) : <p className="text-ink-2">Say the price of one {item} and what it costs to make, to see the profit on each.</p>}
      </div>

      <div className="grid gap-2 border-t border-line pt-3 text-[13px]">
        <h3 className="text-[13px] font-semibold">Each plan: spent and what it brought in</h3>
        {r.plans.length === 0 ? <p className="text-ink-2">No plans in this project yet.</p> : (
          <ul className="grid gap-2">{r.plans.map((x) => (
            <li key={x.id} className="rounded-[14px] bg-paper p-3 grid gap-1.5">
              <span className="text-ink">{x.says}</span>
              <span className="flex flex-wrap gap-x-3"><From m={x.spent} />{x.result && <span className="text-[11px] text-ink-3">Brought in: as you recorded it</span>}</span>
              {gate.ok && (
                <details><summary className="cursor-pointer tap-44 flex items-center text-[12.5px] text-ink-2">{x.result ? "Change what it brought in" : "Record what it brought in"}</summary>
                  <ActForm action={setPlanResultAction} submit="Keep it" tone="quiet" className="flex flex-wrap items-end gap-2 pt-2">
                    <input type="hidden" name="projectId" value={r.projectId} /><input type="hidden" name="planId" value={x.id} />
                    <label className="grid gap-1"><span className="text-[12px]">How many</span><input name="count" required inputMode="decimal" defaultValue={x.result ? String(x.result.count) : ""} placeholder="40" className={`${field} w-24`} /></label>
                    <label className="grid gap-1"><span className="text-[12px]">Of what</span><input name="unit" required maxLength={40} defaultValue={x.result?.unit ?? ""} placeholder="bookings" className={`${field} w-36`} /></label>
                  </ActForm>
                </details>
              )}
            </li>
          ))}</ul>
        )}
      </div>

      {r.start.missing.length > 0 && <p className="text-[12px] text-ink-3">Not given yet: {r.start.missing.join(", ")}.</p>}
      {r.otherCurrency > 0 && <p className="text-[12px] text-ink-3">{r.otherCurrency} payment{r.otherCurrency === 1 ? "" : "s"} in another currency than {r.currency} {r.otherCurrency === 1 ? "is" : "are"} not counted.</p>}
      {gate.ok
        ? <details className="border-t border-line pt-3"><summary className="cursor-pointer tap-44 flex items-center text-[13px] font-semibold text-ink">Your estimates</summary><EstimatesForm r={r} /></details>
        : <WhyNot why={gate.why} />}
    </section>
  );
}
