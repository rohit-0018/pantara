// Home's "Getting around" card for a new company (../unlock): the three steps that open the rest of Pantara, what each opens, and the
// one to do next with its doors. "Show everything" opens every place on this device; with it on, the card says so and offers the way
// back. Gone once all three steps are done. The rail's locked tiles and the phone's bar point here (#getting-around).
import Link from "next/link";
import { STEPS, nextStep, type Steps } from "../unlock";
import { NavChoice } from "./NavChoice";
import { Lock } from "@/ui/RailNav";

const DOORS: Record<string, { href: string; act: string }[]> = {
  job: [{ href: "/jobs/new", act: "Post a job" }, { href: "/market", act: "Find work on the Market" }],
  moving: [{ href: "/work", act: "Open My Work" }, { href: "/market", act: "Back to the Market" }],
  confirmed: [{ href: "/work", act: "Open My Work" }],
};

export function GettingAround({ steps, showAll, canPost }: { steps: Steps; showAll: boolean; /** a viewer cannot post: offer the Market only */ canPost: boolean }) {
  const next = nextStep(steps);
  if (!next) return null;
  const done = STEPS.filter((s) => steps[s.need]).length;
  if (showAll) {
    return (
      <section id="getting-around" aria-label="Getting around" className="scroll-mt-24 rounded-[22px] border border-line px-5 py-4 flex items-center justify-between gap-3 flex-wrap text-[13.5px] text-ink-2">
        <p>Every place in Pantara is showing on this device. New here? They can open one at a time as you go instead.</p>
        <NavChoice all={false} className="inline-flex items-center h-9 px-4 rounded-full border border-line font-semibold text-ink cursor-pointer hover:bg-sunk">Open them as I go</NavChoice>
      </section>
    );
  }
  return (
    <section id="getting-around" aria-labelledby="getting-around-h" className="scroll-mt-24 rounded-[28px] bg-surface border border-line p-5 md:p-7 grid gap-5">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="grid gap-1.5 min-w-0">
          <span className="text-[11.5px] uppercase tracking-[0.1em] font-semibold text-ink-3">Getting around · {done} of {STEPS.length} done</span>
          <h2 id="getting-around-h" className="font-display font-[800] text-[24px] md:text-[28px] tracking-[-0.035em] leading-[1.05]">Pantara opens up as you go</h2>
          <p className="text-[13.5px] text-ink-2 max-w-[62ch] leading-[1.45]">You start with Home and the Market. Each step below opens more of it, so nothing shows before you need it.</p>
        </div>
        <NavChoice all className="inline-flex items-center h-9 px-4 rounded-full border border-line text-[13px] font-semibold text-ink-2 hover:text-ink hover:bg-sunk cursor-pointer">Show everything now</NavChoice>
      </div>
      <ol className="grid md:grid-cols-3 gap-3">
        {STEPS.map((s, i) => {
          const isDone = steps[s.need], isNext = s === next;
          const doors = (DOORS[s.need] ?? []).filter((d) => canPost || d.href !== "/jobs/new");
          return (
            <li key={s.need} aria-current={isNext ? "step" : undefined}
              className={`rounded-[20px] p-4 grid gap-2 content-start min-w-0 ${isNext ? "bg-brand-soft ring-2 ring-brand" : "border border-line"}`}>
              <div className="flex items-center gap-2.5">
                <span aria-hidden className={`w-7 h-7 rounded-full grid place-items-center text-[13px] font-bold shrink-0 ${isDone ? "bg-brand text-ink" : isNext ? "bg-ink text-paper" : "border border-line text-ink-2"}`}>{isDone ? "✓" : i + 1}</span>
                <span className={`font-display font-[800] text-[16px] tracking-[-0.02em] leading-[1.15] ${isDone ? "text-ink-2" : "text-ink"}`}><span className="sr-only">{isDone ? "Done: " : isNext ? "Next: " : "Later: "}</span>{s.done}</span>
              </div>
              <p className="text-[12.5px] text-ink-2 leading-[1.4] flex items-start gap-1.5">
                {isDone ? <span>Opened {s.opens}.</span> : <><span aria-hidden className="mt-[3px] text-ink-3"><Lock /></span><span>Opens {s.opens}.</span></>}
              </p>
              {isNext && (
                <>
                  <p className="text-[13.5px] text-ink leading-[1.4]">{s.todo}.</p>
                  {doors.length > 0 && (
                    <div className="flex gap-2 flex-wrap pt-0.5" role="group" aria-label={s.done}>
                      {doors.map((d, k) => (
                        <Link key={d.href} href={d.href} className={`inline-flex items-center h-9 px-4 rounded-full text-[13px] font-semibold ${k === 0 ? "bg-ink text-paper" : "border border-line text-ink hover:bg-paper"}`}>{d.act}</Link>
                      ))}
                    </div>
                  )}
                </>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
