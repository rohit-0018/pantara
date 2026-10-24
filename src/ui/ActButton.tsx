"use client";
// One act behind one button, for a place inside another form where a nested <form> cannot go (the joining wizard's saved CV).
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Outcome } from "@/core/act";
import { OP_FIELD, AS_FIELD } from "@/core/op-field";
import { Button } from "./prim";
import { newOp, type FormAction } from "./ActForm";
import { useFormCompany } from "./FormCompany";
import { SAID_EVENT } from "./LastSaid";

export function ActButton({ action, fields, children, confirm }: { action: FormAction; fields: Record<string, string>; children: string; confirm?: string }) {
  const [armed, setArmed] = useState(false);
  const [said, setSaid] = useState<Outcome | null>(null);
  const [pending, start] = useTransition();
  const as = useFormCompany();
  const router = useRouter();

  const run = () => {
    if (pending) return;
    if (confirm && !armed) { setArmed(true); return; }
    const d = new FormData();
    for (const [k, v] of Object.entries(fields)) d.set(k, v);
    d.set(OP_FIELD, newOp());
    d.set(AS_FIELD, as);
    start(async () => {
      const out: Outcome = await action(null, d).catch(() => ({ ok: false as const, refused: true as const, says: "That did not go through. Check your connection and try again.", code: "network" }));
      setArmed(false); setSaid(out);
      if (out.ok) { window.dispatchEvent(new CustomEvent(SAID_EVENT, { detail: out.says })); router.refresh(); } // the row goes with the refresh; the sentence stays
    });
  };

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      {armed && <span role="alert" className="text-[13px] font-semibold text-disputed-deep">{confirm}</span>}
      <Button type="button" size="sm" tone={armed ? "danger" : "line"} onClick={run} aria-disabled={pending || undefined} aria-busy={pending || undefined}>{armed ? `Yes, ${children.toLowerCase()}` : children}</Button>
      {armed && <Button type="button" size="sm" tone="quiet" onClick={() => setArmed(false)}>Keep it</Button>}
      {said && !said.ok && <span role="alert" className="basis-full text-[13px] text-disputed-deep">{said.says}</span>}
    </span>
  );
}
