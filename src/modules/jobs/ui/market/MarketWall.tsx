// The wall (prototype · BrickWall), recut as a ledger (2026-10-28): a project is ONE card: its dark head on top and its steps nested
// inside the same card underneath, numbered in order, so a bundle of work never reads as loose rows. Then the jobs that stand alone,
// every one a row. A step is never drawn away from its project (walkthrough 2026-10-26). Rows replaced the brick grid and the In brief
// tail: one shape for every job, so the eye learns it once and runs down the page.
import { fmtDate } from "@/core/when";
import Link from "next/link";
import { hueOf, typicalLine, type CardRow, type Facts } from "./MarketCard";
import { MarketRow } from "./MarketRow";
import { ProjectCard } from "./ProjectCard";
import type { wallProjects } from "@/modules/jobs/market-queries";
import type { Typical } from "@/modules/prices/queries";

type Tz = Parameters<typeof fmtDate>[1];
type Project = Awaited<ReturnType<typeof wallProjects>>[number];

export { hueOf, typicalLine };

/** The page's rows split by project: a project in the order its first row comes in the list, its rows by step; the rest as listed. */
export function wallGroups<R extends { id: string }>(rows: R[], steps: Map<string, { projectId: string; step: number }>) {
  const groups = new Map<string, R[]>(); const alone: R[] = [];
  for (const r of rows) { const s = steps.get(r.id); if (!s) { alone.push(r); continue; } const g = groups.get(s.projectId) ?? []; g.push(r); groups.set(s.projectId, g); }
  for (const g of groups.values()) g.sort((a, z) => steps.get(a.id)!.step - steps.get(z.id)!.step);
  return { groups: [...groups].map(([projectId, rows]) => ({ projectId, rows })), alone };
}

export function MarketWall({ rows, projects, solids, typical, tz, facts, canSave }: {
  rows: CardRow[]; projects: Project[]; solids: Map<string, string>; typical: Map<string, Typical>; tz: Tz; facts: Facts; /** the viewer's company, when it may act */ canSave: string | null;
}) {
  const { groups, alone } = wallGroups(rows, facts.steps);
  const byId = new Map(projects.map((p) => [p.id, p]));
  const row = (j: CardRow) => <MarketRow j={j} solids={solids} typical={typical.get(`${j.field_id}:${j.currency}`)} facts={facts} tz={tz} canSave={!!canSave && canSave !== j.company_id} />;
  // the entrance: each block rises in turn, the first dozen staggered and the rest together (design/11: stagger only the first 12)
  let k = 0;
  const step = () => ({ "--delay": `${120 + Math.min(k++, 12) * 30}ms` } as React.CSSProperties);
  return (
    <div className="grid gap-8">
      {groups.map(({ projectId, rows: mine }) => {
        const p = byId.get(projectId);
        const of = facts.steps.get(mine[0]!.id)!.of;
        return (
          // one card for the whole project: the dark head, and its steps inside the same card under it; it answers a hovered step as one body (mk-proj)
          <section key={projectId} className="mk-proj arrive rounded-[24px] overflow-hidden min-w-0 bg-sunk" style={step()} aria-label={p ? `Project ${p.title} and its steps` : "A project and its steps"}>
            {p && <ProjectCard p={p} flush posted={p.posted ? fmtDate(p.posted, tz) : null} due={p.due ? fmtDate(p.due, tz) : null} />}
            <div className="grid gap-2.5 p-3 sm:p-4 min-w-0">
              <span className="text-[12.5px] text-ink-2 px-1">
                {mine.length === of ? `Its ${of === 1 ? "step" : `${of} steps`}, first to last` : `${mine.length} of its ${of} steps ${mine.length === 1 ? "is" : "are"} on this page; the rest are taken or filtered out`}
                {p?.opens && <> · <Link href={`/projects/${p.code}`} className="underline font-semibold text-ink-2">See the whole project</Link></>}
              </span>
              <ol className="grid gap-2 min-w-0">
                {mine.map((j) => {
                  const n = facts.steps.get(j.id)!.step;
                  return (
                    <li key={j.id} className="grid grid-cols-[auto_minmax(0,1fr)] gap-2.5 items-center min-w-0">
                      <span aria-hidden className="w-7 h-7 rounded-full grid place-items-center bg-ink text-paper font-mono text-[12.5px] font-bold" title={`Step ${n} of ${of}`}>{n}</span>
                      <span className="sr-only">Step {n} of {of}:</span>
                      <div className="mk-rowwrap grid min-w-0">{row(j)}</div>
                    </li>
                  );
                })}
              </ol>
            </div>
          </section>
        );
      })}
      {alone.length > 0 && (
        <section className="grid gap-2.5 min-w-0" aria-label="Jobs on their own">
          {groups.length > 0 && <div className="arrive text-[11.5px] uppercase tracking-[0.08em] font-semibold text-ink-3 pl-3" style={{ ...step(), boxShadow: "inset 3px 0 0 var(--color-d-pr)" }}>Stands alone · {alone.length} {alone.length === 1 ? "job" : "jobs"} · each is a whole job of its own, not a step of a project</div>}
          <div className="grid gap-2">
            {alone.map((j) => <div key={j.id} className="mk-rowwrap arrive grid min-w-0" style={step()}>{row(j)}</div>)}
          </div>
        </section>
      )}
    </div>
  );
}
