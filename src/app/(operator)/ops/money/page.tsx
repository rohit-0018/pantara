// The operator's money queue (design/08; design/21): the queues that wait on a person first, each item as amount, who to whom and
// the one thing to do, with its form under it. Empty queues fold into one line instead of a block that says None.
import { cardOn } from "@/core/rail-words";
import { viewer } from "@/core/session";
import { fmtDateTime, type Fmt } from "@/core/when";
import Link from "next/link";
import { opsMoney } from "@/modules/money/queries";
import { pendingPlans } from "@/modules/admin/queries";
import { activateSubscriptionAction } from "@/app/_actions/premium";
import { Mono, Field, Input } from "@/ui/prim";
import { PRoom, Label, H, Money } from "@/ui/proto";
import { ActForm } from "@/ui/ActForm";
import { recordReleaseAction, recordRefundAction, dismissLateAction, recordOwedPaidAction, voidOwedAction, recordStrayRefundAction } from "@/app/_actions/money";
import { straysForOps } from "@/modules/money/queries";
import { owedForOps } from "@/modules/money/owed";
import { extrasToConfirm } from "@/modules/money/extra-queries";
import { confirmExtraReceiptAction } from "@/app/_actions/money";
import { ReceiptForm, DisputeForm, PayoutForm } from "@/modules/money/ui/ops/OpsForms";
import { possessive, stateWord } from "@/ui/labels";
import { operatorOnly } from "@/app/(operator)/ops/guard";

export const metadata = { title: "Money queue" };

type Hold = Omit<Awaited<ReturnType<typeof opsMoney>>["receipts"][number], "byStripe">;

function Item({ hue, amount, currency, top, line, todo, why = "To do", children }: { hue: string; amount: bigint; currency: string; top: React.ReactNode; line: React.ReactNode; todo: React.ReactNode; /** a watched row has nothing to do: it says why it is here */ why?: string; children?: React.ReactNode }) {
  return (
    <article className="rounded-[20px] bg-surface p-5 grid gap-3" style={{ boxShadow: `inset 4px 0 0 ${hue}` }}>
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="grid gap-0.5 min-w-0"><div className="text-[14px] font-semibold min-w-0 break-words">{top}</div><div className="text-[12.5px] text-ink-2">{line}</div></div>
        <Money minor={amount} currency={currency} size={24} weight={800} exact />
      </div>
      <p className="text-[13px] text-ink"><b>{why}:</b> {todo}</p>
      {children}
    </article>
  );
}

const holdTop = (h: Hold) => <><Mono className="whitespace-nowrap">{h.code}</Mono> · <Link className="underline" href={`/jobs/${h.code}`}>{h.title}</Link></>;
const holdLine = (h: Hold, when?: Fmt | string) => <>{h.payer_name} → {h.payee_name ?? "nobody yet"} · {stateWord("rail", h.rail)}{h.rail_ref && <> · reference <Mono>{h.rail_ref}</Mono></>}{(h.state === "pending" || h.state === "cancelled") && (h.payer_sent_at ? <> · <b>payer says sent {fmtDateTime(h.payer_sent_at, when)}</b></> : " · payer has not said it is sent")}{h.payeeMinor !== null && <> · payee share <Money minor={h.payeeMinor} currency={h.currency} size={12.5} exact /></>}{h.decision_reason && <> · {h.decision_reason}</>}</>;

export default async function OpsMoney() {
  await operatorOnly();
  const when = (await viewer())?.settings; // the operator reads dates in their own zone and format too
  const [q, plans, owed, extras, { rows: strays, more: straysMore }] = await Promise.all([opsMoney(), pendingPlans(), owedForOps(), extrasToConfirm(), straysForOps()]);
  const queues = [
    { id: "receipts", title: "Transfers to look for", hue: "#f0a020", n: q.receipts.length, says: "Payers who said the money is sent come first; the rest only opened the payment instructions. Either way, look for each reference in the account or on chain, and confirm only what arrived: only then is it held." },
    { id: "extras", title: "Paid on top: transfers to look for", hue: "#d97706", n: extras.length, says: "A higher price both sides agreed on a job whose money is held, or a bonus. Look for the reference; confirm only what arrived, and it is held with the job's money." },
    { id: "late", title: "Sent after the job ended", hue: "#c2410c", n: q.lateClaims.length, says: "The payer said the transfer was sent, then the job ended (withdrawn, handed back, taken back or expired) before it arrived. Look for it: if it came, record it and it goes straight back to the payer; if nothing came, clear it and the payer is told." },
    { id: "disputes", title: "Disputes to decide", hue: "#e02b54", n: q.disputes.length + q.disputedJobs.length, says: "The poster disputed a delivery. Read the job and its room, then decide: with money frozen, release, refund or split; with nothing held, whose account of the work stands. Both sides see your reason." },
    { id: "releases", title: "Releases to confirm", hue: "#7c5cff", n: q.releases.length, says: "Both sides ticked, or an operator decided a dispute. Confirming moves the money from the holding account into the holder's Pantara balance. Do not send it to their bank now: that is the payout they ask for, which arrives under Payouts asked for." },
    { id: "refunds", title: "Refunds to send", hue: "#5f7392", n: q.refunds.length, says: "Owed back to the payer. Send it, then record the reference." },
    { id: "payouts", title: "Payouts asked for", hue: "#0a6e40", n: q.payouts.length, says: "A company asked to take its available balance out. Send it to the named account, then record it." },
    { id: "owed", title: "Owed to Pantara", hue: "#c79a18", n: owed.length, says: "Pantara's own invoices: the fee on work paid outside Pantara, and raise fees. Record each transfer as it arrives; an overdue one pauses the company's posting." },
    { id: "strays", title: "Payments to return by hand", hue: "#9a3412", n: strays.length + straysMore, says: "Card payments that came for nothing (a page made before the price changed, a second payment, a cancelled plan) that Stripe did not return by itself. Refund each from the Stripe dashboard, then record the refund's reference; the payer then reads it as returned." },
    { id: "plans", title: "Plan payments to confirm", hue: "#2f6fed", n: plans.length, says: "A company paid for a plan by transfer. Confirm it and the plan starts." },
  ];
  const watch = [
    { id: "unfunded", title: "Delivered, never funded", n: q.unfunded.length },
    { id: "waiting", title: "Delivered, waiting on a tick for over a week", n: q.waiting.length },
  ];
  const empty = [...queues, ...watch].filter((x) => x.n === 0).map((x) => x.title);
  const total = queues.reduce((a, x) => a + x.n, 0);
  const watching = q.unfunded.length + q.waiting.length;
  const sec = (id: string) => queues.find((x) => x.id === id)!;
  const head = (id: string) => { const s = sec(id); return <H sub={s.says}>{s.title} · {s.n}</H>; };
  return (
    <div className="grid gap-8">
      <PRoom>
        <Label>Operator · money</Label>
        <h1 className="font-display font-[800] text-[36px] md:text-[52px] leading-[0.95] tracking-[-0.04em] mt-2">{total === 0 ? "No money waits on you." : <>{total} money {total === 1 ? "task waits" : "tasks wait"} on you.</>}</h1>
        <p className="mt-3 text-[14px] text-ink-2 max-w-[70ch]">{cardOn() ? "Card payments move on their own. " : ""}Bank transfers and USDC move only when you record them here, and every entry you record is audited.</p>
        <nav aria-label="Queues" className="mt-5 flex gap-2 flex-wrap">
          {queues.filter((x) => x.n > 0).map((x) => <a key={x.id} href={`#${x.id}`} className="rounded-full bg-sunk px-3 py-1.5 text-[13px] font-semibold inline-flex items-center gap-2"><span aria-hidden className="inline-block w-[3px] h-[11px] rounded-[2px] shrink-0" style={{ background: x.hue }} />{x.title}<span className="font-mono">{x.n}</span></a>)}
          {/* the watched rows are not tasks, so they are not in the count above, but they are one click away too */}
          {watching > 0 && <a href="#watching" className="rounded-full border border-line px-3 py-1.5 text-[13px] font-semibold inline-flex items-center gap-2 text-ink-2"><span aria-hidden className="inline-block w-[3px] h-[11px] rounded-[2px] shrink-0 bg-[#98a2b3]" />Watching<span className="font-mono">{watching}</span></a>}
        </nav>
        {empty.length > 0 && <p className="mt-4 text-[12.5px] text-ink-3">Nothing waiting in: {empty.join(" · ")}.</p>}
      </PRoom>

      {q.receipts.length > 0 && <section id="receipts" className="grid gap-3 scroll-mt-6">{head("receipts")}{q.receipts.map((h) => (
        <Item key={h.id} hue={sec("receipts").hue} amount={h.amount} currency={h.currency} top={holdTop(h)} line={holdLine(h, when)} todo={<>find {possessive(h.payer_name)} {h.rail === "usdc" ? "USDC payment" : "bank transfer"} of the full amount, then type the reference it arrived with. Only then is it held.</>}>
          {/* the reference is typed from the statement, never filled in from what was expected: a prefilled one confirmed money nobody had looked for */}
          <ReceiptForm holdId={h.id} expected={h.rail_ref} amount={h.amount.toString()} currency={h.currency} />
        </Item>))}</section>}

      {extras.length > 0 && <section id="extras" className="grid gap-3 scroll-mt-6">{head("extras")}{extras.map((x) => (
        <Item key={x.id} hue={sec("extras").hue} amount={BigInt(x.amount)} currency={x.currency} top={<><Mono className="whitespace-nowrap">{x.code}</Mono> · <Link className="underline" href={`/jobs/${x.code}`}>{x.title}</Link></>}
          line={<>{x.kind === "bonus" ? "Bonus" : "Agreed higher price"} from {x.payer_name} · asked {fmtDateTime(x.created_at, when)}{x.rail_ref && <> · reference <Mono>{x.rail_ref}</Mono></>}</>}
          todo={<>find {possessive(x.payer_name)} bank transfer of the full amount, then type the reference it arrived with.</>}>
          <ActForm action={confirmExtraReceiptAction} submit="It arrived: hold it" tone="dark" className="grid sm:grid-cols-[minmax(0,420px)_auto] gap-2 items-end"><input type="hidden" name="extraId" value={x.id} /><Field label="Reference it arrived with"><Input name="reference" required /></Field></ActForm>
        </Item>))}</section>}

      {q.lateClaims.length > 0 && <section id="late" className="grid gap-3 scroll-mt-6">{head("late")}{q.lateClaims.map((h) => (
        <Item key={h.id} hue={sec("late").hue} amount={h.amount} currency={h.currency} top={holdTop(h)} line={holdLine(h, when)} todo={<>look for {possessive(h.payer_name)} {h.rail === "usdc" ? "USDC payment" : "bank transfer"}. It is never held now: if it arrived it is owed back.</>}>
          <div className="grid gap-3">
            <ReceiptForm holdId={h.id} expected={h.rail_ref} amount={h.amount.toString()} currency={h.currency} late />
            <ActForm action={dismissLateAction} submit="Nothing arrived: clear it" tone="line" confirm="Clear it? The payer is told no transfer arrived and to reach a person if they did send it."><input type="hidden" name="holdId" value={h.id} /></ActForm>
          </div>
        </Item>))}</section>}

      {q.disputes.length > 0 && <section id="disputes" className="grid gap-3 scroll-mt-6">{head("disputes")}{q.disputes.map((h) => (
        <Item key={h.id} hue={sec("disputes").hue} amount={h.amount} currency={h.currency} top={holdTop(h)} line={holdLine(h, when)} todo={<>open <Link className="underline" href={`/jobs/${h.code}`}>the job</Link> and its room, weigh the criteria against what was delivered, then decide.</>}>
          <DisputeForm holdId={h.id} held amount={h.amount.toString()} currency={h.currency} payee={{ name: h.payee_name ?? "the payee" }} payer={{ name: h.payer_name }} card={h.rail === "stripe"} feeHeld={h.fee_held_minor} />
        </Item>))}</section>}
      {q.disputedJobs.length > 0 && <section className="grid gap-3">{q.disputes.length === 0 && <div id="disputes" className="scroll-mt-6">{head("disputes")}</div>}{q.disputedJobs.map((j) => {
        const held = j.hold_state === "held"; // funded after the dispute opened: decided as frozen money (27 S-1)
        return (
        <Item key={j.id} hue={sec("disputes").hue} amount={held ? j.holdAmount! : j.price} currency={j.currency} top={<><Mono className="whitespace-nowrap">{j.code}</Mono> · <Link className="underline" href={`/jobs/${j.code}`}>{j.title}</Link></>}
          line={<>{j.poster_name} disputed {j.holder_name ? possessive(j.holder_name) : "the holder's"} delivery · {held ? "money held" : j.hold_state === "pending" ? "hold never funded: nothing held" : "nothing held through Pantara"}{j.reason && <> · {j.reason}</>}</>}
          todo={held ? <>open <Link className="underline" href={`/jobs/${j.code}`}>the job</Link> and its room, then release, refund or split.</> : <>open <Link className="underline" href={`/jobs/${j.code}`}>the job</Link> and its room, then say whose account of the work stands. No money moves.</>}>
          <DisputeForm jobId={j.id} held={held} amount={(held ? j.holdAmount! : j.price).toString()} currency={j.currency} payee={{ name: j.holder_name ?? "the holder" }} payer={{ name: j.poster_name }} card={held && j.hold_rail === "stripe"} feeHeld={held ? j.hold_fee_held : null} />
        </Item>); })}</section>}

      {q.releases.length > 0 && <section id="releases" className="grid gap-3 scroll-mt-6">{head("releases")}{q.releases.map((h) => (
        <Item key={h.id} hue={sec("releases").hue} amount={h.payeeMinor ?? h.amount} currency={h.currency} top={holdTop(h)} line={<>{holdLine(h, when)}{h.rail_says && <> · <b>Stripe said:</b> {h.rail_says}</>}</>}
          todo={h.needs_account ? `nothing yet. Waiting for ${h.payee_name ?? "the payee"} to set up Stripe; Stripe sends it by itself once ready.` : h.byStripe ? `nothing yet. Stripe is sending it to ${h.payee_name ? possessive(h.payee_name) : "the payee's"} Stripe account; it leaves this list once Stripe confirms.` : `confirm it into ${h.payee_name ? possessive(h.payee_name) : "the payee's"} balance. ${h.rail === "usdc" ? "Their wallet" : "Their bank"} gets it when they ask for a payout, not now.`}>
          {h.needs_account ? <details className="text-[13px]"><summary className="cursor-pointer font-semibold">Send it by hand instead</summary>
            <ActForm action={recordReleaseAction} submit="Confirm the release by hand" tone="line" confirm={`Record this before you send anything outside Stripe: once recorded it moves into ${h.payee_name ? possessive(h.payee_name) : "the payee's"} Pantara balance and Stripe never sends it, so it is paid once.`} className="grid sm:grid-cols-[minmax(0,420px)_auto] gap-2 items-end mt-2"><input type="hidden" name="holdId" value={h.id} /><Field label="Reference or note (kept on the job)"><Input name="reference" required /></Field></ActForm>
          </details>
          : h.byStripe ? null /* a hand payment while Stripe sends pays twice (QA 2026-12-12 #30) */
          : <ActForm action={recordReleaseAction} submit="Confirm the release" tone="dark" className="grid sm:grid-cols-[minmax(0,420px)_auto] gap-2 items-end"><input type="hidden" name="holdId" value={h.id} /><Field label="Reference or note (kept on the job)"><Input name="reference" required /></Field></ActForm>}
        </Item>))}</section>}

      {q.refunds.length > 0 && <section id="refunds" className="grid gap-3 scroll-mt-6">{head("refunds")}{q.refunds.map((h) => (
        <Item key={h.id} hue={sec("refunds").hue} amount={h.amount - (h.payeeMinor ?? 0n)} currency={h.currency} top={holdTop(h)} line={holdLine(h, when)} todo={h.byStripe ? "nothing yet. Stripe is returning it to the card that paid; it leaves this list once Stripe confirms." : `send it back to ${h.payer_name}, then record the transfer reference.`}>
          {h.byStripe ? null /* a hand payment while Stripe sends pays twice (QA 2026-12-12 #30) */
          : <ActForm action={recordRefundAction} submit="Returned to payer" tone="dark" className="grid sm:grid-cols-[minmax(0,420px)_auto] gap-2 items-end"><input type="hidden" name="holdId" value={h.id} /><Field label="Transfer reference"><Input name="reference" required /></Field></ActForm>}
        </Item>))}</section>}

      {q.payouts.length > 0 && <section id="payouts" className="grid gap-3 scroll-mt-6">{head("payouts")}{q.payouts.map((p) => (
        <Item key={p.id} hue={sec("payouts").hue} amount={p.amount} currency={p.currency} top={<>{p.company_name} · {p.label}</>} line={<>To <Mono className="[overflow-wrap:anywhere]">{p.destination}</Mono> · {stateWord("rail", p.rail)} · asked {fmtDateTime(p.created_at, when)}{p.state === "sent" && " · sent, not arrived yet"}</>}
          todo={p.state === "sent" ? "it was sent: record when it arrives, or that it failed." : "send it to the account shown, then record what happened."}>
          <PayoutForm payoutId={p.id} state={p.state} />
        </Item>))}</section>}

      {strays.length > 0 && <section id="strays" className="grid gap-3 scroll-mt-6">{head("strays")}{strays.map((x) => (
        <Item key={x.ref} hue={sec("strays").hue} amount={x.amount ?? 0n} currency={x.currency ?? "GBP"} top={<><Mono>{x.ref}</Mono> · {x.subjectType === "hold" ? "a job's hold" : x.subjectType === "investor_subscription" ? "an investor plan" : x.subjectType === "subscription" ? "a plan" : "no known payer"}</>}
          line={<>came {fmtDateTime(x.at!, when)} · {x.why}</>} todo="refund it in Stripe, then record the refund's reference.">
          <ActForm action={recordStrayRefundAction} submit="Returned" tone="dark" className="grid sm:grid-cols-[minmax(0,420px)_auto] gap-2 items-end"><input type="hidden" name="ref" value={x.ref} /><Field label="Refund reference"><Input name="reference" required /></Field></ActForm>
        </Item>))}{straysMore > 0 && <p className="text-[13px] text-ink-2">{straysMore} more, oldest first: record these and the next ones show.</p>}</section>}

      {owed.length > 0 && <section id="owed" className="grid gap-3 scroll-mt-6">{head("owed")}{owed.map((o) => (
        <Item key={o.id} hue={sec("owed").hue} amount={o.amount} currency={o.currency} top={<><Mono>{o.number}</Mono> · {o.kind === "raise" ? "raise fee" : "fee, paid outside"} · <Link className="underline" href={`/jobs/${o.code}`}>{o.code}</Link>{o.replaces && <> · replaces <Mono>{o.replaces}</Mono></>}</>}
          line={<>{o.name} (@{o.handle}) · issued {fmtDateTime(o.issued_at, when)}{o.due_at && <> · {o.overdue ? <b>overdue since {fmtDateTime(o.due_at, when)}</b> : <>due {fmtDateTime(o.due_at, when)}</>}</>}</>}
          todo={`check a transfer quoting ${o.number}${o.replaces ? ` (or ${o.replaces}, which it replaces)` : ""} arrived, then record it; or void it with the reason.`}>
          <ActForm action={recordOwedPaidAction} submit="Payment received" tone="dark" className="grid sm:grid-cols-[minmax(0,300px)_minmax(0,140px)_auto] gap-2 items-end"><input type="hidden" name="invoiceId" value={o.id} /><Field label="Transfer reference"><Input name="reference" required /></Field><Field label={`Amount received (${o.currency})`}><Input name="amount" inputMode="decimal" required /></Field></ActForm>
          <details className="text-[13px]"><summary className="cursor-pointer font-semibold">Void it</summary>
            <ActForm action={voidOwedAction} submit="Void the invoice" tone="line" confirm={`Void ${o.number}? The company owes nothing for ${o.code} and is told why.`} className="grid sm:grid-cols-[minmax(0,420px)_auto] gap-2 items-end mt-2"><input type="hidden" name="invoiceId" value={o.id} /><Field label="Why (the company reads it)"><Input name="reason" required /></Field></ActForm>
          </details>
        </Item>))}</section>}

      {plans.length > 0 && <section id="plans" className="grid gap-3 scroll-mt-6">{head("plans")}{plans.map((p) => (
        <Item key={p.id} hue={sec("plans").hue} amount={BigInt(p.monthly_minor)} currency={p.currency} top={<>{p.name} → {p.plan_code}</>} line={<>a month · {stateWord("rail", p.rail)}{p.rail_ref && <> · reference <Mono>{p.rail_ref}</Mono></>}</>} todo="check the payment arrived with this reference, then confirm.">
          <ActForm action={activateSubscriptionAction} submit="Payment received" tone="dark" className="grid sm:grid-cols-[minmax(0,420px)_auto] gap-2 items-end"><input type="hidden" name="subscriptionId" value={p.id} /><Field label="Reference"><Input name="reference" /></Field></ActForm>
        </Item>))}</section>}

      {(q.unfunded.length > 0 || q.waiting.length > 0) && (
        <section id="watching" className="grid gap-3 scroll-mt-6">
          <H sub="Nothing for you to send yet. These are stuck between the parties; ask them, or wait for a dispute.">Watching</H>
          {[...q.unfunded.map((h) => ({ h, why: `Delivered ${fmtDateTime(h.delivered_at, when)}. The payer never funded the hold, so nothing can be released until they do.` })), ...q.waiting.map((h) => ({ h, why: `Delivered ${fmtDateTime(h.delivered_at, when)}. Over a week without the second tick; only the parties can release it.` }))].map(({ h, why }) => (
            <Item key={h.id} hue="#98a2b3" amount={h.amount} currency={h.currency} top={holdTop(h)} line={holdLine(h, when)} why="Why it is here" todo={why} />
          ))}
        </section>
      )}

      <details className="rounded-[20px] bg-surface p-5">
        <summary className="cursor-pointer font-semibold text-[14px]">Recent webhooks from the payment provider · {q.webhooks.length}</summary>
        {q.webhooks.length === 0 ? <p className="text-[13px] text-ink-3 mt-2">None received.</p> : <ul className="mt-3 grid gap-1 text-[12.5px]">{q.webhooks.map((w) => <li key={w.id}><Mono>{w.rail}:{w.event_id}</Mono> · {w.kind} · {fmtDateTime(w.received_at, when)} · {w.processed_at ? "processed" : w.error ? `error: ${w.error}` : "waiting"}</li>)}</ul>}
      </details>
    </div>
  );
}
