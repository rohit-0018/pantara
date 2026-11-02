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
  return says ? <span role="status" className={`text-[12.5px] ${says.ok ? "text-ink-2" : "text-disputed-deep"}`}>{says.says}</span>
    : <button type="button" disabled={pending} onClick={run} className="text-[12.5px] font-semibold text-ink underline underline-offset-2 hover:no-underline disabled:opacity-60">{pending ? "Undoing…" : "Undo"}</button>;
}
