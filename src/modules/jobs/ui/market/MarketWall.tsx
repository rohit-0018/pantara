// The wall (prototype · BrickWall + the In brief list): each project these jobs belong to as one block, its dark card and under it its
// steps on this page in step order, then the jobs that stand alone; past the first dozen of those, the rest one line each. A step is never
// drawn away from its project (walkthrough 2026-10-26: steps of two projects ran together in one grid, newest first, the rest in brief).
// A card says a thing once: no description that only repeats the title.
import Link from "next/link";
import { fmtDate } from "@/core/when";
import { StateMark, FieldMark, Money } from "@/ui/proto";
import { Shelf, ShelfArrows } from "@/ui/Shelf";
import { MarketCard, Demo, hueOf, typicalLine, type CardRow, type Facts } from "./MarketCard";
import { ProjectCard } from "./ProjectCard";
import { Faced } from "@/ui/FaceName";
import { AutoList } from "@/ui/fx/AutoList";
import type { wallProjects } from "@/modules/jobs/market-queries";
import type { Typical } from "@/modules/prices/queries";

const CARDS = 12;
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
  const card = (j: CardRow) => <MarketCard j={j} hue={hueOf(j, solids)} typical={typical.get(`${j.field_id}:${j.currency}`)} facts={facts} tz={tz} canSave={!!canSave && canSave !== j.company_id} />;
  const cards = alone.slice(0, CARDS); const brief = alone.slice(CARDS);
  return (
    <div className="grid gap-10">
      {groups.map(({ projectId, rows: mine }) => {
        const p = byId.get(projectId);
        const of = facts.steps.get(mine[0]!.id)!.of; const shelf = `project-${p?.code ?? projectId}`;
        return (
          <section key={projectId} className="grid gap-3 min-w-0" aria-label={p ? `Project ${p.title}` : "A project"}>
            {p && <ProjectCard p={p} />}
            <div className="flex items-center justify-between gap-3 px-1">
              <span className="text-[12.5px] text-ink-3">
                {mine.length === of ? `All ${of} steps, in order` : `${mine.length} of its ${of} steps here, in order`}
                {p?.opens && <> · <Link href={`/projects/${p.code}`} className="underline font-semibold text-ink-2">Open the project</Link></>}
              </span>
              {mine.length > 3 && <ShelfArrows target={shelf} label={p ? `the steps of ${p.title}` : "the project's steps"} />}
            </div>
            <Shelf id={shelf}>{mine.map((j) => <div key={j.id} className="grid min-w-0">{card(j)}</div>)}</Shelf>
          </section>
        );
      })}
      {alone.length > 0 && (
        <section className="grid gap-4 min-w-0" aria-label="Jobs on their own">
          {groups.length > 0 && <div className="text-[11.5px] uppercase tracking-[0.08em] font-semibold text-ink-3 pl-3" style={{ boxShadow: "inset 3px 0 0 var(--color-d-pr)" }}>Stands alone · {alone.length} {alone.length === 1 ? "job" : "jobs"}</div>}
          <AutoList className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {cards.map((j) => <div key={j.id} className="grid min-w-0">{card(j)}</div>)}
          </AutoList>
          {brief.length > 0 && (
            <div className="grid gap-2" aria-label="In brief">
              <div className="text-[11.5px] uppercase tracking-[0.08em] font-semibold text-ink-3 pl-3" style={{ boxShadow: "inset 3px 0 0 var(--color-d-pr)" }}>In brief · {brief.length} more on this page</div>
              <ul className="grid gap-1.5">
                {brief.map((j) => (
                  <li key={j.id} className="rounded-[20px] bg-surface px-4 py-2.5 flex items-center gap-3 flex-wrap min-w-0" style={{ boxShadow: `inset 4px 0 0 ${hueOf(j, solids).solid}` }}>
                    <FieldMark id={j.field_id} hue={hueOf(j, solids)} size={20} />
                    <Link href={`/jobs/${j.code}`} className="font-semibold text-[13.5px] hover:underline min-w-0 grow basis-[calc(100%-2rem)] break-words sm:basis-0 sm:truncate">{j.title}</Link>
                    <span className="flex items-center gap-3 pl-8 sm:pl-0 sm:contents"><StateMark state={j.state} size="sm" />{j.demo && <Demo />}
                    <span className="text-[12px] text-ink-3">{j.deadline ? `due ${fmtDate(j.deadline, tz)}` : "no deadline"}</span>
                    <Money minor={j.price} currency={j.currency} size={15} /></span>
                    <span className="basis-full text-[12px] text-ink-3 pl-8">by <Link href={`/record/${j.poster_handle}`} className="underline"><Faced face={j.poster_face}>{j.poster_name}</Faced></Link>{j.state === "open" && <> · {typicalLine(typical.get(`${j.field_id}:${j.currency}`))}</>} · <span className="font-mono whitespace-nowrap">{j.code}</span></span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
