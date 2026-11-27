// Payouts: what is ready to pay out and the one form that asks for it, the accounts it can go to, a new account behind one quiet
// control, and what you have asked for (legacy/src/components/WhereYouArePaid.tsx). Every form keeps its act and its gate.
import Link from "next/link";
import { fmt } from "@/core/money";
import { currenciesOn } from "@/core/rail-words";
import { fmtDate, type Fmt } from "@/core/when";
import { Label, Money } from "@/ui/proto";
import { Field, Input, Select } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { stateWord } from "@/ui/labels";
import { addDestinationAction, removeDestinationAction, requestPayoutAction } from "@/app/_actions/money";
import type { MoneyBoard } from "../../money-queries";
import { MONEY_HUE } from "./tones";
import { Tilt } from "@/ui/fx/Tilt";
import "./money-depth.css";

type Gate = { ok: true } | { ok: false; why: string };
const sums = (by: Record<string, bigint>) => Object.entries(by).filter(([, v]) => v !== 0n).map(([c, v]) => fmt(v, c)).join(" and ");
const PAYOUT_TONE: Record<string, string> = { failed: "var(--color-disputed-deep)", settled: "var(--color-verified-deep)" };
const card = "rounded-[20px] bg-surface p-5 md:p-6 grid gap-3 content-start text-ink min-w-0";

export function WherePaid({ d, tz, canManage, gates, primary }: { d: MoneyBoard; tz: Fmt | string; canManage: boolean; gates: { remove: Gate[]; add: Gate; request: Gate }; /** the page has no other bright button in view */ primary: boolean }) {
  const avail = Object.entries(d.available).filter(([, v]) => v > 0n);
  const owes = Object.entries(d.available).filter(([, v]) => v < 0n); // after a chargeback: owed, never shown as a minus to pay out (27 M-7)
  const asked = sums(d.payoutsRequested);
  const addForm = (
    <ActForm gate={gates.add} action={addDestinationAction} submit="Add the account" tone="line" className="grid gap-2">
      <Field label="Name it"><Input name="label" maxLength={80} required /></Field>
      <Field label="Currency"><Select name="currency" defaultValue="GBP">{currenciesOn().map((c) => <option key={c}>{c}</option>)}</Select></Field>
      <Field label="Account details (sort code and account number, or IBAN; for USDC, your wallet address on Arbitrum)"><Input name="details" maxLength={200} required /></Field>
      <input type="hidden" name="rail" value="manual" />
    </ActForm>
  );
  return (
    <section id="payouts" aria-labelledby="payouts-h" className="grid gap-4 scroll-mt-20">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-stretch">
        <Tilt max={3} className="h-full min-w-0"><div className="m-hero rounded-[24px] p-6 md:p-7 grid gap-2 content-start h-full" style={{ color: MONEY_HUE.deep }}>
          <span aria-hidden className="absolute inset-0 fx-sheen" />
          <h2 id="payouts-h" className="font-display font-[800] text-[22px] tracking-[-0.03em]">Ready to pay out</h2>
          <div className="flex gap-4 flex-wrap items-baseline">{avail.length ? avail.map(([c, v]) => <Money key={c} minor={v} currency={c} size={56} weight={800} />) : <Money minor={0n} currency={d.lead?.currency ?? "GBP"} size={56} weight={800} />}</div>
          {owes.length > 0 && <p className="text-[14px] font-semibold leading-[1.45]">You owe {owes.map(([c, v]) => fmt(-v, c)).join(" and ")} after a chargeback. Payouts in {owes.length > 1 ? "those currencies" : owes[0]![0]} wait until your balance is back above zero; work paid to you clears it first.</p>}
          <p className="text-[13.5px] leading-[1.45]">What is yours in Pantara: paid to you, and any share of a split credited back{asked ? <>, less {asked} you have already asked for</> : ""}. Each account pays out in its own currency.</p>
        </div></Tilt>
        <div className={card}>
          <Label>Send it to your bank</Label>
          {!canManage ? <p className="text-[13.5px] text-ink-2">Only an owner moves money out or changes where it goes.</p>
            : d.destinations.length === 0 ? <p className="text-[13.5px] text-ink-2">Add the account it should go to first, below.</p>
            : <ActForm gate={gates.request} action={requestPayoutAction} submit="Request payout" tone={primary ? "brand" : "dark"} className="grid gap-2">
                <Field label="To"><Select name="destinationId">{d.destinations.map((x) => <option key={x.id} value={x.id}>{x.label} · {x.currency}</option>)}</Select></Field>
                <Field label="Amount"><Input name="amount" inputMode="decimal" required /></Field>
              </ActForm>}
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-2 items-start">
        <div className={card}>
          <Label>Your accounts · {d.destinations.length}</Label>
          {d.destinations.length > 0 ? (
            <ul className="grid">{d.destinations.map((x, i) => (
              <li key={x.id} className="m-row flex items-center justify-between gap-3 flex-wrap py-2.5 border-b border-line-2 last:border-0">
                <span className="grid gap-0.5 min-w-0"><span className="text-[14px] font-semibold">{x.label}</span><span className="text-[12.5px] text-ink-2"><span className="font-semibold tabular-nums">{x.masked}</span> · {x.currency} · {stateWord("rail", x.rail)}</span></span>
                {canManage && <ActForm gate={gates.remove[i]} action={removeDestinationAction} submit="Remove" tone="line" className="[&>div]:mt-0" follow={false}><input type="hidden" name="destinationId" value={x.id} /></ActForm>}
              </li>
            ))}</ul>
          ) : <p className="text-[13.5px] text-ink-2">No account yet, so nothing can be paid out.</p>}
          {canManage && (d.destinations.length === 0 ? addForm : (
            <details className="group">
              <summary className="cursor-pointer text-[13.5px] font-semibold list-none inline-flex items-center gap-1.5 rounded-full border border-line px-4 py-2 hover:bg-sunk">+ Add an account</summary>
              <div className="pt-3">{addForm}</div>
            </details>
          ))}
        </div>
        <div className={card}>
          <Label>What you have asked for · {d.payouts.length}</Label>
          {d.payouts.length === 0 ? <p className="text-[13.5px] text-ink-2">No payout asked for yet.</p> : (
            <ul className="grid">{d.payouts.map((p) => (
              <li key={p.id} data-payout={p.state} className="m-row grid gap-x-3 gap-y-1 items-baseline py-2.5 border-b border-line-2 last:border-0 text-[13px]" style={{ gridTemplateColumns: "auto minmax(0,1fr) auto" }}>
                <Money minor={p.amount} currency={p.currency} size={17} weight={800} />
                <span className="text-ink-2 min-w-0">{fmtDate(p.created_at, tz)} · to {p.label}{p.rail_ref && <> · {p.rail_ref}</>}{p.error && <> · {p.error}</>}</span>
                <span className="text-[12px] font-bold" style={{ color: PAYOUT_TONE[p.state] ?? "var(--color-ink-2)" }}>{stateWord("payout", p.state)}</span>
              </li>
            ))}</ul>
          )}
        </div>
      </div>
      <p className="text-[12.5px] text-ink-2">If a figure here is wrong, or money has not arrived, <Link href="/help" className="underline underline-offset-2">this is how you reach a person</Link>.</p>
    </section>
  );
}
