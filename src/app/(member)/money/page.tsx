import { fmtDate } from "@/core/when";
import Link from "next/link";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed, sayOnce } from "@/core/authz";
import { fmt, CURRENCIES } from "@/core/money";
import { dashboard, type HoldRow } from "@/modules/money/queries";
import { Room, Display, Lead, Card, Meta, Pill, Mono, Figure, Field, Input, Select } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { EmptyState } from "@/ui/EmptyState";
import { fundHoldAction, addDestinationAction, removeDestinationAction, requestPayoutAction } from "@/app/_actions/money";
import { HoldList } from "@/modules/money/ui/HoldList";
import { stateWord } from "@/ui/labels";

export const metadata = { title: "Money" };

const sums = (by: Record<string, bigint>) => Object.entries(by).map(([c, v]) => fmt(v, c)).join(" · ") || "—";

export default async function Money() {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/money");
  if (!actor.companyId) redirect("/settings");
  const d = await dashboard(actor.companyId);
  const canManage = allowed(actor, "company.manage_members", null);
  const tz = actor.settings;
  const unfunded = d.toFund;
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const gate = sayOnce(canAct); // the viewer reads the reason once on this page
  return (
    <div className="grid gap-5 pt-2">
      <Room>
        <Display>Money</Display>
        <Lead className="mt-2">Held money sits with the payment provider, or with Pantara when paid by bank transfer, until both sides confirm. Every figure opens the jobs behind it.</Lead>
        <div className="grid md:grid-cols-5 gap-4 mt-6">
          <a href="#fund"><Figure value={sums(d.direction.toFund)} label="To fund now" n={d.toFund.length} source="jobs" /></a>
          <a href="#paid-in"><Figure value={sums(d.direction.paidIn)} label="Paid in, waiting" n={d.paidIn.length} source="jobs" /></a>
          <a href="#held-for-you"><Figure value={sums(d.direction.heldForYou)} label="Held for you" n={d.heldForYou.length} source="jobs" /></a>
          <a href="#settled"><Figure value={sums(d.direction.received)} label="Received" n={d.received.length} source="jobs" /></a>
          <a href="#settled"><Figure value={sums(d.direction.paidOut)} label="Paid out" n={d.paidOut.length} source="jobs" /></a>
        </div>
      </Room>
      {d.holds.length === 0 && d.invoices.length === 0 && <EmptyState title="Nothing has moved yet" what="When a job you posted is accepted, the hold shows here to fund. When a job you hold is confirmed, the release shows here." next={{ label: "Open the market", href: "/market" }} />}
      {unfunded.length > 0 && (
        <Room tone="soft" id="fund">
          <Meta>Waiting for your funding</Meta>
          <div className="grid gap-2 mt-3">{unfunded.map((h: HoldRow) => (
            <Card key={h.id} tone="paper" className="py-3 flex items-center justify-between gap-3 flex-wrap text-[13.5px]">
              <div><Mono>{h.code}</Mono> · <Link className="font-semibold hover:underline" href={`/jobs/${h.code}`}>{h.title}</Link> · {fmt(h.amount, h.currency)} · held by {h.payee_name ?? "nobody yet"}{h.rail_ref && <div className="text-ink-3 text-[12.5px]">Quote <Mono>{h.rail_ref}</Mono> on the transfer; an operator confirms receipt.</div>}</div>
              <ActForm gate={gate()} action={fundHoldAction} submit={h.rail_ref ? "Show instructions again" : h.rail === "stripe" ? "Fund it · pay by card" : h.rail === "usdc" ? "Fund it · USDC instructions" : "Fund it · bank transfer details"} tone="brand" follow={false}><input type="hidden" name="holdId" value={h.id} /></ActForm>
            </Card>
          ))}</div>
        </Room>
      )}
      <HoldList id="paid-in" title="Paid in, waiting on confirmation or a dispute" rows={d.paidIn} tz={tz} empty="You have no money in a hold right now." />
      <HoldList id="held-for-you" title="Held for you, released when you both confirm" rows={d.heldForYou} tz={tz} empty="Nothing is held for you right now." />
      {d.refunds.length > 0 && <HoldList id="refunds" title="Refunds" rows={d.refunds} tz={tz} empty="" />}
      <HoldList id="settled" title="Settled: received and paid out" rows={d.settled} tz={tz} empty="Nothing has settled yet." />
      <Room id="payouts" as="section">
        <Meta>Payouts</Meta>
        <p className="text-[13.5px] text-ink-2 mt-2">Available to pay out: {sums(d.available)} (received so far, less {Object.keys(d.payoutsRequested).length ? `payouts already requested: ${sums(d.payoutsRequested)}` : "nothing requested yet"}). A destination pays out in its own currency only.</p>
        {d.destinations.length > 0 && <ul className="mt-3 grid gap-1 text-[13px]">{d.destinations.map((x) => <li key={x.id} className="flex items-center gap-3 flex-wrap"><span>{x.label} · {x.masked} · {x.currency} · {stateWord("rail", x.rail)}</span>{canManage.ok && <ActForm gate={gate()} action={removeDestinationAction} submit="Remove" tone="line" follow={false}><input type="hidden" name="destinationId" value={x.id} /></ActForm>}</li>)}</ul>}
        {canManage.ok ? (
          <div className="grid md:grid-cols-2 gap-4 mt-4">
            <ActForm gate={gate()} action={addDestinationAction} submit="Add destination" tone="line" className="grid gap-2">
              <Field label="Label"><Input name="label" maxLength={80} required /></Field>
              <Field label="Currency"><Select name="currency" defaultValue="GBP">{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</Select></Field>
              <Field label="Account details (sort code and account number, or IBAN)"><Input name="details" maxLength={200} required /></Field>
              <input type="hidden" name="rail" value="manual" />
            </ActForm>
            {d.destinations.length > 0 && (
              <ActForm gate={gate()} action={requestPayoutAction} submit="Request payout" tone="dark" className="grid gap-2">
                <Field label="To"><Select name="destinationId">{d.destinations.map((x) => <option key={x.id} value={x.id}>{x.label} · {x.currency}</option>)}</Select></Field>
                <Field label="Amount"><Input name="amount" inputMode="decimal" required /></Field>
              </ActForm>
            )}
          </div>
        ) : <p className="text-[12.5px] text-ink-3 mt-2">Only an owner moves money out or changes where it goes.</p>}
        {d.payouts.length > 0 && <ul className="mt-4 grid gap-1 text-[13px]">{d.payouts.map((p) => <li key={p.id}>{fmtDate(p.created_at, tz)} · {fmt(p.amount, p.currency)} → {p.label} <Pill>{stateWord("payout", p.state)}</Pill>{p.rail_ref && <> · {p.rail_ref}</>}</li>)}</ul>}
      </Room>
      <Room id="invoices" as="section">
        <Meta>Invoices</Meta>
        {d.invoices.length === 0 ? <p className="text-[13px] text-ink-3 mt-2">Issued automatically when a job settles.</p> : <ul className="mt-3 grid gap-1 text-[13px]">{d.invoices.map((i) => <li key={i.id}><Link className="underline" href={`/money/invoices/${i.number}`}><Mono>{i.number}</Mono></Link> · {i.kind === "fee" ? "platform fee" : i.code} · {fmt(i.amount, i.currency)} · {i.from_name ?? "Pantara"} → {i.to_name} <Pill>{stateWord("invoice", i.state)}</Pill></li>)}</ul>}
      </Room>
    </div>
  );
}
