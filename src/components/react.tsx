"use client";
import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { SpringNum } from "./draw";

/* THE ANSWERS — what the product does when you do something.
   Research: Motion's AnimatePresence modes example (motion://examples/react/
   animate-presence-modes, MotionScore S) is the pattern for a value that
   CHANGES IN PLACE: key the child on the value, mode="popLayout" so the outgoing
   one leaves the layout immediately, initial {opacity 0, scale .6}, exit
   {opacity 0, scale .8}, 300ms on [0.26,0.02,0.23,0.94]. Copied as it stands and
   dressed in our type, because it is better than anything improvised.

   The rule everywhere: the resting value is rendered on the server. Motion only
   handles the CHANGE. */

const EASE = [0.26, 0.02, 0.23, 0.94] as const;

/** A figure that swaps when it changes, and never counts up from nothing. */
export function Tally({
  value, size = 11.5, weight = 600, tone = "var(--color-ink-3)", up,
}: { value: number | string; size?: number; weight?: number; tone?: string; up?: boolean }) {
  const reduced = useReducedMotion();
  const text = typeof value === "number" ? value.toLocaleString("en-GB") : value;

  /* ⛔ ROUND 9V · V-F1 · A NUMBER GOES TO `SpringNum`, AND THE REASON IS THAT
     THIS PRODUCT HAD TWO MECHANISMS FOR ONE JOB. `Tally` swapped the whole
     figure — 16 left, 17 arrived — while `SpringNum` rolled its digits, and
     both were called "a figure that changed". A like count that swaps beside a
     money figure that rolls is two products' worth of grammar on one row, and
     §F's question is whether this is ONE product.

     ⚑ The swap is not deleted, because it is still right for the thing it is
     right for: a value that is a WORD — "low", "held", a handle — has no digits
     to roll and can only be exchanged. So the type of the value decides the
     mechanism, which means no call site has to know and neither of the two
     usages changed a line.

     *Reverse by:* passing a number as a string, which is the escape hatch and
     also the way to tell that the split is doing its job. */
  if (typeof value === "number") {
    return <SpringNum value={value} size={size} weight={weight} tone={tone} />;
  }

  if (reduced) return <span className="fig" data-figure={text} style={{ fontSize: size, fontWeight: weight, color: tone }}>{text}</span>;
  return (
    <span className="fig" data-figure={text} style={{ position: "relative", display: "inline-grid", fontSize: size, fontWeight: weight, color: tone, lineHeight: 1.1 }}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={text}
          initial={{ opacity: 0, y: up === false ? -7 : 7, scale: 0.72 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: up === false ? 7 : -7, scale: 0.8 }}
          transition={{ duration: 0.3, ease: EASE }}
          style={{ gridArea: "1 / 1" }}
        >{text}</motion.span>
      </AnimatePresence>
    </span>
  );
}

/** A mark that answers when it is pressed: it fills, kicks, and throws a ring. */
export function Burst({
  on, children, tint = "var(--color-brand)",
}: { on: boolean; children: React.ReactNode; tint?: string }) {
  const reduced = useReducedMotion();
  return (
    <span style={{ position: "relative", display: "grid", placeItems: "center" }}>
      <AnimatePresence>
        {on && !reduced && (
          <motion.span key="ring" aria-hidden
            initial={{ opacity: 0.55, scale: 0.6 }}
            animate={{ opacity: 0, scale: 2.4 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5, ease: EASE }}
            style={{ gridArea: "1 / 1", width: 20, height: 20, borderRadius: "var(--r-xs)", border: `2px solid ${tint}` }}
          />
        )}
      </AnimatePresence>
      <motion.span
        animate={reduced ? {} : { scale: on ? [1, 1.34, 1] : 1 }}
        transition={{ duration: 0.34, ease: EASE }}
        style={{ gridArea: "1 / 1", display: "grid", placeItems: "center" }}
      >
        {children}
      </motion.span>
    </span>
  );
}

/** A view count that ticks up while the thing is actually on screen. */
export function Views({ start, size = 11.5 }: { start: number; size?: number }) {
  const [n, setN] = React.useState(start);
  const ref = React.useRef<HTMLSpanElement>(null);
  const counted = React.useRef(false);

  React.useEffect(() => {
    const el = ref.current;
    if (!el || counted.current) return;
    const io = new IntersectionObserver(([e]) => {
      /* A view is a real event: this post was on this screen. It is counted
         once, and only once, no matter how often you scroll past it. */
      if (e.isIntersecting && !counted.current) { counted.current = true; setN((v) => v + 1); io.disconnect(); }
    }, { threshold: 0.6 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <span ref={ref} style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
      <Tally value={n} size={size} />
      <span style={{ fontSize: size, color: "var(--color-ink-3)" }}>seen</span>
    </span>
  );
}

/** A row that opens. Height and opacity, never display. */
export function Opener({ open, children }: { open: boolean; children: React.ReactNode }) {
  const reduced = useReducedMotion();
  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div key="body"
          initial={reduced ? { height: "auto" } : { height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={reduced ? { height: 0 } : { height: 0, opacity: 0 }}
          transition={{ duration: 0.32, ease: EASE }}
          style={{ overflow: "hidden" }}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
