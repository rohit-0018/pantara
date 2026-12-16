// The project's right side (Kirill, 2026-11-22: context beside the map, not scattered pages): the summary, the project's chat with its
// suggested next steps, the timeline in sequence, who has the bricks, the bricks the reader sells into it (2026-11-26), and who is in it. Sticky beside the map; under it on a phone.
import type { Fmt } from "@/core/when";
import type { ProjectView } from "../project-queries";
import type { Insights } from "../workspace-queries";
import type { CardState } from "@/modules/agent/ui/ProposalCard";
import type { takenBy } from "../queries";
import { Summary } from "./panel/Summary";
import type { PlanFigures, Now } from "../plan-figures";
import { Sums } from "@/ui/Approx";
import { payBy } from "@/modules/studio/money";
import { Fold } from "./Fold";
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

/** The lower sections, one folded row each (design/35, 2026-12-09): Summary with the timeline, Companies with who has the bricks, Bricks you sell. */
export function ProjectFacts({ p, tz, gate, insights, taken, plan, sold, now, offers = 0 }: { /** your own project: what your company sells (client call 2026-11-26, 40:14) */ sold?: SoldOverview & { projectId: string }; p: ProjectView; tz: Fmt; gate: () => Gate; insights: Insights | null; taken: Awaited<ReturnType<typeof takenBy>>; /** the plan's unposted bricks and Pantara AI's pieces (project cycle 1) */ plan?: PlanFigures; now: Now; offers?: number }) {
  const joined = p.members.filter((m) => m.state === "joined").length;
  const invited = p.members.filter((m) => m.state === "invited").length; // a company that declined or left is not still invited (tester 2026-12-12)
  // the project's one total, as the Studio's board and plan page show it: every job paid in money with Pantara's fee (Checklist 28)
  const worth = plan ? payBy(plan.money) : p.totals.cost;
  const mine = sold ? sold.bricks.length : p.jobs.filter((j) => j.mine).length;
  return (
    <>
      <Fold title="Summary" short={<Sums by={worth} none="Nothing yet" />} line={<><Sums by={worth} none="Nothing yet" /> in all · {offers} {offers === 1 ? "offer" : "offers"} · {plan?.ai.made ?? 0} of {plan?.ai.total ?? 0} made by Pantara AI</>}>
        <div className="grid gap-5 md:grid-cols-2 items-start"><div className="min-w-0"><Summary p={p} insights={insights} plan={plan} now={now} /></div>{sequence(p.jobs).length > 0 && <div className="min-w-0"><Sequence p={p} tz={tz} /></div>}</div>
      </Fold>
      <Fold title="Companies" line={`${p.company_name}, the owner${joined ? ` and ${joined} more` : ""}${invited ? ` · ${invited} invited` : ""}`} action={p.isOwner ? { label: "Invite a company" } : undefined}>
        <div className="grid gap-5 md:grid-cols-2 items-start"><div className="min-w-0"><Companies p={p} gate={gate} /></div>{taken.people.length > 0 && <div className="min-w-0"><Takers people={taken.people} average={taken.average} /></div>}</div>
      </Fold>
      <Fold title="Bricks you sell" line={mine ? `${mine} ${mine === 1 ? "brick" : "bricks"}` : `None yet. Add the jobs ${p.company_name} does for customers.`} short={mine ? String(mine) : "None yet"} action={sold ? { label: "Add a job" } : undefined}>
        <Sells p={p} sold={sold} gate={gate} />
      </Fold>
    </>
  );
}
