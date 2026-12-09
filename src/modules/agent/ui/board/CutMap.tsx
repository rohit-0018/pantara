// A cut drawn as it happens (client call 2026-11-07, P2): the goal splits into field-coloured jobs that link by what waits on what.
// It is a picture of the method, not of this plan: the plan's own map is DecompMap, drawn from its rows once the cut is done. Played once,
// it waits until it is seen (ui/motion Reveal replay); running, it loops from the start.
import { Reveal } from "@/ui/motion";
const GOAL = { x: 6, y: 30, w: 60, h: 32 };
const W = 52, H = 22;
const BRICKS = [
  { x: 100, y: 35, hue: "d-pr" }, { x: 178, y: 8, hue: "d-tk" }, { x: 178, y: 35, hue: "d-fe" },
  { x: 178, y: 62, hue: "d-in" }, { x: 258, y: 20, hue: "d-cp" }, { x: 258, y: 50, hue: "d-rs" },
] as const;
const LINKS: [number, number][] = [[-1, 0], [0, 1], [0, 2], [0, 3], [1, 4], [2, 4], [2, 5], [3, 5]];
const SAYS = ["Reading what you want done", "Splitting it into jobs, one field each", "Linking what waits on what", "Pricing each one from settled work"];

const edge = (a: number, b: number) => {
  const s = a < 0 ? { x: GOAL.x + GOAL.w, y: GOAL.y + GOAL.h / 2 } : { x: BRICKS[a]!.x + W, y: BRICKS[a]!.y + H / 2 };
  const t = { x: BRICKS[b]!.x, y: BRICKS[b]!.y + H / 2 }, m = (s.x + t.x) / 2;
  return `M${s.x} ${s.y} C${m} ${s.y} ${m} ${t.y} ${t.x} ${t.y}`;
};
const col = (x: number) => (x < 150 ? 0 : x < 230 ? 1 : 2);

/** `live`: the cut is running, so it loops with a line saying what it is doing; otherwise it plays once and rests. */
export function CutMap({ live, status }: { live?: boolean; /** what is running, read out: the one loader on the card (user 2026-11-26) */ status?: string }) {
  return (
    <Reveal replay className={`grid gap-2 ${live ? "cm-live" : "cm-once"}`}>
      <svg viewBox="0 0 316 92" className="w-full h-auto max-h-[120px]" aria-hidden>
        {LINKS.map(([a, b], i) => <path key={i} d={edge(a, b)} pathLength={1} fill="none" stroke="var(--color-line)" strokeWidth={1.5} className="cm-edge" style={{ "--d": `${(col(BRICKS[b]!.x)) * 140}ms` } as React.CSSProperties} />)}
        <g className="cm-goal">
          <rect x={GOAL.x} y={GOAL.y} width={GOAL.w} height={GOAL.h} rx={9} fill="var(--color-brand-deep)" />
          <text x={GOAL.x + GOAL.w / 2} y={GOAL.y + GOAL.h / 2 + 4} textAnchor="middle" fontSize={11} fontWeight={700} fill="var(--color-oink)">Goal</text>
        </g>
        {BRICKS.map((b, i) => (
          <g key={i} className="cm-brick" style={{ "--dx": `${GOAL.x + GOAL.w / 2 - b.x - W / 2}px`, "--dy": `${GOAL.y + GOAL.h / 2 - b.y - H / 2}px`, "--d": `${col(b.x) * 140}ms` } as React.CSSProperties}>
            <rect x={b.x} y={b.y} width={W} height={H} rx={6} fill={`var(--color-${b.hue}-room)`} stroke={`var(--color-${b.hue})`} strokeWidth={1.25} />
            <rect x={b.x + 6} y={b.y + 9} width={W * 0.5} height={4} rx={2} fill={`var(--color-${b.hue})`} />
          </g>
        ))}
      </svg>
      {/* the one line, bold and in the middle under the map (client call 2026-11-26, 17:32: "something in the middle here with bold text") */}
      {status && <span role="status" className="justify-self-center text-center text-[14px] font-bold text-ink">{status}…</span>}
      {live && !status && <span aria-hidden className="cm-say grid text-[12px] text-ink-3">{SAYS.map((s) => <span key={s} className="[grid-area:1/1]">{s}</span>)}</span>}
    </Reveal>
  );
}
