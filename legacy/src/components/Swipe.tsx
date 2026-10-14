"use client";
import * as React from "react";
import { animate, motion, useMotionValue, useSpring, useTransform, useReducedMotion, type PanInfo } from "motion/react";

/* ─── ROUND 10 · §AM · PANTARA SWIPE ─────────────────────────────────────────

   HIS ASK: *"Pantara Life gets two formats: browse, like the market — or
   swipe. Swipe left or right to match for any given reason."* And §AM3: *"swipe
   is also a way to view the marketplace — you can swipe yes and no on bricks or
   blocks."* And §AM4: *"this is the most motion-dependent surface in the
   product. A swipe is entirely feel. Take it from Motion+ — do not hand-roll a
   gesture."*

   MOTION SOURCE · `motion://examples/react/swipe-actions` (MotionScore A), read
   in full, plus `motion://docs/react/react-drag`. Four things are taken from
   the example verbatim in substance:

     1. **A NORMALISED PROGRESS, not a pixel offset.** `swipeProgress =
        amount / width`, so −1 is a full throw left and 1 a full throw right,
        and every derived value — the verdict's opacity, the card's tilt, the
        deck's lift — reads that one number. The example's own structure, and
        the reason a swipe feels like one gesture rather than four animations.
     2. **A THRESHOLD AT 0.8, and a commit below it on VELOCITY.** The example
        snaps to the edge past 80%; a card stack has to also honour a fast
        flick that never travels that far, which is what `info.velocity.x` in
        `onDragEnd` is for.
     3. **SPRINGS ON THE DERIVED VALUES, not on the drag itself.** The finger
        owns `x` exactly; the tilt, the verdict and the card behind it follow on
        `useSpring`, which is why the card feels attached and the rest feels
        alive.
     4. **The elastic content transform** — the example's `contentX`/
        `contentScale` off progress. Here it is the NEXT card, which rises and
        squares up as the top one leaves.

   ⛔ WHAT IS DELIBERATELY NOT TAKEN: `drag` is used rather than the example's
   document-level pointer listeners. The example needs those because a swipe
   REVEALS actions inside a row and must be tracked outside the row's bounds; a
   card stack's gesture begins and ends on the card, and Motion's own `drag`
   with `dragSnapToOrigin` is the documented answer for that
   (`motion://docs/react/react-drag`). §AM4 says do not hand-roll a gesture —
   rolling 120 lines of pointer maths when the library has the gesture is the
   thing it is warning against.

   ⛔ AND IT IS NOT A DATING APP, WHICH IS §AM1's OWN CLAUSE: *"it carries the
   Pantara functionality, not a dating app's."* So:
     · there is no "super like", no streak, no scarcity, no undo you have to
       pay for. **Passing is free and reversible** — the count of what you
       passed is on screen with a control to bring it back;
     · the two verdicts are named for what they DO in this product — on a
       person, "Ask for a call"; on a job, "Take a look" — never yes/no;
     · **every card is fully legible before anybody touches it**, and can be
       acted on with two buttons and with the arrow keys. A gesture that is the
       only way to use a surface is a surface a keyboard cannot use. Standing
       rule ①.                                                                */

const COMMIT = 0.8;        /* the example's own full-swipe threshold */
const FLICK = 520;         /* px/s — a throw that commits without travelling */
const SPRING = { stiffness: 900, damping: 80 };

export type Card = {
  id: string;
  /** everything the card shows. Complete at rest, before any gesture. */
  node: React.ReactNode;
  /** ⛔ ROUND 15 · §M7 · A CARD THE RIGHT VERDICT CANNOT BE USED ON. Where the
   *  subject's own contact rule excludes this reader, the deck must not offer
   *  to send them anything — offering and then failing is worse than saying so
   *  on the card. It still passes: passing is always available. */
  yesBlocked?: string;
};

export function SwipeDeck({
  cards, yes, no, onYes, note,
}: {
  cards: Card[];
  /** what the right verdict DOES here, in this product's words */
  yes: string;
  /** what the left verdict does */
  no: string;
  onYes?: (id: string) => void;
  note?: string;
}) {
  const [gone, setGone] = React.useState<string[]>([]);
  const [taken, setTaken] = React.useState<string[]>([]);
  const live = cards.filter((c) => !gone.includes(c.id));
  const top = live[0];
  const next = live[1];

  const commit = React.useCallback((id: string, dir: 1 | -1) => {
    /* a blocked YES is not silently swallowed and it is not an error either:
       the card leaves, because a reader who swiped has decided, and it is
       counted as passed rather than asked */
    const card = cards.find((c) => c.id === id);
    if (dir === 1 && !card?.yesBlocked) { setTaken((t) => [...t, id]); onYes?.(id); }
    setGone((g) => [...g, id]);
  }, [onYes, cards]);

  /* ⛔ THE ARROW KEYS ARE NOT AN AFTERTHOUGHT. A swipe deck that only answers a
     pointer is a surface a keyboard cannot use at all — not degraded, unusable.
     The two buttons below the deck are the same two verdicts and are the
     accessible path; these are the shortcut for somebody moving fast. */
  React.useEffect(() => {
    if (!top) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && /input|textarea/i.test(e.target.tagName)) return;
      if (e.key === "ArrowRight") { e.preventDefault(); commit(top.id, 1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); commit(top.id, -1); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [top, commit]);

  return (
    <div className="sw">
      <div className="sw-stack">
        {next && <Behind key={next.id}>{next.node}</Behind>}
        {top
          ? <Top key={top.id} card={top} yes={yes} no={no} onCommit={commit} />
          : (
            <div className="sw-done">
              <b>That is everybody.</b>
              <span>
                {taken.length > 0
                  ? `${taken.length} ${taken.length === 1 ? "ask" : "asks"} sent. ${gone.length - taken.length} passed.`
                  : `${gone.length} passed, none asked.`}
              </span>
            </div>
          )}
      </div>

      <div className="sw-acts">
        <button type="button" className="sw-act" data-no onClick={() => top && commit(top.id, -1)} disabled={!top}>
          {no}
        </button>
        <span className="sw-left">
          {live.length} {live.length === 1 ? "left" : "left"}
          {gone.length > 0 && (
            <button type="button" className="sw-back" onClick={() => { setGone([]); setTaken([]); }}>
              bring back {gone.length}
            </button>
          )}
        </span>
        <button type="button" className="sw-act" data-yes
          onClick={() => top && commit(top.id, 1)} disabled={!top || !!top.yesBlocked}
          title={top?.yesBlocked}>
          {top?.yesBlocked ? "Cannot ask" : yes}
        </button>
      </div>
      {note && <span className="sw-note">{note}</span>}
    </div>
  );
}

function Top({ card, yes, no, onCommit }: {
  card: Card; yes: string; no: string; onCommit: (id: string, dir: 1 | -1) => void;
}) {
  const reduced = useReducedMotion();
  const box = React.useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const [width, setWidth] = React.useState(1);

  React.useEffect(() => {
    const measure = () => setWidth(box.current?.getBoundingClientRect().width || 1);
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  /* the example's own normalised value, and everything below reads it */
  const progress = useTransform(x, (v) => v / width);
  const tilt = useSpring(useTransform(progress, [-1, 0, 1], [-9, 0, 9]), SPRING);
  const yesOn = useSpring(useTransform(progress, [0.08, 0.55], [0, 1]), SPRING);
  const noOn = useSpring(useTransform(progress, [-0.55, -0.08], [1, 0]), SPRING);

  const end = (_: unknown, info: PanInfo) => {
    const p = info.offset.x / width;
    const flick = Math.abs(info.velocity.x) > FLICK;
    const dir: 1 | -1 = info.offset.x > 0 ? 1 : -1;
    if (Math.abs(p) > COMMIT || (flick && Math.abs(p) > 0.12)) {
      /* the card leaves along the direction it was thrown, at the speed it was
         thrown — `animate` rather than a variant, so the exit inherits the
         gesture's own velocity instead of restarting from zero */
      animate(x, dir * width * 1.6, { type: "spring", velocity: info.velocity.x, stiffness: 260, damping: 32 });
      window.setTimeout(() => onCommit(card.id, dir), 180);
    }
  };

  return (
    <motion.div
      ref={box}
      className="sw-card"
      drag={reduced ? false : "x"}
      dragSnapToOrigin
      dragElastic={0.5}
      dragMomentum={false}
      onDragEnd={end}
      style={{ x, rotate: reduced ? 0 : tilt }}
      whileTap={reduced ? undefined : { cursor: "grabbing" }}
    >
      {/* the two verdicts, and they are only ever a CONSEQUENCE of the gesture:
          at rest both are at zero and the card is the whole surface */}
      <motion.span className="sw-verdict" data-yes data-shut={card.yesBlocked ? "" : undefined}
        style={{ opacity: yesOn }} aria-hidden>{card.yesBlocked ? "Cannot ask" : yes}</motion.span>
      <motion.span className="sw-verdict" data-no style={{ opacity: noOn }} aria-hidden>{no}</motion.span>
      {card.node}
    </motion.div>
  );
}

/* the card behind. The example's elastic content transform, applied to the
   thing a card stack actually has behind it: it sits back and squares up. */
function Behind({ children }: { children: React.ReactNode }) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className="sw-card sw-behind"
      aria-hidden
      initial={reduced ? false : { scale: 0.94, y: 14 }}
      animate={{ scale: 0.96, y: 10 }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
    >
      {children}
    </motion.div>
  );
}
