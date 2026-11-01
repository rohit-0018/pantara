// A job on the Market feed, read like a post (hamilton/uiexperiment): who posted it and when, then its picture face (the card picture
// the poster chose, or the field's colours) carrying the title, the money and the clock — the face is the door to the job —
// then its shape (on its own, or a project's step), Ask, Share and Save as icons, and the brief as a caption. One shape for every job, standalone or a project's step:
// the feed shows jobs, not projects. Taking is still decided on the job's own page, with its criteria in front of you.
import Link from "next/link";
import { fmtDate } from "@/core/when";
import { fmt } from "@/core/money";
import { StateMark, Money, Deplete, Clock } from "@/ui/proto";
import { CompanyMark } from "@/ui/CompanyMark";
import { Faced } from "@/ui/FaceName";
import { ActForm } from "@/ui/ActForm";
import * as A from "@/app/_actions/jobs";
import { Demo, hueOf, typicalLine, type CardRow, type Facts } from "./MarketCard";
import { briefOf, wordsUpTo } from "./words";
import { PostFace } from "./PostFace";
import { TiltCard } from "./TiltCard";
import { ShareJob } from "./ShareJob";
import type { Typical } from "@/modules/prices/queries";

type Tz = Parameters<typeof fmtDate>[1];
export type PostRow = CardRow & { card_bg: number | null; description: string | null };

const MIN = 60_000, HOUR = 60 * MIN, DAY = 24 * HOUR;
/** How long ago it went up, said the way a feed says it: 4m, 3h, 2d, then the date. */
export function agoWords(at: Date | string | null, now: number, tz: Tz): string {
  if (!at) return "";
  const ms = now - new Date(at).getTime();
  if (ms < HOUR) return `${Math.max(1, Math.floor(ms / MIN))}m`;
  if (ms < DAY) return `${Math.floor(ms / HOUR)}h`;
  if (ms < 7 * DAY) return `${Math.floor(ms / DAY)}d`;
  return fmtDate(at, tz);
}

const icon = { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.9, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
const Bookmark = ({ on }: { on: boolean }) => <svg {...icon} fill={on ? "currentColor" : "none"}><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4.5L5 21V4a1 1 0 0 1 1-1z" /></svg>;
const Ask = () => <svg {...icon}><path d="M4 5h16v11H9l-5 4z" /><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5" /><path d="M12 15.5v.01" /></svg>;

const ACT = "grid place-items-center w-10 h-10 rounded-full text-ink-2 hover:text-ink hover:bg-[color-mix(in_srgb,var(--color-brand)_16%,transparent)] transition-colors";
const SAVE = "[&>div]:mt-0 [&>div]:flex-nowrap [&_button]:!bg-transparent [&_button]:!w-10 [&_button]:!h-10 [&_button]:!p-0 [&_button]:!justify-center [&_button]:!text-ink-2 hover:[&_button]:!text-ink hover:[&_button]:!bg-[color-mix(in_srgb,var(--color-brand)_16%,transparent)]";

export function JobPost({ j, solids, typical, facts, tz, canSave, now }: {
  j: PostRow; solids: Map<string, string>; typical?: Typical; facts: Facts; tz: Tz; /** a member who may act and did not post it */ canSave: boolean; now: number;
}) {
  const hue = hueOf(j, solids);
  const open = j.state === "open";
  const saved = facts.saved.has(j.id);
  const looks = facts.looks.get(j.id) ?? 0;
  const cut = facts.recut.get(j.id);
  const step = facts.steps.get(j.id);
  const off = cut && cut.currency === j.currency && cut.from > j.price ? cut.from - j.price : null;
  const brief = briefOf(j.title, j.description, j.demo);
  return (
    <TiltCard>
      <article className="rounded-[28px] bg-surface overflow-hidden min-w-0" style={{ boxShadow: "0 0 0 1px var(--color-line)" }} aria-label={j.title}>
        <header className="flex items-center gap-3 px-4 py-3.5">
          <Link href={`/record/${j.poster_handle}`} className="shrink-0" aria-label={`${j.poster_name}, their record`}><CompanyMark handle={j.poster_handle} logo={j.poster_logo} size={40} /></Link>
          <div className="grid min-w-0 flex-1 gap-0.5">
            <span className="flex items-center gap-2 min-w-0 text-[14.5px] font-semibold">
              <Link href={`/record/${j.poster_handle}`} className="truncate hover:underline"><Faced face={j.poster_face}>{j.poster_name}</Faced></Link>
              {j.poster_score !== null && <span className="shrink-0 rounded-[6px] px-1.5 py-[1px] text-[10.5px] font-bold font-mono" style={{ background: "var(--color-gold-lit)", color: "var(--color-gold-deep)" }} title="Their Trust Score">{j.poster_score}</span>}
              {j.demo && <Demo />}
            </span>
            <span className="flex items-center gap-1.5 text-[12px] text-ink-3 min-w-0">
              <span>{agoWords(j.posted_at, now, tz)}</span>
              {j.visibility === "society" && <><span aria-hidden>·</span><span title="Posted to a room: only its members see it">room members only</span></>}
            </span>
          </div>
          <StateMark state={j.state} size="sm" className="shrink-0" />
        </header>

        {/* the picture is the door to the job; its name is the title, the money and the clock as the face shows them */}
        <Link href={`/jobs/${j.code}`} className="block mx-2.5 rounded-[22px] overflow-hidden">
          <PostFace cardBg={j.card_bg} hue={hue} fieldId={j.field_id} fieldName={j.field_name} title={j.title}
            corner={open && j.deadline ? <span className="rounded-full px-3 py-1 text-[12px] font-semibold text-white backdrop-blur-md" style={{ background: "rgba(10,6,20,.42)" }}><Clock to={j.deadline} fallback={`due ${fmtDate(j.deadline, tz)}`} /></span> : undefined}
            money={<span className="flex items-baseline gap-2.5 flex-wrap"><Money minor={j.price} currency={j.currency} size={26} weight={800} tone="#fff" className="font-display leading-none" />{open && <span className="text-[12px] text-white/75">{typicalLine(typical)}</span>}</span>}
            foot={open && j.deadline ? <div className="max-w-[220px]"><Deplete from={j.posted_at} to={j.deadline} height={4} hue={hue.solid} /></div> : undefined} />
        </Link>

        <div className="flex items-center gap-2 pl-5 pr-2.5 pt-2 pb-2 min-w-0">
          {/* its shape: a job on its own, or which step of which project. Plain: a hue means a field, and the field wears it on the face */}
          <span className="inline-flex items-center min-w-0 rounded-full px-3 h-8 text-[12.5px] font-semibold text-ink-2 bg-sunk"
            title={step ? `Part of project ${step.code}` : "Not part of a project"}>
            <span className="truncate">{step ? "Project job" : "Solo job"}</span>
          </span>
          {cut && <span className="text-[12px] font-semibold truncate" style={{ color: "var(--color-disputed)" }} title="Posted again after nobody took it">re-cut {fmtDate(cut.at, tz)}{off !== null && <> · was <s>{fmt(cut.from, cut.currency)}</s></>}</span>}
          <span className="ml-auto flex items-center gap-1 shrink-0">
            {looks > 0 && <span className="pr-1.5 text-[12px] text-ink-3">{looks} {looks === 1 ? "look" : "looks"}</span>}
            {open && <Link href={`/jobs/${j.code}#threads`} className={ACT} aria-label="Ask the poster a question" title="Ask"><Ask /></Link>}
            <ShareJob code={j.code} className={ACT} />
            {open && canSave && (saved
              ? <ActForm action={A.unsaveJobAction} submit="Remove it from your saved jobs" label={<Bookmark on />} tone="quiet" follow={false} silent className={SAVE}><input type="hidden" name="jobId" value={j.id} /></ActForm>
              : <ActForm action={A.saveJobAction} submit="Save it for later" label={<Bookmark on={false} />} tone="quiet" follow={false} silent className={SAVE}><input type="hidden" name="jobId" value={j.id} /></ActForm>)}
          </span>
        </div>
        {/* the brief in full up to 35 words, then cut with an ellipsis; the whole of it is on the job page */}
        {brief && <p className="px-5 pb-5 text-[14px] leading-[1.5] text-ink-2 [overflow-wrap:anywhere]">{wordsUpTo(brief, 35)}</p>}
      </article>
    </TiltCard>
  );
}
