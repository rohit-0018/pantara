"use client";
// Finished work opens in place (client call 2026-11-26, 20:19: "you have the stuff that got done, brand image designs, and if you click on
// it, you can expand it and it will show you what got done, i.e. the image. Same with websites"), with Merge beside it for work done in
// parallel (20:07; placed, not wired: Coming soon).
import { useState } from "react";
import { Soon } from "./Soon";
import { WorkResult } from "./WorkResult";

const btn = "h-8 px-3 rounded-full border border-line bg-surface text-[12.5px] font-semibold text-ink inline-flex items-center gap-1.5 cursor-pointer hover:border-ink/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

export const MERGE_ICON = <svg aria-hidden width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M4 2v4a4 4 0 0 0 4 4h4M4 14V10M10 7l3 3-3 3" /></svg>;

export function DoneResult({ workId, title, merge = true }: { workId: string; title: string; /** it was made beside other work, so it can be merged in */ merge?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="grid gap-2.5 min-w-0">
      <span className="flex items-center gap-2 flex-wrap">
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={btn}>
          <svg aria-hidden width="11" height="11" viewBox="0 0 12 12" className={`transition-transform duration-200 motion-reduce:transition-none ${open ? "rotate-180" : ""}`}><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
          {open ? "Hide" : "Show what got done"}
        </button>
        {merge && <Soon label="Merge" icon={MERGE_ICON} />}
      </span>
      {open && <WorkResult workId={workId} title={title} tall={320} />}
    </div>
  );
}
