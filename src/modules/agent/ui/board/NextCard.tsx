"use client";
import type { Part } from "@/core/agent/turns";
import { OnBoard } from "../CanvasJobs";

/** The one next step the server drew from the plan (design/29 §What's next); only the newest answer offers its button. */
export function NextCard({ part, canvasPlanId, onSay, live }: { part: Extract<Part, { type: "next" }>; canvasPlanId?: string; onSay: (m: string) => void; /** this is the newest answer and nothing is running */ live: boolean }) {
  const { title, why, go } = part;
  return (
    // the step itself, never labelled "next" (owner 2026-11-28: "give the next step without mentioning next step")
    <section aria-label={title} className="grid gap-1 max-w-[560px] rounded-[16px] border border-line bg-surface px-4 py-3">
      <p className="font-semibold text-[14px] leading-[1.3]">{title}</p>
      <p className="text-[12.5px] text-ink-3">{why}</p>
      {live && go.say && <button type="button" onClick={() => onSay(go.say!)} className="btn-depth btn-dark justify-self-start mt-1 h-8 px-3.5 rounded-full bg-ink text-paper text-[12.5px] font-semibold hover:opacity-90">{go.label}</button>}
      {live && go.open && part.planId === canvasPlanId && <span className="mt-1"><OnBoard seq={go.open}>{go.label}</OnBoard></span>}
    </section>
  );
}
