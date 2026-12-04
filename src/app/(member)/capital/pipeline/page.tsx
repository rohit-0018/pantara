// An investor's deal pipeline (Capital Tab: Investor Pro "full: notes, stages, reminders"; export of notes and history on Pro; 0118): every
// raise it is following, by stage, with its note and reminder, and the file to take it away. Only the company's own rows.
import Link from "next/link";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { fmt } from "@/core/money";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { SetUp } from "@/ui/UpLink";
import { investorPro, pipelineOf, readsCapital } from "@/modules/jobs/market-queries";
import { PIPELINE_STAGES, STAGE_WORDS } from "@/modules/jobs/acts/pipeline";

export default async function Pipeline() {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/capital/pipeline");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="Capital markets" />;
  const [reads, pro] = await Promise.all([readsCapital(actor.personId, actor.companyId), investorPro(actor.companyId)]);
  const rows = reads && pro ? await pipelineOf(actor.companyId) : [];
  return (
    <div className="grid gap-6 pt-2">
      <SetUp label="Capital markets" href="/capital" />
      <header className="grid gap-2 pb-4 border-b border-line">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h1 className="font-display font-[800] tracking-[-0.04em] leading-[0.92] text-[32px] md:text-[44px]">Your pipeline</h1>
          {rows.length > 0 && <a href="/capital/pipeline/export" download className="h-9 px-4 rounded-full border border-line bg-surface text-[13px] font-semibold inline-flex items-center hover:border-ink/30">Export (.csv)</a>}
        </div>
        <p className="text-[15px] text-ink-2 max-w-[60ch]">The raises you are following, where each stands for you, your notes and reminders. Only your company sees this.</p>
      </header>
      {!reads ? <p className="text-[14px] text-ink-2">Capital opens once your company passes the investor check and picks an investor plan. <Link href="/capital" className="underline font-semibold text-ink">See how</Link></p>
        : !pro ? <p className="text-[14px] text-ink-2">On Investor, your watch list is the raises you save on Capital. Notes, stages, reminders and the export come with <Link href="/premium#investor" className="underline font-semibold text-ink">Investor Pro</Link>.</p>
        : rows.length === 0 ? <p className="text-[14px] text-ink-2">Nothing here yet. Open a raise on <Link href="/capital" className="underline font-semibold text-ink">Capital markets</Link> and add it to your pipeline.</p>
        : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3 items-start">
            {PIPELINE_STAGES.map((stage) => {
              const at = rows.filter((r) => r.stage === stage);
              return (
                <section key={stage} aria-labelledby={`stage-${stage}`} className="grid gap-2 rounded-[20px] border border-line bg-surface p-4">
                  <h2 id={`stage-${stage}`} className="flex items-baseline justify-between text-[14px] font-semibold">{STAGE_WORDS[stage]}<span className="text-[12px] font-normal text-ink-3 tabular-nums">{at.length}</span></h2>
                  {at.length === 0 ? <p className="text-[12.5px] text-ink-3">None.</p> : (
                    <ul className="grid gap-2">{at.map((r) => (
                      <li key={r.jobId} className="grid gap-1 rounded-[14px] bg-sunk px-3 py-2.5">
                        <Link href={`/jobs/${r.code}#pipeline`} className="text-[13.5px] font-semibold text-ink underline underline-offset-2">{r.title}</Link>
                        <span className="text-[12px] text-ink-2 tabular-nums">{r.company} · {fmt(r.price, r.currency)}{r.state !== "open" ? " · closed" : ""}{r.remindOn ? ` · remind ${r.remindOn}` : ""}</span>
                        {r.note && <p className="text-[12.5px] text-ink-2 line-clamp-3 whitespace-pre-wrap">{r.note}</p>}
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
