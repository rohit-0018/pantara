// Moving bricks on the project's map by hand (client call 2026-11-26, 14:08: "drag and drop these things around the place. If I want to
// move it here, I can. If I want to change the arrow so it comes after this, I can. This is the suggested order, but I can do something
// else"). A brick dropped on another brick is offered four moves: after it (its arrows replaced), the same step as it, before it, or
// after it as well. Each move is said as the acts that make it: the project's own (what a job waits on, the order) for two jobs, the
// plan's own (studio.editRows) for a brick not posted yet and another of the same plan. A loop is refused here first, and the act
// refuses it again. Pure: the page's rows in, the moves out.
import type { ProjectView } from "../../project-queries";
import type { Workspace } from "../../workspace-queries";

export type PlanSpace = { planId: string; at: string; /** every brick, first to last */ order: number[]; deps: Record<number, number[]> };
export type Arrange = {
  projectId: string;
  /** the project's jobs first to last, and what each waits on */ jobs: string[]; jobDeps: Record<string, string[]>;
  plans: PlanSpace[];
  /** a node's place in its plan: a brick not posted, or a job posted from one */ seqOf: Record<string, { planId: string; seq: number }>;
  kind: Record<string, "job" | "brick">;
  names: Record<string, string>;
};

export type MoveKind = "after" | "beside" | "before" | "also";
export type Step =
  | { act: "dep"; jobId: string; on: string; set: boolean }
  | { act: "order"; jobIds: string[] }
  | { act: "plan"; planId: string; at: string; order: number[]; links: { seq: number; dependsOn: number[] }[] };
export type MoveOption = { kind: MoveKind; verb: string } & ({ ok: true; steps: Step[] } | { ok: false; why: string; soon?: boolean });

/** The model a page draws its moves from: only the owner's, and only what it may see (the owner sees every step). */
export function arrangeOf(p: Pick<ProjectView, "id" | "jobs" | "deps">, ws: Workspace[]): Arrange {
  const jobs = p.jobs.map((j) => j.id), inProject = new Set(jobs);
  const jobDeps: Record<string, string[]> = Object.fromEntries(jobs.map((id) => [id, p.deps.filter((d) => d.job_id === id && inProject.has(d.depends_on_job_id)).map((d) => d.depends_on_job_id)]));
  const kind: Record<string, "job" | "brick"> = Object.fromEntries(jobs.map((id) => [id, "job" as const]));
  const names: Record<string, string> = Object.fromEntries(p.jobs.map((j) => [j.id, j.title]));
  const seqOf: Arrange["seqOf"] = {};
  const plans = ws.map((w): PlanSpace => {
    const bricks = w.bricks ?? [...w.done, ...w.market].sort((a, z) => a.seq - z.seq);
    for (const b of bricks) {
      if (b.postedJobId && !inProject.has(b.postedJobId)) continue;
      const id = b.postedJobId ?? `${b.planId}:${b.seq}`;
      seqOf[id] = { planId: w.planId, seq: b.seq };
      if (!b.postedJobId) { kind[id] = "brick"; names[id] = b.title; }
    }
    return { planId: w.planId, at: w.at, order: bricks.map((b) => b.seq), deps: Object.fromEntries(bricks.map((b) => [b.seq, b.after.map((a) => a.seq)])) };
  });
  return { projectId: p.id, jobs, jobDeps, plans, seqOf, kind, names };
}

/** Whether `from` waits on `to`, directly or through what it waits on. */
function reaches<K>(deps: (k: K) => K[], from: K, to: K): boolean {
  const seen = new Set<K>([from]); const todo = [from];
  while (todo.length) for (const d of deps(todo.pop()!)) { if (d === to) return true; if (!seen.has(d)) { seen.add(d); todo.push(d); } }
  return false;
}
const uniq = <K>(xs: K[]) => [...new Set(xs)];
const same = <K>(a: K[], b: K[]) => a.length === b.length && a.every((x, i) => x === b[i]);
const sameSet = <K>(a: K[], b: K[]) => a.length === b.length && a.every((x) => b.includes(x));
/** `order` with `moved` set just before or just after `anchor`. */
export function moveIn<K>(order: K[], moved: K, anchor: K, place: "before" | "after"): K[] {
  const out = order.filter((x) => x !== moved), at = out.indexOf(anchor);
  if (at < 0) return order;
  out.splice(place === "after" ? at + 1 : at, 0, moved);
  return out;
}
/** The order as close to `wanted` as the arrows allow: each brick at the first place where everything it waits on is before it. */
export function topoOrder(wanted: number[], deps: Record<number, number[]>): number[] | null {
  const left = [...wanted], has = new Set(wanted), placed = new Set<number>(), out: number[] = [];
  while (left.length) {
    const i = left.findIndex((s) => (deps[s] ?? []).every((d) => !has.has(d) || placed.has(d)));
    if (i < 0) return null;
    const [s] = left.splice(i, 1); placed.add(s!); out.push(s!);
  }
  return out;
}

const SHORT = 26;
export const shortName = (t: string) => (t.length > SHORT ? `${t.slice(0, SHORT - 1).trimEnd()}…` : t);

/** What dropping `a` on `b` can do, in the order offered. */
export function moveOptions(m: Arrange, a: string, b: string): MoveOption[] {
  if (a === b || !m.kind[a] || !m.kind[b]) return [];
  const B = shortName(m.names[b] ?? "it");
  const at = m.seqOf[a];
  const hasDeps = (m.kind[a] === "job" ? m.jobDeps[a] ?? [] : at ? m.plans.find((p) => p.planId === at.planId)?.deps[at.seq] ?? [] : []).length > 0;
  const kinds: { kind: MoveKind; verb: string; changed: string; other: string; place: "before" | "after"; loop: string }[] = [
    { kind: "after", verb: "Comes after", changed: a, other: b, place: "after", loop: `${B} already comes after it.` },
    { kind: "beside", verb: "Same step as", changed: a, other: b, place: "before", loop: "That would make a loop." },
    { kind: "before", verb: "Comes before", changed: b, other: a, place: "before", loop: `It already comes after ${B}.` },
    ...(hasDeps ? [{ kind: "also" as const, verb: "Also after", changed: a, other: b, place: "after" as const, loop: `${B} already comes after it.` }] : []),
  ];
  return kinds.map(({ kind, verb, changed, other, place, loop }): MoveOption => {
    // the new arrows of the brick whose arrows change, said in its own space (jobs, or one plan's numbers)
    const want = <K>(cur: K[], y: K, ofY: K[], x: K): K[] => kind === "after" ? [y] : kind === "beside" ? ofY.filter((d) => d !== x) : uniq([...cur, y]);
    if (m.kind[changed] === "job" && m.kind[other] === "job") {
      const cur = m.jobDeps[changed] ?? [], next = want(cur, other, m.jobDeps[b] ?? [], changed);
      if (next.some((d) => d === changed || reaches((k: string) => m.jobDeps[k] ?? [], d, changed))) return { kind, verb, ok: false, why: loop };
      const order = moveIn(m.jobs, a, b, place);
      const steps: Step[] = [
        ...next.filter((d) => !cur.includes(d)).map((on): Step => ({ act: "dep", jobId: changed, on, set: true })),
        ...cur.filter((d) => !next.includes(d)).map((on): Step => ({ act: "dep", jobId: changed, on, set: false })),
        ...(same(order, m.jobs) ? [] : [{ act: "order", jobIds: order } as Step]),
      ];
      return steps.length ? { kind, verb, ok: true, steps } : { kind, verb, ok: false, why: "It is there already." };
    }
    const px = m.seqOf[changed], py = m.seqOf[other], plan = px && py && px.planId === py.planId ? m.plans.find((p) => p.planId === px.planId) : undefined;
    // a job and an unposted brick, or bricks of two plans: arrows join jobs to jobs and a plan's bricks to its own bricks, so the line says
    // how to make the move instead of "Coming soon" (OPEN-ASKS loop 2026-11-29): post the brick, and it is a job an arrow can join
    if (m.kind[changed] !== "brick" || !plan) {
      const brick = m.kind[a] === "brick" && !(m.kind[b] === "brick") ? a : m.kind[b] === "brick" && m.kind[a] !== "brick" ? b : null;
      return { kind, verb, ok: false, why: brick ? `Post ${shortName(m.names[brick] ?? "the brick")} first; then it can be linked to jobs.` : "These are in two plans; post both to link them." };
    }
    const sx = px!.seq, sy = py!.seq, sa = m.seqOf[a]!.seq, sb = m.seqOf[b]!.seq;
    const cur = plan.deps[sx] ?? [], next = want(cur, sy, plan.deps[sb] ?? [], sx);
    if (next.some((d) => d === sx || reaches((k: number) => plan.deps[k] ?? [], d, sx))) return { kind, verb, ok: false, why: loop };
    const deps = { ...plan.deps, [sx]: next };
    const order = topoOrder(moveIn(plan.order, sa, sb, place), deps);
    if (!order) return { kind, verb, ok: false, why: "That would make a loop." };
    const links = sameSet(cur, next) ? [] : [{ seq: sx, dependsOn: next }];
    if (!links.length && same(order, plan.order)) return { kind, verb, ok: false, why: "It is there already." };
    return { kind, verb, ok: true, steps: [{ act: "plan", planId: plan.planId, at: plan.at, order, links }] };
  });
}
