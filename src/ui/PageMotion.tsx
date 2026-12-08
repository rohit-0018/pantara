"use client";
// Sections and cards that come in (the owner 2026-12-08, for the client: "hates when the page is absolutely static"): on the pages that were
// restyled that day, once the split has parted the page's head and first sections rise in turn and their cards fade up one after another,
// sections further down rise as they reach the screen, and rows that appear later (a filter, a panel opening) come in the same way.
// Moving between places stays the split (Kirill 2026-11-26, "one consistent animation throughout"); this is the motion inside a page.
// It runs on the Web Animations API and never writes an attribute or a class: the server's markup and React's are left exactly as drawn (a
// class set before React takes the page over is a hydration mismatch, and one set after is wiped by the next render). A page without
// script shows everything; the waiting frame is applied in the browser before it paints the new content; under reduced motion nothing runs.
import { useLayoutEffect, useRef } from "react";
import { usePathname } from "next/navigation";

/** The pages it runs on: the ones restyled on 2026-12-08 and the ones whose copy was trimmed that day. Others keep their own motion. */
const PAGES = [/^\/projects(\/|$)/, /^\/seo(\/|$)/, /^\/studio\/(?!$)/, /^\/prices$/, /^\/money\/[^/]+$/, /^\/premium$/, /^\/capital\/pipeline$/,
  /^\/inbox\/requests$/, /^\/societies\/new$/, /^\/jobs\/new$/, /^\/jobs\/[^/]+$/, /^\/market\/saved$/, /^\/directory$/,
  /^\/bricks(\/|$)/];
export const movesOn = (path: string) => PAGES.some((re) => re.test(path));

/** What comes in: headings, sections, and the boxes a page is made of (cards, rows, list items, forms). */
const CANDIDATES = "h1, h2, section, article, li, form, [class*='rounded-[1'], [class*='rounded-[2']";
const STEP = 55, CAP = 10, MAX = 90; // ms between neighbours; at most CAP steps of delay; at most MAX boxes a pass
const SPRING = "cubic-bezier(0.16, 1, 0.3, 1)";
/** A box rises and fades up; a section only rises, so the boxes inside it carry the fade. */
const BOX: Keyframe[] = [{ opacity: 0, transform: "translate3d(0, 22px, 0) scale(0.985)" }, { opacity: 1, transform: "none" }];
const SECTION: Keyframe[] = [{ transform: "translate3d(0, 30px, 0)" }, { transform: "none" }];

const still = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
/** The split still covers any of the page: the first visit's until its halves have fully parted (it turns hidden only then, 720ms after it
 *  starts to open), and the move between places through every phase, its parting included. Motion that starts any earlier plays behind
 *  the halves and is over before it is seen (the owner 2026-12-08: "the page entrance animation ... covering up the page animation"). */
const covered = () => {
  const full = document.querySelector(".sr-full");
  if (full && getComputedStyle(full).visibility !== "hidden") return true;
  return !!document.querySelector(".split-move[data-phase]");
};

export function PageMotion({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const path = usePathname() ?? "/";
  useLayoutEffect(() => {
    const el = root.current;
    if (!el || still() || !movesOn(path) || typeof el.animate !== "function") return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const seen = new WeakSet<Element>(); // every element weighed and picked, or found inside a picked box
    const boxes = new WeakSet<Element>(); // picked boxes (not sections): nothing inside one is picked
    const waiting = new Map<HTMLElement, Animation>();
    const running = new Set<Animation>();
    let open = !covered(), live = true, frame = 0;

    const show = (box: HTMLElement, delay: number) => {
      const a = waiting.get(box);
      waiting.delete(box);
      if (!a) return;
      a.effect?.updateTiming({ delay });
      a.play();
      running.add(a);
      a.onfinish = () => { a.cancel(); running.delete(a); }; // the last frame is the box as drawn, so letting go of it moves nothing
    };
    /** Every waiting box now on screen comes in, in page order and a step apart; one already scrolled past shows at once. */
    const check = () => {
      if (!open || !live) return;
      let n = 0;
      for (const box of [...waiting.keys()]) {
        if (!box.isConnected) { waiting.get(box)?.cancel(); waiting.delete(box); continue; }
        const r = box.getBoundingClientRect();
        if (r.bottom <= 0) show(box, 0);
        else if (r.top < innerHeight * 0.94) show(box, Math.min(n++, CAP) * STEP);
      }
    };
    const soon = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(check); };

    /** Inside a box already picked (on this pass or an earlier one). */
    const insideBox = (c: Element) => { for (let p = c.parentElement; p && p !== el; p = p.parentElement) if (boxes.has(p)) return true; return false; };
    /** Picks the new boxes and holds each on its first frame until it comes in. */
    const scan = () => {
      let picked = 0;
      for (const c of el.querySelectorAll<HTMLElement>(CANDIDATES)) {
        if (picked >= MAX) break;
        if (seen.has(c) || c.closest("[data-pm-skip], dialog, [role='dialog']")) continue;
        const r = c.getBoundingClientRect();
        if (r.width < 120 || r.height < 24) continue; // not marked seen: a box that grows later is weighed again
        seen.add(c);
        if (insideBox(c)) continue;
        const section = c.tagName === "SECTION";
        if (!section) boxes.add(c);
        const a = c.animate(section ? SECTION : BOX, { duration: section ? 760 : 680, easing: SPRING, fill: "both" });
        a.pause();
        a.currentTime = 0;
        waiting.set(c, a);
        picked++;
      }
      check();
    };

    // the page streams in after its loader, and rows appear as filters change: every new box comes in the same way (observer callbacks run
    // before the browser paints, so a new box is never seen before it waits). Any scroll, the page's or a pane's, plays what reaches the screen.
    const mo = new MutationObserver(scan);
    addEventListener("scroll", soon, { capture: true, passive: true });
    addEventListener("resize", soon, { passive: true });
    scan();
    mo.observe(el, { childList: true, subtree: true });
    // wait for the split to have fully parted (it carries its own move), then play what is on screen; one that never parts lets go after 4.5s
    if (!open) {
      const t0 = Date.now();
      const tick = () => {
        if (!covered() || Date.now() - t0 > 4500) { open = true; check(); return; }
        timers.push(setTimeout(tick, 40));
      };
      tick();
    }
    return () => {
      live = false;
      mo.disconnect(); cancelAnimationFrame(frame);
      removeEventListener("scroll", soon, { capture: true });
      removeEventListener("resize", soon);
      for (const t of timers) clearTimeout(t);
      for (const a of [...waiting.values(), ...running]) a.cancel();
    };
  }, [path]);
  return <div ref={root} className="min-w-0">{children}</div>;
}
