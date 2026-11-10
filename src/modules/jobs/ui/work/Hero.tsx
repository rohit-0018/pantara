// The door of My Work: which one bites first. The most pressing count large (overdue, else waiting on you), what is owed and at
// risk, the move on the job that bites first as the page's one bright button, the next job up, and the lane of every deadline.
import Link from "next/link";
import { daysTo } from "@/modules/jobs/job-queries";
import type { Actor } from "@/core/session";
import { allowed } from "@/core/authz";
import { PRoom, Label, Fig, FieldMark, StateMark, Deplete, Money, compact } from "@/ui/proto";
import { ButtonLink } from "@/ui/prim";
import { fmtDate } from "@/core/when";
import type { WorkBoard } from "../../work-queries";
import { Timeline } from "./Timeline";
import { Tilt } from "@/ui/fx/Tilt";
import { moveLabel, moveHref } from "./Moves";
import "./work-depth.css";

const WARM = "linear-gradient(90deg, #12b76a, #e0b843 55%, #ff4d2e 82%, #e02b54)"; // calm to hot as the deadline nears

/** A count as split-flap tiles: one dark tile per digit, flipping in one after another. */
function Tiles({ n, delay = 0 }: { n: number; delay?: number }) {
  return String(n).split("").map((c, i) => <span key={i} className="wk-digit" style={{ "--i": i + delay } as React.CSSProperties}>{c}</span>);
}

function MoneyFig({ m, label }: { m: WorkBoard["owed"]; label: string }) {
  if (!m.lead) return <Fig value="0" label={label} size={30} tone="#ffc2b3" />;
  const c = compact(m.lead.minor, m.lead.currency, false, true);
  return <Fig value={c.figure} prefix={c.symbol} unit={c.unit} label={label} size={30} tone="#ffc2b3" money={{ minor: m.lead.minor, currency: m.lead.currency }} sub={m.others > 0 ? `plus jobs in ${m.others} other currenc${m.others === 1 ? "y" : "ies"}` : undefined} />;
}

export function Hero({ b, actor }: { b: WorkBoard; actor: Actor }) {
  const held = b.side === "held";
  const n = b.nearest;
  const days = n?.deadline ? daysTo(new Date(n.deadline), new Date(b.now)) : null; // the one day count every card uses
  const first = b.firstToAct;
  const canAct = allowed(actor, "company.act", null).ok; // a viewer is sent to read the job, not to a move it cannot make
  const act = first?.move
    ? canAct ? { label: first.move === "deliver" ? "Declare it done" : moveLabel(first.move), href: moveHref(first) } : { label: "Open the job that bites first", href: `/jobs/${first.code}` }
    : held ? { label: "Find work that is open", href: "/market" } : { label: "Post a job", href: "/jobs/new" };
  // the big figure is the most pressing true count: what is late, else what waits on you
  const lead = b.overdue > 0 ? { n: b.overdue, word: "overdue" } : { n: b.yours, word: "waiting on you" };
  const claim = b.overdue > 0 ? `${b.yours} waiting on your move` : b.yours > 0 ? (held ? "Everything you took on, soonest deadline first." : "Everything you posted, soonest deadline first.") : "Nothing waits on you right now.";
  const due = new Map<string, number>(b.all.flatMap((r) => r.deadline ? [[r.code, new Date(r.deadline).getTime()] as const] : []));
  if (n?.deadline) due.set(n.code, new Date(n.deadline).getTime());
  return (
    <PRoom tone="soft" className="grid gap-7">
      <div className="grid gap-5">
        <div className="flex items-center gap-2.5">
          <span aria-hidden className="w-7 h-7 rounded-[8px] bg-brand grid place-items-center"><span className="w-3 h-3 rounded-[3px] border-2 border-ink" /></span>
          <Label tone="var(--color-brand-ink)" className="tracking-[0.18em]">My Work · {held ? "you are doing" : "you are waiting on"}</Label>
        </div>
        <h1 className="font-display font-[800] text-[26px] md:text-[30px] tracking-[-0.03em] leading-none" style={{ color: "var(--color-brand-ink)" }}>Which one bites first</h1>
        <div className="wk-console grid gap-6 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] md:gap-8">
          <span aria-hidden className="wk-wipe" />
          <div className="grid gap-5 content-start min-w-0">
            <div className="grid gap-1">
              <div className="flex items-end gap-3 flex-wrap">
                <span className="wk-digits"><Tiles n={lead.n} /></span>
                <span className="text-[20px] font-semibold pb-2 text-[#f4ece6]">{lead.word}</span>
              </div>
              <p className="text-[15px] text-[#c3cbd3]">{claim}</p>
            </div>
            {/* the two money figures sit under the count they explain, as in the prototype's door */}
            <div className="flex gap-6 md:gap-8 flex-wrap">
              <MoneyFig m={b.owed} label={held ? "delivered, not yet paid" : "delivered to you, not yet paid"} />
              <span aria-hidden className="w-px self-stretch bg-[rgba(255,255,255,.12)]" />
              <MoneyFig m={b.atRisk} label="at risk if you do nothing" />
            </div>
            <div className="flex gap-3 flex-wrap items-center"><ButtonLink href={act.href} tone="brand" size="lg" className="wk-key">{act.label}</ButtonLink><ButtonLink href={held ? "/work?side=issued" : "/work?side=held"} tone="quiet" scroll={false}>{held ? "What you are waiting on" : "What you are doing"}</ButtonLink></div>
          </div>

          <div className="wk-next grid gap-3 content-start min-w-0">
            {n ? (
              <>
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div className="flex items-start gap-3 min-w-0">
                    <FieldMark id={n.field_id} hue={{ solid: n.hue_solid, room: n.hue_room, deep: n.hue_deep }} size={30} />
                    <div className="grid gap-0.5 min-w-0">
                      <Label tone="#c3cbd3">Next up · <span className="font-mono normal-case tracking-normal whitespace-nowrap">{n.code}</span></Label>
                      <Link href={`/jobs/${n.code}`} className="font-display font-[800] text-[19px] md:text-[21px] tracking-[-0.03em] leading-tight hover:underline [overflow-wrap:anywhere] text-[#ffb4a2]">{n.title}</Link>
                    </div>
                  </div>
                  <StateMark state={n.state} showMeaning />
                </div>
                {days === null ? <span className="text-[13px] text-[#c3cbd3]">No deadline</span> : (
                  <span className="flex items-end gap-2.5 flex-wrap" data-over={days < 0 || undefined}>
                    <span className="wk-digits wk-digits-sm"><Tiles n={Math.abs(days)} delay={8} /></span>
                    <span className="text-[13px] text-[#c3cbd3] pb-1">{days >= 0 ? `day${Math.abs(days) === 1 ? "" : "s"} left` : `day${Math.abs(days) === 1 ? "" : "s"} over`}</span>
                  </span>
                )}
                {n.deadline && <div className="wk-bar"><Deplete from={n.accepted_at ?? n.posted_at} to={n.deadline} height={8} hue={WARM} /></div>}
                <div className="flex items-end justify-between gap-3 flex-wrap">
                  <span className="text-[13px] text-[#c3cbd3] grid gap-0.5 min-w-0">
                    {n.fundWait ? <span>Waiting for {n.fundWait}</span> : !n.move && n.waitsOn && <span>Waiting on {n.waitsOn}</span>}
                    {n.deadline && <span className="text-[#9aa4ae]">due {fmtDate(n.deadline, actor.settings)}</span>}
                  </span>
                  <Money minor={n.price} currency={n.currency} size={20} tone="#f4ece6" />
                </div>
              </>
            ) : (
              <p className="text-[13px] text-[#c3cbd3]">Nothing on this side is still running.</p>
            )}
          </div>
        </div>
      </div>

      {b.timeline && (
        <Tilt max={5} className="rounded-[20px]">
          <div className="relative rounded-[20px] bg-surface p-4 md:p-6 text-ink">
            <span aria-hidden className="absolute inset-0 rounded-[inherit] fx-sheen" />
            <Timeline t={b.timeline} due={due} now={b.now} />
          </div>
        </Tilt>
      )}
    </PRoom>
  );
}
