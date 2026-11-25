// The card's "If you do nothing" fold (legacy Authored Committed): the consequence in one sentence and the dates it comes from. A quiet row
// with its clock at the right; open, the sentence and the dates side by side as small figures (user 2026-11-25: "make it more professional").
import type { Actor } from "@/core/session";
import { fmtDate } from "@/core/when";
import type { Consequence } from "../../work-consequence";

export function IfNothing({ c, actor }: { c: Consequence; actor: Actor }) {
  const over = c.days !== null && c.days < 0;
  return (
    <details className="group rounded-[14px] bg-sunk [&>summary::-webkit-details-marker]:hidden">
      <summary className="cursor-pointer list-none flex items-center gap-2 px-3 min-h-10 text-[13px] font-semibold text-ink-2 hover:text-ink rounded-[14px]">
        <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="text-ink-3 shrink-0 transition-transform duration-200 group-open:rotate-90 motion-reduce:transition-none"><path d="m9 6 6 6-6 6" /></svg>
        <span className="flex-1 min-w-0 truncate">{c.label}</span>
        {c.days !== null && <span className="shrink-0 rounded-full px-2 py-0.5 text-[11.5px] font-semibold tabular-nums" style={over ? { background: "color-mix(in srgb, var(--color-disputed) 16%, var(--color-surface))", color: "var(--color-disputed-deep)" } : { background: "var(--color-surface)", color: "var(--color-ink-2)" }}>{over ? `${-c.days}d over` : `${c.days}d left`}</span>}
      </summary>
      <div className="grid gap-3 px-3 pb-3">
        <p className="text-[13px] leading-[1.5] text-ink-2">{c.says}</p>
        <dl className="grid gap-2 grid-cols-[repeat(auto-fill,minmax(108px,1fr))]">{/* as many to a row as fit whole, the rest on the next */}
          {c.rows.map((x) => (
            <div key={x.k} className="grid gap-0.5 rounded-[10px] bg-surface px-2.5 py-2 min-w-0">
              <dt className="text-[11px] text-ink-3">{x.k}</dt>
              <dd className="text-[13px] font-semibold text-ink tabular-nums">{typeof x.v === "string" ? x.v : fmtDate(x.v, actor.settings)}</dd>
            </div>
          ))}
        </dl>
      </div>
    </details>
  );
}
