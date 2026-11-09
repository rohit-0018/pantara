// The door of Money. One line says what waits on you; if you owe, the jobs to pay for stand right here with their buttons (the first
// is the page's one bright button); then where it all stands, the four states, and the money's road. Every figure opens the jobs behind it.
import Link from "next/link";
import { fmt } from "@/core/money";
import { PRoom, Label, FieldMark, Money } from "@/ui/proto";
import { ButtonLink } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { fundHoldAction, markSentAction, unmarkSentAction } from "@/app/_actions/money";
import { fmtDate, type Fmt } from "@/core/when";
import { WhyNot } from "@/ui/WhyNot";
import { EscrowFund } from "./EscrowFund";
import { escrowConfig } from "../../escrow-config";
import type { MoneyBoard } from "../../money-queries";
import type { HoldRow } from "../../queries";
import { MONEY_HUE, plural } from "./tones";
import { Road } from "./Road";
import { Steps } from "./Steps";
import { saidSent } from "./stage";
import type { MoneyStates } from "../../state-queries";
import { Faced } from "@/ui/FaceName";

type Gate = { ok: true } | { ok: false; why: string };
/** You owe, by step: what you still have to send (details or not), then what you said is sent and an operator has to see arrive. A
 *  reference alone is never "sent": it is only the details. */
const FUND_GROUPS = [{ key: "send", title: "Needs your payment", sent: false }, { key: "sent", title: "You said it is sent · an operator confirms it arrived", sent: true }] as const;
const sums = (by: Record<string, bigint>) => Object.entries(by).filter(([, v]) => v !== 0n).map(([c, v]) => fmt(v, c)).join(" and ");

/** `list`: one list is open below, so the door is its heading: the road stays (its figures open the other lists), and the jobs to pay for
 *  show only on their own list. Where it all stands is in the page's breakdown, not here. */
export function Door({ d, s, fundGates, canPayOut, tz, list = null }: { d: MoneyBoard; s: MoneyStates; fundGates: Gate[]; canPayOut: boolean; tz: Fmt | string; list?: string | null }) {
  const wallet = escrowConfig(); // USDC is paid into the escrow from the payer's wallet when it is on (ADR-016)
  const toTick = d.toTick; const ticks = d.n.toTick; // counted over every hold; the list is capped (25 F-3)
  const ready = sums(Object.fromEntries(Object.entries(d.available).filter(([, v]) => v > 0n))); // an owed balance is never offered as a payout (27 M-7)
  const toSend = d.toFund.filter((h) => !saidSent(h)).length, sent = d.toFund.length - toSend;
  const said = d.toFund.length ? <>{toSend > 0 && <>{plural(toSend, "job")} {toSend === 1 ? "needs" : "need"} your payment{sent ? "; " : ". "}</>}{sent > 0 && <>{plural(sent, "transfer")} you sent {sent === 1 ? "waits" : "wait"} on an operator to see {sent === 1 ? "it" : "them"} arrive. </>}Nothing is held until it arrives; then it is released to the holder only when you both tick it done.{ticks > 0 && <> {plural(ticks, "delivered job")} also {ticks === 1 ? "waits" : "wait"} on your tick.</>}</>
    : ticks ? <>{plural(ticks, "delivered job")} {ticks === 1 ? "waits" : "wait"} on your tick. Your tick releases the money to the holder.</>
    : d.heldForYouNow.length ? <><b>{sums(d.direction.heldForYouNow)}</b> is held for you: the whole price, Pantara&rsquo;s fee is paid on top by the buyer. It is yours when both sides tick the work.</>
    : d.n.all ? <>Nothing waits on you. Each figure below opens the jobs behind it.</>
    : <>Every payment here travels the same road: paid in, held until both sides tick, paid, then sent to your bank.</>;
  // a payment still to send is the page's one bright button (its row's); once every one is sent, a tick waiting on you takes the button
  const next = toSend > 0 ? null
    : toTick[0] ? { label: `Confirm ${toTick[0].code} is done`, href: `/jobs/${toTick[0].code}` }
    : d.toFund.length ? null
    : canPayOut && ready ? { label: `Pay out ${ready}`, href: "/money?tab=payouts#tabs" }
    : null;
  return (
    <PRoom tone="hue" hue={MONEY_HUE} className="grid gap-6">
      <div className="grid gap-3">
        <div className="flex items-center gap-2.5">
          <span aria-hidden className="w-7 h-7 rounded-[8px] grid place-items-center font-display font-[800] text-[14px]" style={{ background: MONEY_HUE.solid, color: "var(--color-ink)" }}>£</span>
          <Label tone={MONEY_HUE.deep} className="tracking-[0.18em]">Money</Label>
        </div>
        <h1 className="font-display font-[800] text-[34px] md:text-[48px] tracking-[-0.04em] leading-[0.95]">Your money</h1>
        <p className="text-[16px] md:text-[18px] leading-[1.4] max-w-[60ch] rounded-[16px] py-3 px-4 bg-surface/70 font-medium" style={{ boxShadow: `inset 4px 0 0 ${toSend + ticks > 0 ? "var(--color-disputed)" : MONEY_HUE.solid}` }}>{said}</p>
        {next && <ButtonLink href={next.href} className="justify-self-start mt-1">{next.label}</ButtonLink>}
      </div>
      {d.toFund.length > 0 && (!list || list === "toFund") && (
        <section id="fund" aria-labelledby="fund-h" className="rounded-[24px] bg-surface text-ink p-4 md:p-5 grid gap-1 scroll-mt-20" style={{ boxShadow: "inset 0 5px 0 var(--color-disputed), var(--lift-2)" }}>
          <h2 id="fund-h" className="font-display font-[800] text-[26px] tracking-[-0.03em] mt-1 rounded-[12px] px-3 py-1.5 justify-self-start" style={{ background: "var(--color-disputed-room)", color: "var(--color-disputed-deep)" }}>You owe · {d.n.toFund}</h2>
          {/* by step: what you still have to send, then what you sent and an operator has to see arrive; never one flat list */}
          {FUND_GROUPS.map((g) => ({ ...g, rows: d.toFund.map((h, i) => ({ h, i })).filter(({ h }) => g.sent === saidSent(h)) })).filter((g) => g.rows.length > 0).map((g) => (
          <div key={g.key} className="grid">
          <h3 className="text-[12px] font-bold uppercase tracking-[0.1em] text-ink-3 pl-3 pt-3">{g.title} · {g.rows.length}</h3>
          <ul className="grid">{g.rows.map(({ h, i }: { h: HoldRow; i: number }) => {
            const f = d.fields[h.job_id];
            return (
              <li key={h.id} className="grid grid-cols-[auto_minmax(0,1fr)] md:grid-cols-[auto_minmax(0,1fr)_auto_minmax(0,300px)] gap-x-3 gap-y-2 items-center py-3.5 border-b border-line-2 last:border-0">
                {f ? <FieldMark id={f.id} hue={f.hue} size={30} /> : <span />}
                <div className="grid gap-0.5 min-w-0">
                  <Link className="font-semibold text-[15px] leading-[1.25] hover:underline" href={`/jobs/${h.code}`}>{h.title}</Link>
                  <span className="text-[12.5px] text-ink-2"><span className="font-mono text-[11.5px] text-ink-3 whitespace-nowrap">{h.code}</span> · to {h.payee_name ? <Faced face={h.payee_face}>{h.payee_name}</Faced> : "nobody yet"}</span>
                  {/* each rail's own instruction; a card payment carries no reference to quote */}
                  {h.rail_ref && h.rail === "manual" && <span className="text-[12.5px] text-ink-2">Quote <span className="font-mono font-semibold text-ink whitespace-nowrap">{h.rail_ref}</span> on the bank transfer{h.payer_sent_at ? <>; you said it was sent on {fmtDate(h.payer_sent_at, tz)}</> : ""}; an operator confirms receipt.</span>}
                  {h.rail_ref && h.rail === "usdc" && <span className="text-[12.5px] text-ink-2">Send USDC with memo <span className="font-mono font-semibold text-ink whitespace-nowrap">{h.rail_ref}</span> to the address under Show the payment details again{h.payer_sent_at ? <>; you said it was sent on {fmtDate(h.payer_sent_at, tz)}</> : ""}; an operator confirms receipt.</span>}
                  <Steps h={h} />
                </div>
                <Money minor={h.amount} currency={h.currency} size={28} weight={800} exact className="col-start-2 md:col-start-auto" />
                <div className="col-start-2 md:col-start-auto">
                  {h.rail === "usdc" && wallet ? (fundGates[i]?.ok === false ? <WhyNot why={fundGates[i].why} /> : <EscrowFund holdId={h.id} config={wallet} tone="dark" />) :
                  <div className="grid gap-2 justify-items-stretch sm:justify-items-start [&_button]:w-full sm:[&_button]:w-auto">
                    {/* details given, nothing said yet: "I've sent it" is the step, the details stay one press away */}
                    {h.rail_ref && h.rail !== "stripe" && !h.payer_sent_at && fundGates[i]?.ok !== false && (
                      <ActForm action={markSentAction} className="[&>div]:mt-0" follow={false} tone="dark" submit={h.rail === "usdc" ? "I've sent the USDC" : "I've sent the transfer"}>
                        <input type="hidden" name="holdId" value={h.id} />
                      </ActForm>
                    )}
                    <ActForm gate={fundGates[i]} action={fundHoldAction} className="[&>div]:mt-0" follow={false} tone={h.rail_ref && h.rail !== "stripe" ? "line" : "dark"} /* the same action, the same button on every row (26 V-45) */
                      submit={h.rail_ref ? (h.rail === "stripe" ? "Back to the payment page" : "Show the payment details again") : h.rail === "stripe" ? "Fund it · pay by card" : h.rail === "usdc" ? "Fund it · USDC instructions" : "Fund it · bank transfer details"}>
                      <input type="hidden" name="holdId" value={h.id} />
                    </ActForm>
                    {/* last and quietest: said too early: taken back while nothing arrived, so the operator does not look for money that is not coming */}
                    {h.payer_sent_at && fundGates[i]?.ok !== false && (
                      <ActForm action={unmarkSentAction} className="[&>div]:mt-0" follow={false} tone="quiet" submit="Not sent yet"
                        confirm="Take back that it is sent? The operator stops looking for it and the holder is told it is not on its way yet.">
                        <input type="hidden" name="holdId" value={h.id} />
                      </ActForm>
                    )}
                  </div>}
                </div>
              </li>
            );
          })}</ul>
          </div>
          ))}
          {d.n.toFund > d.toFund.length && <Link className="justify-self-start pl-3 text-[13.5px] font-semibold underline underline-offset-2" href="/money?list=toFund#fund">See all {d.n.toFund}</Link>}
        </section>
      )}
      <Road d={d} /> {/* kept with a list open: its figures are how you move from one list to the next */}
    </PRoom>
  );
}
