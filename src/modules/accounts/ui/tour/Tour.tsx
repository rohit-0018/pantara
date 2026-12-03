"use client";
// The tour of Pantara for a new member, as a journey through the product (the user, 2026-12-01: "onboarding tutorial for new users,
// very clear and concise, skip it or go next step by step, awesome UI with good animation"; 2026-12-03: "start with the studio, it should
// be interactive, prompts you to type what you wanna build, highlights the right hand side and shows what decomposition means, then the
// project page, business analytics, insights, the market, the wire, notifications, join a society, browse a society"). A welcome with
// the mark turning after the pointer; then each stop takes the member to its page (./steps JOURNEY), waits for what it is about to be on
// screen (./targets), dims the room with a window cut round it and puts a card beside it with Back, Next and Skip. The first stop asks
// what they want to build, and Next waits for it; the second draws that sentence cut into priced blocks; the end offers to send it to
// the Studio for real. A page with nothing to point at yet (no project) gets the card's own picture instead. It offers itself once
// (steps tourIsDue, the server's tourDue); finishing or skipping it sets its cookie, and Help (TourButton), or ?tour=1 on any page, runs
// it again. Keys: the arrows step (not while typing), Enter goes on from the box, Escape skips. Still under reduced motion.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Icon } from "@/ui/icons";
import { MarkFollow } from "../MarkFollow";
import { stopsFor, placeCard, holeFor, cutGoal, goalSaid, SUGGESTIONS, TOUR_EVENT, BAR, type Box, type Placed, type Stop } from "./steps";
import { findTarget, firstLink, boxOf } from "./targets";
import { TOUR_COOKIE } from "../../tour-cookie";
import "../entry.css";
import "./tour.css";

type Step = { kind: "welcome" } | { kind: "stop"; stop: Stop; n: number } | { kind: "end" };
const PAD = 8; // the window's margin round a target
const WAIT = 15000; // how long a stop looks for its page and target before it explains with its own picture (a heavy page, first built, takes a while)

const done = () => { document.cookie = `${TOUR_COOKIE}=done; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`; };
const seen = () => document.cookie.split("; ").includes(`${TOUR_COOKIE}=done`);
const typing = (e: EventTarget | null) => e instanceof HTMLElement && (e.tagName === "INPUT" || e.tagName === "TEXTAREA" || e.isContentEditable);
const ARROW = <svg aria-hidden viewBox="0 0 16 16" className="size-[14px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 8h9M8.5 4l4 4-4 4" /></svg>;
const TICK = <svg aria-hidden viewBox="0 0 40 40" className="tour-tick" fill="none"><circle cx="20" cy="20" r="18" /><path d="m12.5 20.5 5 5 10-11" /></svg>;

/** The sentence cut into blocks, each a priced job made by Pantara AI or taken on the market. */
function PlanPicture({ goal }: { goal: string }) {
  const blocks = cutGoal(goal);
  return (
    <div className="tour-pic grid gap-2">
      <p className="tour-said">{goal.trim() || "Your sentence"}</p>
      <ul className="grid gap-1.5">
        {blocks.map((b, i) => (
          <li key={b.title} className="tour-block" style={{ "--i": i } as React.CSSProperties}>
            <span className="grid min-w-0"><span className="text-[11.5px] font-semibold text-ink-3">{b.field}</span><span className="text-[13.5px] font-semibold text-ink leading-snug">{b.title}</span></span>
            <span className="tour-tag" data-ai={b.ai || undefined}>{b.ai ? "Pantara AI" : "Market"}</span>
            <b className="text-[13px] tabular-nums text-ink whitespace-nowrap">{b.price}</b>
          </li>
        ))}
      </ul>
    </div>
  );
}
/** A project when there is none yet: its blocks by where they stand. */
function ProjectPicture() {
  const rows: [string, string, string][] = [["Logo and brand guide", "Done", "done"], ["Website, designed and live", "In hand", "hand"], ["Launch plan and outreach", "Open", "open"]];
  return (
    <ul className="tour-pic grid gap-1.5">
      {rows.map(([t, s, k], i) => <li key={t} className="tour-block" style={{ "--i": i } as React.CSSProperties}><span className="text-[13.5px] font-semibold text-ink truncate">{t}</span><span className="tour-state" data-k={k}>{s}</span></li>)}
    </ul>
  );
}
/** A project's figures when there is none yet: spend by field as bars. */
function ChartPicture() {
  const bars: [string, number][] = [["Front End", 0.9], ["Design", 0.55], ["Growth", 0.4], ["Legal", 0.25]];
  return (
    <ul className="tour-pic grid gap-2">
      {bars.map(([f, v], i) => <li key={f} className="grid grid-cols-[76px_minmax(0,1fr)] items-center gap-2 text-[12px] font-semibold text-ink-2"><span>{f}</span><span className="tour-meter"><span style={{ "--v": v, "--i": i } as React.CSSProperties} /></span></li>)}
    </ul>
  );
}

export function Tour({ places, auto, inCompany }: { /** the places this member has, in the rail's order */ places: readonly string[]; /** offer it on its own (accounts tourDue) */ auto: boolean; inCompany: boolean }) {
  const path = usePathname();
  const router = useRouter();
  const [at, setAt] = useState<number | null>(null);
  const [goal, setGoal] = useState("");
  const [hole, setHole] = useState<Box | null>(null);
  /** the window: round the target, or shut to a point behind the card */
  const [win, setWin] = useState<Box>({ left: 0, top: 0, width: 0, height: 0 });
  const [pos, setPos] = useState<Placed | null>(null);
  const [thin, setThin] = useState(false); // nothing of the page's own to point at: the card draws its picture
  const [going, setGoing] = useState(false); // on the way to the stop's page
  const card = useRef<HTMLDivElement>(null);
  const primary = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLInputElement>(null);
  const opener = useRef<Element | null>(null);
  const offered = useRef(false);
  const lit = useRef<HTMLElement[] | null>(null);
  const stops = useMemo(() => stopsFor(places), [places]);
  const steps = useMemo<Step[]>(() => [{ kind: "welcome" }, ...stops.map((stop, n) => ({ kind: "stop" as const, stop, n })), { kind: "end" }], [stops]);
  const step = at === null ? null : steps[at] ?? null;
  const blocked = step?.kind === "stop" && !!step.stop.ask && !goalSaid(goal);

  const open = useCallback(() => { opener.current = document.activeElement; setAt(0); }, []);
  const close = useCallback(() => { done(); setAt(null); setHole(null); lit.current = null; (opener.current as HTMLElement | null)?.focus?.(); }, []);
  const go = useCallback((to: number) => { if (to < 0) return; if (to >= steps.length) close(); else setAt(to); }, [steps.length, close]);
  const next = useCallback(() => { if (at !== null && !blocked) go(at + 1); }, [at, blocked, go]);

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

  // the window round what is lit and the card beside it; on a phone the card sits above the bar and the window above the card
  const place = useCallback(() => {
    const vw = window.innerWidth, vh = window.innerHeight;
    const cw = card.current?.offsetWidth ?? 400, ch = card.current?.offsetHeight ?? 300;
    const els = lit.current?.filter((e) => e.isConnected) ?? [];
    const raw = els.length ? boxOf(els) : null;
    const t = raw ? { left: raw.left - PAD, top: raw.top - PAD, width: raw.width + PAD * 2, height: raw.height + PAD * 2 } : null;
    const p = placeCard(t, vw, vh, cw, ch);
    // docked on a phone, the window stops above the card, unless what it lights is down in the bar under the card
    const h = t ? holeFor(t, vw, vh, p.side === "dock" && t.top < p.y + ch ? p.y - 10 : vh) : null;
    setHole(h && h.width > 0 && h.height > 0 ? h : null);
    setWin(h && h.width > 0 && h.height > 0 ? h : { left: p.x + cw / 2, top: p.y + ch / 2, width: 0, height: 0 });
    setPos(p);
  }, []);

  // each stop: to its page (on through a list to the first project or society), then wait for its target, bring it into view and light it.
  // It runs once per step: the router and the list of steps are read through refs, so a page arriving (which may hand the frame new
  // props) never starts the step's search over
  const live = useRef({ steps, router, place });
  useEffect(() => { live.current = { steps, router, place }; });
  const stepKey = step ? (step.kind === "stop" ? step.stop.id : step.kind) : null;
  useEffect(() => {
    if (at === null) return;
    const { steps, router, place } = live.current;
    const s = steps[at];
    lit.current = null;
    let alive = true, timer = 0, pushed: string | null = null;
    const t0 = performance.now();
    const again = () => { timer = window.setTimeout(tick, 140); };
    // the step's own start, a tick after it is drawn: nothing lit yet, the card where it can go
    const start = () => {
      if (!alive) return;
      setThin(false); setHole(null);
      if (!s || s.kind !== "stop") { setGoing(false); place(); return; }
      setGoing(!s.stop.at.test(window.location.pathname)); place(); tick();
    };
    function tick() {
      if (!alive || !s || s.kind !== "stop") return;
      const stop = s.stop;
      const here = window.location.pathname, late = performance.now() - t0 > WAIT;
      if (!stop.at.test(here)) {
        if (late) { setGoing(false); setThin(true); place(); return; }
        let to = stop.go;
        if (stop.pick && here === stop.go.split("?")[0]) { const l = firstLink(stop.pick); if (!l) return again(); to = l; }
        if (pushed !== to) { pushed = to; router.push(to); }
        return again();
      }
      const f = findTarget(stop.target);
      if (!f && !late) return again();
      setGoing(false);
      lit.current = f?.els ?? null; setThin(!f || !!f.thin);
      const els = lit.current;
      // into view, in whatever scrolls it (the page, or a pane of its own like the Studio's): a short target in the middle of the room
      // it has, a tall one from its top under the bar; on a phone the room is the half above the docked card. A target in the phone's
      // bar is always in view.
      const bring = () => {
        if (!els?.length || !els[0]!.isConnected) return;
        const b = boxOf(els), vh = window.innerHeight, phone = window.innerWidth < 768, room = phone ? vh * 0.5 : vh;
        if (phone && b.top >= vh - BAR - 4 && b.top + b.height <= vh + 1) return; // in the bar itself, not merely below the fold
        if (b.top < 64 || b.top + b.height > room - 12) {
          const el = els[0]!, was = el.style.scrollMarginTop;
          el.style.scrollMarginTop = "76px";
          el.scrollIntoView({ block: phone || b.height > room - 140 ? "start" : "center", behavior: "instant" });
          el.style.scrollMarginTop = was;
        }
      };
      bring();
      requestAnimationFrame(() => { if (alive) place(); });
      // a page arriving settles for a moment after it is there (its rise, its split, a pane scrolling itself): bring it back and light it
      // again where it lands
      for (const ms of [450, 1100]) window.setTimeout(() => { if (alive) { bring(); place(); } }, ms);
    }
    timer = window.setTimeout(start, 0);
    return () => { alive = false; window.clearTimeout(timer); };
  }, [at, stepKey]);

  // the card's size changes (a picture drawn, a line wrapped) and the window's: place again
  useEffect(() => {
    if (at === null) return;
    const ro = new ResizeObserver(() => place());
    if (card.current) ro.observe(card.current);
    window.addEventListener("resize", place);
    document.documentElement.classList.add("tour-on");
    return () => { ro.disconnect(); window.removeEventListener("resize", place); document.documentElement.classList.remove("tour-on"); };
  }, [at, place]);

  // the main button (or the box, on the stop that asks) takes the focus at each step; the arrows step, Escape skips, Tab stays inside
  useEffect(() => {
    if (at === null) return;
    const s = steps[at];
    if (s?.kind === "stop" && s.stop.ask) box.current?.focus({ preventScroll: true }); else primary.current?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); }
      else if (e.key === "ArrowRight" && !typing(e.target)) { e.preventDefault(); next(); }
      else if (e.key === "ArrowLeft" && !typing(e.target)) { e.preventDefault(); go(at - 1); }
      else if (e.key === "Tab" && card.current) {
        const f = Array.from(card.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), input"));
        if (!f.length) return;
        const first = f[0]!, last = f[f.length - 1]!;
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [at, steps, go, next, close]);

  if (!step || typeof document === "undefined") return null;
  const total = stops.length;
  const holeStyle = { transform: `translate(${win.left}px, ${win.top}px)`, width: win.width, height: win.height };
  const ask = goalSaid(goal) && places.includes("/studio") ? `/studio?ask=${encodeURIComponent(goal.trim())}` : null;
  const ctas = inCompany
    ? [...(ask ? [{ href: ask, label: "Send it to the Studio", main: true }] : []), { href: "/jobs/new", label: "Post a job", main: !ask }, { href: "/market", label: "Find work" }]
    : [{ href: "/settings", label: "Finish setting up", main: true }, { href: "/market", label: "Look at the Market" }];
  const s = step.kind === "stop" ? step.stop : null;
  const pic = s?.illus && (s.illusAlways || thin) ? s.illus : null;

  return createPortal(
    <div className="tour" data-side={pos?.side ?? "middle"} data-kind={step.kind}>
      {/* the room dimmed with a window cut round what this stop is about; a press on the dim does nothing */}
      <div aria-hidden className="tour-dim"><span className="tour-hole" data-on={hole ? "" : undefined} style={holeStyle} /></div>
      <div ref={card} role="dialog" aria-modal="true" aria-labelledby="tour-h" aria-describedby={step.kind === "welcome" ? undefined : "tour-p"} className="tour-card"
        style={{ transform: `translate(${pos?.x ?? 0}px, ${pos?.y ?? 0}px)`, visibility: pos ? "visible" : "hidden" } as React.CSSProperties}>
        <div key={at} className="tour-face grid gap-4">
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
          {step.kind === "stop" && s && <>
            <div aria-hidden className="tour-bar" style={{ "--n": total } as React.CSSProperties}>{stops.map((x, i) => <span key={x.id} data-on={i <= step.n ? "" : undefined} data-new={i === step.n ? "" : undefined} />)}</div>
            <div className="flex items-center gap-3">
              <span aria-hidden className="tour-icon"><Icon name={s.icon} size={20} /></span>
              <span className="text-[12.5px] font-semibold text-ink-3 tabular-nums">{step.n + 1} of {total}</span>
              {going && <span className="tour-going">Taking you there</span>}
            </div>
            <div className="grid gap-1.5">
              <h2 id="tour-h" className="font-display font-[800] text-[24px] tracking-[-0.035em] leading-tight text-ink">{s.title}</h2>
              <p id="tour-p" className="text-[14px] leading-[1.5] text-ink-2">{s.line}</p>
            </div>
            {s.ask && (
              <div className="grid gap-2.5">
                <label htmlFor="tour-goal" className="sr-only">What you want to build</label>
                <input ref={box} id="tour-goal" value={goal} maxLength={200} autoComplete="off" placeholder="I want to build..." className="tour-input"
                  onChange={(e) => setGoal(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); next(); } }} />
                <div className="flex flex-wrap gap-1.5" aria-label="Ideas">
                  {SUGGESTIONS.map((g) => <button key={g} type="button" className="tour-chip" aria-pressed={goal === g} onClick={() => { setGoal(g); box.current?.focus(); }}>{g}</button>)}
                </div>
              </div>
            )}
            {pic === "plan" && <PlanPicture goal={goal} />}
            {pic === "project" && <ProjectPicture />}
            {pic === "chart" && <ChartPicture />}
            <div className="flex items-center justify-between gap-3 pt-1">
              <button type="button" onClick={close} className="tour-skip">Skip tour</button>
              <span className="flex items-center gap-2">
                <button type="button" onClick={() => go(at! - 1)} className="tour-back">Back</button>
                <button ref={primary} type="button" onClick={next} disabled={blocked} aria-disabled={blocked} className="tour-next">{s.ask ? "Cut it" : "Next"}{ARROW}</button>
              </span>
            </div>
          </>}
          {step.kind === "end" && <>
            <div aria-hidden className="grid place-items-center pt-1">{TICK}</div>
            <div className="grid gap-1.5 text-center">
              <h2 id="tour-h" className="font-display font-[800] text-[26px] tracking-[-0.035em] leading-tight text-ink">You are set</h2>
              <p id="tour-p" className="text-[14px] leading-[1.5] text-ink-2">{ask ? "Your sentence is ready in the Studio. The tour is in Help whenever you want it again." : "Start with one of these. The tour is in Help whenever you want it again."}</p>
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
