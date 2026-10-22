"use client";
// The filter row's menus behave as one set: opening one shuts the others, and a press outside the row shuts them all. A chosen option shuts its menu. Escape is
// MenuEscape's (every <details data-menu>); with no script each menu still opens and shuts on its own.
import { useEffect, useRef } from "react";

export function MenuRow({ children, className }: { children: React.ReactNode; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current; if (!el) return;
    const menus = () => [...el.querySelectorAll<HTMLDetailsElement>("details[data-menu]")];
    const toggled = (e: Event) => { const d = e.target as HTMLDetailsElement; if (d.open) for (const m of menus()) if (m !== d) m.open = false; };
    const away = (e: PointerEvent) => { if (!el.contains(e.target as Node)) for (const m of menus()) m.open = false; };
    // a chosen option navigates in place (scroll kept), so its menu would stay open over the new list: it shuts as it is chosen
    const chose = (e: MouseEvent) => { const a = (e.target as Element).closest("a"); a?.closest<HTMLDetailsElement>("details[data-menu]")?.removeAttribute("open"); };
    el.addEventListener("toggle", toggled, true);
    el.addEventListener("click", chose);
    document.addEventListener("pointerdown", away);
    return () => { el.removeEventListener("toggle", toggled, true); el.removeEventListener("click", chose); document.removeEventListener("pointerdown", away); };
  }, []);
  return <div ref={box} className={className}>{children}</div>;
}
