"use client";
// The rail's places as the prototype draws them (legacy/src/components/Nav.tsx): numbered tiles, the active one filled in the
// place's own hue, a count badge where something waits. ⌘0 goes Home, ⌘1–⌘7 jump to the numbered places.
// A place a new company has not opened yet (modules/search/unlock) shows dimmed under a small lock; pressing it says how it opens, with
// the way to the first steps on Home and "Show everything". A place that has just opened wears a "New" dot until it is visited (kept in
// this browser: nothing is stored for it).
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Icon, type IconName } from "./icons";
import { guideFor } from "@/modules/assistant/guide";
import { NavChoice } from "@/modules/search/ui/NavChoice";
import { parentRoute } from "./parent-route";
import { useUp } from "./UpLink";
import { ActiveSlide } from "./fx/ActiveSlide";
import { OPEN_ASSISTANT } from "./assistant-event";

export type RailPlace = { n: string; label: string; href: string; icon: IconName };

// one hue for the rail (2026-10-28): the active place is persimmon with ink on it (design/11: white on persimmon fails AA),
// and no place wears its own colour any more — colour on the rail meant nothing a member could use

/** the places this browser has seen open, so one that opens later can say "New" until it is visited */
const SEEN = "pantara-opened";
const SEEN_CHANGED = "pantara-opened-changed";
const readSeen = () => { try { return localStorage.getItem(SEEN) ?? ""; } catch { return ""; } };
const watchSeen = (cb: () => void) => {
  window.addEventListener(SEEN_CHANGED, cb); window.addEventListener("storage", cb);
  return () => { window.removeEventListener(SEEN_CHANGED, cb); window.removeEventListener("storage", cb); };
};
const seenSet = (raw: string): Set<string> | null => {
  try { const v: unknown = JSON.parse(raw); return Array.isArray(v) ? new Set(v.filter((x): x is string => typeof x === "string")) : null; } catch { return null; }
};

export function Lock({ className }: { className?: string }) {
  return <svg aria-hidden width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className={className}><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>;
}

export function RailNav({ places, badges = {}, locked = {}, from = 0 }: { places: readonly RailPlace[]; badges?: Record<string, number>; /** a place not open yet, with how it opens */ locked?: Record<string, string>; /** the first tile's place in the rail's fold-away sequence (ui/RailFrame) */ from?: number }) {
  const path = usePathname() ?? "/";
  const router = useRouter();
  // the note remembers the page it was opened on, so going to another page simply stops showing it
  const [note, setNote] = useState<{ href: string; top: number; left: number; at: string } | null>(null);
  const noteRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === "0") { e.preventDefault(); router.push("/"); return; }
      const n = Number(e.key);
      if (n >= 1 && n <= places.length) { e.preventDefault(); if (!locked[places[n - 1]!.href]) router.push(places[n - 1]!.href); }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [places, router, locked]);
  // "New": an open place this browser has not seen open before. The first time, everything open now counts as seen; a visit clears it.
  // The list lives in this browser (an external store): read through React, written by the effect below, never copied into state.
  const raw = useSyncExternalStore(watchSeen, readSeen, () => "");
  const open = useMemo(() => places.map((p) => p.href).filter((h) => !locked[h]), [places, locked]);
  const fresh = useMemo(() => { const seen = seenSet(raw); return new Set(seen ? open.filter((h) => !seen.has(h)) : []); }, [raw, open]);
  useEffect(() => {
    const here = (h: string) => (h === "/" ? path === "/" : path === h || path.startsWith(`${h}/`));
    const known = seenSet(readSeen()) ?? new Set(open);
    for (const h of open) if (here(h)) known.add(h); // visited: no longer new
    const next = JSON.stringify([...known]);
    if (next === readSeen()) return;
    try { localStorage.setItem(SEEN, next); window.dispatchEvent(new Event(SEEN_CHANGED)); } catch { /* private mode: no dots, nothing breaks */ }
  }, [open, path]);
  // the note closes on a press outside it, on Escape, and when the page changes
  useEffect(() => {
    if (!note) return;
    const out = (e: PointerEvent) => { const t = e.target as HTMLElement; if (!noteRef.current?.contains(t) && !t.closest?.("[data-locked-place]")) setNote(null); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setNote(null); };
    window.addEventListener("pointerdown", out); window.addEventListener("keydown", esc);
    return () => { window.removeEventListener("pointerdown", out); window.removeEventListener("keydown", esc); };
  }, [note]);
  const tile = "rail-item relative grid justify-items-center gap-0.5 py-2 rounded-[14px] transition-colors";
  const shown = note && note.at === path ? places.find((p) => p.href === note.href) : null;
  return (
    <nav aria-label="Places" className="grid gap-1 w-full px-2">
      {places.map((p, i) => {
        const active = p.href === "/" ? path === "/" : path === p.href || path.startsWith(`${p.href}/`);
        const badge = badges[p.href] ?? 0;
        const why = locked[p.href];
        if (why) {
          return (
            <button key={p.href} type="button" data-locked-place aria-expanded={shown?.href === p.href} aria-label={`${p.label}, not open yet. ${why}`}
              onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); setNote((n) => (n?.href === p.href && n.at === path ? null : { href: p.href, top: r.top, left: r.right + 10, at: path })); }}
              className={`${tile} cursor-pointer hover:bg-[color-mix(in_srgb,var(--color-ink)_6%,transparent)]`} style={{ color: "var(--color-ink-3)", "--i": from + i } as React.CSSProperties}>
              {/* only the icon fades: the words keep the muted ink, which still meets contrast (a faded label failed axe at 2.5:1) */}
              <span aria-hidden className="text-[9.5px] font-mono">{p.n}</span>
              <span aria-hidden className="relative grid opacity-40"><Icon name={p.icon} /></span>
              <span aria-hidden className="absolute top-[22px] right-[9px] grid place-items-center w-[17px] h-[17px] rounded-full bg-paper border border-line text-ink-2"><Lock /></span>
              <span aria-hidden className="text-[10px] font-semibold">{p.label}</span>
            </button>
          );
        }
        return (
          <Link key={p.href} href={p.href} title={`${p.label}  ⌘${i + 1}`} aria-current={active ? "page" : undefined}
            className={`${tile} isolate hover:bg-[color:var(--tint-brand)]`}
            style={{ background: active ? "var(--color-brand)" : undefined, color: active ? "#1b1420" : "var(--color-ink-2)", "--i": from + i } as React.CSSProperties}>
            {active && <ActiveSlide id="rail-active" color="var(--color-brand)" radius={14} />}
            <span aria-hidden className="text-[9.5px] font-mono">{p.n}</span>{/* the name reads "My Work, 4 waiting", not "03 My Work 4" (25 X-12) */}
            {/* the badge on the icon, inverted on an active tile (Differences 11) */}
            <span className="relative grid"><Icon name={p.icon} />
              {badge > 0 && <span className="absolute -top-1.5 left-[calc(100%-5px)] min-w-4 h-4 px-1 rounded-full text-[10px] font-bold grid place-items-center" style={active ? { background: "#1b1420", color: "var(--color-brand)" } : { background: "var(--color-brand)", color: "#1b1420" }} aria-hidden>{badge > 99 ? "99+" : badge}</span>}
              {badge === 0 && fresh.has(p.href) && <span aria-hidden className="absolute -top-1 left-[calc(100%-3px)] h-[15px] px-1.5 rounded-full text-[9px] font-bold uppercase tracking-[0.04em] grid place-items-center bg-[#2fbf71] text-[#06210f]">New</span>}
            </span>
            <span className="text-[10px] font-semibold">{p.label}</span>
            {badge > 0 && <span className="sr-only">, {badge} waiting</span>}
            {badge === 0 && fresh.has(p.href) && <span className="sr-only">, newly opened</span>}
          </Link>
        );
      })}
      {note && shown && createPortal(
        // fixed beside the tile, drawn at the page's top level: inside the rail it was clipped by the rail's own scroll and painted under
        // the page beside it (the Home hero covered it)
        <div ref={noteRef} role="dialog" aria-label={`${shown.label} is not open yet`} className="fixed z-50 w-[272px] rounded-[18px] bg-surface border border-line p-4 grid gap-2.5 text-left shadow-[0_18px_50px_-12px_rgba(20,10,35,.45)]"
          style={{ top: Math.max(8, Math.min(note.top, window.innerHeight - 210)), left: note.left }}>
          <span className="flex items-center gap-2 text-[14px] font-bold text-ink"><span className="grid place-items-center w-6 h-6 rounded-full bg-sunk text-ink-2"><Lock /></span>{shown.label} opens soon</span>
          <p className="text-[13px] leading-[1.45] text-ink-2">{locked[shown.href]}</p>
          <div className="flex items-center gap-2 flex-wrap pt-0.5">
            <Link href="/#getting-around" onClick={() => setNote(null)} className="inline-flex items-center h-8 px-3.5 rounded-full bg-brand text-[#1b1420] text-[12.5px] font-semibold">Your first steps</Link>
            <NavChoice all onDone={() => setNote(null)} className="inline-flex items-center h-8 px-3.5 rounded-full border border-line text-[12.5px] font-semibold text-ink-2 hover:text-ink cursor-pointer">Show everything</NavChoice>
          </div>
        </div>,
        document.body,
      )}
    </nav>
  );
}

/** "You are in <place>" in the top bar, read from the same guide the notes and the assistant use. */
export function PlaceCrumb({ names, operator = false }: { names: Record<string, string>; /** the operator's pages are named to operators only: a member's 404 read "Operator overview" above it (26 C-29) */ operator?: boolean }) {
  const path = usePathname() ?? "/";
  const set = useUp();
  if (!operator && (path === "/ops" || path.startsWith("/ops/"))) return null;
  // the guide's own matcher first: "/jobs/:code" and "/jobs/:code/edit" both shorten to "/jobs", so a prefix map alone names a job page "Edit a job"
  const key = Object.keys(names).filter((k) => (k === "/" ? path === "/" : path === k || path.startsWith(`${k}/`))).sort((a, b) => b.length - a.length)[0];
  const name = guideFor(path)?.name ?? (key ? names[key] : null);
  const from = parentRoute(path), fromPath = from?.split("?")[0] ?? "";
  const parent = set?.path === path ? set : from && fromPath !== "/" && names[fromPath] ? { href: from, label: names[fromPath]! } : null; // a path with a page of its own, never a guessed one
  if (!name) return null;
  // the page you are on, said plainly at the head of every page; a page with a parent of its own names it first, one step up
  const own = <span className="font-display font-[800] text-ink text-[19px] leading-none tracking-[-0.03em] whitespace-nowrap">{name}</span>;
  if (!parent || parent.label === name) return own;
  return (
    <nav aria-label="Breadcrumb" className="inline-flex items-baseline gap-1.5 min-w-0">
      <Link href={parent.href} aria-label={`Up to ${parent.label}`} className="max-w-[9rem] sm:max-w-[16rem] truncate font-display font-[700] text-ink-3 text-[15px] leading-none tracking-[-0.02em] hover:text-ink motion-safe:transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink rounded-[4px]">{parent.label}</Link>
      <span aria-hidden className="text-ink-3 text-[15px] leading-none">/</span>
      {own}
    </nav>
  );
}

/** The prompt pill at the top right: asks the assistant about the page you are on, free. The one door to the assistant's panel on
 *  every page (2026-11-23: no floating Ask button). */
export function AskPill() {
  const path = usePathname() ?? "/";
  if (path.startsWith("/assistant")) return null;
  return (
    <Link href={`/assistant?about=${encodeURIComponent(path)}`} onClick={(e) => { e.preventDefault(); window.dispatchEvent(new Event(OPEN_ASSISTANT)); }} aria-label="Ask about this page" className="inline-flex items-center gap-2 h-8 pl-3 pr-3 rounded-full border border-line bg-surface text-[12.5px] text-ink-2 hover:text-ink hover:bg-sunk whitespace-nowrap">
      <span className="sm:hidden">Ask</span><span className="hidden sm:inline">Ask about this page</span>
    </Link>
  );
}

