// One job on My Work: the field's tint from the card's corner (.hue-card, as a company card wears it), code and state, the title, the price
// large, the countdown, the project it sits in, whose move it is in one line, and the moves at the foot with the one that is yours in
// persimmon (2026-11-23: the bent left rule, the pastel state pill and the boxed "Next hand" read as the old house).
import Link from "next/link";
import type { Actor } from "@/core/session";
import { allowed } from "@/core/authz";
import { fmtDate } from "@/core/when";
import { FieldMark, StateMark, Money, Deplete, cx } from "@/ui/proto";
import type { WorkRow } from "../../queries";
import type { ProjectTag, CardMove } from "../../work-queries";
import { Moves } from "./Moves";
import { Counterparty } from "./Counterparty";
import { IfNothing } from "./IfNothing";
import { IdentitySquare } from "@/ui/IdentitySquare";
import { consequence } from "../../work-consequence";

const RUNNING = new Set(["open", "accepted", "delivered"]);
const DAY = 86400_000;

/** Whose move it is, in the work list's own words: yours (or your company's, for a viewer who reads but does not act), or whom it waits on. */
export function whoseMove(r: WorkRow, actor: Actor): string | null {
  if (r.fundWait) return `Waiting for ${r.fundWait}`;
  if (r.move) return `${allowed(actor, "company.act", null).ok ? "Your move" : "Your company's move"}: ${r.move}`;
  if (r.waitsOn) return `Waits on ${r.waitsOn}`;
  return null;
}

/** The countdown in days, the way a person says it: 3 days left, 1 day over, due today. */
function countdown(deadline: Date | string, now: number): { n: number; unit: string; over: boolean } {
  const ms = new Date(deadline).getTime() - now; const d = ms >= 0 ? Math.floor(ms / DAY) : -Math.floor(-ms / DAY); // full days, as every card counts
  if (d === 0) return { n: 0, unit: "due today", over: false };
  return { n: Math.abs(d), unit: `${Math.abs(d) === 1 ? "day" : "days"} ${d > 0 ? "left" : "over"}`, over: d < 0 };
}

export function WorkCard({ r, actor, project, now, x }: { r: WorkRow; actor: Actor; project?: ProjectTag; now: number; x?: CardMove }) {
  const tz = actor.settings;
  const counts = [r.offers > 0 && `${r.offers} offer${r.offers === 1 ? "" : "s"}`, r.questions > 0 && `${r.questions} question${r.questions === 1 ? "" : "s"}`, r.handOns > 0 && "a hand-on"].filter(Boolean);
  const move = whoseMove(r, actor);
  const mineNow = !!r.move && !r.fundWait;
  const running = RUNNING.has(r.state) && !!r.deadline;
  const c = running ? countdown(r.deadline!, now) : null;
  const other = r.mine ? { label: "for", name: r.poster_name, handle: r.poster_handle, face: r.poster_face } : r.holder_name ? { label: "taken by", name: r.holder_name, handle: r.holder_handle, face: r.holder_face } : null;
  const hue = { solid: r.hue_solid, room: r.hue_room, deep: r.hue_deep };
  const ifNothing = consequence(r, now);
  return (
    // data-job / data-href: the keys (j/k, o) walk the cards in the order drawn
    // mk-card: the house hover (lift and a ring in the hue); hue-card: the tinted panel; a settled job sits on the sunk ground instead
    <article data-job={r.code} data-href={`/jobs/${r.code}`} className={cx("mk-card relative rounded-[22px] p-5 flex flex-col gap-3.5 min-w-0 h-full", r.state === "paid" ? "bg-sunk" : "hue-card")} style={{ "--row-hue": r.hue_solid } as React.CSSProperties}>
      <div className="flex items-center justify-between gap-2 min-w-0">
        <span className="flex items-center gap-2 min-w-0">
          <FieldMark id={r.field_id} name={r.field_name} hue={hue} size={22} />
          <span className="font-mono text-[11.5px] text-ink-3 whitespace-nowrap">{r.code}</span>
        </span>
        <StateMark state={r.state} size="sm" />
      </div>
      <Link href={`/jobs/${r.code}`} className="font-display font-[800] tracking-[-0.03em] leading-[1.08] text-[18px] hover:underline [overflow-wrap:anywhere]">{r.title}</Link>
      <div className="flex items-end justify-between gap-3 flex-wrap">
        <Money minor={r.price} currency={r.currency} size={20} />
        {c ? (
          <span className="flex items-baseline gap-1.5" style={{ color: c.over ? "var(--color-disputed-deep)" : "var(--color-ink)" }}>
            {c.n > 0 && <span className="font-display font-[800] text-[22px] leading-none tracking-[-0.03em]">{c.n}</span>}
            <span className="text-[12.5px] font-semibold">{c.unit}</span>
          </span>
        ) : r.deadline ? <span className="text-[12px] text-ink-3">due {fmtDate(r.deadline, tz)}</span> : null}
      </div>
      {running && <Deplete from={r.accepted_at ?? r.posted_at} to={r.deadline} hue={c?.over ? undefined : r.hue_solid} />}
      {project && (
        <Link href={`/projects/${project.code}`} className="flex items-center justify-between gap-2 rounded-full bg-sunk px-3 h-8 text-[12px] hover:bg-line min-w-0">
          <span className="flex items-center gap-2 min-w-0"><span className="font-semibold tracking-[0.08em] text-[10.5px] text-ink-3">PROJECT</span><span className="font-semibold truncate">{project.title}</span></span>
          <span className="text-[11px] text-ink-3 shrink-0 tabular-nums">{project.done} of {project.total} done →</span>
        </Link>
      )}
      {project && project.frees > 0 && <span className="text-[12px] font-semibold text-ink-2">Frees {project.frees} {project.frees === 1 ? "job" : "jobs"} for other people when it closes</span>}
      {ifNothing && <IfNothing c={ifNothing} actor={actor} />}
      {(move || r.fundingNote || counts.length > 0 || other) && (
        // whose move it is, in one line with a dot (filled persimmon when it is yours), and under it who it is with and anything to read
        <div className="grid gap-1.5 text-[13px] min-w-0">
          {move && <span className="flex items-center gap-2 min-w-0 font-semibold" data-move={mineNow ? "mine" : "theirs"} style={mineNow ? { color: "var(--color-brand-ink)" } : undefined}>
            <span aria-hidden className={cx("inline-block w-[3px] h-[11px] rounded-[2px] shrink-0", mineNow ? "bg-brand" : "border border-ink-3")} /><span className="min-w-0">{move}</span>
          </span>}
          <div className="grid gap-1 pl-4 min-w-0">
            {other && <span className="flex items-center gap-2 min-w-0 text-ink-2">{other.handle && <IdentitySquare handle={other.handle} size={16} />}<Counterparty {...other} /></span>}
            {r.fundingNote && !r.fundWait && <span className="text-[12px] text-ink-2">{r.fundingNote}</span>}
            {counts.length > 0 && <Link className="text-[12px] underline text-ink-2 w-fit" href={`/jobs/${r.code}#threads`}>{counts.join(", ")}</Link>}
          </div>
        </div>
      )}
      <Moves r={r} actor={actor} x={x} />
    </article>
  );
}
