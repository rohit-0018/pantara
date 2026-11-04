// A project read by its order (legacy/src/app/block/[id]): each job's step is how deep in the chain it sits (step 1 waits on nothing),
// what it frees when it closes, and the five figures the head prints. Pure: the rows the page may show in, the reading out.
const DONE = new Set(["confirmed", "paid"]);
const HELD = new Set(["accepted", "delivered", "disputed"]);

export type StepJob = { id: string; code: string; state: string; derived: string; price: bigint; currency: string; upfrontPct?: number };
export type StepDep = { job_id: string; depends_on_job_id: string };

/** Drops transitively redundant dependencies: if A -> B and B -> C, drops A -> C. A fan keeps every real edge. */
export function directDeps<T extends { job_id: string; depends_on_job_id: string }>(deps: T[]): T[] {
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

export function stepsOf<J extends StepJob>(jobs: J[], deps: StepDep[]) {
  const ids = new Set(jobs.map((j) => j.id));
  const live = deps.filter((d) => ids.has(d.job_id) && ids.has(d.depends_on_job_id) && d.job_id !== d.depends_on_job_id);
  const memo = new Map<string, number>();
  // a loop cannot be written (the database refuses it), but a step is never computed forever on the strength of that
  const depth = (id: string, seen: Set<string>): number => {
    if (memo.has(id)) return memo.get(id)!;
    if (seen.has(id)) return 0;
    seen.add(id);
    const before = live.filter((d) => d.job_id === id).map((d) => d.depends_on_job_id);
    const v = before.length ? 1 + Math.max(...before.map((b) => depth(b, seen))) : 0;
    memo.set(id, v);
    return v;
  };
  const rows = jobs.map((j) => ({ ...j, step: depth(j.id, new Set()), frees: live.filter((d) => d.depends_on_job_id === j.id).length }));
  const deep = rows.length ? Math.max(...rows.map((r) => r.step)) + 1 : 0;
  const steps = Array.from({ length: deep }, (_, i) => rows.filter((r) => r.step === i)).filter((s) => s.length);
  const upfront: Record<string, bigint> = {};
  for (const j of jobs) if (j.upfrontPct) upfront[j.currency] = (upfront[j.currency] ?? 0n) + (j.price * BigInt(j.upfrontPct)) / 100n;
  return {
    rows, steps, deep, upfront,
    figures: {
      ready: jobs.filter((j) => j.derived === "open").length,
      waiting: jobs.filter((j) => j.derived === "blocked").length,
      held: jobs.filter((j) => j.derived !== "blocked" && HELD.has(j.state)).length,
      closed: jobs.filter((j) => DONE.has(j.state)).length,
      // withdrawn, lapsed or handed back: neither waiting nor closed, so counted apart rather than hidden in either
      stopped: jobs.filter((j) => !DONE.has(j.state) && !HELD.has(j.state) && j.derived !== "open" && j.derived !== "blocked").length,
      total: jobs.length,
    },
  };
}

/** What a step says beside its number: closed, free to take, somebody on it, or waiting on the step before. */
export function stepWord(rows: { state: string; derived: string }[], i: number): string {
  if (rows.every((r) => DONE.has(r.state))) return "";
  const free = rows.filter((r) => r.derived === "open").length;
  if (free) return i === 0 ? `Nothing comes before ${free === 1 ? "this" : "these"}. ${free === 1 ? "It can" : `${free} can`} be taken today.` : `Everything ${free === 1 ? "this" : "these"} waited on has closed. ${free === 1 ? "It is" : `${free} are`} open now.`;
  if (rows.some((r) => HELD.has(r.state))) return "Somebody is on these already.";
  return i > 0 ? `Waiting on something in step ${i}.` : "";
}
