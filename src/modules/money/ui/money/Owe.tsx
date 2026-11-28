// "You owe" on Money (Kirill, call of 2026-11-26): what this company has to pay and when, in plain words. The jobs to pay in, each with its
// own buttons (paying in is the step that starts the hold), grouped by step: still to send, then said sent and waiting on an operator; the
// work delivered to you that waits on your tick; Pantara's own invoices with their due dates; work paid outside Pantara that both ticked.
import Link from "next/link";
import { fmt } from "@/core/money";
import { fmtDate, type Fmt } from "@/core/when";
import { FieldMark, Money } from "@/ui/proto";
import { ActForm } from "@/ui/ActForm";
import { WhyNot } from "@/ui/WhyNot";
import { Faced } from "@/ui/FaceName";
import { fundHoldAction, markSentAction, unmarkSentAction } from "@/app/_actions/money";
import { EscrowFund } from "./EscrowFund";
import { escrowConfig } from "../../escrow-config";
import type { MoneyBoard } from "../../money-queries";
import type { MoneyStates } from "../../state-queries";
import type { HoldRow } from "../../queries";
import type { Owed } from "../../owed";
import { Steps } from "./Steps";
import { saidSent } from "./stage";
import { plural } from "./tones";
import { Reveal } from "@/ui/motion";

type Gate = { ok: true } | { ok: false; why: string };
/** You owe, by step: what you still have to send (details or not), then what you said is sent and an operator has to see arrive. A
 *  reference alone is never "sent": it is only the details. */
const FUND_GROUPS = [{ key: "send", title: "Needs your payment", sent: false }, { key: "sent", title: "You said it is sent · an operator confirms it arrived", sent: true }] as const;
const LIST = "grid gap-px rounded-[18px] overflow-hidden bg-line shadow-[0_0_0_1px_var(--color-line)]";

function FundRow({ h, gate, d, tz }: { h: HoldRow; gate: Gate | undefined; d: MoneyBoard; tz: Fmt | string }) {
  const wallet = escrowConfig(); // USDC is paid into the escrow from the payer's wallet when it is on (ADR-016)
  const f = d.fields[h.job_id];
  return (
    <li className="rise bg-surface grid grid-cols-[auto_minmax(0,1fr)] md:grid-cols-[auto_minmax(0,1fr)_auto] gap-x-3 md:gap-x-6 gap-y-3 items-center px-4 md:px-5 py-4">
      {f ? <FieldMark id={f.id} hue={f.hue} size={30} /> : <span />}
      <div className="grid gap-0.5 min-w-0">
        <Link className="font-semibold text-[15px] leading-[1.25] hover:underline" href={`/jobs/${h.code}`}>{h.title}</Link>
        <span className="text-[12.5px] text-ink-2">To {h.payee_name ? <Faced face={h.payee_face}>{h.payee_name}</Faced> : "nobody yet"} · pay it in now; it is held until you both tick the work done</span>
        {/* each rail's own instruction; a card payment carries no reference to quote */}
        {h.rail_ref && h.rail === "manual" && <span className="text-[12.5px] text-ink-2">Quote <b className="font-semibold text-ink whitespace-nowrap">{h.rail_ref}</b> on the bank transfer{h.payer_sent_at ? <>; you said it was sent on {fmtDate(h.payer_sent_at, tz)}</> : ""}; an operator confirms receipt.</span>}
        {h.rail_ref && h.rail === "usdc" && <span className="text-[12.5px] text-ink-2">Send USDC with memo <b className="font-semibold text-ink whitespace-nowrap">{h.rail_ref}</b> to the address under Show the payment details again{h.payer_sent_at ? <>; you said it was sent on {fmtDate(h.payer_sent_at, tz)}</> : ""}; an operator confirms receipt.</span>}
        <Steps h={h} />
      </div>
      {/* the amount and what to do about it as one column at the row's end (user 2026-11-28: "put the money and buttons in a flex col") */}
      <div className="col-start-2 md:col-start-auto flex flex-col items-start md:items-end gap-2.5 md:min-w-[240px]">
      <Money minor={h.amount} currency={h.currency} size={24} weight={800} exact />
      <div className="w-full">
        {h.rail === "usdc" && wallet ? (gate?.ok === false ? <WhyNot why={gate.why} /> : <EscrowFund holdId={h.id} config={wallet} />) :
        <div className="grid gap-2 justify-items-stretch [&_button]:w-full">
          {/* details given, nothing said yet: "I've sent it" is the step, the details stay one press away */}
          {h.rail_ref && h.rail !== "stripe" && !h.payer_sent_at && gate?.ok !== false && (
            <ActForm action={markSentAction} className="[&>div]:mt-0" follow={false} tone="brand" submit={h.rail === "usdc" ? "I've sent the USDC" : "I've sent the transfer"}>
              <input type="hidden" name="holdId" value={h.id} />
            </ActForm>
          )}
          <ActForm gate={gate} action={fundHoldAction} className="[&>div]:mt-0" follow={false} tone={h.rail_ref && h.rail !== "stripe" ? "line" : "brand"} /* the same action, the same button on every row (26 V-45) */
            submit={h.rail_ref ? (h.rail === "stripe" ? "Back to the payment page" : "Show the payment details again") : h.rail === "stripe" ? "Fund it · pay by card" : h.rail === "usdc" ? "Fund it · USDC instructions" : "Fund it · bank transfer details"}>
            <input type="hidden" name="holdId" value={h.id} />
          </ActForm>
          {/* last and quietest: said too early: taken back while nothing arrived, so the operator does not look for money that is not coming */}
          {h.payer_sent_at && gate?.ok !== false && (
            <ActForm action={unmarkSentAction} className="[&>div]:mt-0" follow={false} tone="quiet" submit="Not sent yet"
              confirm="Take back that it is sent? The operator stops looking for it and the holder is told it is not on its way yet.">
              <input type="hidden" name="holdId" value={h.id} />
            </ActForm>
          )}
        </div>}
      </div>
      </div>
    </li>
  );
}

/** One plain row: what it is, when or why, and the amount. */
function Line({ href, when, title, who, amount, currency, act, warn }: { href: string; when: React.ReactNode; title: string; who?: React.ReactNode; amount: bigint; currency: string; act?: string; warn?: boolean }) {
  return (
    <li className="rise bg-surface min-w-0">
      <Link href={href} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-4 md:px-5 py-3.5 min-w-0 transition-colors hover:bg-[color:var(--tint-brand)] motion-reduce:transition-none">
        <span className="grid gap-0.5 min-w-0">
          <span className="text-[14.5px] font-semibold text-ink truncate">{title}</span>
          <span className="text-[12.5px] text-ink-2 truncate"><span className="font-semibold" style={{ color: warn ? "var(--color-disputed-deep)" : "var(--color-brand-ink)" }}>{when}</span>{who && <> · {who}</>}</span>
        </span>
        <span className="grid justify-items-end gap-0.5 shrink-0">
          <Money minor={amount} currency={currency} size={17} weight={800} exact />
          {act && <span className="text-[12.5px] font-semibold underline underline-offset-2 text-ink">{act}</span>}
        </span>
      </Link>
    </li>
  );
}

/** All this company owes, by currency: the holds to pay in, Pantara's invoices, and work paid outside Pantara that both ticked. The head's
 *  figure and this section's total are this one sum. */
export function oweOf(d: MoneyBoard, s: MoneyStates, owed: Owed[]) {
  const outside = s.outside.filter((o) => o.iAmPoster && o.state === "confirmed");
  const total: Record<string, bigint> = { ...d.direction.toFund };
  for (const r of owed) total[r.currency] = (total[r.currency] ?? 0n) + r.amount;
  for (const o of outside) total[o.currency] = (total[o.currency] ?? 0n) + o.price;
  return { outside, total, count: d.n.toFund + owed.length + outside.length };
}

export function Owe({ d, s, owed, fundGates, tz, bank }: { d: MoneyBoard; s: MoneyStates; owed: Owed[]; fundGates: Gate[]; tz: Fmt | string; /** Pantara's account, as an operator set it under Platform */ bank?: string | null }) {
  const { outside, total, count } = oweOf(d, s, owed);
  const totals = Object.entries(total).filter(([, v]) => v !== 0n);
  const held = Object.entries(d.direction.paidInHeld).filter(([, v]) => v !== 0n);
  const late = owed.some((r) => r.overdue);
  const nothing = count === 0 && d.toTick.length === 0;
  return (
    // its rows step up as it comes into view
    <section id="fund" aria-labelledby="fund-h" className="scroll-mt-20 min-w-0"><Reveal className="grid gap-4 min-w-0">
      <div className="flex items-end justify-between gap-x-6 gap-y-2 flex-wrap">
        <div className="grid gap-1.5 min-w-0">
          <h2 id="fund-h" className="font-display font-[800] text-[24px] md:text-[28px] tracking-[-0.03em] leading-none">{count > 0 ? `You owe · ${count}` : "You owe"}</h2>
          <p className="text-[13.5px] text-ink-2">{nothing ? "Nothing to pay." : "What to pay, and when."}</p>
        </div>
        {totals.length > 0 && <span className="flex gap-x-3 gap-y-1 flex-wrap items-baseline">{totals.map(([cur, v], i) => <Money key={cur} minor={v} currency={cur} size={i === 0 ? 32 : 20} weight={800} tone="var(--color-disputed-deep)" />)}</span>}
      </div>

      {/* by step: what you still have to send, then what you sent and an operator has to see arrive; never one flat list */}
      {FUND_GROUPS.map((g) => ({ ...g, rows: d.toFund.map((h, i) => ({ h, i })).filter(({ h }) => g.sent === saidSent(h)) })).filter((g) => g.rows.length > 0).map((g) => (
        <div key={g.key} className="grid gap-2">
          <h3 className="text-[13.5px] font-semibold text-ink-2">{g.title} · {g.rows.length}</h3>
          <ul className={LIST}>{g.rows.map(({ h, i }) => <FundRow key={h.id} h={h} gate={fundGates[i]} d={d} tz={tz} />)}</ul>
        </div>
      ))}
      {d.n.toFund > d.toFund.length && <Link className="justify-self-start text-[13.5px] font-semibold underline underline-offset-2" href="/money?list=toFund#fund">See all {d.n.toFund}</Link>}

      {d.toTick.length > 0 && (
        <div className="grid gap-2">
          <h3 className="text-[13.5px] font-semibold text-ink-2">Delivered to you, waiting on your tick · {d.n.toTick}</h3>
          <ul className={LIST}>{d.toTick.map((h) => <Line key={h.id} href={`/jobs/${h.code}`} when="Your tick releases it" title={h.title} who={<>to {h.payee_name ? <Faced face={h.payee_face}>{h.payee_name}</Faced> : "the holder"}</>} amount={h.amount} currency={h.currency} act="Confirm it is done" />)}</ul>
        </div>
      )}

      {owed.length > 0 && (
        <div id="owed" className="grid gap-2 scroll-mt-20">
          <h3 className="text-[13.5px] font-semibold text-ink-2">Owed to Pantara · {owed.length}</h3>
          <ul className={LIST}>{owed.map((r) => (
            <Line key={r.id} href={`/money/invoices/${r.number}`} warn={r.overdue} when={r.due_at ? (r.overdue ? `Overdue since ${fmtDate(r.due_at, tz)}: posting is paused` : `Due ${fmtDate(r.due_at, tz)}`) : "Due now"}
              title={r.kind === "raise" ? "Raise fee" : "Fee on work paid outside Pantara"} who={<>{r.title} · quote {r.number} on the transfer</>} amount={r.amount} currency={r.currency} />
          ))}</ul>
          {bank && <div className="rounded-[14px] bg-sunk px-4 py-3 text-[12.5px] grid gap-0.5"><b className="font-semibold">Pay Pantara to</b><span className="whitespace-pre-wrap">{bank}</span></div>}
          <p className="text-[12.5px] text-ink-3">{late ? "Posting waits until the overdue one is paid. " : ""}When a price is paid outside Pantara, its fee is invoiced here; the worker keeps the whole price.</p>
        </div>
      )}

      {outside.length > 0 && (
        <div className="grid gap-2">
          <h3 className="text-[13.5px] font-semibold text-ink-2">Paid outside Pantara, both ticked · {outside.length}</h3>
          <ul className={LIST}>{outside.map((o) => <Line key={o.job_id} href={`/jobs/${o.code}`} when={`Pay ${o.holder_name ?? "the holder"} directly, as agreed`} title={o.title} amount={o.price} currency={o.currency} />)}</ul>
        </div>
      )}

      {held.length > 0 && (
        <Link href="/money?list=paidInHeld#paid-in" className="justify-self-start text-[13.5px] text-ink-2 hover:text-ink">
          Also <b className="font-semibold text-ink">{held.map(([c, v]) => fmt(v, c)).join(" and ")} you paid in, held</b> until you tick the work done · {plural(d.n.paidInHeld, "job")}
        </Link>
      )}
    </Reveal></section>
  );
}
