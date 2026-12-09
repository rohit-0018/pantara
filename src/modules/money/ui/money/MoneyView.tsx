// One view of Money (legacy money/[view]/page.tsx). 2026-12-08 (the owner: "a more intuitive design"; each view opened with a sentence and
// a sub): laid out as the overview is. The view's name with its total (the top bar is the way back), the seven views as Money's segmented strip; then two
// columns, under 1280 one: the jobs behind the figure as rows in one ringed card, a press per kind, each row's reason a short chip; beside
// them the four states at a glance and, with more than one currency, the figure by currency. Paid in what is the currency cards, the
// cascade is the last payment's paper.
import { fmt } from "@/core/money";
import { CountFigure } from "@/ui/motion";
import type { MoneyBoard } from "../../money-queries";
import type { MoneyStates } from "../../state-queries";
import { isMoneyState, MONEY_STATES, type HoldRow, type MoneyState, type StateRow } from "../../queries";
import { paidPick } from "../HoldList";
import { STATE_META, reasonFor, outsideReason } from "./reasons";
import { stateBy, MORE_VIEWS } from "./Stands";
import { PaidInWhat } from "./PaidInWhat";
import { Cascade } from "./Cascade";
import { ViewBook, type BookRow } from "./ViewBook";
import { ViewTabs, StatesCard, ByCurrency, EmptyCard } from "./ViewParts";
import { CHIP, plural, type Reason, type ReasonTone } from "./tones";

export const MONEY_VIEWS = [...MONEY_STATES, ...MORE_VIEWS.map((v) => v.id)] as const;
export type MoneyViewId = (typeof MONEY_VIEWS)[number];
export const isMoneyView = (x: unknown): x is MoneyViewId => typeof x === "string" && (MONEY_VIEWS as readonly string[]).includes(x);
const EMPTY: Record<MoneyState, string> = { owed: "Nothing owed to you", owing: "Nothing you owe", held: "Nothing held", settled: "Nothing settled yet" };
/** yours to move first, then a dispute, then a wait, then what is done */
const FIRST: Record<ReasonTone, number> = { you: 0, late: 1, wait: 2, done: 3 };

type Who = { name: string | null; face: string | null };
/** The other side of a hold, and which way the money goes with them. */
const sideOf = (h: Pick<HoldRow, "iAmPayer" | "payer_name" | "payer_face" | "payee_name" | "payee_face">, alongside = false): BookRow["who"] => {
  const o: Who = h.iAmPayer ? { name: h.payee_name, face: h.payee_face } : { name: h.payer_name, face: h.payer_face };
  return o.name ? { name: o.name, face: o.face, way: alongside ? "With" : h.iAmPayer ? "To" : "From" } : null;
};

/** Per currency, summed; never across. */
const sumBy = <T,>(rows: T[], cur: (r: T) => string, v: (r: T) => bigint) => {
  const by: Record<string, bigint> = {}, n: Record<string, number> = {};
  for (const r of rows) { const c = cur(r); by[c] = (by[c] ?? 0n) + v(r); n[c] = (n[c] ?? 0) + 1; }
  return { by, n };
};

export function MoneyView({ view, d, s }: { view: MoneyViewId; d: MoneyBoard; s: MoneyStates }) {
  const f = { ...d.fields, ...s.fields };
  const field = (jobId: string) => (f[jobId]?.name ? [f[jobId]!.name] : []);
  const hold = (h: HoldRow, chip: Reason, group: string, amount: bigint, w = false): BookRow & { currency: string; minor: bigint } =>
    ({ key: h.id, href: `/jobs/${h.code}`, title: h.title, who: sideOf(h, w), meta: field(h.job_id), amount: fmt(amount, h.currency), chip, group, currency: h.currency, minor: amount });
  const pending = [
    ...s.outside.map((o) => {
      const chip = outsideReason(o);
      const them = o.iAmPoster ? o.holder_name : o.poster_name;
      return { key: o.job_id, href: `/jobs/${o.code}`, title: o.title, who: them ? { name: them, face: null, way: o.iAmPoster ? "To" as const : "From" as const } : null,
        meta: [...field(o.job_id), ...(o.upfrontPct > 0 ? [`${o.upfrontPct}% up front`] : [])], amount: fmt(o.price, o.currency), chip, group: "Paid outside", currency: o.currency, minor: o.price };
    }),
    ...d.frozen.map((h) => hold(h, { say: "In dispute", tone: "late" }, "Frozen", h.amount)),
    ...d.beingSent.map((h) => hold(h, { say: "Being confirmed", tone: "wait" }, "Being confirmed", paidPick(h))),
    ...d.refundPendingRows.map((h) => hold(h, { say: "Coming back", tone: "wait" }, "Coming back", h.amount, true)),
  ];
  const count = (v: MoneyViewId) => (isMoneyState(v) ? s.states[v].n : v === "assets" ? d.positions.length : v === "cascade" ? d.cascade?.parts.length ?? 0
    : s.outside.length + d.frozen.length + d.n.beingSent + d.refundPendingRows.length);
  const name = (v: MoneyViewId) => (isMoneyState(v) ? STATE_META[v].name : MORE_VIEWS.find((x) => x.id === v)!.name);
  const figs = Object.fromEntries(MONEY_STATES.map((k) => [k, { by: stateBy(d, s, k), n: s.states[k].n }])) as Record<MoneyState, { by: Record<string, bigint>; n: number }>;

  // the heading's total: the view's figure in its lead currency, any other currency as a chip beside it
  const pend = sumBy(pending, (r) => r.currency, (r) => r.minor);
  const by: Record<string, bigint> | null = isMoneyState(view) ? figs[view].by : view === "pending" ? pend.by : view === "cascade" ? (d.cascade ? { [d.cascade.currency]: d.cascade.amount } : {}) : null;
  const rank = (c: string) => { const i = d.currencies.indexOf(c); return i < 0 ? 99 : i; };
  const all = by ? Object.entries(by).filter(([, v]) => v !== 0n).sort(([a], [b]) => rank(a) - rank(b)) : [];
  const total = by ? (all[0] ? fmt(all[0][1], all[0][0]) : fmt(0n, d.lead?.currency ?? "GBP")) : String(d.positions.length);
  const chips = [
    ...(isMoneyState(view) || view === "pending" ? [plural(count(view), "job")] : view === "cascade" && d.cascade ? [plural(d.cascade.parts.length, "part")] : []),
    ...(all.length > 1 ? [`and ${all.slice(1).map(([c, v]) => fmt(v, c)).join(", ")}`] : []),
  ];

  const rows: BookRow[] | null = isMoneyState(view) ? s.states[view].rows.map((h: StateRow) => { const chip = reasonFor(view, h); return hold(h, chip, chip.say, h.shown); })
    : view === "pending" ? pending : null;
  const groups = !rows ? [] : view === "pending"
    ? ["Paid outside", "Frozen", "Being confirmed", "Coming back"].map((key) => ({ key, n: rows.filter((r) => r.group === key).length })).filter((g) => g.n > 0)
    : [...new Map(rows.map((r) => [r.group, r.chip.tone])).entries()].sort(([, a], [, z]) => FIRST[a] - FIRST[z])
      .map(([key]) => ({ key, n: rows.filter((r) => r.group === key).length }));
  const shownOf = isMoneyState(view) && s.states[view].n > s.states[view].rows.length ? `Largest ${s.states[view].rows.length} of ${s.states[view].n}` : undefined;
  const side = isMoneyState(view) ? { by: figs[view].by, n: s.states[view].nBy } : view === "pending" ? pend : null;

  return (
    // the page walks in as the overview does: the head, the views, then the columns
    <div className="grid gap-8 pt-2 min-w-0">
      <header className="arrive grid min-w-0">
        <div className="flex items-center gap-x-3 gap-y-2 flex-wrap min-w-0">
          <h1 className="font-display font-[800] text-[28px] md:text-[32px] tracking-[-0.035em] leading-none">{name(view)} <span className="text-ink-3 tabular-nums"><CountFigure text={total} /></span></h1>
          {chips.map((c) => <span key={c} className={`${CHIP} bg-sunk text-ink-2`}>{c}</span>)}
        </div>
      </header>
      <div className="arrive" style={{ "--delay": "40ms" } as React.CSSProperties}><ViewTabs at={view} views={MONEY_VIEWS.map((v) => ({ id: v, name: name(v), n: count(v) }))} /></div>
      <div className="arrive grid gap-7 xl:grid-cols-[minmax(0,1fr)_360px] items-start min-w-0" style={{ "--delay": "80ms" } as React.CSSProperties}>
        <div className="grid gap-4 content-start min-w-0">
          {rows && (rows.length === 0
            ? <EmptyCard title={isMoneyState(view) ? EMPTY[view] : "Nothing still to come"} next={isMoneyState(view) && view !== "owing" ? { label: "Find work", href: "/market" } : undefined} />
            : <ViewBook label={name(view)} rows={rows.map(({ key, href, title, who, meta, amount, chip, group }) => ({ key, href, title, who, meta, amount, chip, group }))} groups={groups} foot={shownOf} />)}
          {view === "assets" && (d.positions.length ? <PaidInWhat d={d} heading={false} /> : <EmptyCard title="Nothing in play yet" next={{ label: "Find work", href: "/market" }} />)}
          {view === "cascade" && <Cascade c={d.cascade} />}
        </div>
        <aside aria-label="Your money at a glance" className="grid gap-4 content-start min-w-0">
          <StatesCard at={view} figs={figs} order={d.currencies} />
          {side && <ByCurrency by={side.by} n={side.n} order={d.currencies} />}
        </aside>
      </div>
    </div>
  );
}
