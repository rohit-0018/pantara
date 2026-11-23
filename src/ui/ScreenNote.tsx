"use client";
// What can be done on this screen and what its words mean, a press away from the top bar (design/21: the notes no longer take a
// row on every page). Read from the same guide the assistant answers from (modules/assistant/guide.ts), so the two never disagree.
// The body is rendered only while open: hidden text would otherwise sit before the page's own words in the document. It is the top bar's
// one help control (client call 2026-11-07, 30:35: no two top buttons for one purpose): asking the assistant about the page is inside it,
// and the Ask button at the bottom right opens the assistant everywhere.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { guideFor } from "@/modules/assistant/guide";
import { AskHere } from "./AskHere";

export function ScreenNote() {
  const path = usePathname();
  const [openAt, setOpenAt] = useState<string | null>(null); // open on the path it was opened on, so moving on closes it
  const open = !!path && openAt === path;
  const setOpen = (v: boolean | ((o: boolean) => boolean)) => setOpenAt((typeof v === "function" ? v(open) : v) ? path : null);
  const [missing, setMissing] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { const id = requestAnimationFrame(() => setMissing(!!document.querySelector("[data-not-found]"))); return () => cancelAnimationFrame(id); }, [path]); // a page that is not there has no notes
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpenAt(null); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpenAt(null); };
    document.addEventListener("mousedown", away); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", away); document.removeEventListener("keydown", esc); };
  }, [open]);
  const g = path ? guideFor(path) : null;
  if (!g || missing) return null;
  return (
    <div ref={box}>
      <button type="button" aria-expanded={open} aria-label={open ? "Close the notes on this screen" : "Open the notes on this screen"} onClick={() => setOpen((o) => !o)}
        className={`inline-flex items-center gap-1.5 h-8 px-2 sm:px-3 rounded-full text-[12.5px] cursor-pointer ${open ? "bg-ink text-paper" : "bg-sunk text-ink-2 hover:text-ink"}`}>
        <span aria-hidden className="w-4 h-4 rounded-full border border-current grid place-items-center text-[10px] font-bold">?</span><span className="hidden sm:inline">What is this page?</span>
      </button>
      {open && (
        <div className="absolute z-40 right-4 md:right-6 top-full mt-1 w-[min(760px,calc(100vw-2rem))] rounded-[20px] bg-surface border border-line p-5 text-[13px] text-ink-2 grid gap-4">
          <div><div className="font-display font-[800] text-[18px] text-ink tracking-[-0.02em]">{g.name}</div><p className="mt-1">{g.what}</p></div>
          <div className="grid md:grid-cols-3 gap-4">
            <div>
              <div className="text-[11px] uppercase tracking-wide text-ink-3 font-semibold">You can</div>
              <ul className="mt-1 grid gap-0.5 list-disc pl-4">{g.can.map((c) => <li key={c}>{c}</li>)}</ul>
            </div>
            {g.states && (
              <div>
                <div className="text-[11px] uppercase tracking-wide text-ink-3 font-semibold">The words</div>
                <dl className="mt-1 grid gap-0.5">{Object.entries(g.states).map(([k, v]) => <div key={k}><dt className="inline font-semibold text-ink">{k}</dt><dd className="inline"> · {v}</dd></div>)}</dl>
              </div>
            )}
            <div>
              <div className="text-[11px] uppercase tracking-wide text-ink-3 font-semibold">From here</div>
              <div className="mt-1 flex gap-x-3 gap-y-1 flex-wrap">{(g.next ?? []).filter((n) => !n.includes(":")).map((n) => { const to = guideFor(n); return to ? <Link key={n} className="underline" href={n}>{to.name}</Link> : null; })}</div>
            </div>
          </div>
          <div className="flex items-center justify-between gap-3 flex-wrap border-t border-line pt-3">
            <span className="text-[12.5px]">A question about this page is free.</span>
            <AskHere onOpen={() => setOpenAt(null)} className="inline-flex items-center gap-2 h-8 px-3.5 rounded-full bg-ink text-paper text-[12.5px] font-semibold" />
          </div>
        </div>
      )}
    </div>
  );
}
