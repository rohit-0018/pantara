// The Requests view in the right pane (What needs an answer's door): the decisions waiting on this company as their cards, oldest first,
// under the pane's head, opened beside the list rather than over a conversation (prototype: requests below the thread). Its face is the
// door's, Pantara AI's mark (user 2026-11-27). 2026-12-08: the head says the count, the way to every request sits at its end, and an
// empty view is its title alone.
import { ButtonLink } from "@/ui/prim";
import { Mark } from "@/ui/Mark";
import type { Fmt } from "@/core/when";
import type { Waiting } from "../../inbox-queries";
import { WaitingCards } from "./WaitingCards";
import { PaneHead } from "./PaneHead";
import { COUNT, Nothing } from "./RequestCard";

type Verdict = { ok: true } | { ok: false; why: string };

export function RequestsPane({ waiting, between, acceptGates, gate, tz, now }: { waiting: Waiting; between: Map<string, number>; acceptGates: Map<string, Verdict>; gate: () => Verdict; tz: Fmt; now: number }) {
  return (
    <section className="ib-pane flex flex-col h-full min-h-0 min-w-0" aria-label="Requests">
      <PaneHead title={<>Requests{waiting.total > 0 && <span className={COUNT}>{waiting.total}</span>}</>} face={<span aria-hidden className="grid shrink-0"><Mark size={40} /></span>}>
        <ButtonLink href="/inbox/requests" tone="line" size="sm" className="shrink-0">All requests</ButtonLink>
      </PaneHead>
      <div className="@container flex-1 min-h-0 overflow-y-auto overscroll-contain grid content-start gap-4 px-4 md:px-5 py-4">
        {waiting.length > 0 ? <WaitingCards items={waiting} between={between} acceptGates={acceptGates} gate={gate} tz={tz} now={now} />
          : <Nothing title="No requests" />}
      </div>
    </section>
  );
}
