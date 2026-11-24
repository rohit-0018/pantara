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
  return (
    <div className="grid gap-1 rounded-[12px] bg-delivered-room/60 px-3 py-2 text-[12px] text-ink-2">
      {source ? <p>Estimate, from {href ? <a href={href} target="_blank" rel="noopener noreferrer" className="font-semibold text-ink underline underline-offset-2 break-all">{source}</a> : <b className="font-semibold text-ink">{source}</b>}</p> : <p>An estimate: no finished job like this to price it from yet.</p>}
      {settled && (
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span>Settled work now says <b className="font-semibold text-ink">{settled}</b></span>
          {edit && <button type="button" disabled={pending} onClick={use} className="btn-depth btn-dark h-7 px-3 rounded-full bg-ink text-paper text-[12px] font-semibold hover:opacity-90 disabled:opacity-60">{pending ? "Using it…" : "Use it"}</button>}
        </p>
      )}
      {says && <p role="alert" className="text-disputed-deep">{says}</p>}
    </div>
  );
}
