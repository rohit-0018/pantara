// The project's right side (Kirill, 2026-11-22: context beside the map, not scattered pages): the summary, the project's chat with its
// suggested next steps, the timeline in sequence, who has the bricks, the bricks the reader sells into it (2026-11-26), and who is in it. Sticky beside the map; under it on a phone.
import type { Fmt } from "@/core/when";
import type { ProjectView } from "../project-queries";
import type { Insights } from "../workspace-queries";
import type { CardState } from "@/modules/agent/ui/ProposalCard";
import type { takenBy } from "../queries";
import { Summary } from "./panel/Summary";
import type { PlanFigures } from "../plan-figures";
import { Sequence } from "./panel/Sequence";
import { Takers } from "./panel/Takers";
import { Sells } from "./panel/Sells";
import type { SoldOverview } from "../sold-queries";
import { sequence } from "../glance";
import { Companies } from "./Companies";
import { StudioFrame, type ChatTurn } from "./AskStudio";
import { StudioColumn, type ColumnProps } from "@/modules/agent/ui/StudioColumn";

type Gate = { ok: true } | { ok: false; why: string };

/** The project's own Studio, beside the map the whole way down: everything about the project is asked and done here (user 2026-11-26). */
export function ProjectStudio({ p, asks, thread, chat, running }: { p: ProjectView; asks: string[]; /** a turn still answering from a closed tab */ running?: boolean; thread: { id: string | null; turns: ChatTurn[]; proposals: Record<string, CardState> }; chat: Pick<ColumnProps, "models" | "cost" | "gate"> }) {
  return (
    <StudioFrame title={p.title}>
      <StudioColumn projectId={p.id} title={p.title} suggestions={asks} thread={thread} running={running} {...chat} />{/* the Studio itself (design/34 cycle 2) */}
    </StudioFrame>
  );
}

/** What the project stands at, under its map: the summary, the timeline, who has the bricks and who is in it. */
export function ProjectFacts({ p, tz, gate, insights, taken, plan, sold }: { /** your own project: what your company sells (client call 2026-11-26, 40:14) */ sold?: SoldOverview & { projectId: string }; p: ProjectView; tz: Fmt; gate: () => Gate; insights: Insights | null; taken: Awaited<ReturnType<typeof takenBy>>; /** the plan's unposted bricks and Pantara AI's pieces (project cycle 1) */ plan?: PlanFigures }) {
  return (
    <section aria-label="About this project" className="grid gap-5 md:grid-cols-2 items-start min-w-0">{/* two tracks, each card as tall as what it holds: the summary and the companies, the timeline beside them (user 2026-11-26) */}
      {sequence(p.jobs).length || taken.people.length ? (
        <>
          <div className="grid content-start gap-5 min-w-0"><Summary p={p} insights={insights} plan={plan} /><Companies p={p} gate={gate} /></div>
          <div className="grid content-start gap-5 min-w-0"><Sequence p={p} tz={tz} /><Takers people={taken.people} average={taken.average} /><Sells p={p} sold={sold} gate={gate} /></div>
        </>
      ) : <><div className="grid content-start gap-5 min-w-0"><Summary p={p} insights={insights} plan={plan} /><Sells p={p} sold={sold} gate={gate} /></div><Companies p={p} gate={gate} /></>}
    </section>
  );
}
