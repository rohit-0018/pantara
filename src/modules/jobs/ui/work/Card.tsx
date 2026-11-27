// One job on My Work, drawn as the Market draws it (2026-11-25: "use the normal market cards", so a job reads as the same card in both
// places): who it is with at the head, as a Market post names who posted it; then the job's picture face (its chosen picture, or its
// field's colours) with the field and its shape, the clock and its bar, the title and the price; then what My Work adds under it: the
// project it sits in, what happens if nobody acts, whose move it is, anything to read, and the moves with the one that is yours in
// persimmon. Under the face (user 2026-11-25: "more professional"): whose move it is as a status, eyebrow over the move, with what to
// read under it; then the project and the fold; then a foot behind a hairline at the bottom of every card, the moves at its end.
import Link from "next/link";
import type { Actor } from "@/core/session";
import { allowed } from "@/core/authz";
import { fmtDate } from "@/core/when";
import { FieldMark, StateMark, Money, Deplete } from "@/ui/proto";
import type { WorkRow } from "../../queries";
import type { ProjectTag, CardMove } from "../../work-queries";
import { PostFace } from "../market/PostFace";
import { Moves } from "./Moves";
import { IfNothing } from "./IfNothing";
import { WithWhom } from "./Counterparty";
import { consequence } from "../../work-consequence";
import { DoneTick } from "./DoneTick";

const RUNNING = new Set(["open", "accepted", "delivered"]);
const DAY = 86400_000;

/** Whose move it is, as the card's status: an eyebrow (yours, your company's for a viewer who reads but does not act, or whom it waits
 *  on) over the move itself, said with a capital. */
function status(r: WorkRow, actor: Actor): { eyebrow: string; what: string; mine: boolean } | null {
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  if (r.fundWait) return { eyebrow: "Not funded yet", what: `Waiting for ${r.fundWait}`, mine: false }; // the sentence whole: who funds, and how much
  if (r.move) return { eyebrow: allowed(actor, "company.act", null).ok ? "Your move" : "Your company's move", what: cap(r.move), mine: true };
  if (r.waitsOn) return { eyebrow: "Waiting on", what: r.waitsOn, mine: false };
  return null;
}

/** The countdown in days, the way a person says it: 3 days left, 1 day over, due today. */
function countdown(deadline: Date | string, now: number): { n: number; unit: string; over: boolean } {
  const ms = new Date(deadline).getTime() - now; const d = ms >= 0 ? Math.floor(ms / DAY) : -Math.floor(-ms / DAY); // full days, as every card counts
  if (d === 0) return { n: 0, unit: "due today", over: false };
  return { n: Math.abs(d), unit: `${Math.abs(d) === 1 ? "day" : "days"} ${d > 0 ? "left" : "over"}`, over: d < 0 };
}

/** The chips on the face share the Market's frosted look (PostFace). */
const FACE_CHIP = "rounded-full px-3 py-1 text-[12px] font-semibold text-white backdrop-blur-md whitespace-nowrap";

export function WorkCard({ r, actor, project, now, x }: { r: WorkRow; actor: Actor; project?: ProjectTag; now: number; x?: CardMove }) {
  const tz = actor.settings;
  const counts = [r.offers > 0 && `${r.offers} offer${r.offers === 1 ? "" : "s"}`, r.questions > 0 && `${r.questions} question${r.questions === 1 ? "" : "s"}`, r.handOns > 0 && "a hand-on"].filter(Boolean);
  const st = status(r, actor);
  // what to read under the status: your tick, if it is in; how the money stands; offers and questions waiting
  const ticked = r.state === "delivered" && r.iConfirmed ? `Your tick is in${r.my_confirmed_at ? ` since ${fmtDate(r.my_confirmed_at, tz)}` : ""}` : null;
  const funding = r.fundingNote && !r.fundWait ? r.fundingNote : null;
  const running = RUNNING.has(r.state) && !!r.deadline;
  const c = running ? countdown(r.deadline!, now) : null;
  // the other side: whom this company does it for, or who took the job it posted; a job nobody has taken yet is this company's own post
  const other = r.mine ? { name: r.poster_name, handle: r.poster_handle, face: r.poster_face, logo: r.poster_logo }
    : r.holder_name ? { name: r.holder_name, handle: r.holder_handle, face: r.holder_face, logo: r.holder_logo } : null;
  const hue = { solid: r.hue_solid, room: r.hue_room, deep: r.hue_deep };
  const ifNothing = consequence(r, now);
  // a job both sides ticked wears the done mark in the face's corner, where a running job's clock sits: beside the content, never a row of
  // its own (client call 2026-11-26, 31:40 and 32:18); its old "due" date said nothing once the work was done
  const done = r.state === "confirmed" || r.state === "paid";
  return (
    // data-job / data-href: the keys (j/k, o) walk the cards in the order drawn; mk-lift: the Market card's hover
    <article data-job={r.code} data-href={`/jobs/${r.code}`} aria-label={r.title} className="mk-lift relative rounded-[24px] bg-surface overflow-hidden min-w-0 h-full flex flex-col"
      style={{ boxShadow: "0 0 0 1px var(--color-line)" }}>
      <header className="flex items-center gap-3 px-3.5 py-3">
        <WithWhom name={other ? other.name : "Posted by you"} handle={other?.handle ?? null} face={other?.face} logo={other?.logo}
          mark={<FieldMark id={r.field_id} name={r.field_name} hue={hue} size={34} />} />
        <StateMark state={r.state} size="sm" className="shrink-0" />
      </header>

      {/* the picture is the door to the job, as on the Market */}
      <Link href={`/jobs/${r.code}`} className="block mx-2.5 rounded-[20px] overflow-hidden">
        <PostFace cardBg={r.card_bg} code={r.code} hue={hue} fieldId={r.field_id} fieldName={r.field_name} title={r.title} compact wide
          tag={<span title={project ? `Part of project ${project.code}` : "Not part of a project"}>{project ? "Project job" : "Solo job"}</span>}
          corner={c ? (
            <span className="grid gap-1.5 justify-items-end shrink-0">
              <span className={FACE_CHIP} style={{ background: c.over ? "color-mix(in srgb, var(--color-disputed) 78%, #0a0614)" : "rgba(10,6,20,.42)" }}>{c.n > 0 ? `${c.n} ${c.unit}` : c.unit}</span>
              <span className="block w-[112px]"><Deplete from={r.accepted_at ?? r.posted_at} to={r.deadline} height={4} hue={c.over ? undefined : hue.solid} /></span>
            </span>
          ) : done ? <span data-done-chip className="inline-flex items-center gap-1.5 rounded-full pl-1.5 pr-3 py-1 text-[12px] font-semibold text-white backdrop-blur-md whitespace-nowrap" style={{ background: "rgba(10,6,20,.42)" }}><DoneTick size={16} delay={260} />Done</span>
            : r.deadline ? <span className={FACE_CHIP} style={{ background: "rgba(10,6,20,.42)" }}>due {fmtDate(r.deadline, tz)}</span> : undefined}
          money={<Money minor={r.price} currency={r.currency} size={22} weight={800} tone="var(--face-ink)" className="font-display leading-none" />} />
      </Link>

      {/* what My Work adds under the face */}
      <div className="grid content-start gap-3 px-4 pt-3.5 pb-4">
        {st && (
          // whose move it is: persimmon when it is yours, quiet when it waits on the other side; what to read sits under it
          <div className="grid gap-1 rounded-[14px] px-3.5 py-3 min-w-0" data-move={st.mine ? "mine" : "theirs"}
            style={{ background: st.mine ? "var(--tint-brand)" : "var(--color-sunk)" }}>
            <span className="text-[12.5px] font-semibold" style={{ color: st.mine ? "var(--color-brand-ink)" : "var(--color-ink-3)" }}>{st.eyebrow}</span>
            <span className="text-[14px] font-semibold leading-snug text-ink">{st.what}</span>
            {(ticked || funding || counts.length > 0) && (
              <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12.5px] text-ink-2 pt-0.5">
                {ticked && <span>{ticked}</span>}
                {funding && <span>{funding}</span>}
                {counts.length > 0 && <Link className="underline underline-offset-2 hover:text-ink" href={`/jobs/${r.code}#threads`}>{counts.join(", ")}</Link>}
              </span>
            )}
          </div>
        )}
        {project && (
          <Link href={`/projects/${project.code}`} className="flex items-center justify-between gap-2 rounded-full bg-sunk px-3 h-8 text-[12px] hover:bg-line min-w-0">
            <span className="flex items-center gap-2 min-w-0"><span className="text-[12.5px] text-ink-3">Project</span><span className="font-semibold truncate">{project.title}</span></span>
            <span className="text-[11px] text-ink-3 shrink-0 tabular-nums">{project.done} of {project.total} done →</span>
          </Link>
        )}
        {project && project.frees > 0 && <span className="text-[12px] font-semibold text-ink-2">Frees {project.frees} {project.frees === 1 ? "job" : "jobs"} for other people when it closes</span>}
        {ifNothing && <IfNothing c={ifNothing} actor={actor} />}
      </div>
      {/* the foot: a hairline at the bottom of every card, so a row of cards lines its moves up; none when there is nothing to do */}
      <div className="mt-auto border-t border-line px-4 py-3 empty:hidden"><Moves r={r} actor={actor} x={x} /></div>
    </article>
  );
}
