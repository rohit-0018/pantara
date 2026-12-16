import type { BoardData } from "@/core/agent/turns";
import { eyebrow } from "../BrickParts";
import { fmt } from "@/core/money";
import { WhyJobs, type WhyData } from "./WhyJobs";

type Summary = Pick<BoardData, "total" | "ready" | "cost" | "weeks" | "unpriced" | "posted" | "roughWeeks"> & Partial<Pick<BoardData, "budget" | "costSplit">>;

/** The work against the member's budget, capital aside, as the server worked it out (2026-11-08). */
function Budget({ budget }: { budget?: BoardData["budget"] }) {
  if (!budget) return null;
  const cap = fmt(BigInt(budget.minor), budget.currency);
  return budget.apart ? <span className="text-ink-2">Budget {cap} · work priced in {budget.apart}, not compared</span>
    : budget.over
    ? <span className="text-disputed-deep font-semibold">Totals {fmt(BigInt(budget.totalMinor), budget.currency)} · over your {cap} budget</span>
    : budget.unpriced > 0 ? <span className="text-delivered-deep">{fmt(BigInt(budget.totalMinor), budget.currency)} so far · {budget.unpriced} job{budget.unpriced === 1 ? "" : "s"} unpriced</span>
    : <span className="text-verified-deep">Within your {cap} budget</span>;
}

export function BoardSummary({ board, compact }: { board: Summary; compact?: boolean }) {
  const { total, ready, cost, weeks, unpriced, posted, roughWeeks } = board;
  if (compact) return <p className="text-[12.5px] text-ink-3">{total} job{total === 1 ? "" : "s"} · {cost ? <span title={board.costSplit}>{cost} with fee</span> : "no price yet"} · {unpriced.length} unpriced · {posted} posted{board.budget && <> · <Budget budget={board.budget} /></>}</p>;
  return (
    <div className="grid gap-1.5">
    <dl className="grid grid-cols-3 rounded-[16px] bg-surface border border-line divide-x divide-line">
      {[
        ["Jobs", String(total), ready ? `${ready} can start now` : "all wait on another"],
        ["Cost", cost || "—", [board.costSplit, unpriced.length ? `${unpriced.length} without a price` : cost ? "every job priced" : "not priced yet"].filter(Boolean).join(" · ")], // with Pantara's fee, as every total (Checklist 28) // not "of total": a capital row has no price by design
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

// a sentence that argues how many jobs there are is not shown, even on a plan cut before the client asked for none (QA 2026-11-14)
const COUNT = /\b(?:one|a|two) (?:fewer|more|less)\b|\b(?:fewer|more) (?:jobs|rows)\b|\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve) jobs?\s*(?:because|since|:|,)|\bthis many\b/i;
const plainOf = (t?: string) => (t ?? "").trim().split(/(?<=[.!?])\s+/).map((x) => x.trim()).filter((x) => x && !COUNT.test(x)).join(" ");

/** What the plan rests on, handed to the card as plain data: the answers, what was assumed, what was left out, the budget and what can start (QA 2026-11-14). */
export function BoardReasons({ board, links = true, ask = links, changeHref }: { /** off the Studio: where Change it takes the member, the plan's own conversation (Checklist 27) */ changeHref?: string; /** false off the canvas, where no job opens in place */ links?: boolean; /** the Studio's composer is on the page */ ask?: boolean; board: Pick<BoardData, "total" | "why" | "assumed"> & Partial<Pick<BoardData, "bricks" | "insights" | "basis" | "trade" | "budget">> }) {
  const { why, assumed, bricks = [], basis, trade, budget } = board;
  const summary = basis ? basis.summary : plainOf(why);
  const old = basis ? "" : plainOf(assumed);
  if (!summary && !old && !basis?.answers.length && !basis?.assumptions.length && !trade && bricks.length < 2) return null;
  const now = bricks.filter((b) => !b.after.length && !b.capital?.locked).map((b) => b.seq);
  const total = budget ? BigInt(budget.totalMinor) : 0n, cap = budget ? BigInt(budget.minor) : 0n;
  const d: WhyData = {
    summary, trade, old, links, ask, ...(changeHref && { changeHref }),
    jobs: Object.fromEntries(bricks.map((b) => [b.seq, { title: b.title, solid: b.capital ? "var(--color-gold)" : b.hue.solid }])),
    answers: (basis?.answers ?? []).map((a) => ({ n: a.answer, q: basis!.brief[a.answer - 1]?.q ?? "", a: basis!.brief[a.answer - 1]?.a ?? "", effect: a.effect, rows: a.rows })),
    assumptions: basis?.assumptions ?? [], leftOut: basis?.leftOut ?? [],
    ...(budget && !budget.apart && { budget: { budget: fmt(cap, budget.currency), total: fmt(total, budget.currency), over: budget.over, sofar: budget.unpriced > 0, share: cap > 0n ? Number((total * 1000n) / cap) / 1000 : 0 } }),
    ...(bricks.length > 1 && { start: { now, waits: bricks.filter((b) => b.after.length).map((b) => ({ seq: b.seq, after: b.after.map((a) => a.seq) })) } }),
  };
  return <WhyJobs d={d} />;
}
