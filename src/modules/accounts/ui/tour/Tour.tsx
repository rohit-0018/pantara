"use client";
// The tour of Pantara for a new member, as a journey the member does rather than reads (the user, 2026-12-01: "onboarding tutorial for
// new users, very clear and concise, skip it or go next step by step, awesome UI with good animation"; 2026-12-15: "it should be
// interactive, go here, do this, do that ... one sample studio creation, asks user to enter something, then as it progresses explain each,
// users should be able to press skip on each one"). A welcome with the mark turning after the pointer; then each stop takes the member to
// its page (./steps JOURNEY), waits for what it is about to be on screen (./targets), dims the room with a window cut round it and puts a
// card beside it. A stop that asks the member to do something lets the window take presses (walls keep the rest of the page out), says
// what to do, and ticks it when the page shows it done (./targets holds), going on by itself where it should; its card follows the page
// as it changes (the Studio thinking, then asking, then planning). Every stop can be skipped, and End tour stops it all. It offers itself
// once, to a member who has just finished joining, and is kept as seen the moment it does (accounts seeTour: the person's own event, so
// not again on any device; the user, 2026-12-15: "only for first time users just after login ... it shouldn't pop up for that user
// again"). Help (TourButton), or ?tour=1 on any page, runs it again on request. Keys: the arrows step (not while typing), Escape ends it (not while typing in the page). Still under reduced motion.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Icon } from "@/ui/icons";
import { MarkFollow } from "../MarkFollow";
import { stopsFor, partOf, placeCard, holeFor, wallsFor, beatOf, TOUR_EVENT, BAR, PHONE, type Box, type Placed, type Stop } from "./steps";
import { findTarget, holds, boxOf, fillIdea, firstLink } from "./targets";
import { TOUR_COOKIE } from "../../tour-cookie";
import { seeTourAction } from "@/app/_actions/onboarding";
import "../entry.css";
import "./tour.css";

type Step = { kind: "welcome" } | { kind: "stop"; stop: Stop; n: number } | { kind: "end" };
const PAD = 8; // the window's margin round a target
const POLL = 200; // how often a stop reads the page: its target moves, its state changes
const WAIT = 15000; // how long a stop tries to reach its page before it stays where it is (a heavy page, first built, takes a while)
const TICKED = 900; // a done stop shows its tick this long before it goes on by itself
const SETTLE = 2500; // how long a page just arrived is given to draw what a stop needs before the stop is passed over

const done = () => { document.cookie = `${TOUR_COOKIE}=done; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`; };
const seen = () => document.cookie.split("; ").includes(`${TOUR_COOKIE}=done`);
const typing = (e: EventTarget | null) => e instanceof HTMLElement && (e.tagName === "INPUT" || e.tagName === "TEXTAREA" || e.isContentEditable);
const same = (a: Box | null, b: Box | null) => a === b || (!!a && !!b && Math.round(a.left) === Math.round(b.left) && Math.round(a.top) === Math.round(b.top) && Math.round(a.width) === Math.round(b.width) && Math.round(a.height) === Math.round(b.height));
const ARROW = <svg aria-hidden viewBox="0 0 16 16" className="size-[14px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 8h9M8.5 4l4 4-4 4" /></svg>;
const TICK = <svg aria-hidden viewBox="0 0 40 40" className="tour-tick" fill="none"><circle cx="20" cy="20" r="18" /><path d="m12.5 20.5 5 5 10-11" /></svg>;
const SMALL_TICK = <svg aria-hidden viewBox="0 0 16 16" className="size-[12px]" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="m3.5 8.5 3 3 6-7" /></svg>;
const FULL: Box = { left: 0, top: 0, width: 0, height: 0 }; // a wall over the whole room, drawn by inset

export function Tour({ places, auto, inCompany }: { /** the places this member has, in the rail's order */ places: readonly string[]; /** offer it on its own (accounts tourDue) */ auto: boolean; inCompany: boolean }) {
  const path = usePathname();
  const router = useRouter();
  const [at, setAt] = useState<number | null>(null);
  const [phone, setPhone] = useState(false);
  const [hole, setHole] = useState<Box | null>(null);
  /** the window: round the target, or shut to a point behind the card */
  const [win, setWin] = useState<Box>(FULL);
  const [pos, setPos] = useState<Placed | null>(null);
  const [going, setGoing] = useState(false); // on the way to the stop's page
  const [did, setDid] = useState(false); // the member's part of this stop is done
  const [phase, setPhase] = useState(-1); // which of the stop's phases the page is in (-1: its own words)
  const card = useRef<HTMLDivElement>(null);
  const primary = useRef<HTMLButtonElement>(null);
  const opener = useRef<Element | null>(null);
  const offered = useRef(false);
  const lit = useRef<HTMLElement[] | null>(null);
  const back = useRef(false); // the last move was Back: a stop passed over is passed over backwards
  const stops = useMemo(() => stopsFor(places, phone), [places, phone]);
  const steps = useMemo<Step[]>(() => [{ kind: "welcome" }, ...stops.map((stop, n) => ({ kind: "stop" as const, stop, n })), { kind: "end" }], [stops]);
  const step = at === null ? null : steps[at] ?? null;
  const stop = step?.kind === "stop" ? step.stop : null;
  const beat = stop ? (phase >= 0 ? stop.phases?.[phase]?.beat : undefined) ?? stop : null;
  // the window takes presses where the member is asked to do something there, or to watch the reply come (it scrolls)
  const through = !!hole && !!beat && (!!beat.act || beat.target === "thread");

  const open = useCallback(() => { opener.current = document.activeElement; setPhone(window.innerWidth < PHONE); back.current = false; setAt(0); }, []);
  const close = useCallback(() => { done(); setAt(null); setHole(null); lit.current = null; (opener.current as HTMLElement | null)?.focus?.(); }, []);
  const go = useCallback((to: number) => { if (to < 0) return; if (to >= steps.length) close(); else { back.current = at !== null && to < at; setAt(to); } }, [steps.length, close, at]);
  const next = useCallback(() => { if (at !== null) go(at + 1); }, [at, go]);

  // Help's button, ?tour=1 on any page, and once on its own for a new member, a moment after the page has settled
  useEffect(() => { window.addEventListener(TOUR_EVENT, open); return () => window.removeEventListener(TOUR_EVENT, open); }, [open]);
  useEffect(() => {
    if (path.startsWith("/start") || at !== null) return;
    const url = new URL(window.location.href);
    const asked = url.searchParams.get("tour") === "1";
    if (!asked && (!auto || offered.current || seen())) return;
    // all of it in the timer, so an effect run twice (React's dev check) or cut short by a quick move does not use up the offer
    const t = window.setTimeout(() => {
      offered.current = true;
      if (asked) { url.searchParams.delete("tour"); window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash); }
      // offered on its own: that was this person's one time, kept on the person (any device) and in this browser, whatever happens next
      // (finished, ended, or the tab closed half way); Help still runs it on request
      else { done(); void seeTourAction().catch(() => {}); }
      open();
    }, asked ? 250 : 1100);
    return () => window.clearTimeout(t);
  }, [path, auto, at, open]);

  // the window round what is lit and the card beside it; on a phone the card sits above the bar and the window above the card. Read on
  // every poll, so it is set only when something moved
  const place = useCallback(() => {
    const vw = window.innerWidth, vh = window.innerHeight;
    const cw = card.current?.offsetWidth ?? 400, ch = (vw < PHONE ? card.current?.scrollHeight : card.current?.offsetHeight) ?? 300; // a phone card held short is read at its whole height
    const els = lit.current?.filter((e) => e.isConnected) ?? [];
    const raw = els.length ? boxOf(els) : null;
    const t = raw ? { left: raw.left - PAD, top: raw.top - PAD, width: raw.width + PAD * 2, height: raw.height + PAD * 2 } : null;
    const p = placeCard(t, vw, vh, cw, ch);
    // docked on a phone, the window stops above the card, unless what it lights is down in the bar under the card
    const h0 = t ? holeFor(t, vw, vh, p.side === "dock" && t.top < p.y + ch ? p.y - 10 : vh) : null;
    const h = h0 && h0.width > 0 && h0.height > 0 ? h0 : null;
    const w = h ?? { left: p.x + cw / 2, top: p.y + ch / 2, width: 0, height: 0 };
    setHole((o) => (same(o, h) ? o : h));
    setWin((o) => (same(o, w) ? o : w));
    setPos((o) => (o && o.side === p.side && Math.round(o.x) === Math.round(p.x) && Math.round(o.y) === Math.round(p.y) && o.maxH === p.maxH ? o : p));
  }, []);

  // each stop: to its page, then it reads the page every moment: whether the member's part is done, which phase the page is in, what to
  // light (found again each time, as a reply or a plan arriving moves things) and where the card goes. It runs once per step: the router
  // and the list of steps are read through refs, so a page arriving (which may hand the frame new props) never starts the step over
  const live = useRef({ steps, router, place, go });
  useEffect(() => { live.current = { steps, router, place, go }; });
  const stepKey = step ? (step.kind === "stop" ? step.stop.id : step.kind) : null;
  useEffect(() => {
    if (at === null) return;
    const { steps, router, place } = live.current;
    const s = steps[at];
    lit.current = null;
    let alive = true, timer = 0, pushed: string | null = null, first = true, shown: string | null = null;
    let came = false, arrived = false, kept = false, settled: number | undefined;
    const t0 = performance.now();
    const again = () => { timer = window.setTimeout(tick, POLL); };
    // into view, in whatever scrolls it (the page, or a pane of its own like the Studio's canvas): a short target in the middle of the room
    // it has, a tall one from its top under the bar; on a phone the room is the half above the docked card. A target in the phone's bar is
    // always in view
    const bring = (els: HTMLElement[]) => {
      if (!els.length || !els[0]!.isConnected) return;
      const b = boxOf(els), vh = window.innerHeight, ph = window.innerWidth < PHONE, room = ph ? vh * 0.5 : vh;
      if (ph && b.top >= vh - BAR - 4 && b.top + b.height <= vh + 1) return;
      if (b.top < 64 || b.top + b.height > room - 12) {
        const el = els[0]!, was = el.style.scrollMarginTop;
        el.style.scrollMarginTop = "76px";
        el.scrollIntoView({ block: ph || b.height > room - 140 ? "start" : "center", behavior: "instant" });
        el.style.scrollMarginTop = was;
      }
    };
    // what the member is asked to do takes the focus once it is there: the Studio's box to type in, else the first control in it
    const reach = (els: HTMLElement[], beat: { target: string; press?: string }) => {
      // the control the stop names, else the Studio's box, else what is lit or the first control in it (a block's own opener before its
      // drag grip)
      const named = beat.press ? document.querySelector<HTMLElement>(beat.press) : null;
      const el = named ?? (beat.target === "composer" ? document.getElementById("studio-box") : els[0]?.matches("button, a[href], summary") ? els[0] : els[0]?.querySelector<HTMLElement>("summary") ?? els[0]?.querySelector<HTMLElement>("button:not([disabled]), a[href], textarea, input"));
      el?.focus({ preventScroll: true });
    };
    function tick() {
      if (!alive) return;
      if (!s || s.kind !== "stop") { setGoing(false); place(); return; } // the welcome and the end: placed once, then by their size
      const stop = s.stop, here = window.location.pathname, now = performance.now();
      const pass = () => live.current.go(at! + (back.current ? -1 : 1)); // over this stop, the way the member was going
      const there = stop.at.test(here) && (!stop.needs || holds(stop.needs));
      if (first) { first = false; came = there; }
      if (stop.leave && !back.current && holds(stop.leave)) { live.current.go(at! + 1); return; }
      // a stop with nothing to show (no plan made, no project yet) is passed over: at once when its page was already there, after a
      // moment for a page just arrived (it may still be drawing its list)
      if (there && stop.only && !kept) {
        if (holds(stop.only)) kept = true;
        else if (came || now - (settled ??= now) > SETTLE) return pass();
        else { place(); return again(); }
      }
      const ok = !!stop.done && holds(stop.done);
      setDid(ok);
      if (there) arrived = true;
      // not on its page: go there (on through a list to the first of it, a project); once there and done, the member's own move away
      // (a job opened, a project opened) is the stop done, not a page to go back to
      if (!there && (!ok || !arrived)) {
        lit.current = null;
        if (now - t0 > WAIT) { setGoing(false); place(); return again(); }
        setGoing(true);
        let to = stop.go;
        if (stop.pick && here === stop.go.split("?")[0]) {
          const l = firstLink(stop.pick);
          if (!l) { if (now - (settled ??= now) > SETTLE) return pass(); place(); return again(); } // a list with nothing in it
          to = l;
        }
        if (pushed !== to) { pushed = to; router.push(to); }
        place();
        return again();
      }
      setGoing(false);
      const { beat, phase } = beatOf(stop, holds);
      setPhase(phase);
      const f = findTarget(beat.target);
      lit.current = f?.els ?? null;
      const key = `${phase}:${beat.target}`;
      // the conversation keeps itself at its newest words: the tour never scrolls it (that pulled it to the top for a moment)
      if (f && shown !== key) { shown = key; if (beat.target !== "thread") bring(f.els); if (beat.act) reach(f.els, beat); }
      place();
      again();
    }
    // the step's own start, a tick after it is drawn: nothing done, nothing lit yet
    timer = window.setTimeout(() => { setDid(false); setPhase(-1); setHole(null); tick(); }, 0);
    return () => { alive = false; window.clearTimeout(timer); };
  }, [at, stepKey]);

  // a done stop that goes on by itself: its tick shown a moment first; come back to with Back, it waits for Next instead
  useEffect(() => {
    if (!did || !stop?.auto || back.current) return;
    const t = window.setTimeout(next, TICKED);
    return () => window.clearTimeout(t);
  }, [did, stop, next]);

  // the card's size changes (a line wrapped, a tick drawn) and the window's: place again
  useEffect(() => {
    if (at === null) return;
    const ro = new ResizeObserver(() => place());
    if (card.current) ro.observe(card.current);
    window.addEventListener("resize", place);
    document.documentElement.classList.add("tour-on");
    return () => { ro.disconnect(); window.removeEventListener("resize", place); document.documentElement.classList.remove("tour-on"); };
  }, [at, place]);

  // the main button takes the focus at a stop that only shows (one that asks gives it to what it asks for, once found); the arrows step,
  // Escape ends it, Tab stays inside the card unless the page is the member's to use
  const acting = !!beat?.act;
  useEffect(() => {
    if (at === null) return;
    if (!acting) primary.current?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => {
      const inCard = e.target instanceof Node && !!card.current?.contains(e.target);
      if (e.key === "Escape" && (inCard || !typing(e.target))) { e.preventDefault(); e.stopPropagation(); close(); }
      else if (e.key === "ArrowRight" && !typing(e.target) && inCard) { e.preventDefault(); next(); }
      else if (e.key === "ArrowLeft" && !typing(e.target) && inCard) { e.preventDefault(); go(at - 1); }
      else if (e.key === "Tab" && card.current && !acting) {
        const f = Array.from(card.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), input"));
        if (!f.length) return;
        const first = f[0]!, last = f[f.length - 1]!;
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [at, acting, go, next, close]);

  if (!step || typeof document === "undefined") return null;
  const where = step.kind === "stop" ? partOf(stops, step.n) : null;
  const holeStyle = { transform: `translate(${win.left}px, ${win.top}px)`, width: win.width, height: win.height };
  const ctas = inCompany
    ? [{ href: "/jobs/new", label: "Post a job", main: true }, { href: "/market", label: "Find work" }]
    : [{ href: "/settings", label: "Finish setting up", main: true }, { href: "/market", label: "Look at the Market" }];
  const walls = through && hole ? wallsFor(hole, window.innerWidth, window.innerHeight) : [FULL];
  const pending = !!beat?.act && !did;

  return createPortal(
    <div className="tour" data-side={pos?.side ?? "middle"} data-kind={step.kind}>
      {/* the room dimmed with a window cut round what this stop is about */}
      <div aria-hidden className="tour-dim"><span className="tour-hole" data-on={hole ? "" : undefined} data-act={pending || undefined} style={holeStyle} /></div>
      {/* a press anywhere but the window does nothing; the window itself takes presses only where the member is asked to act */}
      {walls.map((w, i) => <div key={i} aria-hidden className="tour-wall" style={w === FULL ? { inset: 0 } : { transform: `translate(${w.left}px, ${w.top}px)`, width: w.width, height: w.height }} />)}
      <div ref={card} role="dialog" aria-modal={!through} aria-labelledby="tour-h" aria-describedby={step.kind === "welcome" ? undefined : "tour-p"} className="tour-card"
        style={{ transform: `translate(${pos?.x ?? 0}px, ${pos?.y ?? 0}px)`, visibility: pos ? "visible" : "hidden", ...(pos?.maxH && { maxHeight: pos.maxH }) } as React.CSSProperties}>
        <div key={`${at}:${phase}`} className="tour-face grid gap-4">
          {step.kind === "welcome" && <>
            <div aria-hidden className="tour-mark"><MarkFollow /></div>
            <div className="grid gap-1.5 text-center">
              <h2 id="tour-h" className="font-display font-[800] text-[26px] tracking-[-0.035em] leading-tight text-ink">Welcome to Pantara</h2>
            </div>
            <div className="flex items-center justify-between gap-3 pt-1">
              <button type="button" onClick={close} className="tour-skip">Skip</button>
              <button ref={primary} type="button" onClick={() => go(1)} className="tour-next">Show me around{ARROW}</button>
            </div>
          </>}
          {step.kind === "stop" && stop && beat && <>
            {/* the bar is this part's: one piece per stop of the page the member is on */}
            <div aria-hidden className="tour-bar" style={{ "--n": where!.of } as React.CSSProperties}>{Array.from({ length: where!.of }, (_, i) => <span key={`${where!.part}-${i}`} data-on={i < where!.at ? "" : undefined} data-new={i === where!.at - 1 ? "" : undefined} />)}</div>
            <button type="button" onClick={close} aria-label="End the tour" title="End the tour" className="tour-x"><Icon name="x" size={16} /></button>
            <div className="flex items-center gap-3">
              <span aria-hidden className="tour-icon"><Icon name={stop.icon} size={20} /></span>
              <span className="grid text-[12.5px] font-semibold leading-tight tabular-nums"><span className="text-ink">{where!.part}</span><span className="text-ink-3">{where!.at} of {where!.of}</span></span>
              {going && <span className="tour-going">Taking you there</span>}
              {!going && phase >= 0 && !beat.act && <span className="tour-going">Working</span>}
            </div>
            <div className="grid gap-1.5">
              <h2 id="tour-h" className="font-display font-[800] text-[24px] tracking-[-0.035em] leading-tight text-ink">{beat.title}</h2>
              <p id="tour-p" className="text-[14px] leading-[1.5] text-ink-2">{beat.line}</p>
            </div>
            {beat.act && (
              <p role="status" className="tour-act" data-done={did || undefined}>
                <span aria-hidden className="tour-act-mark">{did ? SMALL_TICK : ARROW}</span>
                <span className="min-w-0">{did ? "Done" : beat.act}</span>
              </p>
            )}
            {beat.ideas && !did && (
              <div className="flex flex-wrap gap-1.5" aria-label="Ideas">
                {beat.ideas.map((g) => <button key={g} type="button" className="tour-chip" onClick={() => fillIdea(beat.target, g)}>{g}</button>)}
              </div>
            )}
            <div className="tour-nav flex items-center justify-between gap-3 pt-1">
              {/* past the rest of this page to the next one, or to the end after the last */}
              <button type="button" onClick={() => go(where!.next + 1)} className="tour-skip">Skip {where!.part}</button>
              <span className="flex items-center gap-2">
                <button type="button" onClick={() => go(at! - 1)} className="tour-skip">Back</button>
                {pending
                  ? <button ref={primary} type="button" onClick={next} className="tour-back">Skip step{ARROW}</button>
                  : <button ref={primary} type="button" onClick={next} className="tour-next">Next{ARROW}</button>}
              </span>
            </div>
          </>}
          {step.kind === "end" && <>
            <div aria-hidden className="grid place-items-center pt-1">{TICK}</div>
            <div className="grid gap-1.5 text-center">
              <h2 id="tour-h" className="font-display font-[800] text-[26px] tracking-[-0.035em] leading-tight text-ink">You are set</h2>
              <p id="tour-p" className="text-[14px] leading-[1.5] text-ink-2">The tour is in Help whenever you want it again.</p>
            </div>
            <div className="grid gap-2">
              {ctas.map((c) => <Link key={c.href} href={c.href} onClick={close} className={c.main ? "tour-next justify-center" : "tour-back justify-center"}>{c.label}{c.main && ARROW}</Link>)}
            </div>
            <div className="tour-nav flex items-center justify-between gap-3">
              <button type="button" onClick={() => go(at! - 1)} className="tour-skip">Back</button>
              <button ref={primary} type="button" onClick={close} className="tour-skip text-ink">Done</button>
            </div>
          </>}
        </div>
      </div>
    </div>,
    document.body,
  );
}
