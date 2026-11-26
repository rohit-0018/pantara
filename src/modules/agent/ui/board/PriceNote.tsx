"use client";
// An estimated price, opened (client call 2026-11-07): where the estimate came from, and settled work's figure when it now says otherwise.
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { editBrickAction } from "@/app/_actions/agent";
import type { EditCtx } from "./InlineEdit";

/** `settled`: the formatted figure settled work now gives, set only when it differs; `href`: a checked http(s) source. */
export function PriceNote({ seq, source, href, settled, settledValue, edit }: { seq: number; source: string | null; href: string | null; settled: string | null; settledValue?: string | null; edit?: EditCtx | null }) {
  const router = useRouter();
  const [says, setSays] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const use = () => edit && start(async () => {
    const o = await editBrickAction({ planId: edit.planId, at: edit.at, seq, field: "price", value: settledValue ?? "", threadId: edit.threadId });
    if (!o.ok) { setSays(o.says); if (o.code === "stale") router.refresh(); return; }
    if (o.board) edit.onSaved?.(o.board);
    router.refresh();
  });
  // 2026-11-25: no coloured box; on the canvas the price form beside it says where the estimate came from, so this says only what settled work
  // now gives, with the way to use it; in a thread card (no form) it says the source too
  if (edit && !settled) return null;
  return (
    <div className="grid gap-2 rounded-[14px] px-3.5 py-3 shadow-[inset_0_0_0_1px_var(--color-line)] text-[12.5px] text-ink-2">
      {!edit && (source ? <p>Estimate, from {href ? <a href={href} target="_blank" rel="noopener noreferrer" className="font-semibold text-ink underline underline-offset-2 break-all">{source}</a> : <b className="font-semibold text-ink">{source}</b>}</p> : <p>An estimate: no finished job like this to price it from yet.</p>)}
      {settled && (
        <p className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
          <span className="inline-flex items-center gap-2"><svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-verified-deep"><path d="M4 19h16" /><path d="M7 15V9M12 15V5M17 15v-4" /></svg>Settled work now says <b className="font-semibold text-ink">{settled}</b></span>
          {edit && <button type="button" disabled={pending} onClick={use} className="inline-flex items-center h-8 px-3.5 rounded-full bg-sunk text-[12.5px] font-semibold text-ink transition-colors hover:bg-[color:var(--tint-brand)] disabled:opacity-60 cursor-pointer">{pending ? "Using it…" : `Use ${settled}`}</button>}
        </p>
      )}
      {says && <p role="alert" className="text-disputed-deep">{says}</p>}
    </div>
  );
}
