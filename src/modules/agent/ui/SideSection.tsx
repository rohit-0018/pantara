"use client";
// The Studio sidebar's kept state: which groups are open (a cookie the server reads) and the person's pins (design/29 §Sidebar).
import { useState, useSyncExternalStore } from "react";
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
      className={`shrink-0 w-6 h-6 grid place-items-center rounded-md focus-visible:outline-2 focus-visible:outline-brand transition-opacity motion-reduce:transition-none ${p.pinned ? "text-brand hover:text-ink" : "text-ink-3 hover:text-ink opacity-0 group-hover/row:opacity-100 group-focus-within/row:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100"}`}>
      <svg width="13" height="13" viewBox="0 0 16 16" fill={p.pinned ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M9.5 2 14 6.5l-2 .5-2.5 2.5.5 3-1 1L5 10l-3 3.5L2.5 14 6 11 3.5 8.5l1-1 3 .5L10 5.5l-.5-2z" /></svg>
    </button>
  );
}
