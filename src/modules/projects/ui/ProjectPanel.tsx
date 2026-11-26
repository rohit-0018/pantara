// The project's right side (Kirill, 2026-11-22: context beside the map, not scattered pages): the summary, the project's chat with its
// suggested next steps, the timeline in sequence, who has the bricks, and who is in it. Sticky beside the map; under it on a phone.
import type { Fmt } from "@/core/when";
import type { ProjectView } from "../project-queries";
import type { Insights } from "../workspace-queries";
import type { CardState } from "@/modules/agent/ui/ProposalCard";
import type { takenBy } from "../queries";
import { Summary } from "./panel/Summary";
import { Sequence } from "./panel/Sequence";
import { Takers } from "./panel/Takers";
import { card, cardHead, cardTitle } from "./panel/card";
import { Companies } from "./Companies";
import { AskStudio, type ChatTurn } from "./AskStudio";
import { StickySide } from "./StickySide";

type Gate = { ok: true } | { ok: false; why: string };

export function ProjectPanel({ p, tz, gate, insights, canAsk, asks, thread, taken }: {
  p: ProjectView; tz: Fmt; gate: () => Gate; insights: Insights | null; canAsk: boolean; asks: string[];
  thread: { id: string | null; turns: ChatTurn[]; proposals: Record<string, CardState> }; taken: Awaited<ReturnType<typeof takenBy>>;
}) {
  return (
    <StickySide label="About this project" className="grid gap-4 min-w-0 lg:sticky">
      <Summary p={p} insights={insights} />
      {canAsk && (
        <section aria-labelledby="pa-h" className={card} style={{ "--delay": "140ms" } as React.CSSProperties}>
          <div className={cardHead}><h2 id="pa-h" className={cardTitle}>Ask the Studio</h2></div>
          <AskStudio projectId={p.id} title={p.title} suggestions={asks} thread={thread} />
        </section>
      )}
      <Sequence p={p} tz={tz} />
      <Takers people={taken.people} average={taken.average} />
      <Companies p={p} gate={gate} />
    </StickySide>
  );
}
