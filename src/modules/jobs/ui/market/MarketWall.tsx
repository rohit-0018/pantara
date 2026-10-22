// The wall (prototype · BrickWall + the In brief list): the projects these jobs belong to as dark cards first, then the job cards; past the
// first dozen, the rest of the page one line each. A card says a thing once: no description that only repeats the title.
import Link from "next/link";
import { fmtDate } from "@/core/when";
import { StateMark, FieldMark, Money } from "@/ui/proto";
import { MarketCard, Demo, hueOf, typicalLine, type CardRow, type Facts } from "./MarketCard";
import { ProjectCard } from "./ProjectCard";
import type { wallProjects } from "@/modules/jobs/market-queries";
import type { Typical } from "@/modules/prices/queries";

const CARDS = 12;
type Tz = Parameters<typeof fmtDate>[1];

export { hueOf, typicalLine };

export function MarketWall({ rows, projects, solids, typical, tz, facts, canSave }: {
  rows: CardRow[]; projects: Awaited<ReturnType<typeof wallProjects>>; solids: Map<string, string>; typical: Map<string, Typical>; tz: Tz; facts: Facts; /** the viewer's company, when it may act */ canSave: string | null;
}) {
  const cards = rows.slice(0, CARDS); const brief = rows.slice(CARDS);
  return (
    <div className="grid gap-8">
      {/* a dense grid: a project spans two columns and the jobs fill round it */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 [grid-auto-flow:dense]">
        {projects.map((p) => <div key={p.id} className="grid min-w-0 sm:col-span-2"><ProjectCard p={p} /></div>)}
        {cards.map((j) => <div key={j.id} className="grid min-w-0"><MarketCard j={j} hue={hueOf(j, solids)} typical={typical.get(`${j.field_id}:${j.currency}`)} facts={facts} tz={tz} canSave={!!canSave && canSave !== j.company_id} /></div>)}
      </div>
      {brief.length > 0 && (
        <section className="grid gap-2" aria-label="In brief">
          <div className="text-[11.5px] uppercase tracking-[0.08em] font-semibold text-ink-3 pl-3" style={{ boxShadow: "inset 3px 0 0 var(--color-d-pr)" }}>In brief · {brief.length} more on this page</div>
          <ul className="grid gap-1.5">
            {brief.map((j) => (
              <li key={j.id} className="rounded-[20px] bg-surface px-4 py-2.5 flex items-center gap-3 flex-wrap min-w-0" style={{ boxShadow: `inset 4px 0 0 ${hueOf(j, solids).solid}` }}>
                <FieldMark id={j.field_id} hue={hueOf(j, solids)} size={20} />
                <Link href={`/jobs/${j.code}`} className="font-semibold text-[13.5px] hover:underline min-w-0 grow basis-[calc(100%-2rem)] break-words sm:basis-0 sm:truncate">{j.title}</Link>
                <span className="flex items-center gap-3 pl-8 sm:pl-0 sm:contents"><StateMark state={j.state} size="sm" />{j.demo && <Demo />}
                <span className="text-[12px] text-ink-3">{j.deadline ? `due ${fmtDate(j.deadline, tz)}` : "no deadline"}</span>
                <Money minor={j.price} currency={j.currency} size={15} /></span>
                <span className="basis-full text-[12px] text-ink-3 pl-8">by <Link href={`/record/${j.poster_handle}`} className="underline">{j.poster_name}</Link>{j.state === "open" && <> · {typicalLine(typical.get(`${j.field_id}:${j.currency}`))}</>} · <span className="font-mono whitespace-nowrap">{j.code}</span></span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
