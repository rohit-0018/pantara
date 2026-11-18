"use client";
// Quick find: ⌘K or Ctrl+K from any page opens every place, grouped by what you came to do, narrowed as you type. Enter on a
// typed query searches it on /search; Escape or a click outside closes. Places only: the hits live on /search.
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { filterPlaces } from "./places";
import { Places } from "./PlacesList";

const OPEN_EVENT = "quickfind:open";

/** The rail's All: opens the places over the page, as the prototype's palette does; a new tab, or no script, still gets /search. */
export function OpenAll({ className, children }: { className?: string; children: React.ReactNode }) {
  return <a href="/search" className={className} aria-haspopup="dialog" onClick={(e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault(); window.dispatchEvent(new Event(OPEN_EVENT));
  }}>{children}</a>;
}

export function QuickFind({ locked = {} }: { /** places a new company has not opened yet, each with how it opens (../unlock) */ locked?: Record<string, string> }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null); // what had focus before it opened; it gets it back on close (25 X-2)
  const router = useRouter();
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen((o) => !o); setQ(""); }
      else if (e.key === "Escape") setOpen(false);
    };
    const show = () => { setOpen(true); setQ(""); };
    window.addEventListener("keydown", k); window.addEventListener(OPEN_EVENT, show);
    return () => { window.removeEventListener("keydown", k); window.removeEventListener(OPEN_EVENT, show); };
  }, []);
  useEffect(() => {
    if (!open) return;
    opener.current = document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null;
    input.current?.focus();
    const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; const o = opener.current; opener.current = null; if (o?.isConnected) o.focus(); };
  }, [open]);
  if (!open) return null;
  const groups = filterPlaces(q);
  const close = () => setOpen(false);
  return (
    <div className="fixed inset-0 z-[90] grid place-items-start justify-items-center p-3 md:p-6 overflow-y-auto" style={{ background: "rgba(22,12,39,.5)" }} onClick={close}>
      <div ref={panel} role="dialog" aria-modal="true" aria-label="Quick find" className="w-full max-w-[1080px] rounded-[40px] bg-paper p-5 md:p-8 grid gap-6 my-auto" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => trapTab(e, panel.current)}>
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="grid gap-1 min-w-0">
            <h2 className="font-display font-[800] text-[26px] md:text-[36px] leading-[0.95] tracking-[-0.04em]">Everywhere you can get to</h2>
            <p className="text-[13px] text-ink-2">Grouped by what you came to do. Type to narrow; Enter searches everything.</p>
          </div>
          <button type="button" onClick={close} aria-label="Close" className="w-10 h-10 rounded-full bg-surface grid place-items-center text-ink hover:bg-sunk">
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" /></svg>
          </button>
        </div>
        <form role="search" onSubmit={(e) => { e.preventDefault(); const t = q.trim(); if (!t) return; close(); router.push(`/search?q=${encodeURIComponent(t)}`); }}
          className="flex items-center gap-2 rounded-full bg-surface pl-5 pr-2 h-14 focus-within:ring-2 focus-within:ring-brand">
          <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="text-ink-3 shrink-0"><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" strokeLinecap="round" /></svg>
          <input ref={input} style={{ outline: "none" }} /* the pill carries the ring */ value={q} onChange={(e) => setQ(e.target.value)} maxLength={120} aria-label="Find a place" placeholder="A place, a company, a job, a word" className="flex-1 min-w-0 bg-transparent outline-none text-[17px] text-ink placeholder:text-ink-3" />
          <span className="hidden sm:inline font-mono text-[11px] text-ink-3 pr-3">Enter to search</span>
        </form>
        {groups.length ? <Places groups={groups} onOpen={close} locked={locked} /> : <p className="text-[13.5px] text-ink-2">No place is called that. Press Enter to search companies, jobs, societies, the Wire and your messages for it.</p>}
      </div>
    </div>
  );
}

/** Tab and Shift+Tab go round inside the dialog instead of reaching the page behind it (25 X-2). */
export function trapTab(e: { key: string; shiftKey: boolean; preventDefault: () => void }, root: HTMLElement | null) {
  if (e.key !== "Tab" || !root) return;
  const els = Array.from(root.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'));
  if (!els.length) return;
  const first = els[0]!, last = els[els.length - 1]!, at = document.activeElement;
  if (e.shiftKey && (at === first || !root.contains(at))) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && (at === last || !root.contains(at))) { e.preventDefault(); first.focus(); }
}
