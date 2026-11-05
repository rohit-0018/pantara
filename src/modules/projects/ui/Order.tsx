// "The order" (legacy/src/components/block.tsx DepGraph): every job a box in its step's column, time running left to right, joined
// to what it waits on directly by an elbow line, solid once that job has closed and dashed while it has not. Only a job that can be taken now
// keeps a ground; closed and waiting ones sit on the paper. The drawing scrolls inside its own box on a phone, never the page.
import Link from "next/link";
import { H } from "@/ui/proto";
import { directDeps } from "../steps";
import { JobMark } from "./chain";
import type { ProjectView } from "../project-queries";

const W = 196, HT = 84, COL = 52, ROW = 20, LANE = 6;
const DONE = new Set(["confirmed", "paid"]);

export function Order({ p }: { p: ProjectView }) {
  if (p.jobs.length < 2) return null; // one job is not an order
  const cols = p.steps;
  const tallest = Math.max(...cols.map((c) => c.length));
  const width = cols.length * W + (cols.length - 1) * COL;
  const height = tallest * HT + (tallest - 1) * ROW;
  const at = new Map<string, { x: number; y: number }>();
  cols.forEach((col, ci) => {
    const off = (height - (col.length * HT + (col.length - 1) * ROW)) / 2;
    col.forEach((j, ri) => at.set(j.id, { x: ci * (W + COL), y: off + ri * (HT + ROW) }));
  });
  const stateOf = new Map(p.jobs.map((j) => [j.id, j.state]));
  const liveDeps = directDeps(p.deps.filter((d) => at.has(d.job_id) && at.has(d.depends_on_job_id)));
  const lanes = { top: 0, bottom: 0 }, slots = new Map<string, number>();
  const slot = (gutter: string) => { const n = slots.get(gutter) ?? 0; slots.set(gutter, n + 1); return 4 * (1 + (n % 5)); };
  const edges = liveDeps.map((d) => {
    const a = at.get(d.depends_on_job_id)!, b = at.get(d.job_id)!;
    const x1 = a.x + W, y1 = a.y + HT / 2, x2 = b.x, y2 = b.y + HT / 2;
    const closed = DONE.has(stateOf.get(d.depends_on_job_id) ?? "");
    const key = `${d.depends_on_job_id}-${d.job_id}`;
    if (x2 - x1 <= COL) return { key, d: `M ${x1} ${y1} H ${x1 + COL / 2} V ${y2} H ${x2}`, closed };
    // a step-skipping line gets its own lane outside the cards; ponytail: a sixth through one gutter reuses a track
    const side = y1 + y2 <= height ? "top" : "bottom", k = lanes[side]++;
    const gapY = side === "top" ? -ROW / 2 - k * LANE : height + ROW / 2 + k * LANE;
    return { key, d: `M ${x1} ${y1} H ${x1 + COL / 2 - slot(`out${x1}`)} V ${gapY} H ${x2 - COL / 2 + slot(`in${x2}`)} V ${y2} H ${x2}`, closed };
  });
  return (
    <section className="grid gap-4" aria-labelledby="order-h">
      <H sub={p.deep <= 1 ? "Nothing in it waits on anything else: every job can start today." : `Nothing closes this project faster than ${p.deep} jobs in sequence.`}><span id="order-h">The order</span></H>
      <div className="rounded-[20px] bg-sunk p-4 md:p-6 min-w-0">
        <div className="overflow-x-auto overscroll-x-contain py-3" tabIndex={0} role="group" aria-label={`The order of ${p.jobs.length} jobs in ${p.deep} steps; scroll sideways to see all of it`}>
          <div className="relative mx-auto" style={{ width, height, minWidth: width, marginTop: Math.max(0, lanes.top - 1) * LANE, marginBottom: Math.max(0, lanes.bottom - 1) * LANE }}>
            <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden className="absolute inset-0 overflow-visible pointer-events-none">
              {edges.map((e) => <path key={e.key} d={e.d} fill="none" stroke={e.closed ? "var(--color-verified)" : "var(--color-ink-3)"} strokeWidth={e.closed ? 2 : 1.5} strokeDasharray={e.closed ? undefined : "4 5"} strokeLinecap="round" />)}
            </svg>
            {p.jobs.map((j) => {
              const pos = at.get(j.id)!;
              const ready = j.derived === "open";
              const bar = DONE.has(j.state) ? "var(--color-verified)" : j.derived === "blocked" ? "var(--color-ink-4)" : j.hue_solid;
              return (
                <Link key={j.id} href={`/jobs/${j.code}`} className={`absolute rounded-[12px] pl-4 pr-3 py-2.5 grid gap-1.5 content-start overflow-hidden hover:bg-surface transition-colors ${ready ? "bg-surface" : "bg-sunk outline outline-1 outline-line -outline-offset-1"} ${j.mine ? "ring-2 ring-ink" : ""}`}
                  style={{ left: pos.x, top: pos.y, width: W, height: HT }} aria-label={`${j.code} · ${j.title}`}>
                  <span aria-hidden className="absolute left-0 top-0 bottom-0 w-1" style={{ background: bar }} />
                  <span className="flex items-center gap-2 min-w-0"><span className="font-mono text-[11.5px] text-ink-2 whitespace-nowrap">{j.code}</span><JobMark state={j.state} derived={j.derived} /></span>
                  <span className="text-[13px] font-semibold leading-[1.3] line-clamp-2 text-ink">{j.title}</span>
                </Link>
              );
            })}
          </div>
        </div>
        <p className="text-[12px] text-ink-2 pt-2 flex gap-4 flex-wrap">
          <span className="inline-flex items-center gap-1.5"><svg width="22" height="6" aria-hidden><path d="M1 3 H21" stroke="var(--color-verified)" strokeWidth="2" /></svg>what it waited on has closed</span>
          <span className="inline-flex items-center gap-1.5"><svg width="22" height="6" aria-hidden><path d="M1 3 H21" stroke="var(--color-ink-3)" strokeWidth="1.5" strokeDasharray="4 5" /></svg>still waiting</span>
          {p.jobs.some((j) => j.mine) && <span className="inline-flex items-center gap-1.5"><span aria-hidden className="w-3.5 h-3 rounded-[4px] ring-2 ring-ink" />yours</span>}
        </p>
      </div>
    </section>
  );
}
