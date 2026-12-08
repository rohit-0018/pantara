// An investor's deal pipeline (Capital Tab: Investor Pro "full: notes, stages, reminders"; export of notes and history on Pro; 0118): every
// raise it is following, by stage, with its note and reminder, and the file to take it away. Only the company's own rows. 2026-12-07
// (Kirill: "capital tab ... need to work on them"): a board, one column a stage. 2026-12-08 (the owner: the 2026-12-07 pages' language):
// each stage a lane led by its icon in a soft square and its count, side by side from 768 up (scrolling sideways when the screen is
// narrower than the five) and stacked on a phone; each raise a ringed card as Money's, the amount sought first and largest, then the raise,
// the raiser, the reminder and the note, and one way in at its foot.
import Link from "next/link";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { fmtDate } from "@/core/when";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { SetUp } from "@/ui/UpLink";
import { ButtonLink } from "@/ui/prim";
import { Money } from "@/ui/proto";
import { Icon, type IconName } from "@/ui/icons";
import { investorPro, pipelineOf, readsCapital, type PipelineRow } from "@/modules/jobs/market-queries";
import { PIPELINE_STAGES, STAGE_WORDS } from "@/modules/jobs/acts/pipeline";

export const metadata = { title: "Your pipeline" };

type Tz = Parameters<typeof fmtDate>[1];
const CHIP = "inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full text-[11.5px] font-semibold whitespace-nowrap";
const COUNT = "text-ink-3 tabular-nums";
const STAGE_ICON: Record<(typeof PIPELINE_STAGES)[number], IconName> = { watching: "eye", talking: "inbox", diligence: "checklist", backed: "check", passed: "x" };
const initials = (name: string) => name.split(/\s+/).filter((w) => /[a-z0-9]/i.test(w)).slice(0, 2).map((w) => w.match(/[a-z0-9]/i)![0]!.toUpperCase()).join("") || "?";
const delay = (ms: number) => ({ "--delay": `${ms}ms` }) as React.CSSProperties;

/** The page with nothing to draw yet: what stands in the way, and the one way on. */
function Notice({ icon, title, to, label }: { icon: IconName; title: string; to: string; label: string }) {
  return (
    <div className="arrive rounded-[20px] bg-surface px-6 py-10 grid justify-items-center gap-4 text-center shadow-[inset_0_0_0_1px_var(--color-line)]" style={delay(60)}>
      <span aria-hidden className="grid place-items-center size-11 rounded-[13px] bg-brand-soft text-brand-ink"><Icon name={icon} size={20} /></span>
      <b className="font-display font-[800] text-[20px] md:text-[22px] tracking-[-0.03em] leading-tight">{title}</b>
      <ButtonLink href={to}>{label}</ButtonLink>
    </div>
  );
}

/** A raise in the pipeline: the amount sought, the raise, its raiser, the reminder and the note, and the way to it. */
function Deal({ r, tz, i }: { r: PipelineRow; tz: Tz; i: number }) {
  return (
    <li className="arrive grid gap-3 rounded-[18px] bg-surface p-4 min-w-0 shadow-[inset_0_0_0_1px_var(--color-line)] transition-shadow duration-200 hover:shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--color-ink)_30%,transparent)] motion-reduce:transition-none"
      style={{ ...delay(120 + Math.min(i, 8) * 40), "--rise": "8px" } as React.CSSProperties}>
      <div className="flex items-start justify-between gap-2 min-w-0">
        <span className="flex items-baseline gap-1.5 min-w-0">
          <Money minor={r.price} currency={r.currency} size={20} weight={800} className="text-ink" />
          <span className="text-[12.5px] font-semibold text-ink-3">sought</span>
        </span>
        {r.state !== "open" && <span className={`${CHIP} shrink-0 bg-sunk text-ink-2`}>Closed</span>}
      </div>
      <div className="grid gap-2 min-w-0">
        <Link href={`/jobs/${r.code}#pipeline`} className="font-semibold text-[15px] leading-snug tracking-[-0.01em] text-ink hover:underline underline-offset-2 [overflow-wrap:anywhere] line-clamp-3">{r.title}</Link>
        <span className="flex items-center gap-2 min-w-0">
          <span aria-hidden className="grid place-items-center size-7 shrink-0 rounded-[9px] bg-sunk text-ink text-[10.5px] font-bold">{initials(r.company)}</span>
          <span className="text-[12.5px] text-ink-2 truncate">{r.company}</span>
        </span>
      </div>
      {r.remindOn && <span className={`${CHIP} justify-self-start bg-[color-mix(in_srgb,var(--color-gold)_18%,transparent)] text-gold-ink`}><Icon name="bell" size={12} />Remind {fmtDate(r.remindOn, tz)}</span>}
      {r.note && <p className="rounded-[14px] bg-sunk px-3 py-2.5 text-[12.5px] leading-[1.5] text-ink-2 line-clamp-4 whitespace-pre-wrap [overflow-wrap:anywhere]">{r.note}</p>}
      <div className="flex justify-end pt-3 border-t border-line">
        <ButtonLink href={`/jobs/${r.code}#pipeline`} tone="line" size="sm">Open the raise</ButtonLink>
      </div>
    </li>
  );
}

export default async function Pipeline() {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/capital/pipeline");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="Capital markets" />;
  const [reads, pro] = await Promise.all([readsCapital(actor.personId, actor.companyId), investorPro(actor.companyId)]);
  const rows = reads && pro ? await pipelineOf(actor.companyId) : [];
  const tz = actor.settings;
  // the cards' turn in the entrance, lane by lane
  const turn = new Map(PIPELINE_STAGES.flatMap((s) => rows.filter((r) => r.stage === s)).map((r, i) => [r.jobId, i]));
  return (
    <div className="grid gap-6 pt-2 min-w-0">
      <SetUp label="Capital markets" href="/capital" />
      <header className="arrive flex flex-wrap items-end justify-between gap-3">
        <h1 className="font-display font-[800] text-[28px] md:text-[32px] tracking-[-0.035em] leading-none">Your pipeline{rows.length > 0 && <> <span className={COUNT}>{rows.length}</span></>}</h1>
        {rows.length > 0 && <ButtonLink href="/capital/pipeline/export" tone="line" size="sm" file><Icon name="download" size={14} />Export (.csv)</ButtonLink>}
      </header>
      {!reads ? <Notice icon="lock" title="Capital opens once you are verified" to="/capital" label="See how" />
        // on Investor the watch list is the raises saved on Capital; notes, stages, reminders and the export are Investor Pro's
        : !pro ? <Notice icon="crown" title="Notes, stages and reminders come with Investor Pro" to="/premium#investor" label="See Investor Pro" />
        : rows.length === 0 ? <Notice icon="chart" title="Nothing in your pipeline yet" to="/capital" label="Open Capital markets" />
        : (
          // a lane a stage: stacked on a phone, side by side from 768 up, sliding sideways (by lane) where five do not fit
          <div className="grid gap-3 md:grid-flow-col md:auto-cols-[minmax(236px,1fr)] md:overflow-x-auto md:snap-x md:snap-mandatory md:pb-1 items-start min-w-0">
            {PIPELINE_STAGES.map((stage, s) => {
              const at = rows.filter((r) => r.stage === stage);
              return (
                <section key={stage} aria-labelledby={`stage-${stage}`} className="arrive snap-start rounded-[20px] bg-sunk p-2 grid gap-2 content-start min-w-0" style={delay(60 + s * 50)}>
                  <h2 id={`stage-${stage}`} className="flex items-center gap-2.5 px-1.5 pt-1.5 pb-1 font-display font-[800] text-[16px] tracking-[-0.02em] leading-tight">
                    <span aria-hidden className="grid place-items-center size-8 shrink-0 rounded-[10px] bg-surface text-ink"><Icon name={STAGE_ICON[stage]} size={15} /></span>
                    <span className="min-w-0">{STAGE_WORDS[stage]} <span className={COUNT}>{at.length}</span></span>
                  </h2>
                  {at.length === 0
                    ? <p className="max-md:hidden rounded-[14px] border border-dashed border-line px-3 py-5 text-center text-[13px] font-semibold text-ink-3">None</p>
                    : <ul className="grid gap-2">{at.map((r) => <Deal key={r.jobId} r={r} tz={tz} i={turn.get(r.jobId) ?? 0} />)}</ul>}
                </section>
              );
            })}
          </div>
        )}
    </div>
  );
}
