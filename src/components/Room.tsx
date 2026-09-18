"use client";
import * as React from "react";
import { motion, useReducedMotion } from "motion/react";
import { Carousel, useCarousel } from "motion-plus/react";
import { useBoxRect } from "./usebox";

/* MOTION SOURCE · the card answering a pointer.
   `whileHover` and `whileTap` with a spring, the press-feedback pattern from
   motion://examples/react/confetti (MotionScore S), where a button springs
   under the press before anything else happens. Both are dropped entirely
   under `useReducedMotion` rather than shortened. */

/* A room: a full-width band of one colour. Hard cuts between rooms — the
   primary reference's rule. The dark room carries a pointer-tracked light,
   which is how the surface answers the pointer. */

export function Room({
  children, tone = "paper", hue, className, style, lit, flush,
}: {
  children: React.ReactNode;
  tone?: "paper" | "dark" | "brand" | "hue" | "sunk";
  hue?: { room: string; solid: string; deep: string };
  className?: string; style?: React.CSSProperties; lit?: boolean; flush?: boolean;
}) {
  const { ref, onEnter, rect } = useBoxRect<HTMLDivElement>();
  const reduced = useReducedMotion();

  /* §M10 · the rect is cached on arrival rather than read on every move. The
     room's box does not change while a pointer travels across it, and reading
     it per event forced a synchronous layout at pointer frequency. */
  const onMove = React.useCallback((e: React.MouseEvent) => {
    if (!lit || !ref.current) return;
    const r = rect();
    if (!r) return;
    /* Measured from the room's own box, which is exactly the box the light
       paints into. Anything else is a gap between the two. */
    ref.current.style.setProperty("--mx", `${Math.round(e.clientX - r.left)}px`);
    ref.current.style.setProperty("--my", `${Math.round(e.clientY - r.top)}px`);
  }, [lit, rect, ref]);

  const bg =
    tone === "dark" ? "var(--color-brand-deep)"
    : tone === "brand" ? "var(--color-brand)"
    : tone === "sunk" ? "var(--color-sunk)"
    : tone === "hue" && hue ? hue.room
    : "var(--color-surface)";
  const fg =
    tone === "dark" ? "var(--color-oink)"
    : tone === "brand" ? "#fff"
    : tone === "hue" && hue ? hue.deep
    : "var(--color-ink)";

  /* Secondary text on a coloured ground is an opaque blend of that ground's own
     ink with the ground itself — never a transparent copy of the primary. A
     washed-out string cannot be checked for contrast and reads as unfinished. */
/* ⛔ ROUND NINE · A CORRECTION TO A FIX I ALREADY CLAIMED WAS COMPLETE.
   `Co-ordinating pass 3` moved these two inks off a `color-mix` and onto the
   hue's own `deep`, and its commit message said the two shared inks were now
   legible. It changed ONE of the FIVE files that set them. `/seo`'s Doorway
   still measured 4.11:1 on four of its state labels afterwards, because this
   file — not `prim.tsx` — is what paints that room.

   THE ARITHMETIC, COMPUTED ACROSS ALL TWELVE HUES BEFORE CHOOSING:
     74% → 3.01   ·   85% → 3.67   ·   92% → 4.18   ·   even 100% → 4.83
   No percentage clears AA for all twelve, so a mix was never going to work.

   ⛔ THE DECISION: both inks are `deep`, and on a coloured room the hierarchy is
   carried by SIZE AND WEIGHT rather than by a second lightness — which is what
   `mono` and 19–86 do, cited by three of this round's agents for exactly this
   reason. A quieter line that cannot be read is not quieter, it is missing.
   Reverse it by restoring the two `color-mix` values; the fault returns with
   them, in five places instead of one. */
  const ink2 =
    tone === "dark" ? "var(--color-oink-2)"
    : tone === "brand" ? "rgba(255,255,255,.86)"
    : tone === "hue" && hue ? hue.deep
    : "var(--color-ink-2)";
  const ink3 =
    tone === "dark" ? "var(--color-oink-3)"
    : tone === "brand" ? "rgba(255,255,255,.74)"
    : tone === "hue" && hue ? hue.deep
    : "var(--color-ink-3)";

  return (
    <div
      ref={ref}
      onMouseEnter={onEnter}
      onMouseMove={onMove}
      className={`room ${lit ? "lit" : ""} ${className ?? ""}`}
      style={{
        background: bg, color: fg, padding: flush ? 0 : undefined,
        ["--room-ink-2" as string]: ink2, ["--room-ink-3" as string]: ink3,
        ...style,
      }}
    >
      <div style={{ position: "relative" }}>{children}</div>
    </div>
  );
}

/* A labelled shelf of tiles. This is the navigation model: the content is the
   navigation, not a list of words in a rail. (Deezer home.) */
/* ─── ROUND 9V · V-F2 · THE SHELF IS A CAROUSEL ──────────────────────────────

   MOTION SOURCE · Motion+'s `Carousel` (`motion-plus/react`), which §④ names at
   ⛔ **ZERO USES** and gives to "any content-browsing surface". A shelf of eight
   jobs matched to you is exactly that — the market's one browsing object, on
   the market, which is the tab where browsing is the whole subject.

   ⛔ AND IT WAS A HAND-ROLLED RE-IMPLEMENTATION OF IT. The old `Shelf` was a
   `display: flex` with `overflow-x: auto`, `scroll-snap-type: x proximity`, two
   arrow buttons and a `scrollBy({ behavior: "smooth" })`. That is `Carousel`,
   written badly: no page snapping, no wheel swipe, no momentum resting on the
   nearest item, and a `scrollBy` that guesses `max(280, clientWidth * 0.8)`
   rather than knowing where the pages are. **Three surfaces read this — the
   index twice, the market, the network — so the mechanism arrives on four
   shelves from one file.**

   ⚑ THE ARROWS STAY IN THE HEADER, WHICH IS WHY THERE IS A HEADLESS CHILD.
   `useCarousel()` must be called inside the `Carousel`, and the controls belong
   beside the heading rather than floating over the content. `<Lift/>` is a child
   that renders nothing and hands the carousel's API up, so the header drives it
   with `nextPage`/`prevPage` and reads `isNextActive`/`isPrevActive` instead of
   measuring `scrollLeft` against `scrollWidth` by hand.

   ⛔ AT REST the items are in the served markup, in order, and the carousel adds
   the paging. With JavaScript off it is a row of cards that scrolls, which is
   what it was.                                                               */
export function Shelf({
  title, sub, right, children, id,
}: { title: React.ReactNode; sub?: React.ReactNode; right?: React.ReactNode; children: React.ReactNode; id?: string }) {
  /* ⛔ THE CONTROLS COME UP IN A REF AND THE STATE IS TWO BOOLEANS.
     The first version lifted the whole carousel API into state from an effect
     with no dependency array — and `useCarousel()` returns a NEW OBJECT every
     render, so `setApi` re-rendered, which re-ran the effect, which called
     `setApi`. React said "Maximum update depth exceeded" and it said it twice.
     Caught by driving the arrows, not by a compiler.

     Functions do not need to be state; only the things the header DRAWS do. */
  const drive = React.useRef<{ next: () => void; prev: () => void }>({ next: () => {}, prev: () => {} });
  const [ends, setEnds] = React.useState({ prev: true, next: true });

  return (
    <section id={id} style={{ display: "grid", gap: 14 }}>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
        <div style={{ display: "grid", gap: 4, minWidth: 0 }}>
          <h2 style={{ fontSize: 20, fontWeight: 700, letterSpacing: "-0.028em" }}>{title}</h2>
          {sub && <span style={{ fontSize: 13, color: "var(--color-ink-3)" }}>{sub}</span>}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {right ? <React.Fragment key="right">{right}</React.Fragment> : null}
          <div style={{ display: "flex", gap: 6 }} className="shelf-arrows">
            <Arrow dir={-1} disabled={!ends.prev} onClick={() => drive.current.prev()} />
            <Arrow dir={1} disabled={!ends.next} onClick={() => drive.current.next()} />
          </div>
        </div>
      </div>
      {/* ⚑ `items` AND `children` ARE TWO DIFFERENT SLOTS, and the first
          version of this had `Lift` in the wrong one. Read off the compiled
          source: `Carousel` forwards `items` through `...props` to `Ticker`,
          which renders the scrolling set — and passes `children` down into
          `CarouselView`, which is INSIDE `CarouselContext.Provider`. So the
          cards are `items` and the headless control-lifter is a `child`, or
          `useCarousel()` throws "must be used within a Carousel component",
          which is exactly what it did. */}
      <Carousel
        className="noscroll"
        items={React.Children.toArray(children)}
        style={{ display: "flex", gap: 14, margin: "0 -4px", padding: "0 4px 4px" }}
      >
        <Lift drive={drive} onEnds={setEnds} />
      </Carousel>
    </section>
  );
}

/** Renders nothing. Exists so the header can drive the carousel it sits above. */
function Lift({ drive, onEnds }: {
  drive: React.RefObject<{ next: () => void; prev: () => void }>;
  onEnds: (e: { prev: boolean; next: boolean }) => void;
}) {
  const api = useCarousel();
  drive.current = { next: api.nextPage, prev: api.prevPage };
  /* only the two booleans the arrows DRAW are state, and only when they change */
  React.useEffect(() => {
    onEnds({ prev: api.isPrevActive, next: api.isNextActive });
  }, [api.isPrevActive, api.isNextActive, onEnds]);
  return null;
}

function Arrow({ dir, disabled, onClick }: { dir: 1 | -1; disabled: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-label={dir === 1 ? "Scroll right" : "Scroll left"}
      style={{
        width: 32, height: 32, borderRadius: 10, background: "var(--color-sunk)",
        display: "grid", placeItems: "center", opacity: disabled ? 0.3 : 1,
        cursor: disabled ? "default" : "pointer",
        transition: "background-color var(--motion-ui-transition-snap-duration) var(--motion-ui-transition-snap), opacity var(--motion-ui-transition-snap-duration) var(--motion-ui-transition-snap)",
      }}>
      <svg width="13" height="13" viewBox="0 0 13 13" aria-hidden style={{ transform: dir === -1 ? "rotate(180deg)" : undefined }}>
        <path d="M4.5 2.5L8.5 6.5L4.5 10.5" fill="none" stroke="var(--color-ink)" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}

/* A tile. Big, coloured, clickable, and it lifts when the pointer arrives. */
export function Tile({
  href, hue, title, sub, figure, wide, tall, children, mark,
}: {
  href: string; hue: { solid: string; room: string; deep: string };
  title: string; sub?: string; figure?: React.ReactNode; wide?: boolean; tall?: boolean;
  children?: React.ReactNode; mark?: React.ReactNode;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      whileHover={reduced ? undefined : { y: -4 }}
      whileTap={reduced ? undefined : { scale: 0.988 }}
      transition={{ type: "spring", stiffness: 380, damping: 32 }}
      style={{ scrollSnapAlign: "start", flex: "0 0 auto" }}
    >
      <a href={href} style={{
        display: "grid", gap: 10, alignContent: "space-between",
        width: wide ? 320 : 212, minHeight: tall ? 240 : 172,
        background: hue.room, color: hue.deep, borderRadius: "var(--r-card)",
        padding: 18, position: "relative", overflow: "hidden",
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
          <span style={{ fontSize: 15, fontWeight: 700, letterSpacing: "-0.02em", lineHeight: 1.22, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{title}</span>
          {mark ? <React.Fragment key="mark">{mark}</React.Fragment> : null}
        </div>
        {children ? <React.Fragment key="kids">{children}</React.Fragment> : null}
        <div style={{ display: "grid", gap: 3 }}>
          {figure ? <React.Fragment key="fig">{figure}</React.Fragment> : null}
          {sub && <span style={{ fontSize: 11.5, color: "var(--room-ink-2)", lineHeight: 1.35 }}>{sub}</span>}
        </div>
        <span aria-hidden style={{
          position: "absolute", right: -26, bottom: -26, width: 92, height: 92,
          borderRadius: "var(--r-room)", background: hue.solid, opacity: 0.1,
        }} />
      </a>
    </motion.div>
  );
}
