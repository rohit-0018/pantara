"use client";
// The menus in an inbox head behave as one set: opening one shuts the others, a press outside shuts them all, and a chosen view or a
// sent `data-shut` form (New message) shuts its menu: a pick navigates in place, so the menu would stay open over the new page. An act's
// form (Mute) leaves its menu open, so a refusal stays read; a link in a dialog the menu opened is the dialog's. Escape is MenuEscape's.
import { useEffect, useRef } from "react";

const shut = (t: EventTarget | null) => (t as Element | null)?.closest<HTMLDetailsElement>("details[data-menu]")?.removeAttribute("open");

export function MenuSet({ children, className }: { children: React.ReactNode; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current; if (!el) return;
    const menus = () => [...el.querySelectorAll<HTMLDetailsElement>("details[data-menu]")];
    const toggled = (e: Event) => { const d = e.target as HTMLDetailsElement; if (d.open) for (const m of menus()) if (m !== d) m.open = false; };
    const away = (e: PointerEvent) => { if (!el.contains(e.target as Node)) for (const m of menus()) m.open = false; };
    const chose = (e: MouseEvent) => { const a = (e.target as Element).closest("a"); if (a && !a.closest("dialog")) shut(a); };
    const sent = (e: SubmitEvent) => { if ((e.target as Element).matches("form[data-shut]")) shut(e.target); };
    el.addEventListener("toggle", toggled, true);
    el.addEventListener("click", chose);
    el.addEventListener("submit", sent);
    document.addEventListener("pointerdown", away);
    return () => { el.removeEventListener("toggle", toggled, true); el.removeEventListener("click", chose); el.removeEventListener("submit", sent); document.removeEventListener("pointerdown", away); };
  }, []);
  return <div ref={box} className={className}>{children}</div>;
}
