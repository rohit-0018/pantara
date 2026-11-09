"use client";
// Magic UI style touches (border beam, blur fade, animated list) on motion/react; all of it styled in ui/fx/fx.css.
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { animate } from "motion/react";

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** A slow gold light travelling round the border of its (position: relative) parent; House surfaces only. */
export function BorderBeam({ duration = 9 }: { duration?: number }) {
  return <span aria-hidden className="fx-beam" style={{ "--fx-beam-s": `${duration}s` } as CSSProperties}><i /></span>;
}

/** Fades, unblurs and lifts its content in on first view; whole and visible without JS, in view at load, or under reduced motion. */
export function Reveal({ as: Tag = "div", className, children }: { as?: "div" | "section"; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || calm() || typeof IntersectionObserver === "undefined" || el.getBoundingClientRect().top < window.innerHeight) return;
    el.style.opacity = "0"; el.style.transform = "translateY(14px)"; el.style.filter = "blur(6px)";
    let run: ReturnType<typeof animate> | undefined;
    const io = new IntersectionObserver(([e]) => {
      if (!e?.isIntersecting) return;
      io.disconnect();
      run = animate(el, { opacity: 1, transform: "translateY(0px)", filter: "blur(0px)" }, { duration: 0.6, ease: [0.22, 1, 0.36, 1] });
      run.then(() => { el.style.opacity = el.style.transform = el.style.filter = ""; });
    }, { rootMargin: "0px 0px -8% 0px" });
    io.observe(el);
    return () => { io.disconnect(); run?.stop(); el.style.opacity = el.style.transform = el.style.filter = ""; };
  }, []);
  const T = Tag as "div";
  return <T ref={ref} className={className}>{children}</T>;
}

type Drawn = { ids: Set<string>; ready: boolean };
const seen = new Map<string, Drawn>(); // per list: ids already drawn; the list is "ready" a beat after its first paint, so only later arrivals drop in

/** One item of an animated list: on first load of the list it just appears, a post that arrives later drops in with a spring. */
export function Arrive({ scope, id, className, children }: { scope: string; id: string; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    let list = seen.get(scope);
    if (!list) { const made: Drawn = { ids: new Set(), ready: false }; list = made; seen.set(scope, made); setTimeout(() => { made.ready = true; }, 300); }
    const fresh = list.ready && !list.ids.has(id);
    list.ids.add(id);
    if (!fresh || calm()) return;
    const run = animate(el, { opacity: [0, 1], transform: ["translateY(-18px) scale(0.98)", "translateY(0px) scale(1)"] }, { type: "spring", stiffness: 380, damping: 28 });
    run.then(() => { el.style.opacity = el.style.transform = ""; });
    return () => run.stop();
  }, [scope, id]);
  return <div ref={ref} className={className}>{children}</div>;
}

/** A pressed link with data-vt takes that view-transition name just then: a job listed twice on a page would otherwise share one name and cancel the morph (design/11). */
export function NameOnPress() {
  useEffect(() => {
    const press = (e: PointerEvent) => { const a = (e.target as Element).closest?.<HTMLElement>("[data-vt]"); if (a) a.style.viewTransitionName = a.dataset.vt ?? ""; };
    document.addEventListener("pointerdown", press);
    return () => document.removeEventListener("pointerdown", press);
  }, []);
  return null;
}
