"use client";
// A cap's use as a stack of isometric bricks in the plan's colour (client via the user, 2026-12-01: "the animations for bricks etc is
// good", from Xeeno's Your plan): one brick a slot in use (none in use: one brick drawn as a dashed outline), at most twelve drawn and the rest said as +N on the stack. Each brick is three
// flat faces of the one colour, lit from above; they drop into place one after another, in the order they were laid, the first time the
// stack comes into view, each with a spring, over a soft shadow on the floor. Still for reduced motion; hidden from a screen reader, as
// the figure beside it says the same.
import { LazyMotion, domAnimation, m, useReducedMotion } from "motion/react";
import { brickStack } from "./plan-views";

// the grid's step and a brick's own edge, a little smaller so each brick reads on its own; their isometric half widths and half heights
const S = 16, E = 13, W = E * 0.866, H = E / 2, SW = S * 0.866, SH = S / 2;
/** the centre of a brick's top face, the brick sat in the middle of its grid cell */
const at = (gx: number, gy: number, gz: number) => ({ x: (gx - gy) * SW, y: (gx + gy) * SH - gz * S + (S - E) / 2 });

export function Bricks({ used, color }: { used: number; /** the plan's solid colour */ color: string }) {
  const still = !!useReducedMotion();
  const { cubes, more } = brickStack(used);
  if (!cubes.length) {
    const p = at(0, 0, 0), edge = `${p.x - W},${p.y} ${p.x},${p.y - H} ${p.x + W},${p.y} ${p.x + W},${p.y + E} ${p.x},${p.y + H + E} ${p.x - W},${p.y + E}`;
    return (
      <span aria-hidden className="brick-wrap relative block">
        <svg viewBox={`${p.x - 46} ${p.y + H + E + 6 - 80} 92 90`} className="block w-full h-full overflow-visible" fill="none" stroke={color} strokeWidth="1.2" strokeDasharray="3 2.5" strokeLinejoin="round">
          <polygon points={edge} /><polyline points={`${p.x - W},${p.y} ${p.x},${p.y + H} ${p.x + W},${p.y}`} /><line x1={p.x} y1={p.y + H} x2={p.x} y2={p.y + H + E} />
        </svg>
      </span>
    );
  }
  // centred on the bricks actually drawn, so one brick sits in the middle and a full stack fills the space
  const pts = cubes.map((c) => at(c.gx, c.gy, c.gz));
  const minX = Math.min(...pts.map((p) => p.x)) - W, maxX = Math.max(...pts.map((p) => p.x)) + W;
  const minY = Math.min(...pts.map((p) => p.y)) - H, maxY = Math.max(...pts.map((p) => p.y)) + H + E;
  const cx = (minX + maxX) / 2, floor = maxY + 6;
  const face = (mix: string) => `color-mix(in srgb, ${color} ${mix})`;
  return (
    <LazyMotion features={domAnimation}>
      <span aria-hidden className="brick-wrap relative block">
        <svg viewBox={`${cx - 46} ${floor - 80} 92 90`} className="block w-full h-full overflow-visible">
          <ellipse className="brick-floor" cx={cx} cy={floor} rx={Math.max(18, (maxX - minX) / 2 + 6)} ry={7} />
          {cubes.map((c) => {
            const p = at(c.gx, c.gy, c.gz);
            const top = `${p.x},${p.y - H} ${p.x + W},${p.y} ${p.x},${p.y + H} ${p.x - W},${p.y}`;
            const left = `${p.x - W},${p.y} ${p.x},${p.y + H} ${p.x},${p.y + H + E} ${p.x - W},${p.y + E}`;
            const right = `${p.x + W},${p.y} ${p.x},${p.y + H} ${p.x},${p.y + H + E} ${p.x + W},${p.y + E}`;
            return (
              <m.g key={`${c.gx}${c.gy}${c.gz}`} initial={still ? false : { y: -46 }} whileInView={{ y: 0 }} viewport={{ once: true, margin: "-30px" }}
                transition={{ type: "spring", stiffness: 420, damping: 22, delay: 0.15 + c.at * 0.07 }}>
                <polygon points={left} fill={face("78%, #1b1420")} />
                <polygon points={right} fill={face("58%, #1b1420")} />
                <polygon points={top} fill={face("82%, #ffffff")} />
                <polyline points={`${p.x - W},${p.y} ${p.x},${p.y + H} ${p.x + W},${p.y}`} fill="none" stroke={face("40%, #ffffff")} strokeWidth="0.8" />
              </m.g>
            );
          })}
        </svg>
        {more > 0 && <span className="brick-more absolute right-0 top-0 rounded-full px-2 py-0.5 text-[11.5px] font-bold tabular-nums">+{more.toLocaleString("en-GB")}</span>}
      </span>
    </LazyMotion>
  );
}
