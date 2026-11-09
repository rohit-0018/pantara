"use client";
// A peek beside the rail (credits, notifications): opens on a click or a pause over its button, closes on Esc, a click elsewhere or
// leaving it after a hover; a click keeps it open. Drawn in a portal so the rail's own scroll never clips it.
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

export function usePeek() {
  const [open, setOpen] = useState(false);
  const [held, setHeld] = useState(false); // opened by a click: a hover leaving does not close it
  const [bottom, setBottom] = useState(0);
  const anchor = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const place = useCallback(() => { if (anchor.current) setBottom(window.innerHeight - anchor.current.getBoundingClientRect().bottom); }, []);
  const show = useCallback((to: boolean, ms = 0) => { clearTimeout(timer.current); timer.current = setTimeout(() => { if (to) place(); setOpen(to); if (!to) setHeld(false); }, ms); }, [place]);
  const toggle = () => { if (open && held) show(false); else { setHeld(true); show(true); } };
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { const t = e.target as Node; if (!anchor.current?.contains(t) && !panel.current?.contains(t)) show(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { show(false); anchor.current?.querySelector<HTMLElement>("button")?.focus(); } };
    window.addEventListener("pointerdown", away); window.addEventListener("keydown", esc); window.addEventListener("resize", place);
    return () => { window.removeEventListener("pointerdown", away); window.removeEventListener("keydown", esc); window.removeEventListener("resize", place); };
  }, [open, show, place]);
  const hover = { onMouseEnter: () => show(true, 140), onMouseLeave: () => { if (!held) show(false, 220); } };
  return { open, held, bottom, anchor, panel, toggle, show, hover };
}

type Hover = { onMouseEnter: () => void; onMouseLeave: () => void };

export function PeekPanel({ id, label, open, bottom, panelRef, hover, width = 340, children }: { id: string; label: string; open: boolean; bottom: number; panelRef: React.Ref<HTMLDivElement>; hover: Hover; width?: number; children: React.ReactNode }) {
  if (!open) return null;
  return createPortal(
    <div ref={panelRef} id={id} role="dialog" aria-label={label} onMouseEnter={hover.onMouseEnter} onMouseLeave={hover.onMouseLeave}
      style={{ bottom: Math.max(8, bottom), width }}
      className="fixed left-[80px] z-[60] max-w-[calc(100vw-96px)] rounded-[20px] bg-surface border border-line shadow-[0_24px_60px_-20px_rgba(29,19,32,0.45)] overflow-hidden origin-bottom-left animate-[pop-in_.18s_var(--ease-out)] motion-reduce:animate-none">
      {children}
    </div>,
    document.body,
  );
}
