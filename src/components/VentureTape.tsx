"use client";
import * as React from "react";
import Link from "next/link";
import { motion, useMotionValueEvent, useScroll, useTransform, useVelocity, useSpring } from "motion/react";

/* ─── ROUND 13 · §④ · THE VENTURE'S OWN LENGTH, ALWAYS ON SCREEN ─────────────

   ⛔ `/venture/ostium` IS 4,540px OF WALL AND FORTY-FOUR BRICKS, AND ONCE YOU
   ARE INSIDE IT THERE IS NO WAY TO KNOW WHERE YOU ARE. `measure` reported ONE
   moving element on the whole route. A venture is the largest object in this
   product — 44 jobs, 25 people, £2.45m — and the page gave a reader no sense of
   its shape past the first screen.

   MOTION SOURCE · motion://examples/react/scroll-velocity-linked-offset
   (MotionScore A) — `useVelocity` over the scroll position, so how FAST you
   scroll adds to the offset and not only how far. It is what makes a long list
   feel like it has weight: flick the page and the tape leads, then settles.
   `useVelocity` had ZERO uses in this product. The offset itself is
   `useScroll` + `useTransform`, the shape of
   motion://examples/react/ticker-scroll.

   ⛔ AND IT IS NOT A `Ticker`, WHICH IS WHERE THE FIRST BUILD WENT, AND BOTH
   REASONS ARE MEASUREMENTS.
   ONE · it did not work. `motion-plus` pins motion 12.43 and this app runs
   13.2, so npm nests a second copy of `motion-dom`. `Ticker` DETECTS an
   `offset` prop built by the app's copy — it stops its own animation — and then
   never subscribes to it. On the rendered page the track sat at a constant
   `translateX(-792px)` through the whole 4,540px wall. A deep import of the
   nested copy resolves it and breaks on the next `npm install`.
   TWO · it cost twice what it looked like. `Ticker` clones its items to fill
   the track, so 44 bricks rendered as EIGHTY-EIGHT painted marks, and F3 counts
   painted marks. A venture's tape is 44 × 18px = 792px inside a ~1,200px strip,
   so there is nothing to clone: the whole thing fits, and one translated row is
   the entire mechanism.

   AMPLITUDE, declared and measured (F2) · the tape travels one brick-width
   (18px) for every 44px of page, so a full read of a 4,540px venture moves it
   about 1,850px — more than the viewport is wide. The velocity lead adds up to
   ±120px on a flick and springs back. It occupies a 30px sticky strip, so the
   share of the viewport it affects is small and the share of the CONTENT it
   describes is all of it.

   ⛔ AT REST the tape is fully drawn, every brick in order, in its own state's
   colour, with the first one under the marker — which is true, because at rest
   you are at the top of the wall. Nothing is hidden and nothing is off-screen
   waiting. With no JavaScript it is a static index of the venture, which is
   still worth having. */

export type TapeBrick = { code: string; title: string; hue: string; done: boolean };

export function VentureTape({ bricks, target }: {
  bricks: TapeBrick[];
  /** CSS selector for the section the tape describes */
  target: string;
}) {
  const [el, setEl] = React.useState<HTMLElement | null>(null);
  React.useEffect(() => { setEl(document.querySelector<HTMLElement>(target)); }, [target]);

  const { scrollY } = useScroll();
  const velocity = useVelocity(scrollY);
  /* the lead is springed so a flick reads as momentum rather than as a jump,
     and it is clamped so a trackpad fling cannot throw the tape off its rails */
  const lead = useSpring(useTransform(velocity, (v) => Math.max(-120, Math.min(120, v * 0.06))), {
    stiffness: 120, damping: 26,
  });

  /* ⛔ `window` IS READ INSIDE A TRANSFORM AND MOTION EVALUATES IT EAGERLY —
     which means on the SERVER, where there is no window. The first render of
     this file threw "window is not defined" and took the whole route down. The
     viewport height is state, measured on mount and on resize, so the transform
     is pure arithmetic over numbers that exist in both environments. */
  const [vh, setVh] = React.useState(0);
  const [trackW, setTrackW] = React.useState(0);
  /* a segment is a link only when the track can give it a finger's width */
  const reachable = trackW >= 560;
  const trackRef = React.useRef<HTMLDivElement>(null);
  const [box, setBox] = React.useState({ top: 0, height: 1 });
  React.useEffect(() => {
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      setBox({ top: r.top + window.scrollY, height: Math.max(1, r.height) });
    };
    const all = () => { measure(); setVh(window.innerHeight); setTrackW(trackRef.current?.clientWidth ?? 0); };
    all();
    const ro = new ResizeObserver(all);
    ro.observe(el);
    window.addEventListener("resize", all);
    return () => { ro.disconnect(); window.removeEventListener("resize", all); };
  }, [el]);

  /* one brick-width of travel for every 44px of the section it describes */
  /* ⛔ A PLAIN MOTION VALUE, WRITTEN FROM A FRAME SUBSCRIPTION, AND THE REASON
     IS A DEPENDENCY FACT. `useTransform` over `scrollY` produced a value the
     Ticker read ONCE and never again: `motion-plus` ships its own nested
     `motion-dom`, and the component's subscription path does not pick up
     changes on a value constructed by the app's copy. Writing into a value the
     component can see, from `useMotionValueEvent` on scroll, keeps the
     mechanism — the offset is still scroll position plus a velocity lead — and
     does not depend on two copies of a library agreeing about identity.
     Found on the rendered page: the track sat at a constant translateX(-792px)
     through the entire wall. */
  /* where you are in the section, 0 to 1, plus the velocity lead. The row is
     translated so the brick you are level with sits under the marker. */
  /* ⛔ THE MARKER TRAVELS AND THE ROW HOLDS STILL, AND THE FIRST BUILD HAD IT
     THE OTHER WAY ROUND. A 44-brick tape is 792px inside a ~1,200px strip, so
     the row FITS — and translating something that fits moves it by
     `max(0, 792 - 1200)` = zero. Measured: 0.03px of travel across 1,500px of
     page. A minimap that fits is a map, and what moves on a map is the pin.
     The row still takes a counter-translate, because a venture of a hundred
     bricks does not fit and then both have to move. */
  const through = useTransform([scrollY, lead], ([y, l]) => {
    const p = Math.min(1, Math.max(0, ((y as number) - box.top + vh * 0.5) / box.height));
    return p * Math.max(0, trackW - 4) + (l as number) * 0.25;
  });
  const rowX = useTransform([scrollY], ([y]) => {
    const p = Math.min(1, Math.max(0, ((y as number) - box.top + vh * 0.5) / box.height));
    return -(p * Math.max(0, bricks.length * 18 - trackW));
  });

  return (
    <div className="vt">
      {/* ⛔ THE SEGMENTS ARE LINKS ONLY WHERE THERE IS ROOM FOR A FINGER.
          `walk` rule 5 found forty-four 15×18px targets at 390 — a minimap of
          44 bricks inside a 358px strip gives each brick eight pixels, which is
          neither readable nor tappable, and dressing it up as a link is worse
          than not offering one. Below a 560px track the same row draws as
          marks: the tape still says how long the venture is and where you are
          in it, which is the whole job, and nothing on it pretends to be
          pressable. Measured off the track, not off a breakpoint, because the
          question is whether a brick is wide enough and not how wide the phone
          is. */}
      <div className="vt-track" ref={trackRef}>
        <motion.span aria-hidden className="vt-mark" style={{ x: through }} />
        <motion.div className="vt-row" style={{ x: rowX }}>
          {bricks.map((b) => (
            reachable
              ? <Link key={b.code} href={`/brick/${b.code}`} className="vt-seg" title={`${b.code} · ${b.title}`}
                  style={{ background: b.hue, opacity: b.done ? 0.42 : 1 }} />
              : <span key={b.code} aria-hidden className="vt-seg" style={{ background: b.hue, opacity: b.done ? 0.42 : 1 }} />
          ))}
        </motion.div>
      </div>
      <span className="vt-read">{bricks.length} bricks, in order</span>
    </div>
  );
}
