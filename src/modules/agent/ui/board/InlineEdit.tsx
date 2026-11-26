"use client";
// A brick's price or title edited where it stands (design/29 §Inline edit): Enter saves through editRows, Esc leaves it as it was.
import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { BoardData } from "@/core/agent/turns";
import { editBrickAction } from "@/app/_actions/agent";

export type EditCtx = { planId: string; at: string; threadId: string; onSaved?: (b: BoardData) => void; /** for the property chips: fields a row can move to, and the plan's rows it can wait on */ fields?: { id: string; name: string; solid?: string }[]; rows?: { seq: number; title: string }[] };

export function InlineEdit({ ctx, seq, field, value, currency, pencil, children }: { ctx: EditCtx; seq: number; field: "price" | "title" | "raise"; /** the figure as typed ("1200.50") or the title */ value: string; currency?: string; /** the title's pencil, placed by the caller: a brick pins it beside its arrow (2026-11-25) */ pencil?: string; children: React.ReactNode }) {
  const router = useRouter();
  const [on, setOn] = useState(false);
  const [v, setV] = useState(value);
  const [says, setSays] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const err = useId();
  const what = field === "raise" ? "raise target" : field;
  const save = () => {
    if (v.trim() === value.trim()) return setOn(false);
    start(async () => {
      const o = await editBrickAction({ planId: ctx.planId, at: ctx.at, seq, field, value: v, threadId: ctx.threadId });
      if (!o.ok) { setSays({ ok: false, text: o.says }); if (o.code === "stale") { setOn(false); router.refresh(); } return; }
      setOn(false); setSays({ ok: true, text: `Job ${seq} ${what} saved.` });
      if (o.board) ctx.onSaved?.(o.board);
      router.refresh();
    });
  };
  const begin = (e: React.MouseEvent) => { e.preventDefault(); setV(value); setSays(null); setOn(true); }; // not the brick's open and close
  return (
    <span className="min-w-0 inline-flex items-center gap-1">
      {on ? (
        <input autoFocus value={v} onChange={(e) => setV(e.target.value)} disabled={pending} maxLength={field === "title" ? 160 : 24}
          inputMode={field !== "title" ? "decimal" : undefined} aria-label={`Job ${seq} ${what}${currency ? `, ${currency}` : ""}`} aria-invalid={says?.ok === false} aria-describedby={says?.ok === false ? err : undefined}
          onFocus={(e) => e.currentTarget.select()} onBlur={() => { if (!pending) { setOn(false); setSays(null); } }}
          onClick={(e) => { e.preventDefault(); e.stopPropagation(); }} onKeyUp={(e) => e.stopPropagation()} /* a Space or Enter typed here must not toggle the <summary>'s details */
          onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Enter") { e.preventDefault(); save(); } else if (e.key === "Escape") { e.preventDefault(); setOn(false); setSays(null); } }}
          className={`h-8 min-w-0 w-full rounded-lg border border-ink bg-paper px-2 text-[13px] ${field !== "title" ? "font-mono w-28" : "font-semibold"}`} />
      ) : field === "title" ? (
        // the title itself still opens the brick; only the pencil edits it
        <>{children}<button type="button" onClick={begin} aria-label={`Edit job ${seq} ${what}`} title={`Edit the ${what}`}
          className={pencil ?? "shrink-0 w-5 h-5 grid place-items-center rounded-md text-ink-3 opacity-60 hover:opacity-100 hover:text-ink hover:bg-sunk focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-ink"}>{pencil ? <svg aria-hidden width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="m13.5 6.5 4 4" /></svg> : "✎"}</button></>
      ) : (
        <button type="button" onClick={begin} aria-label={`Edit job ${seq} ${what}`} title={`Edit the ${what}`}
          className="min-w-0 text-left rounded-md decoration-dotted underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink">{children}</button>
      )}
      {says && <span id={err} role={says.ok ? "status" : "alert"} className={says.ok ? "sr-only" : "text-[11.5px] font-normal text-disputed-deep"}>{says.text}</span>}
    </span>
  );
}
