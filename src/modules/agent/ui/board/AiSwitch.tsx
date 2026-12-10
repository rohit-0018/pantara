"use client";
// Who does a job (client call 2026-11-07, P12): the market, or Pantara AI where it can make the deliverable itself.
import { useId, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { PlanCard } from "@/core/agent/turns";
import { Mark } from "@/ui/Mark";
import { halfWeeks } from "@/core/when";
import { setByAction } from "@/app/_actions/studio";

const WORK_SAYS = { running: "Pantara AI is making it…", done: "Ready: open the deliverable", failed: "It did not finish; open to see why" } as const;

/** `planId` set: the member may switch; without it the row only says who does it. `quote`: L4's "Ask Pantara AI" button, passed in once it lands. */
export function AiSwitch({ ai, seq, planId, quote, compact, bare, beside }: { ai: NonNullable<PlanCard["ai"]>; seq: number; planId?: string; quote?: React.ReactNode; /** the project map's node: one on/off switch (client call 2026-11-13) */ compact?: boolean; /** a tile of the brick's details: the switch and its times, no box and no heading (the tile says "Who does it", 2026-11-25) */ bare?: boolean; /** in the Studio, where the brick's piece card opens the piece beside the chat (owner 2026-12-05) */ beside?: boolean }) {
  const router = useRouter();
  const [by, setBy] = useState(ai.by);
  const [says, setSays] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const groupId = useId(); // a project page shows several plans, each numbering its rows from 1 (review 2026-11-13)
  if (!ai.can) return null;
  const startable = !ai.work || ai.work.state === "failed"; // a failed piece is started again from here, its quote or not (owner 2026-12-03)
  const pick = (next: "market" | "ai") => {
    if (!planId || next === by || pending) return;
    setBy(next); setSays(null);
    start(async () => {
      const o = await setByAction({ planId, seq, by: next });
      if (!o.ok) { setBy(ai.by); setSays(o.says); return; }
      router.refresh();
    });
  };
  if (compact) {
    if (ai.mode === "preview" || ai.work) return null;
    return (
      <div className="grid gap-1 justify-items-start">
        <button type="button" role="switch" aria-checked={by === "ai"} disabled={!planId || pending} onClick={() => pick(by === "ai" ? "market" : "ai")} aria-label={`Pantara AI makes brick ${seq}`}
          className="group/sw inline-flex items-center gap-2 h-7 pl-1 pr-2.5 rounded-full border border-line bg-surface text-[11.5px] font-semibold text-ink-2 aria-checked:border-brand aria-checked:bg-brand-soft aria-checked:text-brand-ink disabled:cursor-default transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
          <span aria-hidden className="relative w-8 h-5 rounded-full bg-sunk group-aria-checked/sw:bg-brand transition-colors motion-reduce:transition-none">
            <span className="absolute top-0.5 left-0.5 size-4 rounded-full bg-surface shadow-sm grid place-items-center transition-transform group-aria-checked/sw:translate-x-3 motion-reduce:transition-none"><Mark size={10} className={by === "ai" ? "mark-think" : ""} /></span>
          </span>
          Pantara AI {by === "ai" ? "on" : "off"}
        </button>
        {says && <p role="alert" className="text-[11.5px] text-disputed-deep">{says}</p>}
      </div>
    );
  }
  const opt = (k: "market" | "ai", label: React.ReactNode) => (
    <button type="button" aria-pressed={by === k} disabled={!planId || pending} onClick={() => pick(k)}
      className={`h-8 px-3 rounded-full inline-flex items-center gap-1.5 text-[12.5px] font-semibold transition-[background-color,color] motion-reduce:transition-none ${by === k ? "btn-depth btn-dark bg-ink text-paper" : "text-ink-2 hover:text-ink"} disabled:cursor-default`}>{label}</button>
  );
  const box = "rounded-[12px] border border-[color-mix(in_srgb,var(--color-brand)_35%,var(--color-line))] bg-[color-mix(in_srgb,var(--color-brand-soft)_45%,var(--color-surface))] px-3 py-2.5 grid gap-2";
  const work = ai.work && !beside && <Link href={ai.work.href} className={`justify-self-start text-[12.5px] font-semibold underline underline-offset-2 ${ai.work.state === "failed" ? "text-disputed-deep" : "text-ink"}`}>{ai.work.state === "running" && <Mark size={14} className="mark-think inline-block align-[-2px] mr-1.5" />}{WORK_SAYS[ai.work.state]}</Link>;
  if (bare && ai.mode !== "preview") return (
    <div className="grid gap-2 justify-items-start">
      <span role="group" aria-label={`Who does job ${seq}`} className="inline-flex gap-0.5 rounded-full bg-sunk p-0.5">
        {opt("ai", <><Mark size={14} />Pantara AI</>)}
        {opt("market", "Market")}
      </span>
      {(ai.aiHours !== null || ai.marketWeeks !== null) && <span className="text-[12px] font-normal text-ink-3">{ai.marketWeeks !== null && `≈ ${halfWeeks(ai.marketWeeks)} wk on the market`}{ai.marketWeeks !== null && ai.aiHours !== null && " · "}{ai.aiHours !== null && `about ${ai.aiHours} h with Pantara AI`}</span>}
      {by === "ai" && startable && quote}
      {work}
      {says && <p role="alert" className="text-[12px] text-disputed-deep">{says}</p>}
    </div>
  );
  // a website or app stays a market job; Pantara AI only drafts a preview for its developer (L3 2026-11-08)
  if (ai.mode === "preview") return (
    <div className={box}>
      <span className="flex items-center gap-2"><Mark size={18} /><span className="text-[12.5px] text-ink">Pantara AI can make a preview of this for your developer</span></span>
      {planId && startable && quote /* SLOT: L4's quote button */}
      {work}
    </div>
  );
  return (
    <div className={box}>
      <span className="flex items-center gap-2"><Mark size={18} /><b className="text-[13px] font-semibold text-ink">Pantara AI can do this</b></span>{/* the job is named above it; repeating it here was noise (2026-11-25) */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="text-[12px] font-semibold text-ink-3" id={groupId}>Who does it</span>
        <span role="group" aria-labelledby={groupId} className="inline-flex gap-0.5 rounded-full bg-sunk p-0.5">
          {/* Pantara AI first where it can make the deliverable (user 2026-11-24) */}
          {opt("ai", <><Mark size={14} />Pantara AI</>)}
          {opt("market", "Market")}
        </span>
        {(ai.aiHours !== null || ai.marketWeeks !== null) && <span className="text-[11.5px] text-ink-3">{ai.marketWeeks !== null && `≈ ${halfWeeks(ai.marketWeeks)} wk on the market`}{ai.marketWeeks !== null && ai.aiHours !== null && " · "}{ai.aiHours !== null && `about ${ai.aiHours} h with Pantara AI`} (estimate)</span>}
      </div>
      {by === "ai" && startable && quote /* SLOT: L4's quote button */}
      {work}
      {says && <p role="alert" className="text-[12px] text-disputed-deep">{says}</p>}
    </div>
  );
}
