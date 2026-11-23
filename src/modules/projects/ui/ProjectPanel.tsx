// The project's right side (Kirill, 2026-11-22: context beside the map, not scattered pages): the summary, the project's chat with its
// suggested next steps, what Pantara AI made, the timeline in sequence, and who is in it. Sticky beside the map; under it on a phone.
import type { Fmt } from "@/core/when";
import type { ProjectView } from "../project-queries";
import type { Insights } from "../workspace-queries";
import { Summary } from "./panel/Summary";
import { Sequence } from "./panel/Sequence";
import { Made } from "./panel/Made";
import { card, cardHead, cardTitle } from "./panel/card";
import { Companies } from "./Companies";
import { AskStudio } from "./AskStudio";
import { StickySide } from "./StickySide";

type Gate = { ok: true } | { ok: false; why: string };

export function ProjectPanel({ p, tz, gate, insights, canAsk, asks, made }: {
  p: ProjectView; tz: Fmt; gate: () => Gate; insights: Insights | null; canAsk: boolean; asks: string[]; made: { id: string; title: string; href: string | null }[];
}) {
  return (
    <StickySide label="About this project" className="grid gap-4 min-w-0 lg:sticky">
      <Summary p={p} insights={insights} />
      {canAsk && (
        <section aria-labelledby="pa-h" className={card} style={{ "--delay": "140ms" } as React.CSSProperties}>
          <div className={cardHead}><h2 id="pa-h" className={cardTitle}>Ask the Studio</h2><span className="text-[12px] text-ink-3">Next steps</span></div>
          <AskStudio projectId={p.id} title={p.title} suggestions={asks} />
        </section>
      )}
      <Made real={made} />
      <Sequence p={p} tz={tz} />
      <Companies p={p} gate={gate} />
    </StickySide>
  );
}
