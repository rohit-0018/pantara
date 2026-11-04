// "The order" (legacy/src/components/block.tsx DepGraph): every job a box in its step's column, time running left to right, joined
// to what it waits on by an elbow line, solid once that job has closed and dashed while it has not. Only a job that can be taken now
// keeps a ground; closed and waiting ones sit on the paper. The drawing scrolls inside its own box on a phone, never the page.
import Link from "next/link";
import { H } from "@/ui/proto";
import { JobMark } from "./chain";
import type { ProjectView } from "../project-queries";

const W = 196, HT = 84, COL = 52, ROW = 20;
const DONE = new Set(["confirmed", "paid"]);

function directDeps<T extends { job_id: string; depends_on_job_id: string }>(deps: T[]): T[] {
  const valid = deps.filter((d) => d.job_id && d.depends_on_job_id && d.job_id !== d.depends_on_job_id);
  const adj = new Map<string, string[]>();
  for (const d of valid) {
    const list = adj.get(d.depends_on_job_id) ?? [];
    if (!list.includes(d.job_id)) list.push(d.job_id);
    adj.set(d.depends_on_job_id, list);
  }
  const reaches = (start: string, target: string): boolean => {
    const visited = new Set<string>();
    const queue = (adj.get(start) ?? []).filter((id) => id !== target);
    for (const id of queue) visited.add(id);
    while (queue.length > 0) {
      const curr = queue.shift()!;
      if (curr === target) return true;
      for (const n of adj.get(curr) ?? []) {
        if (!visited.has(n)) {
          visited.add(n);
          queue.push(n);
        }
      }
    }
    return false;
  };
  return valid.filter((d) => !reaches(d.depends_on_job_id, d.job_id));
}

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
  const stateOf = new Map<string, string>(p.jobs.map((j) => [j.id, j.state]));
  const liveDeps = directDeps(p.deps);
  const edges = liveDeps.flatMap((d) => {
    const a = at.get(d.depends_on_job_id), b = at.get(d.job_id);
    if (!a || !b) return [];
    const x1 = a.x + W, y1 = a.y + HT / 2, x2 = b.x, y2 = b.y + HT / 2;
    const mid = x2 > x1 + COL ? x2 - COL / 2 : x1 + (x2 - x1) / 2;
    return [{ key: `${d.depends_on_job_id}-${d.job_id}`, d: `M ${x1} ${y1} H ${mid} V ${y2} H ${x2}`, closed: DONE.has(stateOf.get(d.depends_on_job_id) ?? "") }];
  });
  return (
    <section className="grid gap-4" aria-labelledby="order-h">
      <H sub={p.deep <= 1 ? "Nothing in it waits on anything else: every job can start today." : `Nothing closes this project faster than ${p.deep} jobs in sequence.`}><span id="order-h">The order</span></H>
      <div className="rounded-[20px] bg-sunk p-4 md:p-6 min-w-0">
        <div className="overflow-x-auto overscroll-x-contain pb-2" tabIndex={0} role="group" aria-label={`The order of ${p.jobs.length} jobs in ${p.deep} steps; scroll sideways to see all of it`}>
          <div className="relative mx-auto" style={{ width, height, minWidth: width }}>
            <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden className="absolute inset-0 overflow-visible pointer-events-none z-0">
              {edges.map((e) => <path key={e.key} d={e.d} fill="none" stroke={e.closed ? "var(--color-verified)" : "var(--color-ink-3)"} strokeWidth={e.closed ? 2 : 1.5} strokeDasharray={e.closed ? undefined : "4 5"} strokeLinecap="round" />)}
            </svg>
            {p.jobs.map((j) => {
              const pos = at.get(j.id)!;
              const ready = j.derived === "open";
              const bar = DONE.has(j.state) ? "var(--color-verified)" : j.derived === "blocked" ? "var(--color-ink-4)" : j.hue_solid;
              return (
                <Link key={j.id} href={`/jobs/${j.code}`} className={`absolute z-10 rounded-[12px] pl-4 pr-3 py-2.5 grid gap-1.5 content-start overflow-hidden hover:bg-surface transition-colors ${ready ? "bg-surface" : "bg-sunk outline outline-1 outline-line -outline-offset-1"} ${j.mine ? "ring-2 ring-ink" : ""}`}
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
