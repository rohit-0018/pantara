"use client";

/* ─── ROUND 12 · G16 + G21 · THE RETEST, AS A THING YOU DRAG ─────────────────

   ⛔ THE CONTROL'S WHOLE ARGUMENT IS A COMPARISON, AND A COMPARISON PRINTED AS
   TWO NUMBERS IS A COMPARISON NOBODY MAKES. *The forty went up 12.3 points. The
   ten nobody worked on went up 12.8.* Read as prose, the second sentence slides
   past. **Dragged, it is unmissable: both bars move together, and the question
   "was it the work" answers itself.**

   ── THE MOVEMENT · `motion://examples/react/image-reveal-slider` ────────────

   A drag `x` mapped through `useTransform` into a `clipPath` inset, wiping
   between the before layer and the after layer — plus the example's keyboard
   handler, `animate(x, clamp(...), { velocity })`, so it is a real control and
   not a mouse toy. ⛔ **Distinct from `clipPath polygon reveal`, which is a
   keyframed cut opening on its own: this one is a GESTURE mapped to a clip, and
   it never moves unless a person moves it.**

   ⛔ COMPLETE AND CORRECT AT REST (standing rule 1). The handle sits at the
   right — the reading AFTER the work, which is the current state of the world —
   and both figures are printed beside their bars whatever the handle is doing.
   **Nothing here is only legible once it has been dragged.** */

import * as React from "react";
import { animate, clamp, motion, useMotionValue, useTransform } from "motion/react";
import type { Retest } from "@/lib/geo/retest";

const pct = (v: number | null) => `${Math.round((v ?? 0) * 100)}%`;

export function RetestSlider({ retest, tone }: { retest: Retest; tone: string }) {
  const box = React.useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const [half, setHalf] = React.useState(160);
  /* left of the handle is AFTER, right of it is BEFORE — so dragging left
     uncovers what the world used to say */
  const clipAfter = useTransform(x, [-half, half], ["inset(0 100% 0 0)", "inset(0 0 0 0)"]);

  React.useLayoutEffect(() => {
    if (box.current) setHalf(box.current.clientWidth / 2);
  }, []);
  React.useEffect(() => { x.set(half); }, [half, x]);

  const step = (by: number) =>
    animate(x, clamp(-half, half, x.get() + by), { type: "spring", stiffness: 900, damping: 40, velocity: by * 10 });

  /* ⛔ THE HUE IS PASSED IN RATHER THAN NAMED HERE. The first draft reached for
     a token called `--color-seo-solid`, which this product does not have; it
     resolved only because of the fallback beside it, which is how a stylesheet
     ends up quietly carrying a colour nobody chose. The surface owns its hue
     and this draws with it.
     ⚑ `npm run vars` caught the token in the COMMENT above after the code was
     fixed — it reads a `var(` anywhere in the file, comment or not. Written out
     without the wrapper, which is just as clear and does not lie to the gate. */
  const rows = [
    {
      key: "measured",
      label: `The forty somebody was paid to move`,
      was: retest.measured.from.value, now: retest.measured.from.value === null ? null : (retest.measured.from.value ?? 0) + (retest.measured.value ?? 0),
      tone,
    },
    {
      key: "control",
      label: "The ten nobody touched",
      was: retest.control.was.value, now: retest.control.now.value,
      tone: "var(--color-ink-3)",
    },
  ];

  return (
    <div className="rs-wrap">
      <div className="rs-stage">
        {rows.map((r) => (
          <div key={r.key} className="rs-row">
            <span className="rs-label">{r.label}</span>
            <span className="rs-track">
              {/* BEFORE — always there, always readable */}
              <span aria-hidden className="rs-bar rs-was" style={{ width: pct(r.was), background: "var(--color-line)" }} />
              {/* AFTER — clipped by the handle */}
              <motion.span aria-hidden className="rs-bar rs-now" style={{ width: pct(r.now), background: r.tone, clipPath: clipAfter }} />
            </span>
            <span className="rs-figs fig">
              <b>{pct(r.was)}</b> <i aria-hidden>→</i> <b>{pct(r.now)}</b>
            </span>
          </div>
        ))}
        {/* ⛔ THE HANDLE RUNS OVER THE TRACKS AND NOTHING ELSE. Constrained to
            the whole row it reached the figures column and sat on top of
            `24%` — measured on the rendered page. The lane is the track column,
            so the drag has the same extent as the thing it is wiping. */}
        <div ref={box} aria-hidden className="rs-lane" />
        <motion.div
          className="rs-handle"
          drag="x" dragElastic={0.04} dragConstraints={box} style={{ x }}
          tabIndex={0}
          role="slider"
          aria-label="Drag to read the market before this work and after it"
          aria-valuemin={0} aria-valuemax={100} aria-valuenow={100}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") { e.preventDefault(); step(-40); }
            if (e.key === "ArrowRight") { e.preventDefault(); step(40); }
          }}
        >
          <span aria-hidden className="rs-grip" />
        </motion.div>
      </div>
      <p className="rs-say">
        Drag it. Both bars are the same market, thirty days apart —{" "}
        {retest.control.moved || retest.control.unresolved
          ? "and the ten nobody was paid to move went with the forty."
          : "and only the forty moved."}
      </p>
    </div>
  );
}
