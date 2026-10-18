"use client";
// Escape shuts the <details> menu it is pressed in (⋯ More, the phone's More sheet, the company switcher, a market card's More, More
// filters) and gives focus back to its summary; marked data-menu, so a folded form is never shut from under a typing hand (25 X-8).
import { useEffect } from "react";

/** The open menu Escape shuts: the one holding focus, or, with focus nowhere (after a tap), the last one open. */
export function menuToClose(doc: Pick<Document, "activeElement" | "body" | "querySelectorAll">): HTMLDetailsElement | null {
  const at = doc.activeElement;
  const held = at && at !== doc.body ? (at.closest("details[data-menu][open]") as HTMLDetailsElement | null) : null;
  if (held || (at && at !== doc.body)) return held;
  const open = doc.querySelectorAll<HTMLDetailsElement>("details[data-menu][open]");
  return open.length ? open[open.length - 1]! : null;
}

export function MenuEscape() {
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      const d = menuToClose(document);
      if (!d) return;
      d.open = false;
      d.querySelector<HTMLElement>(":scope > summary")?.focus();
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, []);
  return null;
}
