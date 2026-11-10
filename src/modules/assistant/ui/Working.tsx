// The working beside the box (legacy/src/components/Working.tsx): a rail of dots, one step per kind of row the last answer read, each
// with up to three chips that open the row. Built only from the rows the answer kept, so it shows nothing until something is asked.
import Link from "next/link";
import type { lastWorking } from "../queries";
import { sourceWord } from "./Thread";
import "./assistant.css";

const plural = (word: string, n: number) => (n === 1 ? word : word.endsWith("s") ? word : `${word}s`);
const clean = (label: string) => label.replace(/^[\s"“”…]+|[\s"“”…]+$/g, "");

export function Working({ w }: { w: NonNullable<Awaited<ReturnType<typeof lastWorking>>> }) {
  return (
    <div className="grid gap-4 content-start min-w-0">
      <div className="flex items-center gap-3">
        <span className="text-[11.5px] font-bold uppercase tracking-[0.16em] text-oink-2">The working</span>
        <span aria-hidden className="flex-1 h-px bg-oline" />
        <span className="font-mono text-[11.5px] text-oink-2">{w.rows} {w.rows === 1 ? "row" : "rows"}</span>
      </div>
      <Link href={`/assistant/${w.threadId}`} className="grid gap-0.5 rounded-[14px] px-3 py-2 bg-[#2a1f40] hover:bg-[#33254d]">
        <span className="text-[11.5px] text-oink-2">Your last question{w.credits > 0 ? ` · ${w.credits} credit${w.credits === 1 ? "" : "s"}` : " · free"}</span>
        <span className="text-[13.5px] font-semibold text-oink line-clamp-2 break-words">{w.question}</span>
      </Link>
      <ol className="relative grid gap-1" aria-label="What the last answer read">
        <span aria-hidden className="absolute left-[5px] top-2.5 bottom-4 w-px bg-brand" />
        {w.steps.map((s) => (
          <li key={s.table} className="grid grid-cols-[11px_minmax(0,1fr)] gap-3.5 pb-3">
            <span aria-hidden className="work-dot mt-1 w-[11px] h-[11px] rounded-[4px] bg-brand relative" />
            <div className="grid gap-1.5 min-w-0">
              <span className="text-[13px] font-semibold text-oink leading-tight">Read {s.rows.length} {plural(sourceWord(s.table), s.rows.length)}</span>
              <div className="flex gap-1.5 flex-wrap">
                {s.rows.slice(0, 3).map((r, i) => (
                  <Link key={`${r.id}-${i}`} href={r.href} className="work-chip inline-flex items-center h-6 px-2.5 rounded-[8px] bg-[#2a1f40] hover:bg-[#33254d] text-oink-2 text-[11.5px] font-semibold max-w-full">
                    <span className="truncate">{clean(r.label) || sourceWord(s.table)}</span>
                  </Link>
                ))}
                {s.rows.length > 3 && <span className="self-center text-[11.5px] text-oink-2">+{s.rows.length - 3} more</span>}
              </div>
            </div>
          </li>
        ))}
      </ol>
      <span className="text-[11.5px] text-oink-2">Every chip is a row. Open one and you land on the thing itself.</span>
    </div>
  );
}
