"use client";
// A collapsible, sticky-headed section of the Studio sidebar (design/29 §Sidebar sections).
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Icon, type IconName } from "@/ui/icons";
import { Chevron } from "./projectParts";
import { SECTION_COOKIE } from "./sideList";
import { pinAction } from "@/app/_actions/agent";
import type { Pins } from "../queries";

// Module-level, so the open state survives the remount a conversation switch causes; the cookie is what the server reads to render it.
let saved: Record<string, boolean> | null = null;
const listeners = new Set<() => void>();
const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };

export function useSections(initial: Record<string, boolean>) {
  const open = useSyncExternalStore(subscribe, () => (saved ??= initial), () => initial);
  const toggle = (id: string) => {
    saved = { ...open, [id]: !open[id] };
    document.cookie = `${SECTION_COOKIE}=${encodeURIComponent(JSON.stringify(saved))}; path=/; max-age=31536000; samesite=lax`;
    listeners.forEach((f) => f());
  };
  return { open, toggle };
}

const ICONS: Record<string, IconName> = { conversations: "ask", plans: "doc", projects: "folder", work: "work" };
export const CARD = "rounded-[16px] border border-line bg-surface";

export function SectionToggle(p: { id: string; title: string; count: number; open: boolean; onToggle: () => void }) {
  return (
    <button type="button" onClick={p.onToggle} aria-expanded={p.open} aria-controls={`side-${p.id}`}
      className="min-w-0 mr-auto flex items-center gap-1 rounded-lg py-1 pr-1 text-ink-2 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand">
      <span className="text-ink-3"><Chevron open={p.open} /></span>
      <span aria-hidden className={`shrink-0 w-6 h-6 grid place-items-center rounded-lg ${p.open ? "bg-brand-soft text-brand-ink" : "bg-sunk text-ink-2"}`}><Icon name={ICONS[p.id] ?? "all"} size={14} /></span>
      <span className="truncate whitespace-nowrap text-[10.5px] uppercase tracking-[0.06em] font-semibold">{p.title}</span>
      <span className="shrink-0 rounded-full bg-sunk px-1 min-w-4 text-center text-[10px] leading-4 tabular-nums font-semibold text-ink-2">{p.count}</span>
    </button>
  );
}

export function Collapse(p: { id: string; open: boolean; children: ReactNode }) {
  return (
    <div id={`side-${p.id}`} inert={!p.open} className={`grid transition-[grid-template-rows] duration-200 motion-reduce:transition-none ${p.open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
      <div className="min-h-0 overflow-hidden">{p.children}</div>
    </div>
  );
}

export function Section(p: { id: string; title: string; count: number; open: boolean; onToggle: () => void; children: ReactNode }) {
  return (
    <section className={`${CARD} mt-2 first:mt-0`}>
      <div className="sticky top-0 z-10 bg-surface rounded-[15px] flex items-center min-h-10 px-2">
        <SectionToggle id={p.id} title={p.title} count={p.count} open={p.open} onToggle={p.onToggle} />
      </div>
      <Collapse id={p.id} open={p.open}><ScrollList label={p.title} open={p.open}>{p.children}</ScrollList></Collapse>
    </section>
  );
}

/** A section's rows, a few in view and the rest a scroll away; the open row is scrolled to inside the list, never the page. */
export function ScrollList(p: { label: string; open: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = ref.current; const cur = box?.querySelector<HTMLElement>("[aria-current]");
    if (!box || !cur || !p.open) return;
    const top = cur.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop;
    if (top < box.scrollTop || top + cur.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTop = Math.max(0, top - (box.clientHeight - cur.offsetHeight) / 2);
  }, [p.open, p.children]);
  return <div ref={ref} role="region" tabIndex={0} aria-label={`${p.label}, scrollable`} className="grid gap-0.5 mx-1.5 mb-1.5 max-h-72 overflow-y-auto overscroll-contain [scrollbar-width:thin] rounded-[12px] focus-visible:outline-2 focus-visible:outline-brand">{p.children}</div>;
}

export type PinKind = keyof Pins;
export type PinState = { ids: Pins; toggle: (kind: PinKind, id: string) => void };

export function usePins(initial: Pins): PinState {
  const [ids, setIds] = useState(initial);
  const set = (kind: PinKind, id: string, on: boolean) => setIds((cur) => ({ ...cur, [kind]: on ? [id, ...cur[kind].filter((x) => x !== id)] : cur[kind].filter((x) => x !== id) }));
  const toggle = (kind: PinKind, id: string) => {
    const on = !ids[kind].includes(id);
    set(kind, id, on);
    void pinAction(kind, id, on).then((o) => { if (!o.ok) set(kind, id, !on); }, () => set(kind, id, !on));
  };
  return { ids, toggle };
}

export function PinButton(p: { title: string; pinned: boolean; onToggle: () => void }) {
  return (
    <button type="button" onClick={p.onToggle} aria-pressed={p.pinned} aria-label={`${p.pinned ? "Unpin" : "Pin"} ${p.title}`} title={p.pinned ? "Unpin" : "Pin"}
      className={`shrink-0 w-6 h-6 grid place-items-center rounded-md focus-visible:outline-2 focus-visible:outline-brand transition-opacity motion-reduce:transition-none ${p.pinned ? "text-brand hover:text-ink" : "text-ink-3 hover:text-ink opacity-0 group-hover/row:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100"}`}>
      <svg width="13" height="13" viewBox="0 0 16 16" fill={p.pinned ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M9.5 2 14 6.5l-2 .5-2.5 2.5.5 3-1 1L5 10l-3 3.5L2.5 14 6 11 3.5 8.5l1-1 3 .5L10 5.5l-.5-2z" /></svg>
    </button>
  );
}
