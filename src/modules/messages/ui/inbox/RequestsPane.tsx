// The Requests view in the right pane (What needs an answer's door): the decisions waiting on this company as their cards, oldest first,
// under the pane's head, opened beside the list rather than over a conversation (prototype: requests below the thread). Its face is the
// door's, Pantara AI's mark (user 2026-11-27).
import Link from "next/link";
import { Empty } from "@/ui/proto";
import { Icon } from "@/ui/icons";
import { Mark } from "@/ui/Mark";
import type { Fmt } from "@/core/when";
import type { Waiting } from "../../inbox-queries";
import { WaitingCards } from "./WaitingCards";
import { PaneHead } from "./PaneHead";

type Verdict = { ok: true } | { ok: false; why: string };

export function RequestsPane({ waiting, between, acceptGates, gate, tz, now }: { waiting: Waiting; between: Map<string, number>; acceptGates: Map<string, Verdict>; gate: () => Verdict; tz: Fmt; now: number }) {
  return (
    <section className="ib-pane flex flex-col h-full min-h-0 min-w-0" aria-label="Requests">
      <PaneHead title="Requests" face={<span aria-hidden className="grid shrink-0"><Mark size={40} /></span>}
        sub={<span className="truncate">{waiting.total ? `${waiting.total} waiting on you, the oldest first` : "What others wait on you to decide"}</span>} />
      <div className="@container flex-1 min-h-0 overflow-y-auto overscroll-contain grid content-start gap-4 px-4 md:px-5 py-4">
        {waiting.length > 0 ? <WaitingCards items={waiting} between={between} acceptGates={acceptGates} gate={gate} tz={tz} now={now} />
          : <Empty title="Nothing waits on you">Vouch offers, introductions, job offers, invitations, hand-ons and counter-offers arrive here, one card each.</Empty>}
        <Link href="/inbox/requests" className="justify-self-start inline-flex items-center gap-1.5 min-h-10 px-4 rounded-full text-[13.5px] font-semibold text-ink shadow-[inset_0_0_0_1.5px_var(--color-line)] hover:bg-[color:var(--tint-brand)]">Every request, and the ones you sent<Icon name="arrow" size={15} /></Link>
      </div>
    </section>
  );
}
