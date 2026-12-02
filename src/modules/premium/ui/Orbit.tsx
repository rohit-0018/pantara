// The plan's mark with small bricks circling it on three tilted rings (client via the user, 2026-12-01, from Xeeno's Your plan): drawn in
// the plan's own colour, the bricks travelling their rings slowly in CSS (plans-depth.css .orbit-brick, offset-path), each set off at its
// own place, so with reduced motion they stand where they start. Decoration only, hidden from a screen reader.
import { Icon, type IconName } from "@/ui/icons";

/** The three rings in the 240 by 132 box: centre, then half width and half height. */
const RINGS = [{ rx: 112, ry: 50 }, { rx: 80, ry: 34 }, { rx: 48, ry: 20 }] as const;
const CX = 120, CY = 66;
/** An ellipse as a closed path from its left end, for a brick to travel. */
const ring = (rx: number, ry: number) => `M ${CX - rx},${CY} a ${rx},${ry} 0 1,0 ${rx * 2},0 a ${rx},${ry} 0 1,0 ${-rx * 2},0`;
/** Each brick: its ring, where on it it sets off (as a share of the ring), its size and how long one turn takes. */
const BRICKS = [
  { r: 0, at: 0.04, s: 12, t: 46 }, { r: 0, at: 0.3, s: 10, t: 46 }, { r: 0, at: 0.52, s: 13, t: 46 }, { r: 0, at: 0.71, s: 9, t: 46 }, { r: 0, at: 0.88, s: 11, t: 46 },
  { r: 1, at: 0.15, s: 10, t: 34 }, { r: 1, at: 0.46, s: 12, t: 34 }, { r: 1, at: 0.8, s: 9, t: 34 },
  { r: 2, at: 0.35, s: 9, t: 24 }, { r: 2, at: 0.85, s: 10, t: 24 },
];

export function Orbit({ mark, solid, on, line }: { mark: IconName; /** the plan's colours (plan-hue) */ solid: string; on: string; line: string }) {
  return (
    <span aria-hidden className="orbit relative block w-[240px] max-w-full h-[132px]">
      <svg viewBox="0 0 240 132" className="absolute inset-0 w-full h-full overflow-visible" fill="none">
        {RINGS.map((r, i) => <ellipse key={i} cx={CX} cy={CY} rx={r.rx} ry={r.ry} stroke={line} strokeWidth="1.2" />)}
      </svg>
      {BRICKS.map((b, i) => (
        <span key={i} className="orbit-brick absolute left-0 top-0 rounded-[3px]"
          style={{ width: b.s, height: b.s, background: solid, offsetPath: `path("${ring(RINGS[b.r]!.rx, RINGS[b.r]!.ry)}")`, "--at": `${b.at * 100}%`, "--turn": `${b.t}s` } as React.CSSProperties} />
      ))}
      <span className="orbit-mark absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 grid place-items-center size-11 rounded-[13px]" style={{ background: solid, color: on }}>
        <Icon name={mark} size={20} />
      </span>
    </span>
  );
}
