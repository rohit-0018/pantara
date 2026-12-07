// An investor's deal pipeline (Capital Tab: Investor Pro "full: notes, stages, reminders"; export of notes and history on Pro; 0118): every
// raise it is following, by stage, with its note and reminder, and the file to take it away. Only the company's own rows. 2026-12-07
// (Kirill: "capital tab ... need to work on them"): a board, one column a stage, each raise a card with its company, the amount sought,
// the note and the day to be reminded; the explaining line under the title went.
import Link from "next/link";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { fmt } from "@/core/money";
import { fmtDate } from "@/core/when";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { SetUp } from "@/ui/UpLink";
import { ButtonLink } from "@/ui/prim";
import { investorPro, pipelineOf, readsCapital } from "@/modules/jobs/market-queries";
import { PIPELINE_STAGES, STAGE_WORDS } from "@/modules/jobs/acts/pipeline";

export const metadata = { title: "Your pipeline" };

const CHIP = "inline-flex items-center h-6 px-2.5 rounded-full text-[11.5px] font-semibold whitespace-nowrap";
const initials = (name: string) => name.split(/\s+/).filter((w) => /[a-z0-9]/i.test(w)).slice(0, 2).map((w) => w.match(/[a-z0-9]/i)![0]!.toUpperCase()).join("") || "?";

/** The page with nothing to draw yet: what stands in the way, and the one way on. */
function Notice({ title, to, label }: { title: string; to: string; label: string }) {
  return (
    <div className="rounded-[20px] bg-surface px-6 py-10 grid justify-items-center gap-3 text-center shadow-[inset_0_0_0_1px_var(--color-line)]">
      <b className="text-[16px] font-semibold">{title}</b>
      <ButtonLink href={to} tone="line" size="sm">{label}</ButtonLink>
    </div>
  );
}

export default async function Pipeline() {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/capital/pipeline");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="Capital markets" />;
  const [reads, pro] = await Promise.all([readsCapital(actor.personId, actor.companyId), investorPro(actor.companyId)]);
  const rows = reads && pro ? await pipelineOf(actor.companyId) : [];
  const tz = actor.settings;
  return (
    <div className="grid gap-6 pt-2 min-w-0">
      <SetUp label="Capital markets" href="/capital" />
      <header className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="font-display font-[800] text-[28px] md:text-[32px] tracking-[-0.035em] leading-none">Your pipeline{rows.length > 0 && <> <span className="text-ink-3 tabular-nums">{rows.length}</span></>}</h1>
        {rows.length > 0 && <ButtonLink href="/capital/pipeline/export" tone="line" size="sm" file>Export (.csv)</ButtonLink>}
      </header>
      {!reads ? <Notice title="Capital opens once you are verified" to="/capital" label="See how" />
        // on Investor the watch list is the raises saved on Capital; notes, stages, reminders and the export are Investor Pro's
        : !pro ? <Notice title="Notes, stages and reminders come with Investor Pro" to="/premium#investor" label="See Investor Pro" />
        : rows.length === 0 ? <Notice title="Nothing in your pipeline yet" to="/capital" label="Open Capital markets" />
        : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 items-start min-w-0">
            {PIPELINE_STAGES.map((stage) => {
              const at = rows.filter((r) => r.stage === stage);
              return (
                <section key={stage} aria-labelledby={`stage-${stage}`} className="rounded-[18px] bg-sunk p-2.5 grid gap-2 content-start min-w-0">
                  <h2 id={`stage-${stage}`} className="flex items-center justify-between gap-2 px-1.5 pt-1 text-[13.5px] font-semibold text-ink">{STAGE_WORDS[stage]}<span className={`${CHIP} bg-surface text-ink-2 tabular-nums`}>{at.length}</span></h2>
                  {at.length === 0 ? <p className="px-1.5 pb-1.5 text-[12.5px] text-ink-3">None</p> : (
                    <ul className="grid gap-2">{at.map((r) => (
                      <li key={r.jobId} className="rounded-[14px] bg-surface p-3 grid gap-2.5 min-w-0 shadow-[inset_0_0_0_1px_var(--color-line)]">
                        <Link href={`/jobs/${r.code}#pipeline`} className="text-[14px] font-semibold leading-snug text-ink hover:underline underline-offset-2 [overflow-wrap:anywhere]">{r.title}</Link>
                        <span className="flex items-center gap-2 min-w-0 text-[12.5px] text-ink-2">
                          <span aria-hidden className="grid place-items-center size-6 shrink-0 rounded-[8px] bg-sunk text-[9.5px] font-bold text-ink">{initials(r.company)}</span>
                          <span className="truncate">{r.company}</span>
                        </span>
                        <span className="flex items-center justify-between gap-2">
                          <b className="font-display font-[800] text-[16px] tracking-[-0.03em] tabular-nums text-ink">{fmt(r.price, r.currency)}</b>
                          {r.state !== "open" && <span className={`${CHIP} bg-sunk text-ink-2`}>Closed</span>}
                        </span>
                        {r.note && <p className="rounded-[10px] bg-sunk px-2.5 py-2 text-[12.5px] leading-[1.45] text-ink-2 line-clamp-4 whitespace-pre-wrap">{r.note}</p>}
                        {r.remindOn && <span className={`${CHIP} justify-self-start bg-[color-mix(in_srgb,var(--color-gold)_18%,transparent)] text-gold-ink`}>Remind {fmtDate(r.remindOn, tz)}</span>}
                      </li>
                    ))}</ul>
                  )}
                </section>
              );
            })}
          </div>
        )}
    </div>
  );
}
