// A job on the Market feed, read like a post (hamilton/uiexperiment): who posted it, when, and its brief on one line that opens in place;
// then its picture face (the picture the poster chose, or the field's colours) carrying the field and its shape (solo or a project's), the
// clock and its bar, the title, the money and how it pays; a job nobody can take any more is locked across the face. Under it, View KPIs
// opens the job's checks inside the card, and Ask, Share and Save sit as icons. One shape for every job, standalone or a project's step:
// the feed shows jobs, not projects. Taking is still decided on the job's own page, with its criteria in front of you.
import Link from "next/link";
import { fmtDate } from "@/core/when";
import { fmt } from "@/core/money";
import { StateMark, Money, Deplete, Clock } from "@/ui/proto";
import { CompanyMark } from "@/ui/CompanyMark";
import { Faced } from "@/ui/FaceName";
import { ActForm } from "@/ui/ActForm";
import * as A from "@/app/_actions/jobs";
import { Demo, JobMarks, hueOf, type CardRow, type Facts } from "./MarketCard";
import { briefOf, paysWords, vsTypical, LOCKED } from "./words";
import { PostBrief } from "./PostBrief";
import { PostKpis } from "./PostKpis";
import { PostFace } from "./PostFace";
import { cardAccent, cardTint } from "../card-bg";
import { TiltCard } from "./TiltCard";
import { ShareJob } from "./ShareJob";
import type { Typical } from "@/modules/prices/queries";

type Tz = Parameters<typeof fmtDate>[1];
export type PostRow = CardRow & { card_bg: number | null; description: string | null; payment_terms?: unknown; criteria?: unknown; requires_licence_kind?: string | null };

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
export const Bookmark = ({ on }: { on: boolean }) => <svg {...icon} fill={on ? "currentColor" : "none"}><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4.5L5 21V4a1 1 0 0 1 1-1z" /></svg>;
const Ask = () => <svg {...icon}><path d="M4 5h16v11H9l-5 4z" /><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5" /><path d="M12 15.5v.01" /></svg>;

/** The job's checks, as text: the criteria column holds [{ text }]. */
const criteriaOf = (c: unknown) => (Array.isArray(c) ? c : []).map((x) => (typeof x === "string" ? x : (x as { text?: unknown })?.text)).filter((t): t is string => typeof t === "string" && t.trim().length > 0);

export const ACT = "grid place-items-center w-10 h-10 rounded-full text-ink-2 hover:text-ink hover:bg-[color:var(--tint-brand)] transition-colors";
export const SAVE = "[&>div]:mt-0 [&>div]:flex-nowrap [&_button]:!bg-transparent [&_button]:!w-10 [&_button]:!h-10 [&_button]:!p-0 [&_button]:!justify-center [&_button]:!text-ink-2 hover:[&_button]:!text-ink hover:[&_button]:!bg-[color:var(--tint-brand)]";

export function JobPost({ j, solids, typical, facts, tz, canSave, now, lock, compact = false }: {
  /** this job asks more of the viewer than they have (core/authz jobNeeds): its face is locked with the need */ lock?: { label: string; why: string };
  /** the grid's size: three to a row */ compact?: boolean;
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
  const vs = vsTypical(j.price, j.currency, typical);
  return (
    <TiltCard>
      <article className={`mk-lift ${compact ? "rounded-[24px] h-full flex flex-col" : "rounded-[28px]"} overflow-hidden min-w-0`} aria-label={j.title}
        // its own transition name, so Feed | Grid carries this card from one layout to the other (ViewTabs); its plain parts on a breath of its
        // picture's own colour, else its field's, as Post a job's preview draws it (client 2026-12-01: "the same colour on the Market")
        style={{ background: cardTint(cardAccent(j.card_bg, hue)), boxShadow: `0 0 0 1px color-mix(in srgb, ${cardAccent(j.card_bg, hue)} 22%, var(--color-line))`, viewTransitionName: `post-${j.id}`, viewTransitionClass: "post" } as React.CSSProperties}>
        <header className={`flex items-start gap-3 ${compact ? "px-3.5 py-3" : "px-4 py-3.5"}`}>
          <Link href={`/record/${j.poster_handle}`} className="shrink-0" aria-label={`${j.poster_name}, their record`}><CompanyMark handle={j.poster_handle} logo={j.poster_logo} size={compact ? 34 : 40} /></Link>
          <div className="grid min-w-0 flex-1 gap-0.5">
            <span className="flex items-center gap-2 min-w-0 text-[14.5px] font-semibold">
              <Link href={`/record/${j.poster_handle}`} className="truncate hover:underline"><Faced face={j.poster_face}>{j.poster_name}</Faced></Link>
              {j.poster_score !== null && <span className="shrink-0 rounded-[6px] px-1.5 py-[1px] text-[10.5px] font-bold font-mono" style={{ background: "var(--color-gold-lit)", color: "var(--color-gold-deep)" }} title="Their Trust Score">{j.poster_score}</span>}
              {j.demo && <Demo />}
            </span>
            <span className="flex items-center gap-1.5 text-[12.5px] text-ink-2 min-w-0">
              <span>{agoWords(j.posted_at, now, tz)}</span>
              {j.visibility === "society" && <><span aria-hidden>·</span><span title="Posted to a room: only its members see it">room members only</span></>}
              {/* a step says which project it belongs to, and opens it, as the project card's "See the whole project" did (review of #36) */}
              {step && <><span aria-hidden>·</span>{step.opens ? <Link href={`/projects/${step.code}`} className="truncate hover:underline font-medium">step {step.step} of {step.of}, project {step.code}</Link> : <span className="truncate">step {step.step} of {step.of} of a project</span>}</>}
            </span>
            {brief && <PostBrief text={brief} />}
          </div>
          <StateMark state={j.state} size="sm" className="shrink-0" />
          <JobMarks funded={!!facts.funded?.has(j.id) && open} kind={(j as { kind?: string }).kind} raise={j.field_id === "CP"} />{j.field_id === "CP" && <span className="text-[11.5px] font-semibold text-ink-2 tabular-nums" title="Pitch deck, financials and cap table">Documents {facts.docs?.get(j.id) ?? 0} of 3</span>}{/* Funded and Competition (Rohit, merged 2026-11-23) */}
        </header>

        {/* the picture is the door to the job; its name is the title, the money and the clock as the face shows them */}
        <Link href={`/jobs/${j.code}`} className="block mx-2.5 rounded-[22px] overflow-hidden">
          <PostFace cardBg={j.card_bg} code={j.code} hue={hue} fieldId={j.field_id} fieldName={j.field_name} title={j.title}
            tag={<span title={step ? `Part of project ${step.code}` : "Not part of a project"}>{step ? "Project job" : "Solo job"}</span>}
            locked={open ? (lock ? "Locked for you" : null) : LOCKED[j.state] ?? j.state} lockedWhy={open ? lock?.label : undefined} compact={compact}
            corner={open && j.deadline ? (
              <span className="grid gap-1.5 justify-items-end shrink-0">
                <span className="rounded-full px-3 py-1 text-[12px] font-semibold text-white backdrop-blur-md" style={{ background: "rgba(10,6,20,.42)" }}><Clock to={j.deadline} fallback={`due ${fmtDate(j.deadline, tz)}`} /></span>
                <span className="block w-[112px]"><Deplete from={j.posted_at} to={j.deadline} height={4} hue={hue.solid} /></span>
              </span>
            ) : undefined}
            money={<span className="flex items-center justify-between gap-x-3 gap-y-1.5 flex-wrap">
              {/* the price and how it sits against what this field settles at (nothing when there is no typical price yet) */}
              <span className="flex items-baseline gap-2.5 min-w-0">
                <Money minor={j.price} currency={j.currency} size={compact ? 22 : 26} weight={800} tone="var(--face-ink)" className="font-display leading-none" />
                {open && vs && <span className="text-[12.5px] font-semibold whitespace-nowrap" style={{ color: "color-mix(in srgb, var(--face-ink) 82%, transparent)" }} title={vs.title}>{vs.text}</span>}
              </span>
              {/* how it pays, on the right */}
              <span className="rounded-full px-2.5 py-[3px] text-[12px] font-semibold backdrop-blur-md whitespace-nowrap" style={{ background: "rgb(var(--face-fade) / .55)", color: "var(--face-ink)", boxShadow: "inset 0 0 0 1px color-mix(in srgb, var(--face-ink) 24%, transparent)" }}>{paysWords(j.payment_terms, !!step, open && facts.funded ? facts.funded.has(j.id) : undefined)}</span>
            </span>} />
        </Link>

        <PostKpis items={criteriaOf(j.criteria)} hue={hue.solid}>
          {/* on a phone, and in the grid's narrow card, the re-cut note has the line under the buttons to itself, whole */}
          {cut && <span className={`text-[12px] font-semibold max-sm:order-last max-sm:basis-full ${compact ? "order-last basis-full" : ""}`} style={{ color: "var(--color-disputed)" }} title="Posted again after nobody took it">re-cut {fmtDate(cut.at, tz)}{off !== null && <> · was <s>{fmt(cut.from, cut.currency)}</s></>}</span>}
          <span className="ml-auto flex items-center gap-1 shrink-0">
            {looks > 0 && <span className="pr-1.5 text-[12px] text-ink-3">{looks} {looks === 1 ? "look" : "looks"}</span>}
            {open && <Link href={`/jobs/${j.code}#threads`} className={ACT} aria-label="Ask the poster a question" title="Ask"><Ask /></Link>}
            <ShareJob code={j.code} className={ACT} />
            {open && canSave && (saved
              ? <ActForm action={A.unsaveJobAction} submit="Remove it from your saved jobs" label={<Bookmark on />} tone="quiet" follow={false} silent className={SAVE}><input type="hidden" name="jobId" value={j.id} /></ActForm>
              : <ActForm action={A.saveJobAction} submit="Save it for later" label={<Bookmark on={false} />} tone="quiet" follow={false} silent className={SAVE}><input type="hidden" name="jobId" value={j.id} /></ActForm>)}
          </span>
        </PostKpis>
      </article>
    </TiltCard>
  );
}
