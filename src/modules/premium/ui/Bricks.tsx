"use client";
// A cap's use as a stack of bricks in the plan's colour (client via the user, 2026-12-01: "the animations for bricks etc is good", from
// Xeeno's Your plan): one brick a slot in use (none in use: one brick drawn as a dashed outline), at most twelve drawn and the rest said as
// +N on the stack. 2026-12-03 (Kirill: "same consistent assets, use here from the landing page"): each brick is the front door's block, a
// rounded cube of six flat faces shaded by side (public landing .lp-block3), seen from above at an angle; they drop into place one after
// another, in the order they were laid, the first time the stack comes into view, each with a spring, over a soft shadow on the floor.
// Still for reduced motion; hidden from a screen reader, as the figure beside it says the same.
import { LazyMotion, domAnimation, m, useReducedMotion } from "motion/react";
import { brickStack } from "./plan-views";

/** A brick's edge and the step between bricks, in pixels. */
const S = 21, STEP = 24;
const FACES = [0, 1, 2, 3, 4, 5];

export function Bricks({ used, color }: { used: number; /** the plan's solid colour */ color: string }) {
  const still = !!useReducedMotion();
  const { cubes, more } = brickStack(used);
  const style = { "--c": color, "--s": `${S}px` } as React.CSSProperties;
  if (!cubes.length) {
    return (
      <span aria-hidden className="brick-wrap relative" style={style}>
        <span className="brick-scene"><span className="brick-cube brick-ghost">{FACES.map((f) => <i key={f} />)}</span></span>
      </span>
    );
  }
  // centred on the bricks actually drawn, so one brick sits in the middle and a full stack fills the space
  const mid = (k: "gx" | "gy" | "gz") => (Math.min(...cubes.map((c) => c[k])) + Math.max(...cubes.map((c) => c[k]))) / 2;
  const mx = mid("gx"), my = mid("gy"), mz = mid("gz");
  return (
    <LazyMotion features={domAnimation}>
      <span aria-hidden className="brick-wrap relative" style={style}>
        <span className="brick-floor" />
        <span className="brick-scene">
          {cubes.map((c) => {
            const x = (c.gx - mx) * STEP, z = (c.gy - my) * STEP, y = -(c.gz - mz) * STEP;
            return (
              <m.span key={`${c.gx}${c.gy}${c.gz}`} className="brick-cube" style={{ x, z }} initial={still ? { y } : { y: y - 70 }} whileInView={{ y }}
                viewport={{ once: true, margin: "-30px" }} transition={{ type: "spring", stiffness: 420, damping: 22, delay: 0.15 + c.at * 0.07 }}>
                {FACES.map((f) => <i key={f} />)}
              </m.span>
            );
          })}
        </span>
        {more > 0 && <span className="brick-more absolute right-0 top-0 rounded-full px-2 py-0.5 text-[11.5px] font-bold tabular-nums">+{more.toLocaleString("en-GB")}</span>}
      </span>
    </LazyMotion>
  );
}
