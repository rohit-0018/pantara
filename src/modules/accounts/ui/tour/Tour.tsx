"use client";
// The tour of Pantara for a new member (the user, 2026-12-01: "onboarding tutorial for new users, very clear and concise, the UI should
// explain what each page is for, give them the option to skip it or go next step by step, awesome UI with good animation"). A welcome
// with the mark turning after the pointer, then one stop per place on the rail: the room dims, a window opens round the place's tile and
// a card beside it says in a line what the page is for, with Back, Next and Skip; then the way to start. The window and the card glide
// from one tile to the next. It offers itself once (steps tourIsDue, the server's tourDue); finishing or skipping it sets its cookie,
// and Help (TourButton), or ?tour=1 on any page, runs it again. Keys: the arrows step, Escape skips. Still under reduced motion.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/ui/icons";
import { MarkFollow } from "../MarkFollow";
import { stopsFor, placeCard, TOUR_EVENT, type Box, type Placed, type Stop } from "./steps";
import { TOUR_COOKIE } from "../../tour-cookie";
import "../entry.css";
import "./tour.css";

type Step = { kind: "welcome" } | { kind: "stop"; stop: Stop; n: number } | { kind: "end" };
const PAD = 6; // the window's margin round a tile
const PHONE = 768, BAR = 56;

const done = () => { document.cookie = `${TOUR_COOKIE}=done; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`; };
const seen = () => document.cookie.split("; ").includes(`${TOUR_COOKIE}=done`);
const ARROW = <svg aria-hidden viewBox="0 0 16 16" className="size-[14px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 8h9M8.5 4l4 4-4 4" /></svg>;
const TICK = <svg aria-hidden viewBox="0 0 40 40" className="tour-tick" fill="none"><circle cx="20" cy="20" r="18" /><path d="m12.5 20.5 5 5 10-11" /></svg>;

export function Tour({ places, auto, inCompany }: { /** the places this member has, in the rail's order */ places: readonly string[]; /** offer it on its own (accounts tourDue) */ auto: boolean; inCompany: boolean }) {
  const path = usePathname();
  const [at, setAt] = useState<number | null>(null);
  const [hole, setHole] = useState<Box | null>(null);
  /** the window: round the tile, or shut to a point behind the card */
  const [win, setWin] = useState<Box>({ left: 0, top: 0, width: 0, height: 0 });
  const [pos, setPos] = useState<Placed | null>(null);
  const [arrow, setArrow] = useState<number | null>(null);
  const card = useRef<HTMLDivElement>(null);
  const primary = useRef<HTMLButtonElement>(null);
  const opener = useRef<Element | null>(null);
  const offered = useRef(false);
  const stops = useMemo(() => stopsFor(places), [places]);
  const steps = useMemo<Step[]>(() => [{ kind: "welcome" }, ...stops.map((stop, n) => ({ kind: "stop" as const, stop, n })), { kind: "end" }], [stops]);
  const step = at === null ? null : steps[at] ?? null;

  const open = useCallback(() => { opener.current = document.activeElement; setAt(0); }, []);
  const close = useCallback(() => { done(); setAt(null); setHole(null); (opener.current as HTMLElement | null)?.focus?.(); }, []);
  const go = useCallback((to: number) => { if (to < 0) return; if (to >= steps.length) close(); else setAt(to); }, [steps.length, close]);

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
      open();
    }, asked ? 250 : 1100);
    return () => window.clearTimeout(t);
  }, [path, auto, at, open]);

  // where the window and the card go: round the stop's tile when it is on screen, else the card alone in the middle (on a phone, over the bar)
  const measure = useCallback(() => {
    if (!step) return;
    let box: Box | null = null;
    if (step.kind === "stop") {
      const el = Array.from(document.querySelectorAll<HTMLElement>(`[data-tour="${step.stop.href}"]`)).find((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; });
      if (el) {
        el.scrollIntoView({ block: "nearest" });
        const r = el.getBoundingClientRect();
        box = { left: r.left - PAD, top: r.top - PAD, width: r.width + PAD * 2, height: r.height + PAD * 2 };
      }
    }
    const vw = window.innerWidth, vh = window.innerHeight;
    const cw = card.current?.offsetWidth ?? 380, ch = card.current?.offsetHeight ?? 280;
    let p = placeCard(box, vw, vh, cw, ch);
    if (p.side === "middle" && vw < PHONE && step.kind === "stop") p = { ...p, y: Math.max(12, vh - BAR - 12 - ch) };
    setHole(box);
    setWin(box ?? { left: p.x + cw / 2, top: p.y + ch / 2, width: 0, height: 0 });
    setPos(p);
    setArrow(!box ? null : p.side === "right" ? Math.min(ch - 22, Math.max(22, box.top + box.height / 2 - p.y)) : p.side === "above" ? Math.min(cw - 22, Math.max(22, box.left + box.width / 2 - p.x)) : null);
  }, [step]);
  // the observer tells once as it starts (before the step is painted) and again whenever the card changes size
  useEffect(() => {
    if (at === null) return;
    const ro = new ResizeObserver(() => measure());
    if (card.current) ro.observe(card.current);
    window.addEventListener("resize", measure);
    document.documentElement.classList.add("tour-on");
    return () => { ro.disconnect(); window.removeEventListener("resize", measure); document.documentElement.classList.remove("tour-on"); };
  }, [at, measure]);

  // the arrows step, Escape skips, Tab stays inside the card; the main button takes the focus at each step
  useEffect(() => {
    if (at === null) return;
    primary.current?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); }
      else if (e.key === "ArrowRight") { e.preventDefault(); go(at + 1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); go(at - 1); }
      else if (e.key === "Tab" && card.current) {
        const f = Array.from(card.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled])"));
        if (!f.length) return;
        const first = f[0]!, last = f[f.length - 1]!;
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [at, go, close]);

  if (!step || typeof document === "undefined") return null;
  const total = stops.length;
  const holeStyle = { transform: `translate(${win.left}px, ${win.top}px)`, width: win.width, height: win.height };
  const ctas = inCompany
    ? [{ href: "/jobs/new", label: "Post a job", main: true }, { href: "/studio", label: "Ask the Studio" }, { href: "/market", label: "Find work" }]
    : [{ href: "/settings", label: "Finish setting up", main: true }, { href: "/market", label: "Look at the Market" }];

  return createPortal(
    <div className="tour" data-side={pos?.side ?? "middle"} data-kind={step.kind}>
      {/* the room dimmed with a window cut round the place this stop is about; a press on the dim does nothing */}
      <div aria-hidden className="tour-dim"><span className="tour-hole" data-on={hole ? "" : undefined} style={holeStyle} /></div>
      <div ref={card} role="dialog" aria-modal="true" aria-labelledby="tour-h" aria-describedby="tour-p" className="tour-card"
        style={{ transform: `translate(${pos?.x ?? 0}px, ${pos?.y ?? 0}px)`, visibility: pos ? "visible" : "hidden", ...(arrow !== null ? { "--arrow": `${arrow}px` } : {}) } as React.CSSProperties}>
        {arrow !== null && <span aria-hidden className="tour-arrow" />}
        <div key={at} className="tour-face grid gap-4">
          {step.kind === "welcome" && <>
            <div aria-hidden className="tour-mark"><MarkFollow /></div>
            <div className="grid gap-1.5 text-center">
              <h2 id="tour-h" className="font-display font-[800] text-[26px] tracking-[-0.035em] leading-tight text-ink">Welcome to Pantara</h2>
              <p id="tour-p" className="text-[14px] leading-[1.5] text-ink-2">A quick look at where everything is: {total} stops, one line each.</p>
            </div>
            <div className="flex items-center justify-between gap-3 pt-1">
              <button type="button" onClick={close} className="tour-skip">Skip</button>
              <button ref={primary} type="button" onClick={() => go(1)} className="tour-next">Show me around{ARROW}</button>
            </div>
          </>}
          {step.kind === "stop" && <>
            <div aria-hidden className="tour-bar" style={{ "--n": total } as React.CSSProperties}>{stops.map((s, i) => <span key={s.href} data-on={i <= step.n ? "" : undefined} data-new={i === step.n ? "" : undefined} />)}</div>
            <div className="flex items-center gap-3">
              <span aria-hidden className="tour-icon"><Icon name={step.stop.icon} size={20} /></span>
              <span className="text-[12.5px] font-semibold text-ink-3 tabular-nums">{step.n + 1} of {total}</span>
            </div>
            <div className="grid gap-1.5">
              <h2 id="tour-h" className="font-display font-[800] text-[24px] tracking-[-0.035em] leading-tight text-ink">{step.stop.title}</h2>
              <p id="tour-p" className="text-[14px] leading-[1.5] text-ink-2">{step.stop.line}</p>
            </div>
            <div className="flex items-center justify-between gap-3 pt-1">
              <button type="button" onClick={close} className="tour-skip">Skip tour</button>
              <span className="flex items-center gap-2">
                <button type="button" onClick={() => go(at! - 1)} className="tour-back">Back</button>
                <button ref={primary} type="button" onClick={() => go(at! + 1)} className="tour-next">Next{ARROW}</button>
              </span>
            </div>
          </>}
          {step.kind === "end" && <>
            <div aria-hidden className="grid place-items-center pt-1">{TICK}</div>
            <div className="grid gap-1.5 text-center">
              <h2 id="tour-h" className="font-display font-[800] text-[26px] tracking-[-0.035em] leading-tight text-ink">You are set</h2>
              <p id="tour-p" className="text-[14px] leading-[1.5] text-ink-2">Start with one of these. The tour is in Help whenever you want it again.</p>
            </div>
            <div className="grid gap-2">
              {ctas.map((c) => <Link key={c.href} href={c.href} onClick={close} className={c.main ? "tour-next justify-center" : "tour-back justify-center"}>{c.label}{c.main && ARROW}</Link>)}
            </div>
            <div className="flex items-center justify-between gap-3">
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
