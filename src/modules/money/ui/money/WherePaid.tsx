// Payouts: what is ready to pay out and the one form that asks for it, the accounts it can go to, a new account behind one quiet
// control, and what you have asked for (legacy/src/components/WhereYouArePaid.tsx). Every form keeps its act and its gate.
import Link from "next/link";
import { fmt } from "@/core/money";
import { currenciesOn } from "@/core/rail-words";
import { fmtDate, type Fmt } from "@/core/when";
import { Money } from "@/ui/proto";
import { Field, Input, Select } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { stateWord } from "@/ui/labels";
import { CONNECT_COUNTRIES } from "@/core/connect-countries";
import { addDestinationAction, connectStripeAction, removeDestinationAction, requestPayoutAction } from "@/app/_actions/money";
import type { MoneyBoard } from "../../money-queries";
import "./money-depth.css";

type Gate = { ok: true } | { ok: false; why: string };
const sums = (by: Record<string, bigint>) => Object.entries(by).filter(([, v]) => v !== 0n).map(([c, v]) => fmt(v, c)).join(" and ");
const PAYOUT_TONE: Record<string, string> = { failed: "var(--color-disputed-deep)", settled: "var(--color-verified-deep)" };
const card = "rounded-[20px] bg-surface p-5 md:p-6 grid gap-3 content-start text-ink min-w-0";

/** The company's own Stripe account, where released card money goes by itself (money.connectStripe): none, being filled in, or paying. */
function StripePays({ dest, gate, removeGate, primary }: { dest: MoneyBoard["destinations"][number] | undefined; gate: Gate; removeGate: Gate | undefined; primary: boolean }) {
  const at = Object.entries(CONNECT_COUNTRIES).find(([, name]) => dest?.label === `Stripe, ${name}`)?.[0] ?? "GB";
  return (
    <div className={card} data-stripe={dest?.verified_at ? "ready" : dest ? "started" : "none"}>
      <h3 className="text-[15px] font-semibold">{dest?.verified_at ? "Stripe pays you" : "Get paid by Stripe"}</h3>
      <p className="text-[13.5px] text-ink-2">{dest?.verified_at ? "Released jobs go to your Stripe account, then your bank." : dest ? "Stripe is checking your details; this can take a minute." : "Needed to be paid for jobs funded by card."}</p>
      {dest?.verified_at ? (
        <div className="flex gap-3 flex-wrap items-center">
          <a href="https://connect.stripe.com/express_login" target="_blank" rel="noopener noreferrer" className="inline-flex items-center h-11 px-5 rounded-full border border-line text-[13.5px] font-semibold hover:border-ink/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">Open Stripe</a>
          <ActForm gate={removeGate} action={removeDestinationAction} submit="Remove" tone="line" className="[&>div]:mt-0" follow={false} confirm="Remove this Stripe account? Card jobs cannot pay you until you set one up again."><input type="hidden" name="destinationId" value={dest.id} /></ActForm>
        </div>
      ) : (
        <ActForm gate={gate} action={connectStripeAction} submit={dest ? "Finish on Stripe" : "Set up Stripe"} tone={primary ? "brand" : "dark"} className="grid gap-2">
          <Field label="Country"><Select name="country" defaultValue={at}>{Object.entries(CONNECT_COUNTRIES).map(([c, name]) => <option key={c} value={c}>{name}</option>)}</Select></Field>
        </ActForm>
      )}
    </div>
  );
}

export function WherePaid({ d: board, tz, canManage, gates: every, primary, stripe = false }: { /** the host pays companies by Stripe */ stripe?: boolean; d: MoneyBoard; tz: Fmt | string; canManage: boolean; gates: { remove: Gate[]; add: Gate; request: Gate }; /** the page has no other bright button in view */ primary: boolean }) {
  // a Stripe account is paid by itself: it has its own card and is no choice in the payout form
  const own = board.destinations.find((x) => x.rail === "stripe"), bank = board.destinations.flatMap((x, i) => (x.rail === "stripe" ? [] : [i]));
  const d = { ...board, destinations: bank.map((i) => board.destinations[i]!) }, gates = { ...every, remove: bank.map((i) => every.remove[i]!) };
  const avail = Object.entries(d.available).filter(([, v]) => v > 0n);
  const owes = Object.entries(d.available).filter(([, v]) => v < 0n); // after a chargeback: owed, never shown as a minus to pay out (27 M-7)
  const asked = sums(d.payoutsRequested);
  // a card hold refunded whole goes back by Stripe with no payout row; listed beside the shares a split sent back (QA 2026-12-12 #31)
  const cardBack = [...d.payouts.filter((p) => p.masked === "card"), ...d.refunds.filter((h) => h.iAmPayer && h.rail === "stripe" && !h.rail_release_ref?.startsWith("chargeback:"))
    .map((h) => ({ id: h.id, amount: h.amount, currency: h.currency, state: h.refundPending ? "requested" : "settled", rail_ref: h.rail_release_ref, error: null, created_at: h.released_at ?? h.created_at, label: `The card that paid ${h.code}`, masked: "card" }))];
  const addForm = (
    <ActForm gate={gates.add} action={addDestinationAction} submit="Add the account" tone="line" className="grid gap-2">
      <Field label="Name it"><Input name="label" maxLength={80} required /></Field>
      <Field label="Currency"><Select name="currency" defaultValue="GBP">{currenciesOn().map((c) => <option key={c}>{c}</option>)}</Select></Field>
      <Field label="Account details (sort code and account number, or IBAN; for USDC, your wallet address on Arbitrum)"><Input name="details" maxLength={200} required /></Field>
      <input type="hidden" name="rail" value="manual" />
    </ActForm>
  );
  return (
    // 2026-12-07 (the owner: "kinda hard to understand this page"): the balance and the form that pays it out in one card; beside it the
    // accounts it can go to and what you have asked for; no paragraph explaining the balance
    <section id="payouts" aria-labelledby="payouts-h" className="grid gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] items-start scroll-mt-20">
      <div className={card}>
        <h2 id="payouts-h" className="text-[13px] font-semibold text-ink-2">Ready to pay out</h2>
        <div className="flex gap-4 flex-wrap items-baseline">{avail.length ? avail.map(([c, v]) => <Money key={c} minor={v} currency={c} size={44} weight={800} />) : <Money minor={0n} currency={d.lead?.currency ?? "GBP"} size={44} weight={800} />}</div>
        {asked && <p className="text-[13px] text-ink-2">{asked} already asked for</p>}
        {owes.length > 0 && <p className="rounded-[12px] bg-brand-soft text-brand-ink px-3.5 py-2.5 text-[13px] font-semibold">You owe {owes.map(([c, v]) => fmt(-v, c)).join(" and ")} after a chargeback. Payouts wait until it is cleared.</p>}
        <div className="pt-3 mt-1 border-t border-line grid gap-2">
          {!canManage ? <p className="text-[13.5px] text-ink-2">Only an owner can pay money out.</p>
            : d.destinations.length === 0 ? <p className="text-[13.5px] text-ink-2">Add a bank account to pay out to.</p>
            : <ActForm gate={gates.request} action={requestPayoutAction} submit="Pay out" tone={primary ? "brand" : "dark"} className="grid gap-2">
                <Field label="To"><Select name="destinationId">{d.destinations.map((x) => <option key={x.id} value={x.id}>{x.label} · {x.currency}</option>)}</Select></Field>
                <Field label="Amount"><Input name="amount" inputMode="decimal" required /></Field>
              </ActForm>}
        </div>
      </div>
      <div className="grid gap-4 min-w-0">
        {(stripe || own) && canManage && <StripePays dest={own} gate={every.add} removeGate={every.remove[board.destinations.findIndex((x) => x.rail === "stripe")]} primary={primary && bank.length === 0} />}
        <div className={card}>
          <h3 className="text-[15px] font-semibold">Bank accounts <span className="text-ink-3 tabular-nums">{d.destinations.length}</span></h3>
          {d.destinations.length > 0 ? (
            <ul className="grid">{d.destinations.map((x, i) => (
              <li key={x.id} className="m-row flex items-center justify-between gap-3 flex-wrap py-2.5 border-b border-line last:border-0">
                <span className="grid gap-0.5 min-w-0"><span className="text-[14px] font-semibold">{x.label}</span><span className="text-[12.5px] text-ink-2"><span className="font-semibold tabular-nums">{x.masked}</span> · {x.currency} · {stateWord("rail", x.rail)}</span></span>
                {canManage && <ActForm gate={gates.remove[i]} action={removeDestinationAction} submit="Remove" tone="line" className="[&>div]:mt-0" follow={false}><input type="hidden" name="destinationId" value={x.id} /></ActForm>}
              </li>
            ))}</ul>
          ) : <p className="text-[13.5px] text-ink-2">None yet.</p>}
          {canManage && (d.destinations.length === 0 ? addForm : (
            <details className="group">
              <summary className="btn-depth cursor-pointer list-none inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[13.5px] font-semibold text-ink outline outline-1 -outline-offset-1 outline-line transition-colors hover:bg-[color:var(--tint-brand)] [&::-webkit-details-marker]:hidden">+ Add an account</summary>
              <div className="pt-3">{addForm}</div>
            </details>
          ))}
        </div>
        {/* a card refund is the payer's own money going back, not a payout asked for (QA 2026-12-11) */}
        {([["Payouts asked for", d.payouts.filter((p) => p.masked !== "card")], ["Refunds to your card", cardBack]] as const).map(([title, rows]) => (title === "Payouts asked for" || rows.length > 0) && (
        <div key={title} className={card}>
          <h3 className="text-[15px] font-semibold">{title} <span className="text-ink-3 tabular-nums">{rows.length}</span></h3>
          {rows.length === 0 ? <p className="text-[13.5px] text-ink-2">None yet.</p> : (
            <ul className="grid">{rows.map((p) => (
              <li key={p.id} data-payout={p.state} className="m-row grid gap-x-3 gap-y-1 items-baseline py-2.5 border-b border-line last:border-0 text-[13px]" style={{ gridTemplateColumns: "auto minmax(0,1fr) auto" }}>
                <Money minor={p.amount} currency={p.currency} size={16} weight={800} />
                <span className="text-ink-2 min-w-0">{fmtDate(p.created_at, tz)} · to {p.label}{p.rail_ref && <> · {p.rail_ref}</>}{p.error && <> · {p.error}</>}</span>
                <span className="text-[12px] font-bold" style={{ color: PAYOUT_TONE[p.state] ?? "var(--color-ink-2)" }}>{p.masked === "card" ? (p.state === "requested" ? "On its way" : "Refunded") : stateWord("payout", p.state)}</span>
              </li>
            ))}</ul>
          )}
        </div>))}
        <Link href="/help" className="justify-self-start text-[13px] font-semibold text-ink-2 underline underline-offset-4 hover:text-ink">Something wrong? Get help</Link>
      </div>
    </section>
  );
}
