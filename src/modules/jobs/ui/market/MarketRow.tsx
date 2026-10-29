// A job on the Market as one row (the wall recut, 2026-10-28): everything the card said, laid flat so a list of them reads like a
// ledger. The field's rule and mark, the state, the title as the door, where it sits (a step of a project, a room, waits-on), the
// poster with their standing, then the money and the time on the right where a ledger keeps its figures. The whole row opens the job;
// the one control on it is Save, because taking work is decided on the job's own page, with its criteria in front of you.
import Link from "next/link";
import { fmtDate } from "@/core/when";
import { fmt } from "@/core/money";
import { StateMark, FieldMark, Money, Deplete, Clock } from "@/ui/proto";
import { CompanyMark } from "@/ui/CompanyMark";
import { Faced } from "@/ui/FaceName";
import { ActForm } from "@/ui/ActForm";
import * as A from "@/app/_actions/jobs";
import { Demo, hueOf, typicalLine, type CardRow, type Facts } from "./MarketCard";
import type { Typical } from "@/modules/prices/queries";

type Tz = Parameters<typeof fmtDate>[1];

export function MarketRow({ j, solids, typical, facts, tz, canSave }: {
  j: CardRow; solids: Map<string, string>; typical?: Typical; facts: Facts; tz: Tz; /** a member who may act and did not post it */ canSave: boolean;
}) {
  const hue = hueOf(j, solids);
  const looks = facts.looks.get(j.id) ?? 0;
  const waits = facts.waits.get(j.id); const step = facts.steps.get(j.id); const cut = facts.recut.get(j.id);
  const off = cut && cut.currency === j.currency && cut.from > j.price ? cut.from - j.price : null;
  const open = j.state === "open";
  const saved = facts.saved.has(j.id);
  const id = <input type="hidden" name="jobId" value={j.id} />;
  return (
    <article className={`mk-row relative rounded-[14px] bg-surface min-w-0 overflow-hidden ${j.state === "paid" ? "!bg-sunk" : ""}`} style={{ "--row-hue": hue.solid } as React.CSSProperties}>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pl-6 pr-4 py-3.5 min-w-0">
        <FieldMark id={j.field_id} hue={hue} size={30} />

        {/* the title is the row's door: its box covers the row, so a press anywhere opens the job */}
        <div className="grid gap-1 min-w-[240px] flex-1 basis-[300px]">
          <span className="flex items-center gap-2.5 min-w-0">
            <Link href={`/jobs/${j.code}`} className="font-semibold text-[15px] leading-[1.3] tracking-[-0.02em] [overflow-wrap:anywhere] line-clamp-2 hover:underline after:absolute after:inset-0 after:content-['']">{j.title}</Link>
          </span>
          <span className="flex items-center gap-x-2.5 gap-y-1 flex-wrap text-[11.5px] text-ink-3 min-w-0">
            <Link href={`/record/${j.poster_handle}`} className="relative z-[1] inline-flex items-center gap-1.5 min-w-0 font-semibold text-ink-2 hover:underline">
              <CompanyMark handle={j.poster_handle} logo={j.poster_logo} size={16} /><span className="truncate max-w-[22ch]"><Faced face={j.poster_face}>{j.poster_name}</Faced></span>
              {j.poster_score !== null && <span className="shrink-0 rounded-[6px] px-1.5 py-[1px] text-[10.5px] font-bold font-mono" style={{ background: "var(--color-gold-lit)", color: "var(--color-gold-deep)" }} title="Their Trust Score">{j.poster_score}</span>}
            </Link>
            <span className="font-mono">{j.code}</span>
            {step ? <span className="relative z-[1] inline-flex items-center gap-1.5 rounded-full border border-line px-2 py-[1px] font-semibold text-ink-2" title={`Step ${step.step} of ${step.of} in project ${step.code}`}><span aria-hidden className="w-[3px] h-[10px] rounded-[2px]" style={{ background: hue.solid }} />Step <span className="font-mono">{step.step}/{step.of}</span></span> : <span>Stands alone</span>}
            {j.visibility === "society" && <span className="font-semibold" title="Posted to a room: only its members see it">Room members only</span>}
            {cut && <span className="font-semibold" style={{ color: "var(--color-disputed)" }} title="Posted again after nobody took it">Re-cut {fmtDate(cut.at, tz)}{off !== null && <> · was <s>{fmt(cut.from, cut.currency)}</s></>}</span>}
            {looks > 0 && <span>{looks} {looks === 1 ? "look" : "looks"}</span>}
            {j.demo && <Demo />}
          </span>
          {waits && (
            <span className="flex items-center gap-1.5 flex-wrap text-[11.5px] text-ink-3">
              <span aria-hidden className="w-1.5 h-1.5 rounded-[2px] bg-ink-4" />
              {/* said plainly when the thing it waits for is a numbered step of the same project; a bare code only for a job elsewhere */}
              Cannot start yet: it waits for
              {[...waits.codes].sort((a, z) => (a.step ?? 999) - (z.step ?? 999)).slice(0, 2).flatMap((c, i) => [
                i > 0 && <span key={`and-${c.code}`}>and</span>,
                <Link key={c.code} href={`/jobs/${c.code}`} className={`relative z-[1] font-semibold text-ink-2 hover:underline ${c.step ? "" : "font-mono"}`}>{c.step ? `Step ${c.step}` : c.code}</Link>,
              ])}
              {waits.codes.length > 2 && <span className="font-mono">+{waits.codes.length - 2}</span>}
              {waits.unseen > 0 && <span>{waits.codes.length ? `and ${waits.unseen} you cannot see` : `${waits.unseen} ${waits.unseen === 1 ? "job" : "jobs"} you cannot see`}</span>}
              {waits.depth > 1 && <span>· {waits.depth} in line before it</span>}
              to finish first
            </span>
          )}
        </div>

        {/* the figures keep to the right, each above its own caption, so a column of rows reads down like a ledger */}
        <div className="grid gap-0.5 text-right justify-items-end shrink-0 w-[112px]">
          <Money minor={j.price} currency={j.currency} size={16} weight={800} className="font-display leading-none" />
          {open && <span className="text-[11px] text-ink-3 leading-[1.3]">{typicalLine(typical)}</span>}
        </div>
        <div className="grid gap-1 justify-items-end shrink-0 w-[96px]">
          {open && j.deadline ? (
            <><Clock to={j.deadline} fallback={`due ${fmtDate(j.deadline, tz)}`} className="text-[12px] font-semibold text-ink-2" /><div className="w-full max-w-[72px]"><Deplete from={j.posted_at} to={j.deadline} height={4} hue={hue.solid} /></div></>
          ) : (
            <span className="text-[12px] text-ink-3">{j.deadline ? `due ${fmtDate(j.deadline, tz)}` : "no deadline"}</span>
          )}
        </div>
        <StateMark state={j.state} size="sm" className="shrink-0" />
        {open && canSave && (
          <div className="relative z-[1] shrink-0">
            {saved
              ? <ActForm action={A.unsaveJobAction} submit="Saved · remove" tone="quiet" follow={false} fleeting className="[&>div]:mt-0 [&_button]:!min-h-8 [&_button]:!px-3 [&_button]:!text-[12px] [&_button]:whitespace-nowrap">{id}</ActForm>
              : <ActForm action={A.saveJobAction} submit="Save" tone="quiet" follow={false} fleeting className="[&>div]:mt-0 [&_button]:!min-h-8 [&_button]:!px-3 [&_button]:!text-[12px] [&_button]:whitespace-nowrap">{id}</ActForm>}
          </div>
        )}
      </div>
    </article>
  );
}
