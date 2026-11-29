// An investor's own pipeline on a raise (Capital Tab: Investor "a basic watch list", Investor Pro "full: notes, stages, reminders"; 0118):
// where the raise stands for them, a private note and a day to be reminded. Only the investor's company reads it; the raiser never does.
import Link from "next/link";
import { ActForm } from "@/ui/ActForm";
import { setPipelineAction } from "@/app/_actions/jobs";
import { PIPELINE_STAGES, STAGE_WORDS } from "../../acts/pipeline";

type Gate = { ok: true } | { ok: false; why: string };

export function RaisePipeline({ jobId, pro, row, gate }: { jobId: string; /** Investor Pro: notes, stages, reminders */ pro: boolean; row: { stage: string; note: string; remind_on: string | null } | null; gate: Gate }) {
  return (
    <section id="pipeline" aria-labelledby="pipeline-h" className="grid gap-3 rounded-[20px] border border-line bg-surface p-5 scroll-mt-24">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="pipeline-h" className="text-[16px] font-semibold text-ink">Your pipeline</h2>
        <span className="text-[12px] text-ink-3">Only your company sees this. <Link href="/capital/pipeline" className="underline">All of it</Link></span>
      </div>
      {!pro ? (
        <p className="text-[13.5px] text-ink-2">Save this raise to keep it on your watch list. Notes, stages and reminders come with <Link href="/premium#investor" className="underline font-semibold text-ink">Investor Pro</Link>.</p>
      ) : (
        <ActForm action={setPipelineAction} submit={row ? "Save" : "Add to my pipeline"} tone="dark" gate={gate} className="grid gap-3 md:grid-cols-[12rem_minmax(0,1fr)] items-start">
          <input type="hidden" name="jobId" value={jobId} />
          <label className="grid gap-1 text-[12.5px] font-semibold">Stage
            <select name="stage" defaultValue={row?.stage ?? "watching"} className="h-10 rounded-[10px] border border-line bg-paper px-2 text-[14px] font-normal">{PIPELINE_STAGES.map((s) => <option key={s} value={s}>{STAGE_WORDS[s]}</option>)}</select>
          </label>
          <label className="grid gap-1 text-[12.5px] font-semibold">Remind me on (optional)
            <input type="date" name="remindOn" defaultValue={row?.remind_on ?? ""} className="h-10 rounded-[10px] border border-line bg-paper px-3 text-[14px] font-normal max-w-[14rem]" />
          </label>
          <label className="grid gap-1 text-[12.5px] font-semibold md:col-span-2">Note
            <textarea name="note" rows={3} maxLength={4000} defaultValue={row?.note ?? ""} placeholder="What you liked, what to ask the founders, who you spoke to" className="rounded-[10px] border border-line bg-paper px-3 py-2 text-[14px] font-normal" />
          </label>
        </ActForm>
      )}
    </section>
  );
}
