// The door of My Work: which one bites first. The overdue count large, what is owed and what is at risk, the act on the job that
// bites first, the lane of every deadline on this side with now marked, and the next job up as the lane's readout.
import Link from "next/link";
import type { Actor } from "@/core/session";
import { PRoom, Label, Fig, FieldMark, StateMark, Deplete, Money, Clock, compact } from "@/ui/proto";
import { ButtonLink } from "@/ui/prim";
import { fmtDate } from "@/core/when";
import type { WorkBoard } from "../../work-queries";
import { Timeline } from "./Timeline";

const DAY = 86400_000;

function MoneyFig({ m, label }: { m: WorkBoard["owed"]; label: string }) {
  if (!m.lead) return <Fig value="0" label={label} size={30} tone="var(--color-brand-ink)" />;
  const c = compact(m.lead.minor, m.lead.currency);
  return <Fig value={c.figure} prefix={c.symbol} unit={c.unit} label={label} size={30} tone="var(--color-brand-ink)" sub={m.others > 0 ? `plus jobs in ${m.others} other currenc${m.others === 1 ? "y" : "ies"}` : undefined} />;
}

export function Hero({ b, actor, switchHref }: { b: WorkBoard; actor: Actor; switchHref: string }) {
  const held = b.side === "held";
  const n = b.nearest;
  const days = n?.deadline ? Math.ceil((new Date(n.deadline).getTime() - b.now) / DAY) : null;
  const act = b.firstToAct
    ? { label: held ? "Declare it done" : "Tick the one that bites first", href: `/jobs/${b.firstToAct.code}` }
    : held ? { label: "Find work that is open", href: "/market" } : { label: "Post a job", href: "/jobs/new" };
  return (
    <PRoom tone="soft" className="grid gap-7">
      <div className="grid gap-5">
        <div className="flex items-center gap-2.5">
          <span aria-hidden className="w-7 h-7 rounded-[8px] bg-brand grid place-items-center"><span className="w-3 h-3 rounded-[3px] border-2 border-ink" /></span>
          <Label tone="var(--color-brand-ink)" className="tracking-[0.18em]">My Work</Label>
        </div>
        <div className="grid gap-1" style={{ color: "var(--color-brand-ink)" }}>
          <h1 className="font-display font-[800] text-[26px] md:text-[30px] tracking-[-0.03em] leading-none">Which one bites first</h1>
          <div className="flex items-end gap-3 mt-1">
            <span className="font-display font-[800] leading-[0.85] tracking-[-0.05em] text-[96px] md:text-[120px]">{b.overdue}</span>
            <span className="text-[20px] font-semibold pb-2">overdue</span>
          </div>
          <p className="text-[15px]">{held ? "Everything you took on, soonest deadline first." : "Everything you posted, soonest deadline first."}</p>
        </div>
        <div className="flex gap-6 md:gap-8 flex-wrap">
          <MoneyFig m={b.owed} label={held ? "delivered, not yet paid" : "delivered to you, not yet paid"} />
          <span aria-hidden className="w-px self-stretch bg-[rgba(0,0,0,.1)]" />
          <MoneyFig m={b.atRisk} label="at risk if you do nothing" />
        </div>
        <div className="flex gap-2 flex-wrap">
          <ButtonLink href={act.href} tone="brand">{act.label}</ButtonLink>
          <ButtonLink href={switchHref} tone="quiet">{held ? "What you issued" : "What you hold"}</ButtonLink>
        </div>
      </div>

      <div className="rounded-[20px] bg-surface p-4 md:p-6 grid gap-4 text-ink">
        {b.timeline ? <Timeline t={b.timeline} /> : <p className="text-[13px] text-ink-2">Nothing on this side runs on a deadline clock, so there is no lane to draw.</p>}
        {n ? (
          <div className="rounded-[20px] bg-paper p-4 md:p-5 grid gap-3">
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div className="flex items-start gap-3 min-w-0">
                <FieldMark id={n.field_id} hue={{ solid: n.hue_solid, room: n.hue_room, deep: n.hue_deep }} size={30} />
                <div className="grid gap-0.5 min-w-0">
                  <Label tone="var(--color-ink-2)">Next up</Label>
                  <Link href={`/jobs/${n.code}`} className="font-display font-[800] text-[19px] md:text-[21px] tracking-[-0.03em] leading-tight hover:underline" style={{ color: "var(--color-brand-ink)" }}>{n.title}</Link>
                </div>
              </div>
              <StateMark state={n.state} showMeaning />
            </div>
            {n.deadline && <Deplete from={n.accepted_at ?? n.posted_at} to={n.deadline} height={8} hue="var(--color-disputed)" />}
            <div className="flex items-end justify-between gap-3 flex-wrap">
              {days === null ? <span className="text-[13px] text-ink-2">No deadline</span> : (
                <span className="flex items-baseline gap-1.5" style={{ color: "var(--color-brand-ink)" }}>
                  <span className="font-display font-[800] text-[30px] leading-none">{Math.abs(days)}</span>
                  <span className="text-[13px] text-ink-2">{days >= 0 ? `day${Math.abs(days) === 1 ? "" : "s"} left` : `day${Math.abs(days) === 1 ? "" : "s"} over`}</span>
                </span>
              )}
              <span className="text-[13px] text-ink-2 grid gap-0.5 min-w-0">
                {n.move ? <span>Next for you: {n.move}</span> : n.waitsOn ? <span>Waiting on {n.waitsOn}</span> : null /* worded apart from the card below, so each sentence is on the page once */}
                {n.deadline && <Clock to={n.deadline} fallback={`due ${fmtDate(n.deadline, actor.settings)}`} className="text-ink-3" />}
              </span>
              <Money minor={n.price} currency={n.currency} size={20} tone="var(--color-brand-ink)" />
            </div>
          </div>
        ) : (
          <p className="text-[13px] text-ink-2">Nothing on this side is still running.</p>
        )}
      </div>
    </PRoom>
  );
}
