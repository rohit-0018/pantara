"use client";
// Quick find: ⌘K or Ctrl+K from any page, or the rail's All, opens the navigation's places as a progression (./Stages: what you have from
// the first day, what your first job, money and confirmed job open, what is coming, then your account), narrowed as you type. Enter on a
// typed query searches it on /search; Escape or a click outside closes. Places only: the hits live on /search.
import { startTransition, useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { filterPlaces } from "./places";
import { Stages } from "./Stages";
import { PinsContext } from "./PinToggle";
import { togglePin, writePins, type Pins } from "@/ui/nav-places";
import { PINS_COOKIE } from "@/ui/rail-cookie";

const OPEN_EVENT = "quickfind:open";

/** The rail's All: opens the places over the page, as the prototype's palette does; a new tab, or no script, still gets /search. */
export function OpenAll({ className, title, children }: { className?: string; title?: string; children: React.ReactNode }) {
  return <a href="/search" className={className} title={title} aria-haspopup="dialog" onClick={(e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault(); window.dispatchEvent(new Event(OPEN_EVENT));
  }}>{children}</a>;
}

export function QuickFind({ locked = {}, pins = null }: { /** places a new company has not opened yet, each with how it opens (../unlock) */ locked?: Record<string, string>; /** what the viewer pinned to the rail (ui/rail); none without a company, whose rail is fixed */ pins?: Pins | null }) {
  const [open, setOpen] = useState(false);
  // a pin pressed here shows at once; the cookie keeps it and the refresh draws the rail with it
  const [mine, setMine] = useState<Pins | null>(null);
  const now = mine ?? pins;
  const [q, setQ] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null); // what had focus before it opened; it gets it back on close (25 X-2)
  const router = useRouter();
  // the panel paints at once and its places fill in on the next frame, in a transition that yields: rendering every tile inside the key
  // press held the open back (about 120 ms of script on a slow machine; the user, 2026-12-03: "fix the lag in animation")
  const [full, setFull] = useState(false);
  useEffect(() => {
    if (!open) return;
    const f = requestAnimationFrame(() => startTransition(() => setFull(true)));
    return () => cancelAnimationFrame(f);
  }, [open]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen((o) => !o); setFull(false); setQ(""); }
      else if (e.key === "Escape") { setOpen(false); setFull(false); }
    };
    const show = () => { setOpen(true); setFull(false); setQ(""); };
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
  // steady callbacks, so the tiles (memo) draw again only when their own props change
  const close = useCallback(() => { setOpen(false); setFull(false); }, []);
  const toggle = useCallback((href: string) => {
    if (!now) return;
    const next = togglePin(now, href);
    setMine(next);
    document.cookie = `${PINS_COOKIE}=${writePins(next)}; path=/; max-age=31536000; samesite=lax`;
    // the rail is drawn by the server from the cookie: its refresh waits until the pin's own animation (380 ms) has played, then runs in a
    // transition, instead of landing in the middle of it
    window.setTimeout(() => startTransition(() => router.refresh()), 420);
  }, [now, router]);
  if (!open) return null;
  const groups = filterPlaces(q);
  return (
    <div className="qf-veil fixed inset-0 z-[90] grid place-items-start justify-items-center p-3 md:p-6 overflow-y-auto" onClick={close}>
      <div ref={panel} role="dialog" aria-modal="true" aria-label="Quick find" className="qf-panel w-full max-w-[1080px] rounded-[40px] bg-paper p-5 md:p-8 grid gap-6 my-auto" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => { trapTab(e, panel.current); arrows(e, panel.current, input.current); }}>
        <div className="flex items-start justify-between gap-4">
          {/* the title alone (user 2026-11-25): the box under it says what it does, and its keys say how */}
          <h2 className="min-w-0 font-display font-[800] text-[26px] md:text-[36px] leading-[0.95] tracking-[-0.04em]">Everywhere you can get to</h2>
          <button type="button" onClick={close} aria-label="Close" className="shrink-0 w-10 h-10 rounded-full bg-surface grid place-items-center text-ink shadow-[var(--lift-1)] hover:bg-sunk motion-safe:transition-transform hover:rotate-90 focus-visible:outline-2 focus-visible:outline-ink">
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" /></svg>
          </button>
        </div>
        <form role="search" onSubmit={(e) => { e.preventDefault(); const t = q.trim(); if (!t) return; close(); router.push(`/search?q=${encodeURIComponent(t)}`); }}
          className="search-box qf-box sticky top-0 z-10 flex items-center gap-2 rounded-full bg-surface pl-5 pr-2 h-14 focus-within:ring-2 focus-within:ring-brand">
          <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="text-ink-3 shrink-0"><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" strokeLinecap="round" /></svg>
          <input ref={input} style={{ outline: "none" }} /* the pill carries the ring */ value={q} onChange={(e) => setQ(e.target.value)} maxLength={120} aria-label="Find a place" placeholder="A place, a company, a job, a word" className="flex-1 min-w-0 bg-transparent outline-none text-[17px] text-ink placeholder:text-ink-3" />
          <span className="hidden sm:flex items-center gap-1.5 text-[11.5px] text-ink-3 pr-3"><kbd className="qf-key">↑↓</kbd> move{q.trim() ? <> <kbd className="qf-key">Enter</kbd> search</> : null} <kbd className="qf-key">Esc</kbd> close</span>
        </form>
        {!full ? <div aria-hidden className="min-h-[60vh]" /> : groups.length ? <PinsContext.Provider value={now ? { pins: now, toggle } : null}><Stages q={q} locked={locked} onOpen={close} /></PinsContext.Provider> : <p className="text-[13.5px] text-ink-2">No place is called that. Press Enter to search companies, jobs, societies, the Wire and your messages for it.</p>}
      </div>
    </div>
  );
}

/** The arrows walk the places as the eye reads them: down from the box to the first, left and right along a row, up and down to the
 *  nearest place in the next row; up from the first row goes back to the box. */
function arrows(e: React.KeyboardEvent, root: HTMLElement | null, box: HTMLInputElement | null) {
  if (!root || !["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight"].includes(e.key)) return;
  const tiles = Array.from(root.querySelectorAll<HTMLElement>("[data-place]")); if (!tiles.length) return;
  const at = tiles.indexOf(document.activeElement as HTMLElement);
  if (at < 0) { if (e.key === "ArrowDown" && document.activeElement === box) { e.preventDefault(); tiles[0]!.focus(); } return; }
  e.preventDefault();
  if (e.key === "ArrowLeft" || e.key === "ArrowRight") { tiles[Math.max(0, Math.min(tiles.length - 1, at + (e.key === "ArrowRight" ? 1 : -1)))]!.focus(); return; }
  const r = tiles[at]!.getBoundingClientRect(), down = e.key === "ArrowDown", cx = r.left + r.width / 2;
  const next = tiles.map((t) => t.getBoundingClientRect()).map((b, i) => ({ i, b })).filter(({ b }) => (down ? b.top > r.bottom - 4 : b.bottom < r.top + 4));
  if (!next.length) { if (!down) box?.focus(); return; }
  const row = down ? Math.min(...next.map((x) => x.b.top)) : Math.max(...next.map((x) => x.b.top));
  const best = next.filter((x) => Math.abs(x.b.top - row) < 4).sort((a, z) => Math.abs(a.b.left + a.b.width / 2 - cx) - Math.abs(z.b.left + z.b.width / 2 - cx))[0]!;
  tiles[best.i]!.focus();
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
