// The door of My Work (hamilton/uiexperiment): the Market's dark counter. The name and the claim on the left, the till on the right —
// the most pressing count (overdue, else waiting on you) beside what is owed and what is at risk, all one size so they sit level —
// and the move on the job that bites first as the page's one bright button. The job that bites first is the first card in the Overdue
// category below, so the door no longer repeats it, and the deadline lane is gone with it.
import type { Actor } from "@/core/session";
import { allowed } from "@/core/authz";
import { PRoom, Label, Fig, compact } from "@/ui/proto";
import { ButtonLink } from "@/ui/prim";
import type { WorkBoard } from "../../work-queries";
import { moveLabel, moveHref } from "./Moves";

export function MoneyFig({ m, label, size = 36 }: { m: WorkBoard["owed"]; label: string; size?: number }) {
  if (!m.lead) return <Fig value="0" label={label} size={size} />;
  const c = compact(m.lead.minor, m.lead.currency, false, true);
  return <Fig value={c.figure} prefix={c.symbol} unit={c.unit} label={label} size={size} money={{ minor: m.lead.minor, currency: m.lead.currency }} sub={m.others > 0 ? `plus jobs in ${m.others} other currenc${m.others === 1 ? "y" : "ies"}` : undefined} />;
}

/** What the door says, for it and the looks offered in its place (./HeroLooks): the side, the job that bites first, the one move and the
 *  most pressing count. */
export function heroFacts(b: WorkBoard, actor: Actor) {
  const held = b.side === "held";
  const first = b.firstToAct;
  const canAct = allowed(actor, "company.act", null).ok; // a viewer is sent to read the job, not to a move it cannot make
  const act = first?.move
    ? canAct ? { label: first.move === "deliver" ? "Declare it done" : moveLabel(first.move), href: moveHref(first) } : { label: "Open the job that bites first", href: `/jobs/${first.code}` }
    : held ? { label: "Find work that is open", href: "/market" } : { label: "Post a job", href: "/jobs/new" };
  // the big figure is the most pressing true count: what is late, else what waits on you
  const lead = b.overdue > 0 ? { n: b.overdue, word: "overdue" } : { n: b.yours, word: "waiting on you" };
  const claim = b.overdue > 0 ? `${b.yours} waiting on your move` : b.yours > 0 ? (held ? "Everything you took on, soonest deadline first." : "Everything you posted, soonest deadline first.") : "Nothing waits on you right now.";
  return { held, first, act, lead, claim };
}

export function Hero({ b, actor }: { b: WorkBoard; actor: Actor }) {
  const { held, act, lead, claim } = heroFacts(b, actor);
  return (
    <PRoom tone="dark" className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
        <div className="grid gap-2.5 max-w-[56ch]">
          <div className="flex items-center gap-2.5">
            <span aria-hidden className="w-7 h-7 rounded-[8px] bg-brand grid place-items-center"><span className="w-3 h-3 rounded-[3px] border-2 border-[#1b1420]" /></span>
            <Label>My Work · {held ? "you are doing" : "you are waiting on"}</Label>
          </div>
          <h1 className="font-display font-[800] leading-[0.95] tracking-[-0.04em] text-[30px] md:text-[40px] [text-wrap:balance]">Which one bites first</h1>
          <p className="text-[14.5px] md:text-[15.5px] max-w-[52ch]">{claim}</p>
          <div className="flex gap-2 flex-wrap pt-1"><ButtonLink href={act.href}>{act.label}</ButtonLink><ButtonLink href={held ? "/work?side=issued" : "/work?side=held"} tone="dark" className="border border-oline" scroll={false}>{held ? "What you are waiting on" : "What you are doing"}</ButtonLink></div>
        </div>
        {/* the till: the pressing count and the two money figures, all one size and top-aligned so the numbers sit on the same line */}
        <div className="flex gap-8 md:gap-12 flex-wrap items-start">
          <Fig size={36} value={lead.n} label={lead.word} />
          <MoneyFig m={b.owed} label={held ? "delivered, not yet paid" : "delivered to you, not yet paid"} />
          <MoneyFig m={b.atRisk} label="at risk if you do nothing" />
        </div>
      </div>
    </PRoom>
  );
}
