"use client";
// The night theme's hands: on while its page is mounted (unless the member chose the light one), off the moment the member walks to a
// page that does not wear it. ThemeSwitch is the member's own choice between the two, kept in a cookie NightRoom reads before paint.
import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal, flushSync } from "react-dom";
import { NIGHT_COOKIE } from "./night-cookie";

export function NightToggle({ on = true }: { on?: boolean }) {
  useEffect(() => {
    if (on) document.documentElement.setAttribute("data-night", "");
    return () => document.documentElement.removeAttribute("data-night");
  }, [on]);
  return null;
}

const icon = { width: 16, height: 16, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };

type VT = Document & { startViewTransition?: (update: () => void) => { ready: Promise<void>; finished: Promise<void> } };

/** Light or night, for this member, on every page that wears the night theme: remembered for a year. The new theme opens out of the
 *  switch itself as a growing circle over the old one (a view transition; globals.css · .theme-vt); with no View Transitions, or under
 *  reduced motion, it simply changes. */
const noSub = () => () => {};

export function ThemeSwitch({ night: initial, slot }: { night: boolean; /** the id of an element to draw into (the shell's top bar, ui/Shell #theme-slot); drawn in place without it */ slot?: string }) {
  const [night, setNight] = useState(initial);
  // the slot is found once the page is in the browser; on the server, and until then, there is nothing to draw into
  const target = useSyncExternalStore(noSub, () => (slot ? document.getElementById(slot) : null), () => null);
  const flip = (e: React.MouseEvent<HTMLButtonElement>) => {
    const next = !night; const root = document.documentElement;
    const apply = () => {
      if (next) root.setAttribute("data-night", ""); else root.removeAttribute("data-night");
      flushSync(() => setNight(next));
    };
    document.cookie = `${NIGHT_COOKIE}=${next ? "on" : "off"}; path=/; max-age=31536000; samesite=lax`;
    const doc = document as VT;
    if (!doc.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return apply();
    const b = e.currentTarget.getBoundingClientRect(); const x = b.left + b.width / 2, y = b.top + b.height / 2;
    const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root.classList.add("theme-vt"); // the page as one picture: the cards' own transition names stand down for this one
    const t = doc.startViewTransition(apply);
    t.ready.then(() => root.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
      { duration: 640, easing: "cubic-bezier(.65,0,.35,1)", pseudoElement: "::view-transition-new(root)" })).catch(() => {});
    t.finished.finally(() => root.classList.remove("theme-vt"));
  };
  const button = (
    <button type="button" onClick={flip} aria-pressed={!night} title={night ? "Switch to the light theme" : "Switch to the night theme"}
      className="grid place-items-center w-9 h-9 rounded-full bg-sunk text-ink-2 hover:text-ink hover:bg-[color-mix(in_srgb,var(--color-brand)_16%,transparent)] cursor-pointer transition-colors">
      {night
        ? <svg {...icon}><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" /></svg>
        : <svg {...icon}><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" /></svg>}
      <span className="sr-only">{night ? "Light theme" : "Night theme"}</span>
    </button>
  );
  return slot ? (target ? createPortal(button, target) : null) : button;
}
