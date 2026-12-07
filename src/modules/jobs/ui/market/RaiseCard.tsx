// A raise on the Capital tab (Pantara-Capital-Tab.pdf "Viewing a raise": the card says the company, the amount sought, what the money is
// for, the raiser's badges and Trust Score, how complete the documents are and its ratings; Kirill 2026-12-06: "capital tab ... need to
// work on them"). Its own card, not the Market's post: a raise is compared with other raises, so every card carries the same rows in the
// same place. The raiser at its head with their score, the job's picture face with the amount sought and the clock, the pitch in brief,
// the raiser's badges, the three ratings side by side, the documents of the three needed, and the way in. Views are read only where the
// viewer's plan reads them (facts.looks); the stage is this company's own pipeline row, shown to nobody else.
import Link from "next/link";
import { fmtDate } from "@/core/when";
import { Money, Deplete, Clock } from "@/ui/proto";
import { ButtonLink } from "@/ui/prim";
import { CompanyMark } from "@/ui/CompanyMark";
import { Faced } from "@/ui/FaceName";
import { ActForm } from "@/ui/ActForm";
import * as A from "@/app/_actions/jobs";
import { hueOf, type Facts } from "./MarketCard";
import { agoWords, Bookmark, ACT, SAVE, type PostRow } from "./JobPost";
import { briefOf } from "./words";
import { PostFace } from "./PostFace";
import { ShareJob } from "./ShareJob";
import { CheckedMark } from "../FundedMark";

type Tz = Parameters<typeof fmtDate>[1];
export type Tally = { recommend: number; neutral: number; reject: number };
const NONE: Tally = { recommend: 0, neutral: 0, reject: 0 };
const CHIP = "inline-flex items-center h-6 px-2.5 rounded-full text-[11.5px] font-semibold whitespace-nowrap";
const DOCS = 3; // the pitch, the financials and the cap table (RAISE_DOCS_NEEDED)

export function RaiseCard({ j, solids, facts, tally = NONE, stage, tz, now, canSave }: {
  j: PostRow & { /** the raiser has closed a raise before, shown by proof */ poster_accredited?: boolean | null }; solids: Map<string, string>; facts: Facts;
  /** its ratings, the three counts */ tally?: Tally; /** where it stands in this company's own pipeline, in words */ stage?: string | null;
  tz: Tz; now: number; /** a member who may act and did not post it */ canSave: boolean;
}) {
  const hue = hueOf(j, solids);
  const open = j.state === "open";
  const saved = facts.saved.has(j.id);
  const views = facts.looks.get(j.id) ?? 0;
  const docs = Math.min(DOCS, facts.docs?.get(j.id) ?? 0);
  const brief = briefOf(j.title, j.description, j.demo);
  const rated = tally.recommend + tally.neutral + tally.reject;
  return (
    <article aria-label={j.title} className="rounded-[22px] bg-surface p-2.5 grid grid-rows-[auto_auto_1fr_auto] gap-3 min-w-0 h-full shadow-[inset_0_0_0_1px_var(--color-line)] transition-shadow hover:shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--color-ink)_30%,transparent)] motion-reduce:transition-none">
      <header className="flex items-center gap-2.5 px-1.5 pt-1.5 min-w-0">
        <Link href={`/record/${j.poster_handle}`} className="shrink-0" aria-label={`${j.poster_name}, their record`}><CompanyMark handle={j.poster_handle} logo={j.poster_logo} size={36} /></Link>
        <div className="grid gap-0.5 min-w-0 flex-1">
          <span className="flex items-center gap-1.5 min-w-0">
            <Link href={`/record/${j.poster_handle}`} className="truncate text-[14.5px] font-semibold text-ink hover:underline underline-offset-2"><Faced face={j.poster_face}>{j.poster_name}</Faced></Link>
            {j.poster_score !== null && <span className={`${CHIP} shrink-0 bg-sunk text-ink-2 tabular-nums`} title="Their Trust Score, out of 100">Score {j.poster_score}</span>}
          </span>
          <span className="text-[12px] text-ink-3 truncate">Posted {agoWords(j.posted_at, now, tz)}{j.demo ? " · demo" : ""}</span>
        </div>
        {stage && <span className={`${CHIP} shrink-0 bg-brand-soft text-brand-ink`} title="Where it stands in your pipeline. Only your company sees this.">{stage}</span>}
      </header>

      {/* the picture is the door to the raise, as on the Market: the amount sought and the clock on it */}
      <Link href={`/jobs/${j.code}`} className="block rounded-[16px] overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-ink">
        <PostFace compact wide cardBg={j.card_bg} code={j.code} hue={hue} fieldId={j.field_id} fieldName={j.field_name} title={j.title}
          locked={open ? null : "Closed"}
          corner={open && j.deadline ? (
            <span className="grid gap-1.5 justify-items-end shrink-0">
              <span className="rounded-full px-3 py-1 text-[12px] font-semibold text-white backdrop-blur-md" style={{ background: "rgba(10,6,20,.42)" }}><Clock to={j.deadline} fallback={`closes ${fmtDate(j.deadline, tz)}`} /></span>
              <span className="block w-[96px]"><Deplete from={j.posted_at} to={j.deadline} height={4} hue={hue.solid} /></span>
            </span>
          ) : undefined}
          money={<span className="flex items-baseline gap-2"><Money minor={j.price} currency={j.currency} size={22} weight={800} tone="var(--face-ink)" className="font-display leading-none" /><span className="text-[12.5px] font-semibold" style={{ color: "color-mix(in srgb, var(--face-ink) 82%, transparent)" }}>sought</span></span>} />
      </Link>

      <div className="grid gap-3 content-start px-1.5 min-w-0">
        {brief && <p className="text-[13px] leading-[1.45] text-ink-2 line-clamp-3">{brief}</p>}
        <div className="flex flex-wrap gap-1.5">
          <CheckedMark />
          {j.poster_accredited && <span className={`${CHIP} bg-[color-mix(in_srgb,var(--color-gold)_18%,transparent)] text-gold-ink`} title="This raiser has closed a raise before, shown by proof">Accredited raiser</span>}
        </div>
        {/* the three ratings side by side, the same on every card, so raises compare at a glance */}
        <dl aria-label={`Ratings: ${tally.recommend} recommend, ${tally.neutral} neutral, ${tally.reject} reject`} className="grid grid-cols-3 gap-px rounded-[12px] overflow-hidden bg-line shadow-[0_0_0_1px_var(--color-line)]">
          {([["Recommend", tally.recommend, "text-verified-deep"], ["Neutral", tally.neutral, "text-ink"], ["Reject", tally.reject, "text-disputed-deep"]] as const).map(([name, n, ink]) => (
            <div key={name} className="bg-surface grid gap-0.5 px-2.5 py-2 min-w-0">
              <dd className={`font-display font-[800] text-[17px] leading-none tracking-[-0.03em] tabular-nums ${rated && n ? ink : "text-ink-3"}`}>{n}</dd>
              <dt className="text-[11.5px] text-ink-2">{name}</dt>
            </div>
          ))}
        </dl>
        <div className="flex items-center justify-between gap-3 text-[12.5px] text-ink-2">
          <span className="inline-flex items-center gap-2" title="Pitch deck, financials and cap table">
            Documents
            <span aria-hidden className="inline-flex gap-[3px]">{Array.from({ length: DOCS }, (_, i) => <span key={i} className="block w-4 h-1.5 rounded-full" style={{ background: i < docs ? "var(--color-verified)" : "var(--color-line)" }} />)}</span>
            <b className="font-semibold text-ink tabular-nums">{docs} of {DOCS}</b>
          </span>
          {views > 0 && <span className="tabular-nums whitespace-nowrap">{views} {views === 1 ? "view" : "views"}</span>}
        </div>
      </div>

      <footer className="flex items-center justify-between gap-2 px-1.5 pb-1.5 pt-3 border-t border-line">
        <ButtonLink href={`/jobs/${j.code}`} tone="line" size="sm">Open the raise</ButtonLink>
        <span className="flex items-center gap-1 shrink-0">
          <ShareJob code={j.code} className={ACT} />
          {open && canSave && (saved
            ? <ActForm action={A.unsaveJobAction} submit="Remove it from your watch list" label={<Bookmark on />} tone="quiet" follow={false} silent className={SAVE}><input type="hidden" name="jobId" value={j.id} /></ActForm>
            : <ActForm action={A.saveJobAction} submit="Add it to your watch list" label={<Bookmark on={false} />} tone="quiet" follow={false} silent className={SAVE}><input type="hidden" name="jobId" value={j.id} /></ActForm>)}
        </span>
      </footer>
    </article>
  );
}
