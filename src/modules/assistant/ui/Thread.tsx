import { fmtDateTime, type Fmt } from "@/core/when";
import Link from "next/link";
import type { thread } from "../queries";
import { Prose } from "./Prose";
import "./assistant.css";
import { ChartPart } from "@/modules/agent/ui/board/ChartPart";

/** What a source row is, in the page's words; a table's name is never shown. */
const SOURCE_WORDS: Record<string, string> = {
  jobs: "job", holds: "held funds", companies: "company", score_history: "score history", studio_plans: "Studio plan", job_drafts: "job draft",
  screens: "screen", societies: "society", projects: "project", invoices: "invoice",
};
/** A source's label without the quote or ellipsis a cut title left at its ends (`…for our wallet front "`). */
const cleanLabel = (label: string) => label.replace(/^[\s"“”…]+|[\s"“”…]+$/g, "");
export const sourceWord = (table: string) => SOURCE_WORDS[table] ?? table.replace(/_/g, " ").replace(/s$/, "");

// A conversation as the prototype's Analyst draws it: your words in a dark bubble on the right, the answer on the left with
// the rows it read under "Where that came from", each row a link to the thing it names.
export function Turns({ t, tz }: { t: NonNullable<Awaited<ReturnType<typeof thread>>>; tz: Fmt | string }) {
  return (
    <ol className="grid gap-4" aria-label="The conversation">{t.turns.map((u) => u.role === "member" ? (
      <li key={u.id} className="grid justify-items-end gap-1">
        <p className="bubble-me max-w-[85%] rounded-[20px] rounded-br-[6px] bg-ink text-paper px-4 py-2.5 text-[14px] whitespace-pre-wrap">{u.body}</p>
        <span className="text-[11.5px] text-ink-3">You · {fmtDateTime(u.created_at, tz)}</span>
      </li>
    ) : (
      <li key={u.id} className="grid grid-cols-[32px_minmax(0,1fr)] gap-3 items-start">
        <span aria-hidden className="avatar-p w-8 h-8 rounded-[10px] bg-ink text-paper grid place-items-center font-display text-[13px]">P</span>
        <div className="grid gap-2 min-w-0">
          <div className="bubble-ai rounded-[20px] rounded-tl-[6px] bg-[light-dark(#efeaff,#2a1f40)] text-[light-dark(#2a1b66,#e6e0ff)] px-4 py-3 text-[14px] leading-[1.5] break-words"><Prose text={u.body} /></div>
          {u.charts.map((c, i) => <ChartPart key={`chart-${i}`} chart={c} />)}
          {/* "Open the draft to edit it" needs a door that looks like one, not a truncated source chip (26 V-20) */}
          {u.sources.filter((s) => s.table === "job_drafts").slice(0, 2).map((s, i) => (
            <Link key={`open-${s.id}-${i}`} href={s.href} className="btn-depth btn-dark justify-self-start inline-flex items-center gap-2 min-h-10 px-5 rounded-full bg-ink text-paper text-[13.5px] font-semibold hover:opacity-90 max-w-full">
              <span className="truncate">Open the draft{cleanLabel(s.label) && <>: {cleanLabel(s.label)}</>}</span><span aria-hidden>→</span>
            </Link>
          ))}
          {u.sources.length > 0 && (
            <div className="grid gap-1.5">
              <span className="text-[11.5px] uppercase tracking-wide font-semibold text-ink-3">Where that came from</span>
              <div className="flex gap-1.5 flex-wrap text-[12px]">{u.sources.slice(0, 12).map((s, i) => <Link key={`${s.id}-${i}`} href={s.href} className="btn-depth rounded-full bg-surface border border-line px-2.5 py-1 hover:bg-sunk">{sourceWord(s.table)} · {cleanLabel(s.label)}</Link>)}{u.sources.length > 12 && <span className="text-ink-3 self-center">+{u.sources.length - 12} more rows</span>}</div>
            </div>
          )}
          <span className="text-[11.5px] text-ink-3">Assistant · {fmtDateTime(u.created_at, tz)}{u.credits > 0 && <> · {u.credits} credit{u.credits === 1 ? "" : "s"}</>}</span>
        </div>
      </li>
    ))}</ol>
  );
}
