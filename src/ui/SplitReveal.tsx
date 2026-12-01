"use client";
// The split (pantara1.vercel.app/welcome, 2026-11-27): on the first page of a visit the mark is built, a line drawn, and the halves part once
// the page is ready. After that the same split is the one move between the navigation's places (Kirill's call 2026-11-26: "one consistent
// animation throughout", "open and fold into two screens"): a press on a place (the rail, the phone's bar and sheet, All, ⌘1 to ⌘9) closes
// the two halves over the page, each carrying its half of the mark, and they part on the new place as soon as it is drawn. A change of
// place nothing pressed announced (Back, a link inside a page from one place to another) starts closed and parts. About 0.7s when the page
// is quick; a page inside the same place changes with no split; nothing at all under reduced motion. 2026-11-28 (the user: "the page
// transition we have when we open pages like Inbox and Studio is not working on other pages like Settings ... it needs to work on all
// pages"): a page in no place is a part of its own by its first segment (Settings, a record, a job, Help), so moving to it splits too.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { placeOf } from "./nav-places";
import "./split.css";

const MIN_FULL = 950, MAX_WAIT = 4000, PART_FULL = 720; // ms: the opening is seen; a slow page never holds it past MAX_WAIT
/** The split between places, in ms: the halves close, stay shut at least this long, part. A new page slower than MAX_HOLD parts anyway
 *  (its own loader shows); a press that never led anywhere (a page that refused to go) parts after MAX_PENDING. */
export const SPLIT = { CLOSE: 220, HOLD: 90, OPEN: 380, MAX_HOLD: 900, MAX_PENDING: 3500 } as const;
/** A press that leads to another place, said from code before the router moves (the rail's keys). */
export const SPLIT_EVENT = "pantara:split";

/** The page behind is drawn: no route loader standing in for it, fonts in. */
const ready = () => !document.querySelector(".rl") && document.readyState !== "loading";
const reduced = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Close the halves before a move made from code: `to` is the path it goes to. */
export function cueSplit(to: string) {
  window.dispatchEvent(new CustomEvent<string>(SPLIT_EVENT, { detail: to }));
}

/** The part of the app a page belongs to: its navigation place, or for a page in no place its first segment (/settings, /record, /jobs). */
export function sectionOf(path: string): string {
  const p = path.split(/[?#]/)[0] || "/";
  return placeOf(p) ?? `/${p.split("/")[1] ?? ""}`;
}

/** Whether a move from `here` to `to` changes the part of the app: only then is it a switch the split plays over. */
export function switchesPlace(here: string, to: string): boolean {
  return sectionOf(to) !== sectionOf(here);
}

type Phase = "" | "close" | "shut" | "open";

/** The switch's sequence on its element (data-phase drives ui/split.css). `isReady` says the new page is drawn. */
export function splitMachine(el: { dataset: Record<string, string | undefined> }, isReady: () => boolean = ready) {
  let phase: Phase = "", shutAt = 0, arrivedAt = 0, waiting = false;
  let timers: ReturnType<typeof setTimeout>[] = [];
  const set = (p: Phase) => { phase = p; if (p) el.dataset.phase = p; else delete el.dataset.phase; };
  const clear = () => { for (const t of timers) clearTimeout(t); timers = []; };
  const later = (ms: number, f: () => void) => { timers.push(setTimeout(f, ms)); };
  const part = () => { clear(); waiting = false; set("open"); later(SPLIT.OPEN, () => set("")); };
  // shut and on the new page: part once it is drawn and the shut halves were seen, or once it has kept them waiting too long
  const settle = () => {
    const tick = () => {
      const now = Date.now();
      if ((now - shutAt >= SPLIT.HOLD && isReady()) || now - arrivedAt >= SPLIT.MAX_HOLD) return part();
      later(16, tick);
    };
    tick();
  };
  return {
    get phase() { return phase; },
    /** pressed for another place: close over the page now and wait for the address to change */
    close() {
      if (phase === "close" || phase === "shut") return;
      clear(); waiting = true; set("close");
      later(SPLIT.CLOSE, () => {
        set("shut"); shutAt = Date.now();
        if (!waiting) return settle(); // the page came while the halves were closing
        later(SPLIT.MAX_PENDING, part); // the press led nowhere
      });
    },
    /** the address is now another place's */
    arrive() {
      arrivedAt = Date.now();
      if (phase === "close") { waiting = false; return; } // the close's end settles
      if (phase === "shut" && waiting) { waiting = false; clear(); return settle(); }
      // nothing announced it (Back, a link inside a page): shut over the new page in the frame it is drawn, then part
      clear(); waiting = false; set("shut"); shutAt = arrivedAt; settle();
    },
    stop() { clear(); },
  };
}

/** Pages that make their own opening: no split on arriving at them, first or later (the front door plays its film of the mark instead,
 *  the user 2026-12-01: "we don't need to show the split screen loading animation on the welcome page"). */
const OWN_OPENING = new Set(["/welcome"]);

export function SplitReveal() {
  const path = usePathname() ?? "/";
  const [landed, setLanded] = useState(() => OWN_OPENING.has(path));
  const landing = useRef(!OWN_OPENING.has(path)); // the opening still covers the page: a switch waits for it
  const box = useRef<HTMLDivElement>(null);
  const sx = useRef<HTMLDivElement>(null);
  const m = useRef<ReturnType<typeof splitMachine> | null>(null);
  const here = useRef(path);
  // the opening, once a visit: the mark built, the line, then the halves part when the page is ready
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const t0 = performance.now();
    let raf = 0, done: ReturnType<typeof setTimeout> | undefined;
    const tick = () => {
      const waited = performance.now() - t0;
      if ((waited >= MIN_FULL && ready()) || waited >= MAX_WAIT) {
        el.dataset.open = "1"; landing.current = false;
        done = setTimeout(() => setLanded(true), PART_FULL + 40);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); clearTimeout(done); };
  }, []);
  // a press on a place closes the halves before the router moves: a link marked data-split, or a move made from code (SPLIT_EVENT)
  useEffect(() => {
    const el = sx.current;
    if (!el) return;
    const machine = (m.current = splitMachine(el));
    const cue = (to: string) => { if (!landing.current && !reduced() && !OWN_OPENING.has(to) && switchesPlace(here.current, to)) machine.close(); };
    const click = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[data-split]") as HTMLAnchorElement | null;
      if (!a || (a.target && a.target !== "_self")) return;
      const to = new URL(a.href, window.location.href);
      if (to.origin !== window.location.origin) return;
      a.closest("details[open]")?.removeAttribute("open"); // a place pressed in a menu (the phone's More sheet) shuts the menu behind it
      cue(to.pathname);
    };
    const said = (e: Event) => cue(String((e as CustomEvent<string>).detail ?? ""));
    document.addEventListener("click", click, true); // before the link's own handler starts the move
    window.addEventListener(SPLIT_EVENT, said);
    return () => { document.removeEventListener("click", click, true); window.removeEventListener(SPLIT_EVENT, said); machine.stop(); };
  }, []);
  // the address changed: before the new page is painted, so an unannounced switch is covered from its first frame
  useLayoutEffect(() => {
    const from = here.current;
    here.current = path;
    const machine = m.current;
    if (from === path || !machine || landing.current || reduced()) return;
    if (OWN_OPENING.has(path) && machine.phase !== "close" && machine.phase !== "shut") return; // it opens itself; halves already shut still part
    // a press already closed the halves (any new address is where it led), or one place to another with no press: Back, a link in a page
    if (machine.phase === "close" || machine.phase === "shut" || switchesPlace(from, path)) machine.arrive();
  }, [path]);
  return (
    <>
      <noscript><style>{".sr,.split-move{display:none}"}</style></noscript>
      {!landed && (
        <div ref={box} aria-hidden className="sr sr-full">
          <span className="sr-half sr-l"><span className="sr-cell sr-c1" /><span className="sr-cell sr-c3" /></span>
          <span className="sr-half sr-r"><span className="sr-cell sr-c2" /><span className="sr-cell sr-c4" /></span>
          <span className="sr-line" />
        </div>
      )}
      <div ref={sx} aria-hidden className="split-move">
        <span className="sr-half sr-l"><span className="sr-cell sr-c1" /><span className="sr-cell sr-c3" /></span>
        <span className="sr-half sr-r"><span className="sr-cell sr-c2" /><span className="sr-cell sr-c4" /></span>
        <span className="sr-line" />
      </div>
    </>
  );
}
