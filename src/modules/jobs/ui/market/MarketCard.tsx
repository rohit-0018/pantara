// A job on the Market (prototype · BrickCard): its field's rule, the state, the title as the claim, where it sits (on its own, or a step
// of a project and what it waits on), the price, the time left and the poster with their standing. The whole card opens the job; the
// one control on it is Save, because taking work is decided on the job's own page, with its criteria in front of you.
import Link from "next/link";
import { CompetitionMark } from "../CompetitionMark";
import { FundedMark, CheckedMark } from "../FundedMark";
import { fmtDate } from "@/core/when";
import { fmt } from "@/core/money";
import { StateMark, FieldMark, Money, Deplete, Clock, type Hue } from "@/ui/proto";
import { CompanyMark } from "@/ui/CompanyMark";
import { Faced } from "@/ui/FaceName";
import { ActForm } from "@/ui/ActForm";
import * as A from "@/app/_actions/jobs";
import type { cardFacts } from "@/modules/jobs/market-queries";
import type { Typical } from "@/modules/prices/queries";

type Read = Awaited<ReturnType<typeof cardFacts>>;
export type Facts = Omit<Read, "funded"> & { /** the jobs paid in and held; left out where it was not read, so a card never says "not paid in" from no reading */ funded?: Read["funded"] };
type Tz = Parameters<typeof fmtDate>[1];
export type CardRow = {
  id: string; code: string; title: string; state: string; field_id: string; field_name: string; hue_room: string; hue_deep: string; price: bigint; currency: string;
  deadline: Date | null; posted_at: Date | null; poster_name: string; poster_handle: string; poster_score: number | null; poster_face?: string | null; poster_logo?: string | null; demo: boolean; visibility?: string; company_id: string; /** a competition (0081): entered, never accepted */ kind?: string;
};

/** The marks a job wears beside its price (Funded: the whole price paid in and held, Take-Rate §6; a competition, 0081): one row, or nothing. */
export function JobMarks({ funded, kind, raise = false }: { funded: boolean; kind?: string; /** a raise in Capital: its raiser is checked (Capital Tab) */ raise?: boolean }) {
  if (!funded && kind !== "competition" && !raise) return null;
  return <span className="flex items-center gap-1.5 flex-wrap">{raise && <CheckedMark />}{funded && <FundedMark />}{kind === "competition" && <CompetitionMark />}</span>;
}

/** What the field typically pays, or the plain fact that there is not enough to say: said where the price is. */
export function typicalLine(t: Typical | undefined) {
  return !t || t.thin ? "no typical price yet" : `typical ${fmt(t.p50!, t.currency)} (from ${t.n})`;
}

/** A demo row is marked, quietly: it is a fact about the row, not a warning. */
export function Demo() {
  return <span className="shrink-0 whitespace-nowrap text-[11px] font-semibold text-ink-3 rounded-full border border-line px-1.5" title="A sample row on this build, not a real job">Demo</span>;
}

export function hueOf(row: { field_id: string; hue_room: string; hue_deep: string }, solids: Map<string, string>): Hue {
  return { solid: solids.get(row.field_id) ?? row.hue_deep, room: row.hue_room, deep: row.hue_deep };
}

export function MarketCard({ j, hue, typical, facts, tz, canSave, action, preview, unposted }: {
  j: CardRow; hue: Hue; typical?: Typical; facts: Facts; tz: Tz; /** a member who may act and did not post it */ canSave: boolean; /** in place of Save (Saved's Remove) */ action?: React.ReactNode; /** a brick drawn on a project page: nothing links, an unpriced one says so (client call 2026-11-07) */ preview?: boolean; /** and not posted yet: no state */ unposted?: boolean;
}) {
  const looks = facts.looks.get(j.id) ?? 0;
  const waits = facts.waits.get(j.id); const step = facts.steps.get(j.id); const cut = facts.recut.get(j.id);
  const off = cut && cut.currency === j.currency && cut.from > j.price ? cut.from - j.price : null;
  const open = j.state === "open";
  const saved = facts.saved.has(j.id);
  const funded = !!facts.funded?.has(j.id) && open;
  const id = <input type="hidden" name="jobId" value={j.id} />;
  return (
    <article className="mk-card relative h-full min-w-0 grid rounded-[20px]" style={{ "--row-hue": hue.solid } as React.CSSProperties}>
      {cut && (
        <div className="rounded-t-[20px] px-4 py-2 flex justify-between gap-3 items-baseline text-white text-[12.5px]" style={{ background: "var(--color-disputed)" }}>
          <span className="font-bold">Re-cut · {fmtDate(cut.at, tz)}</span>
          {off !== null && <span className="inline-flex gap-2 items-baseline font-mono"><s className="opacity-75">{fmt(cut.from, cut.currency)}</s><b>−{Math.round(Number((off * 100n) / cut.from))}%</b></span>}
        </div>
      )}
      <div className={`relative bg-surface p-[18px] pl-6 flex flex-col gap-3 min-w-0 overflow-hidden ${cut ? "rounded-b-[20px]" : "rounded-[20px]"} ${j.state === "paid" ? "!bg-sunk" : ""}`}>
        <span aria-hidden className="absolute left-0 inset-y-0 w-[5px]" style={{ background: hue.solid }} />
        <div className="flex items-start justify-between gap-2">
          <FieldMark id={j.field_id} hue={hue} size={28} />
          {!unposted && <StateMark state={j.state} size="sm" />}
        </div>
        <div className="grid gap-1.5 min-w-0">
          {/* the title is the card's door: its box covers the card, so a press anywhere opens the job */}
          {preview ? <span className="font-semibold text-[15px] leading-[1.3] tracking-[-0.02em] line-clamp-2 [overflow-wrap:anywhere]">{j.title}</span> : <Link href={`/jobs/${j.code}`} className="font-semibold text-[15px] leading-[1.3] tracking-[-0.02em] line-clamp-2 [overflow-wrap:anywhere] hover:underline after:absolute after:inset-0 after:content-['']">{j.title}</Link>}
          <span className="flex items-center gap-2 flex-wrap text-[11.5px] text-ink-3">
            <span className="font-mono">{j.code}</span>
            {step ? <span className="relative z-[1] inline-flex items-center gap-1.5 rounded-full border border-line px-2 py-[1px] font-semibold text-ink-2" title={`Step ${step.step} of ${step.of} in project ${step.code}`}><span aria-hidden className="w-[3px] h-[10px] rounded-[2px]" style={{ background: hue.solid }} />Project <span className="font-mono">{step.step}/{step.of}</span></span> : <span>Stands alone</span>}
            {j.visibility === "society" && <span className="font-semibold" title="Posted to a room: only its members see it">Room members only</span>}
            {j.demo && <Demo />}
          </span>
          {waits && (
            <span className="flex items-center gap-1.5 flex-wrap text-[11.5px] text-ink-3">
              Waits on
              {waits.codes.slice(0, 2).map((c, i) => preview ? <span key={c.code ?? `step-${c.step ?? i}`} className={`font-semibold text-ink-2 ${c.step ? "" : "font-mono"}`}>{c.step ? `Step ${c.step}` : c.code}</span> : <Link key={c.code ?? `step-${c.step ?? i}`} href={`/jobs/${c.code}`} className={`relative z-[1] font-semibold text-ink-2 hover:underline ${c.step ? "" : "font-mono"}`}>{c.step ? `Step ${c.step}` : c.code}</Link>)}
              {waits.codes.length > 2 && <span className="font-mono">+{waits.codes.length - 2}</span>}
              {waits.unseen > 0 && <span>{waits.codes.length ? `+${waits.unseen} you cannot see` : `${waits.unseen} ${waits.unseen === 1 ? "job" : "jobs"} you cannot see`}</span>}
              {waits.depth > 1 && <span>· {waits.depth} deep</span>}
            </span>
          )}
        </div>
        <div className="grid gap-0.5">
          {preview && j.price === 0n ? <span className="font-display font-[800] text-[18px] leading-none text-ink-3">No price yet</span> : <Money minor={j.price} currency={j.currency} size={18} weight={800} className="font-display leading-none" />}
          <JobMarks funded={funded} kind={j.kind} raise={j.field_id === "CP"} />
          {open && <span className="text-[11.5px] text-ink-3">{typicalLine(typical)}</span>}
        </div>
        <div className="mt-auto grid gap-3 min-w-0">
          {open && j.deadline && (
            <div className="grid gap-1.5"><Deplete from={j.posted_at} to={j.deadline} hue={hue.solid} /><Clock to={j.deadline} fallback={`due ${fmtDate(j.deadline, tz)}`} className="text-[11.5px] text-ink-3" /></div>
          )}
          <div className="flex items-center justify-between gap-2 min-w-0 text-[12px]">
            <Link href={`/record/${j.poster_handle}`} className="relative z-[1] inline-flex items-center gap-2 min-w-0 font-semibold text-ink-2 hover:underline">
              <CompanyMark handle={j.poster_handle} logo={j.poster_logo} size={20} /><span className="truncate"><Faced face={j.poster_face}>{j.poster_name}</Faced></span>
              {j.poster_score !== null && <span className="shrink-0 rounded-[6px] px-1.5 py-[1px] text-[10.5px] font-bold font-mono" style={{ background: "var(--color-gold-lit)", color: "var(--color-gold-deep)" }} title="Their Trust Score">{j.poster_score}</span>}
            </Link>
            {looks > 0 && <span className="shrink-0 text-ink-3">{looks} {looks === 1 ? "look" : "looks"}</span>}
          </div>
          {action ? <div className="relative z-[1]">{action}</div> : open && canSave && (
            <div className="relative z-[1]">
              {saved
                ? <ActForm action={A.unsaveJobAction} submit="Saved · remove" tone="quiet" follow={false} fleeting className="[&>div]:mt-0 [&_button]:w-full">{id}</ActForm>
                : <ActForm action={A.saveJobAction} submit="Save for later" tone="quiet" follow={false} fleeting className="[&>div]:mt-0 [&_button]:w-full">{id}</ActForm>}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
