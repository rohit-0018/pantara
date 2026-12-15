"use client";
// Payment links (Checklist 25: a new business takes money from its own customers). First a Stripe account of the company's own for selling,
// set up on Stripe's pages; then links, each one item at one price, to send or put on the website. The money goes to the company's Stripe
// account: Pantara takes nothing and never holds it.
import { fmt } from "@/core/money";
import { Field, Input, Select } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { ActButton } from "@/ui/ActButton";
import { CONNECT_COUNTRIES } from "@/core/connect-countries";
import { openSellingAction, makePaymentLinkAction, endPaymentLinkAction } from "@/app/_actions/money";
import type { PaymentLinkRow } from "../links-queries";

type Gate = { ok: true } | { ok: false; why: string };
const SELL = ["GBP", "EUR", "USD"] as const;

export function PaymentLinks({ state, country, links, gate, currency, off }: { state: "none" | "pending" | "ready"; country: string | null; links: PaymentLinkRow[]; gate: Gate; currency: string; /** card payments are not switched on on this host */ off: boolean }) {
  if (off) return <p className="text-[13.5px] text-ink-2">Card payments through Stripe are not switched on here, so payment links cannot be made yet.</p>;
  return (
    <div className="grid gap-6 min-w-0">
      {state !== "ready" ? (
        <section aria-label="Taking card payments" className="rounded-[20px] bg-surface p-5 grid gap-3 max-w-[560px]">
          <h2 className="font-sans font-[650] text-[17px]">{state === "none" ? "Take card payments" : "Finish on Stripe"}</h2>
          <p className="text-[13.5px] text-ink-2">{state === "none"
            ? "A Stripe account of your own for selling: your customers pay on Stripe, the money goes to you, and Stripe charges you its own card fees. It takes a few minutes on Stripe's pages."
            : "Stripe has a few more details to check before it takes card payments for you."}</p>
          <ActForm gate={gate} action={openSellingAction} submit={state === "none" ? "Set up on Stripe" : "Finish on Stripe"} className="grid gap-2">
            <Field label="Country"><Select name="country" defaultValue={country ?? "GB"}>{Object.entries(CONNECT_COUNTRIES).map(([c, name]) => <option key={c} value={c}>{name}</option>)}</Select></Field>
          </ActForm>
        </section>
      ) : (
        <section aria-label="Make a payment link" className="rounded-[20px] bg-surface p-5 grid gap-3 max-w-[560px]">
          <h2 className="font-sans font-[650] text-[17px]">Make a payment link</h2>
          <ActForm gate={gate} action={makePaymentLinkAction} submit="Make the link" className="grid gap-3">
            <Field label="What it is for"><Input name="title" required minLength={2} maxLength={120} placeholder="A 60-minute consultation" /></Field>
            <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
              <Field label="Price"><Input name="amount" required inputMode="decimal" placeholder="45.00" /></Field>
              <Field label="Currency"><Select name="currency" defaultValue={(SELL as readonly string[]).includes(currency) ? currency : "GBP"}>{SELL.map((c) => <option key={c} value={c}>{c}</option>)}</Select></Field>
            </div>
          </ActForm>
        </section>
      )}
      {links.length > 0 && (
        <section aria-label="Your payment links" className="grid gap-2">
          <h2 className="font-sans font-[650] text-[17px]">Your payment links</h2>
          <ul className="grid gap-2">{links.map((l) => (
            <li key={l.id} className="rounded-[16px] bg-surface px-4 py-3 grid gap-1.5 min-w-0">
              <span className="text-[13.5px] font-semibold break-words">{l.title} · {fmt(l.amount, l.currency)}{l.active ? "" : " · ended"}</span>
              {l.active && <a href={l.url} target="_blank" rel="noreferrer" className="text-[12.5px] text-ink-2 underline underline-offset-2 break-all">{l.url}</a>}
              {l.active && gate.ok && <div><ActButton action={endPaymentLinkAction} fields={{ linkId: l.id }} confirm="Stop this link taking payments?">End the link</ActButton></div>}
            </li>
          ))}</ul>
        </section>
      )}
    </div>
  );
}
