// The card's "If you do nothing" fold (legacy Authored Committed): the consequence in one sentence and the dates it comes from.
import type { Actor } from "@/core/session";
import { fmtDate } from "@/core/when";
import type { Consequence } from "../../work-consequence";

export function IfNothing({ c, actor }: { c: Consequence; actor: Actor }) {
  return (
    <details className="group [&>summary::-webkit-details-marker]:hidden">
      <summary className="cursor-pointer list-none inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-ink-2 min-h-8">
        <span aria-hidden className="text-ink-3 transition-transform group-open:rotate-90">›</span>
        <span className="underline underline-offset-[3px] decoration-line">{c.label}</span>
        {c.days !== null && <span className="font-mono text-[11.5px]" style={{ color: c.days < 0 ? "var(--color-disputed-deep)" : "var(--color-ink-3)" }}>{c.days < 0 ? `${-c.days}d over` : `${c.days}d`}</span>}
      </summary>
      <div className="grid gap-2 pt-1.5">
        <p className="text-[13px] leading-[1.5]">{c.says}</p>
        <dl className="rounded-[10px] bg-sunk text-[12px]">
          {c.rows.map((x) => (
            <div key={x.k} className="flex justify-between gap-3 px-3 py-1.5 border-b border-line-2 last:border-0">
              <dt className="text-ink-3">{x.k}</dt>
              <dd className="font-mono text-right">{typeof x.v === "string" ? x.v : fmtDate(x.v, actor.settings)}</dd>
            </div>
          ))}
        </dl>
      </div>
    </details>
  );
}
