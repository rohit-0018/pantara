"use client";
// The operator's money forms (fix 2026-10-22), each saying what pressing it does before it is pressed. The acts are unchanged and stay the
// guard (operator only, amounts checked on the server); these only stop the easy mistakes: a receipt confirmed on the reference the page
// typed for you, a dispute decided on a choice made for you, a payout called settled by default.
import { useState } from "react";
import { ActForm } from "@/ui/ActForm";
import { Field, Input, Textarea } from "@/ui/prim";
import { Choice } from "@/ui/Switch";
import { possessive } from "@/ui/labels";
import { fmt, toMinor } from "@/core/money";
import { confirmReceiptAction, receiveLateAction, decideDisputeAction, recordPayoutAction } from "@/app/_actions/money";

// a bank keeps the letters of a reference and drops the rest as it pleases: compare those only
const plain = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "");

/** Confirm a transfer arrived: the reference is typed from the statement or the chain, never filled in from what was expected (design/08). */
/** `late`: the job ended before the money arrived, so recording it sends it straight back (money.receiveLate), never holds it. */
export function ReceiptForm({ holdId, expected, amount, currency, late = false }: { holdId: string; expected: string | null; amount: string; currency: string; late?: boolean }) {
  const [ref, setRef] = useState("");
  const off = !!expected && ref.trim().length > 3 && !plain(ref).includes(plain(expected));
  return (
    <ActForm action={late ? receiveLateAction : confirmReceiptAction} submit={late ? `It arrived: record ${fmt(amount, currency)} and send it back` : `Confirm ${fmt(amount, currency)} arrived`} tone="dark" className="grid gap-2 max-w-[560px]">
      <input type="hidden" name="holdId" value={holdId} />
      <Field label="Reference on the statement, or the transaction hash" hint={expected ? `Expected ${expected}. Type what it arrived with, not what was expected.` : "Type what it arrived with."}>
        <Input name="reference" value={ref} onChange={(e) => setRef(e.target.value)} required autoComplete="off" spellCheck={false} />
      </Field>
      {off && <p role="status" className="text-[12.5px] font-semibold text-disputed-deep">That is not the reference this payer was given. Confirm only if you are sure the money is theirs, for this job.</p>}
    </ActForm>
  );
}

type Side = { name: string };
/** Decide a dispute: nothing chosen until the operator chooses; a split says both shares; the press asks once more, since it cannot be undone. */
export function DisputeForm({ holdId, jobId, held, amount, currency, payee, payer }: {
  holdId?: string; jobId?: string; /** money is frozen on the job; without it the decision moves nothing */ held: boolean;
  amount: string; currency: string; payee: Side; payer: Side;
}) {
  const [decision, setDecision] = useState("");
  const [share, setShare] = useState("");
  const total = BigInt(amount);
  const minor = share.trim() ? toMinor(share) : null;
  const shareOk = minor !== null && minor > 0n && minor < total;
  const options = held
    ? [{ value: "release", label: `Release to ${payee.name}` }, { value: "refund", label: `Refund ${payer.name}` }, { value: "split", label: "Split" }]
    : [{ value: "release", label: `${possessive(payee.name)} account stands` }, { value: "refund", label: `${possessive(payer.name)} account stands` }];
  const says = !decision ? null
    : !held ? (decision === "release" ? "The job closes as delivered. No money moves." : "The job closes as not delivered. No money moves.")
    : decision === "release" ? `All ${fmt(total, currency)} goes to ${payee.name}, less Pantara's fee, into their balance.`
    : decision === "refund" ? `All ${fmt(total, currency)} goes back to ${payer.name}; you then send it under Refunds to send.`
    : shareOk ? `${payee.name} gets ${fmt(minor!, currency)} less Pantara's fee; the other ${fmt(total - minor!, currency)} goes into ${payer.name}'s Pantara balance.`
    : `Say ${possessive(payee.name)} share: more than nothing and less than the ${fmt(total, currency)} held.`;
  return (
    <ActForm action={decideDisputeAction} submit="Decide" tone="dark" className="grid gap-3"
      confirm={says && (decision !== "split" || shareOk) ? `${says} Both sides read your reason. This cannot be undone.` : undefined}>
      {holdId && <input type="hidden" name="holdId" value={holdId} />}
      {jobId && <input type="hidden" name="jobId" value={jobId} />}
      <div className="grid gap-1.5">
        <span className="text-[11.5px] uppercase tracking-[0.08em] font-semibold text-ink-3">Decision</span>
        <div onChange={(e) => setDecision((e.target as HTMLInputElement).value)}><Choice label="Decision" name="decision" value="" options={options} required /></div>
      </div>
      {decision === "split" && (
        <div className="grid sm:grid-cols-[220px_minmax(0,1fr)] gap-3 items-end">
          <Field label={`${possessive(payee.name)} share, ${currency}`}><Input name="payee" inputMode="decimal" value={share} onChange={(e) => setShare(e.target.value)} placeholder={`of ${fmt(total, currency)}`} required /></Field>
        </div>
      )}
      {says && <p className={`text-[13px] ${decision === "split" && !shareOk ? "text-disputed-deep font-semibold" : "text-ink-2"}`}>{says}</p>}
      <Field label="Reason (both sides read it)"><Textarea name="reason" rows={3} className="min-h-[84px]" required /></Field>
    </ActForm>
  );
}

const PAYOUT_STATES = [{ value: "sent", label: "Sent, not arrived yet" }, { value: "settled", label: "Arrived" }, { value: "failed", label: "Failed: nothing left us" }];
/** Record what happened to a payout: chosen, never assumed; a payout already sent can only arrive or fail. */
export function PayoutForm({ payoutId, state }: { payoutId: string; state: string }) {
  const [pick, setPick] = useState("");
  const options = state === "sent" ? PAYOUT_STATES.filter((s) => s.value !== "sent") : PAYOUT_STATES;
  return (
    <ActForm action={recordPayoutAction} submit={pick === "failed" ? "Record it failed" : pick === "settled" ? "Record it arrived" : pick === "sent" ? "Record it sent" : "Record"} tone="dark" className="grid gap-3 max-w-[640px]">
      <input type="hidden" name="payoutId" value={payoutId} />
      <div className="grid gap-1.5">
        <span className="text-[11.5px] uppercase tracking-[0.08em] font-semibold text-ink-3">What happened</span>
        <div onChange={(e) => setPick((e.target as HTMLInputElement).value)}><Choice label="What happened to the payout" name="state" value="" options={options} required /></div>
      </div>
      <Field label={pick === "failed" ? "Why it failed" : "Transfer reference"}><Input name="reference" required autoComplete="off" /></Field>
    </ActForm>
  );
}
