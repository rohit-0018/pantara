// Where you are paid: what is available, the destinations it can go to, the asks already made, and the door to a person
// (legacy/src/components/WhereYouArePaid.tsx). Every form keeps its act and its gate; the page hands the gates in reading order.
import Link from "next/link";
import { fmt, CURRENCIES } from "@/core/money";
import { fmtDate, type Fmt } from "@/core/when";
import { PRoom, Label, H, Money } from "@/ui/proto";
import { Field, Input, Select } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { stateWord } from "@/ui/labels";
import { addDestinationAction, removeDestinationAction, requestPayoutAction } from "@/app/_actions/money";
import type { MoneyBoard } from "../../money-queries";
import { MONEY_HUE } from "./tones";

type Gate = { ok: true } | { ok: false; why: string };
const sums = (by: Record<string, bigint>) => Object.entries(by).map(([c, v]) => fmt(v, c)).join(" · ") || "—";
const PAYOUT_TONE: Record<string, string> = { failed: "var(--color-disputed-deep)", settled: "var(--color-verified-deep)" };

export function WherePaid({ d, tz, canManage, gates }: { d: MoneyBoard; tz: Fmt | string; canManage: boolean; gates: { remove: Gate[]; add: Gate; request: Gate } }) {
  const avail = Object.entries(d.available).filter(([, v]) => v !== 0n);
  return (
    <PRoom id="payouts" tone="hue" hue={MONEY_HUE} className="grid gap-5 scroll-mt-20">
      <div className="grid gap-2">
        <Label tone={MONEY_HUE.deep}>Where you are paid</Label>
        <H>Payouts</H>
        {avail.length > 0 && <div className="flex gap-4 flex-wrap mt-1">{avail.map(([c, v]) => <Money key={c} minor={v} currency={c} size={34} weight={800} />)}</div>}
        <p className="text-[13.5px] max-w-[70ch]">Available to pay out: {sums(d.available)} (received so far, less {Object.keys(d.payoutsRequested).length ? `payouts already requested: ${sums(d.payoutsRequested)}` : "nothing requested yet"}). A destination pays out in its own currency only.</p>
      </div>
      {d.destinations.length > 0 ? (
        <ul className="grid gap-2 sm:grid-cols-2">{d.destinations.map((x, i) => (
          <li key={x.id} className="rounded-[20px] bg-surface p-4 flex items-center justify-between gap-3 flex-wrap text-ink">
            <span className="grid gap-0.5 min-w-0"><span className="text-[14px] font-semibold">{x.label}</span><span className="text-[12.5px] text-ink-2"><span className="font-mono">{x.masked}</span> · {x.currency} · {stateWord("rail", x.rail)}</span></span>
            {canManage && <ActForm gate={gates.remove[i]} action={removeDestinationAction} submit="Remove" tone="line" follow={false}><input type="hidden" name="destinationId" value={x.id} /></ActForm>}
          </li>
        ))}</ul>
      ) : <p className="text-[13.5px]">There is nowhere for finished work to be paid to yet. Name a destination and payouts can go to it.</p>}
      {canManage ? (
        <div className="grid md:grid-cols-2 gap-3">
          <div className="rounded-[20px] bg-surface p-5 text-ink">
            <ActForm gate={gates.add} action={addDestinationAction} submit="Add destination" tone="line" className="grid gap-2">
              <Field label="Label"><Input name="label" maxLength={80} required /></Field>
              <Field label="Currency"><Select name="currency" defaultValue="GBP">{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</Select></Field>
              <Field label="Account details (sort code and account number, or IBAN)"><Input name="details" maxLength={200} required /></Field>
              <input type="hidden" name="rail" value="manual" />
            </ActForm>
          </div>
          {d.destinations.length > 0 && (
            <div className="rounded-[20px] bg-surface p-5 text-ink">
              <ActForm gate={gates.request} action={requestPayoutAction} submit="Request payout" tone="dark" className="grid gap-2">
                <Field label="To"><Select name="destinationId">{d.destinations.map((x) => <option key={x.id} value={x.id}>{x.label} · {x.currency}</option>)}</Select></Field>
                <Field label="Amount"><Input name="amount" inputMode="decimal" required /></Field>
              </ActForm>
            </div>
          )}
        </div>
      ) : <p className="text-[12.5px]">Only an owner moves money out or changes where it goes.</p>}
      {d.payouts.length > 0 && (
        <div className="rounded-[20px] bg-surface p-5 grid gap-2 text-ink">
          <Label>What you have asked for</Label>
          <ul className="grid">{d.payouts.map((p) => (
            <li key={p.id} data-payout={p.state} className="grid gap-x-3 gap-y-1 items-baseline py-2 border-b border-line-2 last:border-0 text-[13px]" style={{ gridTemplateColumns: "auto minmax(0,1fr) auto" }}>
              <Money minor={p.amount} currency={p.currency} size={14} weight={800} />
              <span className="text-ink-2 min-w-0">{fmtDate(p.created_at, tz)} · to {p.label}{p.rail_ref && <> · {p.rail_ref}</>}{p.error && <> · {p.error}</>}</span>
              <span className="text-[12px] font-bold" style={{ color: PAYOUT_TONE[p.state] ?? "var(--color-ink-2)" }}>{stateWord("payout", p.state)}</span>
            </li>
          ))}</ul>
        </div>
      )}
      <p className="text-[12.5px]">If a figure here is wrong, or money has not arrived, <Link href="/help" className="underline underline-offset-2">this is how you reach a person</Link>.</p>
    </PRoom>
  );
}
