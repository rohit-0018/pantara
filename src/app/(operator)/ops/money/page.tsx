import { viewer } from "@/core/session";
import { fmtDateTime } from "@/core/when";
import Link from "next/link";
import { fmt } from "@/core/money";
import { opsMoney } from "@/modules/money/queries";
import { pendingPlans } from "@/modules/admin/queries";
import { activateSubscriptionAction } from "@/app/_actions/premium";
import { Room, Display, Lead, Card, Meta, Mono, Pill, Field, Input, Select, Textarea } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { confirmReceiptAction, recordReleaseAction, recordRefundAction, decideDisputeAction, recordPayoutAction } from "@/app/_actions/money";
import { stateWord } from "@/ui/labels";

export const metadata = { title: "Money queue" };

export default async function OpsMoney() {
  const when = (await viewer())?.settings; // the operator reads dates in their own zone and format too
  const [q, plans] = await Promise.all([opsMoney(), pendingPlans()]);
  const Row = ({ h, children }: { h: (typeof q.receipts)[number]; children: React.ReactNode }) => (
    <Card tone="sunk" className="py-3 text-[13.5px] flex items-start justify-between gap-3 flex-wrap">
      <div><Mono>{h.code}</Mono> · <Link className="underline" href={`/jobs/${h.code}`}>{h.title}</Link> · {fmt(h.amount, h.currency)}{h.payeeMinor !== null && <> (payee {fmt(h.payeeMinor, h.currency)})</>} · {h.payer_name} → {h.payee_name ?? "—"} · {stateWord("rail", h.rail)}{h.rail_ref && <> · ref <Mono>{h.rail_ref}</Mono></>}{h.decision_reason && <div className="text-ink-2 mt-1">{h.decision_reason}</div>}</div>
      {children}
    </Card>
  );
  return (
    <div className="grid gap-5">
      <Room><Display>Money queue</Display><Lead className="mt-2">What has to be done by hand for bank transfers and USDC, and what card payments are waiting on. Every entry you record is audited.</Lead></Room>
      <Room><Meta>Receipts to confirm · {q.receipts.length}</Meta>{q.receipts.length === 0 ? <p className="text-[13px] text-ink-3 mt-2">None.</p> : <div className="grid gap-2 mt-3">{q.receipts.map((h) => <Row key={h.id} h={h}><ActForm action={confirmReceiptAction} submit="Received" tone="dark" className="flex gap-2 items-end"><input type="hidden" name="holdId" value={h.id} /><Field label="Bank reference or transaction hash"><Input name="reference" defaultValue={h.rail_ref ?? ""} required /></Field></ActForm></Row>)}</div>}</Room>
      <Room><Meta>Releases to send · {q.releases.length}</Meta>{q.releases.length === 0 ? <p className="text-[13px] text-ink-3 mt-2">None.</p> : <div className="grid gap-2 mt-3">{q.releases.map((h) => <Row key={h.id} h={h}><ActForm action={recordReleaseAction} submit="Sent to payee" tone="dark" className="flex gap-2 items-end"><input type="hidden" name="holdId" value={h.id} /><Field label="Transfer reference"><Input name="reference" required /></Field></ActForm></Row>)}</div>}</Room>
      <Room><Meta>Refunds to send · {q.refunds.length}</Meta>{q.refunds.length === 0 ? <p className="text-[13px] text-ink-3 mt-2">None.</p> : <div className="grid gap-2 mt-3">{q.refunds.map((h) => <Row key={h.id} h={h}><ActForm action={recordRefundAction} submit="Returned to payer" tone="dark" className="flex gap-2 items-end"><input type="hidden" name="holdId" value={h.id} /><Field label="Transfer reference"><Input name="reference" required /></Field></ActForm></Row>)}</div>}</Room>
      <Room><Meta>Delivered, never funded · {q.unfunded.length}</Meta>{q.unfunded.length === 0 ? <p className="text-[13px] text-ink-3 mt-2">None.</p> : <div className="grid gap-2 mt-3">{q.unfunded.map((h) => <Row key={h.id} h={h}><span className="text-[12.5px] text-ink-3">delivered {fmtDateTime(h.delivered_at, when)} · the payer has not paid the hold; nothing releases until they do</span></Row>)}</div>}</Room>
      <Room><Meta>Delivered, waiting on a tick for over a week · {q.waiting.length}</Meta>{q.waiting.length === 0 ? <p className="text-[13px] text-ink-3 mt-2">None.</p> : <div className="grid gap-2 mt-3">{q.waiting.map((h) => <Row key={h.id} h={h}><span className="text-[12.5px] text-ink-3">delivered {fmtDateTime(h.delivered_at, when)} · only the parties can release it; a dispute brings it here to decide</span></Row>)}</div>}</Room>
      <Room><Meta>Disputes to decide · {q.disputes.length}</Meta>{q.disputes.length === 0 ? <p className="text-[13px] text-ink-3 mt-2">None.</p> : <div className="grid gap-2 mt-3">{q.disputes.map((h) => <Row key={h.id} h={h}>
        <ActForm action={decideDisputeAction} submit="Decide" tone="dark" className="grid gap-2 min-w-[320px]"><input type="hidden" name="holdId" value={h.id} /><Field label="Decision"><Select name="decision"><option value="release">Release to the payee</option><option value="refund">Refund the payer</option><option value="split">Split</option></Select></Field><Field label="Payee's share if split"><Input name="payee" inputMode="decimal" /></Field><Field label="Reason (both parties see it)"><Textarea name="reason" rows={2} required /></Field></ActForm>
      </Row>)}</div>}</Room>
      <Room><Meta>Payouts · {q.payouts.length}</Meta>{q.payouts.length === 0 ? <p className="text-[13px] text-ink-3 mt-2">None.</p> : <div className="grid gap-2 mt-3">{q.payouts.map((p) => <Card key={p.id} tone="sunk" className="py-3 text-[13.5px] flex items-start justify-between gap-3 flex-wrap"><div>{p.company_name} · {fmt(p.amount, p.currency)} → {p.label} (<Mono>{p.destination}</Mono>) · {stateWord("rail", p.rail)} <Pill>{p.state}</Pill></div><ActForm action={recordPayoutAction} submit="Record" tone="dark" className="flex gap-2 items-end"><input type="hidden" name="payoutId" value={p.id} /><Field label="State"><Select name="state" defaultValue="settled"><option value="sent">sent</option><option value="settled">settled</option><option value="failed">failed</option></Select></Field><Field label="Reference"><Input name="reference" required /></Field></ActForm></Card>)}</div>}</Room>
      <Room><Meta>Plan payments to confirm · {plans.length}</Meta>{plans.length === 0 ? <p className="text-[13px] text-ink-3 mt-2">None.</p> : <div className="grid gap-2 mt-3">{plans.map((p) => <Card key={p.id} tone="sunk" className="py-3 text-[13.5px] flex items-start justify-between gap-3 flex-wrap"><div>{p.name} → <b>{p.plan_code}</b> · {fmt(p.monthly_minor, p.currency)} a month · {stateWord("rail", p.rail)}{p.rail_ref && <> · ref <Mono>{p.rail_ref}</Mono></>}</div><ActForm action={activateSubscriptionAction} submit="Payment received" tone="dark" className="flex gap-2 items-end"><input type="hidden" name="subscriptionId" value={p.id} /><Field label="Reference"><Input name="reference" /></Field></ActForm></Card>)}</div>}</Room>
      <Room><Meta>Recent webhooks</Meta>{q.webhooks.length === 0 ? <p className="text-[13px] text-ink-3 mt-2">None received.</p> : <ul className="mt-2 grid gap-1 text-[12.5px]">{q.webhooks.map((w) => <li key={w.id}><Mono>{w.rail}:{w.event_id}</Mono> · {w.kind} · {fmtDateTime(w.received_at, when)} · {w.processed_at ? "processed" : w.error ? `error: ${w.error}` : "waiting"}</li>)}</ul>}</Room>
    </div>
  );
}
