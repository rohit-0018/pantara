"use client";
// A thin bar at the top the moment a link inside the app is pressed, gone when the new address has rendered: soft navigation used to
// leave the old page up for a second and more with no cue at all (26 V-7). Reduced motion keeps the bar, without the crawl.
import { Suspense, useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

/** Whether a click on this anchor starts an in-app navigation the router will handle (same origin, same tab, a new address). */
export function startsNavigation(a: HTMLAnchorElement | null, e: Pick<MouseEvent, "button" | "metaKey" | "ctrlKey" | "shiftKey" | "altKey" | "defaultPrevented">, here: string): boolean {
  if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return false;
  if ((a.target && a.target !== "_self") || a.hasAttribute("download")) return false;
  const href = a.getAttribute("href");
  if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) return false;
  const to = new URL(a.href, window.location.href);
  if (to.origin !== window.location.origin) return false;
  return `${to.pathname}${to.search}` !== here;
}

function Bar() {
  const path = usePathname(); const search = useSearchParams().toString();
  const here = `${path}${search ? `?${search}` : ""}`;
  // the address the press left from: the bar shows while the page is still that one, and goes the moment the new one renders
  const [from, setFrom] = useState<string | null>(null);
  const on = from === here;
  useEffect(() => {
    const click = (e: MouseEvent) => { if (startsNavigation((e.target as Element | null)?.closest?.("a") ?? null, e, here)) setFrom(here); };
    document.addEventListener("click", click);
    return () => document.removeEventListener("click", click);
  }, [here]);
  useEffect(() => { if (!on) return; const t = setTimeout(() => setFrom(null), 15_000); return () => clearTimeout(t); }, [on]); // never stuck
  return <div aria-hidden className="route-progress" data-on={on ? "" : undefined} />;
}

export function RouteProgress() {
  return <Suspense fallback={null}><Bar /></Suspense>;
}
