"use client";
// Light or night, for this viewer, on every page: the switch in the top bar (ui/Shell), remembered for a year in the cookie the root
// layout reads before anything is drawn (ui/theme). The new theme opens out of the switch itself as a growing circle over the old one
// (a view transition; globals.css · .theme-vt); with no View Transitions, or under reduced motion, it simply changes.
import { useState } from "react";
import { flushSync } from "react-dom";
import { NIGHT_COOKIE } from "./night-cookie";

const icon = { width: 16, height: 16, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };

type VT = Document & { startViewTransition?: (update: () => void) => { ready: Promise<void>; finished: Promise<void> } };

export function ThemeSwitch({ night: initial }: { night: boolean }) {
  const [night, setNight] = useState(initial);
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
  return (
    <button type="button" onClick={flip} aria-pressed={!night} title={night ? "Switch to the light theme" : "Switch to the night theme"}
      className="grid place-items-center w-9 h-9 shrink-0 rounded-full bg-sunk text-ink-2 hover:text-ink hover:bg-[color-mix(in_srgb,var(--color-brand)_16%,transparent)] cursor-pointer transition-colors">
      {night
        ? <svg {...icon}><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" /></svg>
        : <svg {...icon}><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" /></svg>}
      <span className="sr-only">{night ? "Light theme" : "Night theme"}</span>
    </button>
  );
}
