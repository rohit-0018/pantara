import type { BoardData } from "@/core/agent/turns";
import { eyebrow } from "../BrickParts";
import { Icon } from "@/ui/icons";
import { fmt } from "@/core/money";

type Summary = Pick<BoardData, "total" | "ready" | "cost" | "weeks" | "unpriced" | "posted" | "roughWeeks"> & Partial<Pick<BoardData, "budget">>;

/** The work against the member's budget, capital aside, as the server worked it out (2026-11-08). */
function Budget({ budget }: { budget?: BoardData["budget"] }) {
  if (!budget) return null;
  const cap = fmt(BigInt(budget.minor), budget.currency);
  return budget.over
    ? <span className="text-disputed-deep font-semibold">Totals {fmt(BigInt(budget.totalMinor), budget.currency)} · over your {cap} budget</span>
    : budget.unpriced > 0 ? <span className="text-delivered-deep">{fmt(BigInt(budget.totalMinor), budget.currency)} so far · {budget.unpriced} job{budget.unpriced === 1 ? "" : "s"} unpriced</span>
    : <span className="text-verified-deep">Within your {cap} budget</span>;
}

export function BoardSummary({ board, compact }: { board: Summary; compact?: boolean }) {
  const { total, ready, cost, weeks, unpriced, posted, roughWeeks } = board;
  if (compact) return <p className="text-[12.5px] text-ink-3">{total} job{total === 1 ? "" : "s"} · {cost || "no price yet"} · {unpriced.length} unpriced · {posted} posted{board.budget && <> · <Budget budget={board.budget} /></>}</p>;
  return (
    <div className="grid gap-1.5">
    <dl className="grid grid-cols-3 rounded-[16px] bg-surface border border-line divide-x divide-line">
      {[
        ["Jobs", String(total), ready ? `${ready} can start now` : "all wait on another"],
        ["Cost", cost || "—", unpriced.length ? `${unpriced.length} without a price` : cost ? "every job priced" : "not priced yet"], // not "of total": a capital row has no price by design
        ["Time", weeks ? `${weeks} wk` : "—", weeks ? (roughWeeks ? "rough, end to end" : "about, end to end") : "not known yet"],
      ].map(([k, v, s]) => (
        <div key={k} className="px-3 py-2.5 grid gap-0.5 min-w-0">
          <dt className={eyebrow}>{k}</dt>
          <dd className="font-display font-[750] text-[17px] leading-tight truncate">{v}</dd>
          <dd className="text-[11px] text-ink-3 truncate">{s}</dd>
        </div>
      ))}
    </dl>
    {board.budget && <p className="text-[12px] px-1"><Budget budget={board.budget} /></p>}
    </div>
  );
}

// the model's why, cut only at a sentence end near 280 characters; with no sentence end in reach it stays whole (QA 2026-11-07)
const trim = (t: string, n = 280) => (t.length <= n ? t : t.slice(0, n).match(/^.*[.!?](?=\s)/s)?.[0] ?? t);

/** Why this many jobs, what it assumed and the order, as one card folded by default (client call 2026-11-07). */
export function BoardReasons({ board }: { board: Pick<BoardData, "total" | "why" | "assumed"> & Partial<Pick<BoardData, "bricks" | "insights">> }) {
  const { total, why, assumed, bricks = [] } = board;
  if (!why && !assumed && bricks.length < 2) return null;
  return (
    <details className="group rounded-[14px] border border-line bg-surface hover:border-ink/25 hover:shadow-[0_6px_18px_-14px_rgba(29,19,32,0.35)] open:bg-surface open:shadow-[0_10px_30px_-18px_rgba(29,19,32,0.3)] transition-[border-color,box-shadow] motion-reduce:transition-none">
      <summary className="list-none [&::-webkit-details-marker]:hidden cursor-pointer flex items-center gap-2.5 px-3.5 h-11 rounded-[14px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
        <span aria-hidden className="size-6 grid place-items-center rounded-full bg-sunk text-[12px] font-bold text-ink-2 transition-colors group-hover:bg-brand-soft group-hover:text-brand-deep motion-reduce:transition-none">?</span>
        <b className="text-[13.5px] font-semibold text-ink">Why {total} job{total === 1 ? "" : "s"}?</b>
        <span className="ml-auto text-[11.5px] text-ink-3 group-open:hidden">the reasons and the order</span>
        <Icon name="chevron" size={14} className="text-ink-3 group-open:rotate-180 transition-transform motion-reduce:transition-none" />
      </summary>
      <div className="arrive grid gap-3 px-3.5 pb-3.5 text-[12.5px] leading-snug text-ink-2" style={{ "--rise": "4px" } as React.CSSProperties}>
        {why && <div className="grid gap-0.5"><span className={eyebrow}>Why this many</span><p>{trim(why)}</p></div>}
        {assumed && <div className="grid gap-0.5"><span className={eyebrow}>What it assumed</span><p>{trim(assumed)}</p></div>}
        {bricks.length > 1 && (
          <div className="grid gap-1">
            <span className={eyebrow}>The order</span>
            <ol className="grid gap-0.5">
              {bricks.map((b) => (
                <li key={b.seq} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-baseline gap-2">
                  <b className="font-mono text-[11px] text-ink-3">{b.seq}</b><span className="truncate text-ink">{b.title}</span>
                  <span className="text-[11px] text-ink-3 whitespace-nowrap">{b.after.length ? `after ${b.after.map((a) => a.seq).join(", ")}` : "starts now"}</span>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </details>
  );
}
