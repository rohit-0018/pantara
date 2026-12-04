"use client";
// The front door's opening, a film of the mark (the user, 2026-12-01: "first the black box, and it works like a video, the other 4 boxes
// come in and sit inside the black box, which is our logo, then our logo zooms in, revealing the other sections"). It plays by itself once
// the opening split (ui/SplitReveal) has parted: the ink box rises onto the page, the four cells fly in from in front of it one after
// another and settle into their places, and the mark zooms in through the gap at its centre until its ink fills the window. That ink is
// the room the promise is said in: its lines rise, the way in under them. As the page scrolls on, the room draws in from the edges into a
// card and leaves. Behind the words the room's ground lives: React Bits' Molten Metal in Pantara's colours (./MoltenMetal). The
// opening always fits one window, whatever its width and height (landing.css .lp-film).
// The zoom grows the mark's box rather than scaling a picture of it, so its edges stay sharp at any size. The box and its cells are not one
// 3D scene: each turns in its own perspective and they paint in order, the cells over the box. Sharing a scene, the GPU sorted the landed
// cells by depth against the box and drew the box over them, so they vanished once they landed (the user, 2026-12-03, twice; a 2px lift
// did not hold on a real graphics card). With reduced motion (or no script) the room and the promise simply stand.
import { useEffect, useRef, useState } from "react";
import { animate, m, useMotionValue, useReducedMotion, useScroll, useTransform, type MotionStyle } from "motion/react";
import { Cta, EASE } from "./Bits";
import { NAV_CHECK } from "./Nav";
import { MoltenMetal } from "./MoltenMetal";

// the cells as ui/Mark places them, in parts of the box (inset 22%, gap 5.5%), each with where it flies in from: off to its own corner,
// far in front of the box, turned
const CELLS = [
  { at: "left-[22%] top-[22%]", tone: "bg-brand", from: { x: "-260%", y: "-170%", z: 700, rotateX: 64, rotateY: -70, rotateZ: -40 } },
  { at: "left-[52.75%] top-[22%]", tone: "lp-glass", from: { x: "280%", y: "-140%", z: 560, rotateX: -50, rotateY: 60, rotateZ: 32 } },
  { at: "left-[22%] top-[52.75%]", tone: "lp-glass", from: { x: "-250%", y: "210%", z: 620, rotateX: 70, rotateY: 40, rotateZ: 24 } },
  { at: "left-[52.75%] top-[52.75%]", tone: "bg-verified", from: { x: "270%", y: "190%", z: 760, rotateX: -60, rotateY: -50, rotateZ: -36 } },
];
/** Half the gap between the cells, in parts of the box: the zoom goes on until this, grown, is past the window's nearer edge. */
const HALF_GAP = 0.0275;
/** The promise, each "anything" marked in its own colour (the user, 2026-12-03: "highlight the anything in orange and green"). */
const LINES: [string, string, string, string][] = [["Ask anyone for ", "anything", ".", "lp-mark-a"], ["Do ", "anything", " for anyone.", "lp-mark-b"]];

/** The opening split, or a split between places, still covers the page: the film waits for it to part. */
const covered = () => !!document.querySelector(".sr-full:not([data-open]), .split-move[data-phase='close'], .split-move[data-phase='shut']");

export function Hero() {
  const still = !!useReducedMotion();
  const stage = useRef<HTMLElement>(null);
  const mark = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<"wait" | "film" | "room">("wait");
  const room = still || phase === "room";
  const play = phase !== "wait";
  // the zoom runs t from 0 to 1 and grows the box by zMax to the power t, so it reads as one even push in
  const t = useMotionValue(0), zMax = useMotionValue(40);
  const z = useTransform(() => Math.pow(zMax.get(), t.get()));
  useEffect(() => {
    if (still) return;
    let raf = 0;
    const go = () => { if (covered()) raf = requestAnimationFrame(go); else setPhase("film"); };
    raf = requestAnimationFrame(go);
    return () => cancelAnimationFrame(raf);
  }, [still]);
  useEffect(() => {
    if (phase !== "film" || !stage.current || !mark.current) return;
    const { width, height } = stage.current.getBoundingClientRect();
    zMax.set((Math.min(width, height) / 2 / (HALF_GAP * mark.current.offsetWidth)) * 1.06);
    const run = animate(t, 1, { duration: 1.15, delay: 2.15, ease: [0.76, 0, 0.24, 1], onComplete: () => setPhase("room") });
    return () => run.stop();
  }, [phase, t, zMax]);
  useEffect(() => { if (room) window.dispatchEvent(new Event(NAV_CHECK)); }, [room]); // the bar over it turns light
  // leaving: the room draws in from the page's margins into a card, its words drifting after it
  // read from the page's own scroll: the opening is the first thing on it, a window tall; measured as a scroll target it read 14% gone at
  // the very top (the zoomed mark resizing inside it), which dimmed the words and the way in (the screens journey's axe check caught it)
  const { scrollY } = useScroll();
  const out = useTransform(scrollY, (y) => (typeof window === "undefined" ? 0 : Math.min(1, Math.max(0, y / Math.max(1, window.innerHeight)))));
  const clip = useTransform(out, (v) => `inset(0px calc(var(--g) * ${v.toFixed(4)}) 0px round calc(var(--u) * ${(v * 64).toFixed(2)}))`);
  const drift = useTransform(out, [0, 1], ["0%", "32%"]);
  const fade = useTransform(out, [0, 0.75], [1, 0]);
  const rise = (delay: number) => ({ initial: { opacity: 0, y: 18 }, animate: room ? { opacity: 1, y: 0 } : undefined, transition: { duration: 0.85, ease: EASE, delay } });
  return (
    <section ref={stage} id="top" aria-labelledby="lp-h1" className="lp-film relative h-[100svh] min-h-[calc(var(--u)*600)] overflow-hidden">
      <noscript><style>{".lp-room{opacity:1!important}.lp-room [style]{transform:none!important;opacity:1!important}.lp-film-mark{display:none}"}</style></noscript>
      {/* the room the zoom opens onto: the promise and the way in */}
      <m.div data-nav-dark={room || undefined} className={`lp-room absolute inset-0 grid place-items-center px-[var(--g)] pt-[72px] pb-[24px] ${room ? "" : "opacity-0"}`} style={still ? undefined : { clipPath: clip }}>
        {room && <MoltenMetal className="absolute inset-0" />}
        <m.div className="relative grid justify-items-center text-center gap-[calc(var(--u)*36)]" style={still ? undefined : { y: drift, opacity: fade }}>
          <h1 id="lp-h1" aria-label={LINES.map(([a, w, b]) => a + w + b).join(" ")} className="lp-display lp-d1 text-oink">
            {LINES.map(([a, word, b, mark], i) => (
              <span key={a + b} className="block overflow-hidden pb-[0.12em] -mb-[0.07em]">
                <m.span className="block" initial={{ y: "110%" }} animate={room ? { y: "0%" } : undefined} transition={{ duration: 1.05, ease: EASE, delay: 0.05 + i * 0.11 }}>{a}<span className={`lp-mark-word ${mark}`}>{word}</span>{b}</m.span>
              </span>
            ))}
          </h1>
          <m.div className="flex flex-wrap justify-center gap-[calc(var(--u)*12)]" {...rise(0.55)}>
            <Cta href="/join" tone="brand">Get started</Cta>
            <Cta href="/market" tone="glass">Look around first</Cta>
          </m.div>
        </m.div>
      </m.div>
      {/* the film: the ink box, the four cells flying in to sit inside it, then the zoom through its centre */}
      {!room && (
        <m.div ref={mark} aria-hidden className="lp-film-mark" style={{ "--z": z } as MotionStyle}>
          <m.span className="lp-film-slab" initial={{ opacity: 0, scale: 0.55, rotateX: 50, y: "18%" }} animate={play ? { opacity: 1, scale: 1, rotateX: 0, y: "0%" } : undefined} transition={{ duration: 0.95, ease: EASE }} />
          {CELLS.map((c, i) => (
            <m.span key={i} className={`lp-film-cell ${c.at} ${c.tone}`} initial={{ opacity: 0, ...c.from }} animate={play ? { opacity: 1, x: "0%", y: "0%", z: 0, rotateX: 0, rotateY: 0, rotateZ: 0 } : undefined}
              transition={{ default: { type: "spring", stiffness: 110, damping: 16, mass: 1, delay: 0.5 + i * 0.16 }, opacity: { duration: 0.3, delay: 0.5 + i * 0.16 } }} />
          ))}
        </m.div>
      )}
    </section>
  );
}
