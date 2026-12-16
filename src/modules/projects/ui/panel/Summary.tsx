// The side panel's first card (Kirill, 2026-11-22): how far the project is as its chain of jobs, the four counts, what it is worth, the
// interest its jobs drew, and the one door that matters to this reader.
import Link from "next/link";
import { Sums } from "@/ui/Approx";
import { payBy, splitSays } from "@/modules/studio/money";
import { CountUp } from "@/ui/CountUp";
import { Reveal } from "@/ui/motion";
import type { ProjectView } from "../../project-queries";
import type { Insights } from "../../workspace-queries";
import type { PlanFigures, Now } from "../../plan-figures";
import { Chain } from "../chain";
import { StateKey } from "../map/marks";
import { card, cardHead, cardTitle } from "./card";

const has = (by: Record<string, bigint>) => Object.values(by).some((v) => v > 0n);

export function Summary({ p, insights, plan, now }: { p: ProjectView; insights: Insights | null; /** the plan's bricks not posted yet and Pantara AI's pieces (project cycle 1) */ plan?: PlanFigures; /** the one source of the counts (nowOf) */ now: Now }) {
  const f = p.figures;
  // the project's whole work, not its posted jobs alone (owner 2026-11-28: "0 of 0 closed" beside 2 pieces made and 3 bricks ready)
  const ai = plan?.ai ?? { total: 0, made: 0, making: 0 }; const yoursToDo = plan?.yours ?? 0, toPost = plan?.toPost ?? 0; // the owner's own jobs are never posted, so said apart (QA 2026-12-14 A review)
  const { done, all } = now;
  const yours = p.jobs.find((j) => j.mine && !["confirmed", "paid"].includes(j.state));
  const ready = !p.isOwner ? p.jobs.find((j) => j.derived === "open") : undefined;
  const counts = [["open", "Ready", f.ready], ["waiting", "Waiting", f.waiting], ["held", "In hand", f.held], ["done", "Closed", f.closed]] as const;
  return (
    <section aria-labelledby="ps-h" className={card} style={{ "--delay": "90ms" } as React.CSSProperties}>
      <div className={cardHead}>
        <h2 id="ps-h" className={cardTitle}>Summary</h2>
        <span className="text-[12px] text-ink-3">{done} of {all} done{f.stopped ? ` · ${f.stopped} ended` : ""}</span>
      </div>
      {/* the chain grows link by link once the card is on screen (ui/motion) */}
      {p.jobs.length > 0 ? <Reveal><Chain light height={8} segments={p.jobs.map((j) => ({ code: j.code, title: j.title, link: j.link, mine: j.mine }))} /></Reveal>
        : <span aria-hidden className="block h-2 rounded-[2px] bg-sunk" />}
      {/* two by two, so each count sits inside its own tile in the narrow side column (user 2026-11-24); one a row when even two do not fit,
          the word giving way before the count (user 2026-11-26: "does not fit inside the boxes") */}
      <dl className="grid grid-cols-[repeat(auto-fit,minmax(112px,1fr))] gap-1.5">
        {counts.map(([s, k, n]) => (
          <div key={k} className="rounded-[10px] bg-sunk px-2.5 py-2 flex items-center justify-between gap-2 min-w-0">
            <dt className="flex items-center gap-1.5 min-w-0 text-[11px] font-semibold text-ink-2"><StateKey state={s} /><span className="truncate" title={k}>{k}</span></dt>
            <dd className="shrink-0 font-display font-[800] text-[20px] leading-none tracking-[-0.03em] text-ink tabular-nums"><CountUp to={n} /></dd>
          </div>
        ))}
      </dl>
      {(toPost > 0 || yoursToDo > 0 || ai.total > 0) && (
        <p className="text-[12px] text-ink-2">
          {toPost > 0 && <>Not posted yet: <b className="font-semibold text-ink">{toPost} job{toPost === 1 ? "" : "s"}</b></>}
          {toPost > 0 && yoursToDo > 0 && " · "}
          {yoursToDo > 0 && <>Yours to do: <b className="font-semibold text-ink">{yoursToDo}</b></>}
          {(toPost > 0 || yoursToDo > 0) && ai.total > 0 && " · "}
          {ai.total > 0 && <>Pantara AI made <b className="font-semibold text-ink">{ai.made} of {ai.total}</b>{ai.making ? `, ${ai.making} being made` : ""}</>}
        </p>
      )}
      <div className="grid gap-0.5">
        {/* the one total the Studio's board and the plan page show too: every job paid in money, posted at its price now, with Pantara's fee (Checklist 28) */}
        <span className="text-[12px] font-semibold text-ink-3">Total</span>
        <span className="font-display font-[800] text-[20px] leading-[1.15] tracking-[-0.03em] text-ink break-words min-w-0"><Sums by={plan ? payBy(plan.money) : p.totals.cost} none="Nothing yet" /></span>
        {plan && plan.money.length > 0 && <span className="text-[11.5px] text-ink-3 break-words">{splitSays(plan.money)}</span>}
        {/* one line under the worth only when there is money to speak of (client call 2026-11-26, 13:22: "Nothing yet. Nothing up front") */}
        {(has(p.upfront) || has(p.totals.remaining)) && <span className="text-[11.5px] text-ink-3 break-words">{has(p.upfront) && <><Sums by={p.upfront} /> up front</>}{has(p.upfront) && has(p.totals.remaining) && " · "}{has(p.totals.remaining) && <><Sums by={p.totals.remaining} /> to confirm</>}</span>}
      </div>
      {insights && insights.ever > 0 && <p className="text-[12px] text-ink-3">{insights.questions} question{insights.questions === 1 ? "" : "s"} · {insights.saved} save{insights.saved === 1 ? "" : "s"}</p>}
      {yours ? <Link href={`/jobs/${yours.code}`} className="btn-depth h-9 rounded-full bg-brand text-[#1b1420] text-[13px] font-bold grid place-items-center px-3 hover:bg-brand-lo" title={yours.title}><span className="block truncate max-w-full">Open your step: {yours.title}</span></Link>
        : ready ? <Link href={`/jobs/${ready.code}`} className="btn-depth h-9 rounded-full bg-brand text-[#1b1420] text-[13px] font-bold grid place-items-center px-3 hover:bg-brand-lo" title={ready.title}><span className="block truncate max-w-full">Open now: {ready.title}</span></Link> : null}
    </section>
  );
}
