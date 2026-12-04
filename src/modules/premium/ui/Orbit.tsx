"use client";
// The plan's mark with small bricks circling it on three tilted rings (client via the user, 2026-12-01, from Xeeno's Your plan): drawn in
// the plan's own colour, the bricks travelling their rings slowly. Redrawn clean (client 2026-12-03: "buggy"): rings and bricks are one
// SVG, so a brick rides exactly the ring drawn whatever the box's size (the CSS offset paths did not scale with it and bricks sat off their
// rings); the inner ring runs wide of the mark, so no brick passes under it; each ring's bricks are evenly spaced and one size. With
// reduced motion they stand where they start. Decoration only, hidden from a screen reader.
import { useReducedMotion } from "motion/react";
import { Icon, type IconName } from "@/ui/icons";

/** The three rings in the 240 by 132 box, about its centre: half width and half height, the inner one clear of the 44px mark. */
const RINGS = [{ rx: 112, ry: 54, n: 5, s: 11, t: 48 }, { rx: 84, ry: 41, n: 3, s: 10, t: 36 }, { rx: 58, ry: 31, n: 2, s: 9, t: 26 }] as const;
const CX = 120, CY = 66;
/** An ellipse as a closed path from its left end, clockwise, for a brick to travel. */
const ring = (rx: number, ry: number) => `M ${CX - rx},${CY} a ${rx},${ry} 0 1,1 ${rx * 2},0 a ${rx},${ry} 0 1,1 ${-rx * 2},0`;
/** Where a brick stands at a share of its ring, for the still drawing: the same clockwise way from the left end. */
const point = (rx: number, ry: number, at: number) => ({ x: CX - rx * Math.cos(at * 2 * Math.PI), y: CY - ry * Math.sin(at * 2 * Math.PI) });

export function Orbit({ mark, solid, on, line }: { mark: IconName; /** the plan's colours (plan-hue) */ solid: string; on: string; line: string }) {
  const still = !!useReducedMotion();
  return (
    <span aria-hidden className="orbit relative block w-[240px] max-w-full aspect-[240/132]">
      <svg viewBox="0 0 240 132" className="absolute inset-0 w-full h-full overflow-visible" fill="none">
        {RINGS.map((r, i) => <ellipse key={i} cx={CX} cy={CY} rx={r.rx} ry={r.ry} stroke={line} strokeWidth="1.2" />)}
        {RINGS.flatMap((r, ri) => Array.from({ length: r.n }, (_, k) => {
          const at = (k / r.n + ri * 0.13) % 1; // evenly spread, each ring set off a little from the last
          const p = point(r.rx, r.ry, at);
          return (
            <rect key={`${ri}-${k}`} className="orbit-brick" x={-r.s / 2} y={-r.s / 2} width={r.s} height={r.s} rx={r.s * 0.3} fill={solid}
              transform={still ? `translate(${p.x.toFixed(2)} ${p.y.toFixed(2)})` : undefined}>
              {/* a negative start puts the brick its share of the way round at once, then it keeps going */}
              {!still && <animateMotion dur={`${r.t}s`} begin={`${(-at * r.t).toFixed(2)}s`} repeatCount="indefinite" path={ring(r.rx, r.ry)} />}
            </rect>
          );
        }))}
      </svg>
      <span className="orbit-mark absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 grid place-items-center size-11 rounded-[13px]" style={{ background: solid, color: on }}>
        <Icon name={mark} size={20} />
      </span>
    </span>
  );
}
