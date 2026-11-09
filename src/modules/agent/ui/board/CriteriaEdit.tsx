"use client";
// A brick's "What done means" edited where it stands (design/29 §Inline edit): one check a line; ⌘/Ctrl+Enter saves through editRows,
// Esc leaves it as it was. Unposted rows only, as for price and title.
import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { editBrickAction } from "@/app/_actions/agent";
import type { EditCtx } from "./InlineEdit";

export function CriteriaEdit({ ctx, seq, checks, onDone }: { ctx: EditCtx; seq: number; checks: string[]; onDone: () => void }) {
  const router = useRouter();
  const [v, setV] = useState(checks.join("\n"));
  const [says, setSays] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const err = useId();
  const save = () => {
    if (v.trim() === checks.join("\n").trim()) return onDone();
    start(async () => {
      const o = await editBrickAction({ planId: ctx.planId, at: ctx.at, seq, field: "criteria", value: v, threadId: ctx.threadId });
      if (!o.ok) { setSays(o.says); if (o.code === "stale") { onDone(); router.refresh(); } return; }
      if (o.board) ctx.onSaved?.(o.board);
      onDone(); router.refresh();
    });
  };
  const lines = v.split("\n").filter((l) => l.trim()).length;
  return (
    <div className="grid gap-2" onClick={(e) => e.stopPropagation()}>
      <label className="sr-only" htmlFor={`${err}-box`}>What done means for job {seq}, one check a line</label>
      <textarea id={`${err}-box`} autoFocus value={v} onChange={(e) => setV(e.target.value)} disabled={pending} rows={Math.min(10, Math.max(3, lines + 1))} maxLength={6400}
        aria-invalid={!!says} aria-describedby={says ? err : undefined}
        onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); save(); } else if (e.key === "Escape") { e.preventDefault(); onDone(); } }}
        className="w-full rounded-[12px] border border-ink bg-paper px-3 py-2 text-[13px] leading-[1.5] text-ink resize-y" />
      <div className="flex items-center gap-2 flex-wrap">
        <button type="button" onClick={save} disabled={pending || lines === 0} className="btn-depth btn-dark h-8 px-3.5 rounded-full bg-ink text-paper text-[12.5px] font-semibold disabled:opacity-50">{pending ? "Saving…" : "Save checks"}</button>
        <button type="button" onClick={onDone} disabled={pending} className="h-8 px-3 rounded-full text-[12.5px] font-semibold text-ink-2 hover:bg-sunk">Cancel</button>
        <span className="text-[11.5px] text-ink-3">{lines} check{lines === 1 ? "" : "s"} · one a line · ⌘/Ctrl+Enter saves</span>
      </div>
      {says && <p id={err} role="alert" className="text-[12px] text-disputed-deep">{says}</p>}
    </div>
  );
}
