"use client";
import * as React from "react";
import { Typewriter, useMagneticPull } from "motion-plus/react";
import { motion, useInView } from "motion/react";

/* ─── ROUND 13 · §④ · THE CLERK, DOING THE THING IT SELLS ────────────────────

   ⛔ WHAT THE GATE SAID, AND WHY IT COULD NOT SELL ANYTHING. `/clerk` is a paid
   surface behind a door, and the door's argument was three counters — "1
   contract already drafted from a call · 3 standing forms it fills · 6
   questions it asks before it drafts" — plus a paragraph about how nothing is a
   secret. A person who has never seen a Clerk contract still does not know what
   one IS after reading that. The product's own rule, `BRIEF-4.md` §T: show the
   thing. So the door shows the thing: a real line somebody said on a real call,
   and the clause it became.

   MOTION SOURCE · TWO Motion+ components, both with ZERO uses in this product:

   ① `Typewriter`, motion://docs/react/react-typewriter — and it is used here
      because of the reason the docs give for it existing: a `setInterval` that
      writes one character every 50ms is robotic, "no human types each character
      at a monotonous interval". `variance="natural"` is the whole point. The
      Clerk is a thing that WRITES, so the one animation on its door should be
      writing, and it should not look like a machine doing it.

   ② `useMagneticPull`, motion://docs/react/cursor — the primary action pulls
      toward the pointer as it approaches. It is the one control on this page
      that costs money, and a magnetic target is the oldest honest way to say
      "this is the one".

   AMPLITUDE, declared and measured (F2) · the clause types 118 characters at
   ~75ms with natural variance, about 9 seconds, and it is the only thing moving
   on the page while it does. The magnet pulls the button up to 14px toward the
   pointer and springs back. Both are bounded and both stop.

   ⛔ AT REST — and this is the rule the whole round turns on — THE CLAUSE IS
   ALREADY THERE. `Typewriter` renders its full string as the element's
   accessible content, and the fallback under `prefers-reduced-motion` and
   before the section is in view is the finished clause, not an empty line. The
   typing is an arrival for a sentence that is already written. Nothing here
   gates the reading. */

export function ClerkDraft({ said, clause, action }: {
  /** the line from the call, verbatim from the record */
  said: string;
  /** the clause it became */
  clause: string;
  action: React.ReactNode;
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });

  const btn = React.useRef<HTMLDivElement>(null);
  /* the nested-motion-dom split again: `useMagneticPull` returns values built
     by motion-plus's own copy, structurally identical and nominally different.
     One cast at the boundary, as in `LifeMatches` and `VentureTape`. */
  const pull = useMagneticPull(btn, 0.34);
  const x = pull.x as unknown as import("motion/react").MotionValue<number>;
  const y = pull.y as unknown as import("motion/react").MotionValue<number>;

  return (
    <div ref={ref} className="cd">
      <div className="cd-said">
        <span className="cd-tag">said on the call</span>
        <p>“{said}”</p>
      </div>
      <span aria-hidden className="cd-arrow">↓</span>
      <div className="cd-clause">
        <span className="cd-tag">written into the contract</span>
        {/* ⛔ the clause is the element's text whether or not it types: the
            component holds the finished string and plays to it. */}
        <p>
          <Typewriter speed="fast" variance="natural" play={inView} cursorBlinkRepeat={2}>
            {clause}
          </Typewriter>
        </p>
      </div>
      <motion.div ref={btn} style={{ x, y }} className="cd-act">{action}</motion.div>
    </div>
  );
}
