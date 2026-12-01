"use client";
// The front door's frame (client 2026-12-01: "super smooth"): the page scrolls through Lenis, eased, with in-page anchors carried by it,
// and every section's motion shares one Motion setup that stands still for reduced motion. Lenis runs only on this page and only while
// it is open; reduced motion keeps the browser's own scrolling. While the bar's menu is open the page stands still (./Nav).
import { useEffect } from "react";
import { LazyMotion, MotionConfig, domMax } from "motion/react";
import Lenis from "lenis";
import { PAGE_LOCK } from "./Nav";

export function LandingShell({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ duration: 1.15, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
    let raf = requestAnimationFrame(function loop(t) { lenis.raf(t); raf = requestAnimationFrame(loop); });
    const go = (e: MouseEvent) => {
      const a = (e.target as HTMLElement | null)?.closest?.<HTMLAnchorElement>('a[href^="#"]');
      const id = a?.getAttribute("href");
      if (!a || !id || id === "#") return;
      const to = document.querySelector<HTMLElement>(id);
      if (!to) return;
      e.preventDefault(); lenis.scrollTo(to, { offset: -80, force: true });
    };
    const lock = (e: Event) => { if ((e as CustomEvent<boolean>).detail) lenis.stop(); else lenis.start(); }; // the menu is open (./Nav)
    document.addEventListener("click", go);
    window.addEventListener(PAGE_LOCK, lock);
    return () => { cancelAnimationFrame(raf); document.removeEventListener("click", go); window.removeEventListener(PAGE_LOCK, lock); lenis.destroy(); };
  }, []);
  return <LazyMotion features={domMax}><MotionConfig reducedMotion="user">{children}</MotionConfig></LazyMotion>;
}
