"use client";
// Puts an unposted plan edit back: the Confirm of a proposal the server drew with the rows' old values and the plan's `at` after the edit.
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Outcome } from "@/core/act";
import { OP_FIELD, AS_FIELD } from "@/core/op-field";
import { useFormCompany } from "@/ui/FormCompany";
import { confirmProposalAction } from "@/app/_actions/agent";
import type { CardState } from "../ProposalCard";

export function UndoButton({ id, initial }: { id: string; initial: CardState | null }) {
  const as = useFormCompany();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [says, setSays] = useState<{ ok: boolean; says: string } | null>(initial && initial.state !== "pending" ? { ok: initial.state === "done", says: initial.says ?? (initial.state === "done" ? "Put back." : "Not done.") } : null);
  const run = () => start(async () => {
    const d = new FormData(); d.set("proposalId", id); d.set(OP_FIELD, crypto.randomUUID()); d.set(AS_FIELD, as);
    const o = (await confirmProposalAction(null, d)) as Outcome;
    setSays({ ok: o.ok, says: o.says });
    router.refresh();
  });
  // an undo no longer on offer (a newer change replaced it, it ran out, it was turned down) is simply not drawn: it read "Not done." in red
  // under every older receipt (2026-11-26)
  if (initial && (initial.state === "expired" || initial.state === "replaced" || initial.state === "declined")) return null;
  return says ? <span role="status" className={`text-[12.5px] ${says.ok ? "text-ink-2" : "text-disputed-deep"}`}>{says.says}</span>
    : <button type="button" disabled={pending} onClick={run} className="inline-flex items-center gap-1.5 h-7 px-3 rounded-full bg-sunk text-[12px] font-semibold text-ink whitespace-nowrap transition-colors hover:bg-line disabled:opacity-60 cursor-pointer"><svg aria-hidden width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 14 4 9l5-5" /><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" /></svg>{pending ? "Undoing…" : "Undo"}</button>;
}
