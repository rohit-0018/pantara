import type { BoardData } from "@/core/agent/turns";
import { eyebrow } from "../BrickParts";

type Summary = Pick<BoardData, "total" | "ready" | "cost" | "weeks" | "unpriced" | "posted">;

export function BoardSummary({ board, compact }: { board: Summary; compact?: boolean }) {
  const { total, ready, cost, weeks, unpriced, posted } = board;
  if (compact) return <p className="text-[12.5px] text-ink-3">{total} job{total === 1 ? "" : "s"} · {cost || "no price yet"} · {unpriced.length} unpriced · {posted} posted</p>;
  return (
    <dl className="grid grid-cols-3 rounded-[16px] bg-surface border border-line divide-x divide-line">
      {[
        ["Jobs", String(total), ready ? `${ready} can start now` : "all wait on another"],
        ["Cost", cost || "—", unpriced.length ? `${total - unpriced.length} of ${total} priced` : cost ? "every job priced" : "not priced yet"],
        ["Time", weeks ? `${weeks} wk` : "—", weeks ? "about, end to end" : "not known yet"],
      ].map(([k, v, s]) => (
        <div key={k} className="px-3 py-2.5 grid gap-0.5 min-w-0">
          <dt className={eyebrow}>{k}</dt>
          <dd className="font-display font-[750] text-[17px] leading-tight truncate">{v}</dd>
          <dd className="text-[11px] text-ink-3 truncate">{s}</dd>
        </div>
      ))}
    </dl>
  );
}
