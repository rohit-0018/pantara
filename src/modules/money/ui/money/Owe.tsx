// "You owe" on Money (Kirill, call of 2026-11-26): what this company has to pay, in plain words. 2026-12-07 (the owner: "remodel this into
// a better UI/UX"): one card per thing to pay, each saying what it is as a chip (needs your payment, a fee to Pantara, pay directly, sent
// and being confirmed), its amount, and the buttons that move it; the most pressing first. The work delivered to you that waits on your
// tick is its own short list under it. The same day (the owner: "if these are supposed to be job cards, use the actual job card with some
// other info, that way it's understood it's a job card"): a card about a job leads with that job's own card face, the picture face the
// Market and My Work draw, handed in by the page (`faces`, by job id: this module does not draw another module's card); what the money
// needs sits beside it. A fee to Pantara is an invoice, not a job, and keeps Pantara's mark.
import Link from "next/link";
import { fmt } from "@/core/money";
import { fmtDate, type Fmt } from "@/core/when";
import { Money } from "@/ui/proto";
import { ButtonLink } from "@/ui/prim";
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
import { saidSent } from "./stage";
import { Mark } from "@/ui/Mark";
import { CHIP, H2, COUNT, initials } from "./tones";
import { Copy } from "./Copy";
import "./money-depth.css";

type Gate = { ok: true } | { ok: false; why: string };
/** Where a transfer goes, as an operator published it: Pantara's bank account, and its USDC address. Null: not published yet. */
export type PayTo = { bank: string | null; usdc: string | null };
/** Each job's own card face, by job id, as the page drew it. */
export type Faces = Record<string, React.ReactNode>;
const CARD = "m-card grid gap-3 rounded-[18px] bg-surface p-4 min-w-0";
const TITLE = "font-semibold text-[15.5px] leading-snug tracking-[-0.01em] text-ink hover:underline underline-offset-2 [overflow-wrap:anywhere]";
const META = "text-[12.5px] text-ink-2";
const RAIL: Record<string, string> = { stripe: "Card", usdc: "USDC", manual: "Bank transfer" };

/** The other side as a square: the company's letters. */
function NameTile({ name, small = false }: { name: string | null | undefined; small?: boolean }) {
  return <span aria-hidden className={`grid place-items-center shrink-0 bg-sunk text-ink font-bold ${small ? "size-8 rounded-[10px] text-[11px]" : "size-10 rounded-[12px] text-[12.5px]"}`}>{name ? initials(name) : "?"}</span>;
}

/** What is held is the price and, on top, Pantara's fee: said under the amount, so it does not read as a different price from the card's. */
const feeNote = (h: HoldRow) => (h.feeHeldMinor !== null && h.feeHeldMinor > 0n ? `including Pantara's ${fmt(h.feeHeldMinor, h.currency)} fee` : undefined);

/** A card's first line: what it is, as chips, and the amount at its end, with a word under the amount when it needs one. */
function Top({ children, amount, currency, note }: { children: React.ReactNode; amount: bigint; currency: string; note?: string }) {
  return (
    <div className="flex items-start justify-between gap-3 min-w-0">
      <span className="flex items-center gap-1.5 flex-wrap min-w-0">{children}</span>
      <span className="grid justify-items-end gap-0.5 shrink-0">
        <Money minor={amount} currency={currency} size={20} weight={800} exact className="text-ink" />
        {note && <span className="text-[11.5px] text-ink-3 whitespace-nowrap">{note}</span>}
      </span>
    </div>
  );
}

/** A card about a job. With the job's own card face it is drawn as the job card: the face at its start, a door to the job, and what the
 *  money needs beside it. Without one, the other side's square and the job's title lead. */
function JobCard({ face, href, title, who, meta, top, children }: { face: React.ReactNode; href: string; title: string; /** the other company, for its square */ who: string | null | undefined; meta: React.ReactNode; top: React.ReactNode; children?: React.ReactNode }) {
  if (!face) return (
    <li className={CARD}>
      {top}
      <div className="flex items-center gap-3 min-w-0">
        <NameTile name={who} />
        <div className="grid gap-0.5 min-w-0">
          <Link className={TITLE} href={href}>{title}</Link>
          <span className={META}>{meta}</span>
        </div>
      </div>
      {children}
    </li>
  );
  return (
    <li className="m-card grid sm:grid-cols-[minmax(0,300px)_minmax(0,1fr)] gap-3 sm:gap-4 rounded-[20px] bg-surface p-2.5 min-w-0">
      <Link href={href} aria-label={title} className="block rounded-[14px] overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-ink">{face}</Link>
      <div className="flex flex-col gap-3 min-w-0 px-1.5 pb-1.5 sm:py-2 sm:pl-0 sm:pr-2">
        {top}
        <div className="flex items-center gap-2.5 min-w-0"><NameTile name={who} small /><span className={`${META} min-w-0 truncate`}>{meta}</span></div>
        {children}
      </div>
    </li>
  );
}

/** One step of paying in: its number, what to do in a few words, the thing itself, and a way to copy it. */
function Step({ n, say, value, copy }: { n: number; say: string; value: string; /** what Copy copies, said aloud: "the address" */ copy?: string }) {
  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 min-w-0">
      <span aria-hidden className="grid place-items-center size-6 rounded-full bg-surface text-[11.5px] font-bold text-ink-2">{n}</span>
      <span className="grid gap-0.5 min-w-0">
        <span className="text-[12px] text-ink-2">{say}</span>
        <b className="text-[14px] font-semibold text-ink whitespace-pre-wrap [overflow-wrap:anywhere]">{value}</b>
      </span>
      {copy && <Copy text={value} what={copy} />}
    </li>
  );
}

/** How to pay a transfer in, once the details are given (the owner 2026-12-07, of "Send USDC with memo PT-J-...": "I don't understand what
 *  this is"): the three things to do, in order and each said plainly: how much, where to, and the reference that lets Pantara match the
 *  payment to the job. The same details fundHold says when it gives them (acts/fund). */
function HowToPay({ h, to, tz }: { h: HoldRow; to: PayTo; tz: Fmt | string }) {
  const usdc = h.rail === "usdc";
  const where = usdc ? to.usdc : to.bank;
  return (
    <div className="rounded-[14px] bg-sunk p-3.5 grid gap-3 min-w-0">
      <b className="text-[13px] font-semibold text-ink">How to pay</b>
      <ol className="grid gap-2.5">
        <Step n={1} say="Send exactly" value={fmt(h.amount, h.currency)} />
        <Step n={2} say={usdc ? "To this address" : "To this bank account"} value={where ?? "Not published yet. Ask support for it."} copy={where ? (usdc ? "the address" : "the bank details") : undefined} />
        <Step n={3} say={usdc ? "Put this in the memo, so we can match your payment" : "Use this as the payment reference, so we can match it"} value={h.rail_ref!} copy="the reference" />
      </ol>
      {h.payer_sent_at && <span className="text-[12.5px] text-ink-2">Marked as sent on {fmtDate(h.payer_sent_at, tz)}</span>}
    </div>
  );
}

/** A hold to pay in: how to pay once the details are given, and the buttons that move it. A reference alone is never "sent": it is only
 *  the details. */
function FundCard({ h, gate, tz, face, to }: { h: HoldRow; gate: Gate | undefined; tz: Fmt | string; face: React.ReactNode; to: PayTo }) {
  const wallet = escrowConfig(); // USDC is paid into the escrow from the payer's wallet when it is on (ADR-016)
  const sent = saidSent(h);
  return (
    <JobCard face={face} href={`/jobs/${h.code}`} title={h.title} who={h.payee_name} meta={<>To {h.payee_name ? <Faced face={h.payee_face}>{h.payee_name}</Faced> : "nobody yet"}</>}
      top={(
        <Top amount={h.amount} currency={h.currency} note={feeNote(h)}>
          <span className={`${CHIP} ${sent ? "bg-sunk text-ink-2" : "bg-brand-soft text-brand-ink"}`}>{sent ? "Sent, being confirmed" : "Needs your payment"}</span>
          <span className={`${CHIP} bg-sunk text-ink-2`}>{RAIL[h.rail] ?? "Bank transfer"}</span>
        </Top>
      )}>
      {/* a transfer's own steps; a card payment has none, and a wallet pays into the escrow with its own button */}
      {h.rail_ref && h.rail !== "stripe" && !(h.rail === "usdc" && wallet) && <HowToPay h={h} to={to} tz={tz} />}
      <div className="mt-auto pt-3 border-t border-line">
        {h.rail === "usdc" && wallet ? (gate?.ok === false ? <WhyNot why={gate.why} /> : <EscrowFund holdId={h.id} config={wallet} />) :
        // the step that moves it is the bright button at the row's end; the details stay one press away
        <div className="flex flex-row-reverse flex-wrap justify-start gap-2">
          {/* details given, nothing said yet: "I've sent it" is the step */}
          {h.rail_ref && h.rail !== "stripe" && !h.payer_sent_at && gate?.ok !== false && (
            <ActForm action={markSentAction} className="[&>div]:mt-0" follow={false} tone="brand" submit={h.rail === "usdc" ? "I've sent the USDC" : "I've sent the transfer"}>
              <input type="hidden" name="holdId" value={h.id} />
            </ActForm>
          )}
          {/* a transfer whose details are given shows them above (How to pay), so there is nothing to ask for again; a card goes back to its
              payment page, and a hold with no details yet asks for them */}
          {!(h.rail_ref && h.rail !== "stripe") && (
            <ActForm gate={gate} action={fundHoldAction} className="[&>div]:mt-0" follow={h.rail === "stripe" /* to the card page; a transfer's details show here */} tone="brand" /* the same action, the same button on every row (26 V-45) */
              submit={h.rail_ref ? "Back to the payment page" : h.rail === "stripe" ? "Fund it · pay by card" : h.rail === "usdc" ? "Fund it · USDC instructions" : "Fund it · bank transfer details"}>
              <input type="hidden" name="holdId" value={h.id} />
            </ActForm>
          )}
          {/* last and quietest: said too early: taken back while nothing arrived, so the operator does not look for money that is not coming */}
          {h.payer_sent_at && gate?.ok !== false && (
            <ActForm action={unmarkSentAction} className="[&>div]:mt-0" follow={false} tone="quiet" submit="Not sent yet"
              confirm="Take back that it is sent? The operator stops looking for it and the holder is told it is not on its way yet.">
              <input type="hidden" name="holdId" value={h.id} />
            </ActForm>
          )}
        </div>}
      </div>
    </JobCard>
  );
}

/** A fee to Pantara: an invoice, led by Pantara's mark, its own page the door. */
function FeeCard({ r, tz }: { r: Owed; tz: Fmt | string }) {
  return (
    <li className={CARD} data-late={r.overdue || undefined}>
      <Top amount={r.amount} currency={r.currency}>
        <span className={`${CHIP} bg-sunk text-ink-2`}>Fee to Pantara</span>
        <span className={`${CHIP} ${r.overdue ? "bg-disputed-room text-disputed-deep" : "bg-sunk text-ink-2"}`}>{r.due_at ? (r.overdue ? `Overdue since ${fmtDate(r.due_at, tz)} · posting is paused` : `Due ${fmtDate(r.due_at, tz)}`) : "Due now"}</span>
      </Top>
      <div className="flex items-center gap-3 min-w-0">
        <Mark size={40} />
        <div className="grid gap-0.5 min-w-0">
          <Link className={TITLE} href={`/money/invoices/${r.number}`}>{r.kind === "raise" ? "Raise fee" : "Fee on work paid outside Pantara"}</Link>
          <span className={META}>{r.title} · quote {r.number} on the transfer</span>
        </div>
      </div>
    </li>
  );
}

/** All this company owes, by currency: the holds to pay in, Pantara's invoices, and work paid outside Pantara that both ticked. The head's
 *  figure and this section's count are this one sum. */
export function oweOf(d: MoneyBoard, s: MoneyStates, owed: Owed[]) {
  const outside = s.outside.filter((o) => o.iAmPoster && o.state === "confirmed");
  const total: Record<string, bigint> = { ...d.direction.toFund };
  for (const r of owed) total[r.currency] = (total[r.currency] ?? 0n) + r.amount;
  for (const o of outside) total[o.currency] = (total[o.currency] ?? 0n) + o.price;
  return { outside, total, count: d.n.toFund + owed.length + outside.length };
}

export function Owe({ d, s, owed, fundGates, tz, bank, usdc = null, faces = {} }: { d: MoneyBoard; s: MoneyStates; owed: Owed[]; fundGates: Gate[]; tz: Fmt | string; /** Pantara's account, as an operator set it under Platform */ bank?: string | null;
  /** Pantara's USDC address, where a USDC transfer is sent */ usdc?: string | null;
  /** each job's own card face, by job id (the page draws them with the jobs module's face) */ faces?: Faces }) {
  const { outside, count } = oweOf(d, s, owed);
  const fund = d.toFund.map((h, i) => ({ h, i }));
  const to: PayTo = { bank: bank ?? null, usdc };
  return (
    <div className="grid gap-7 min-w-0 max-xl:order-1">
      <section id="fund" aria-labelledby="fund-h" className="grid gap-3.5 scroll-mt-20 min-w-0">
        <div className="flex items-baseline justify-between gap-3 flex-wrap">
          <h2 id="fund-h" className={H2}>You owe{count > 0 && <> <span className={COUNT}>{count}</span></>}</h2>
          {d.n.toFund > d.toFund.length && <ButtonLink href="/money?list=toFund#fund" tone="line" size="sm">See all {d.n.toFund}</ButtonLink>}
        </div>
        {count === 0 ? <p className="rounded-[18px] bg-surface px-5 py-4 text-[14px] text-ink-2 shadow-[inset_0_0_0_1px_var(--color-line)]">Nothing to pay.</p> : (
          // the most pressing first: an overdue fee, what still needs your payment, the other fees, work to pay for directly, then what
          // you sent and an operator has to see arrive
          <ul className="grid gap-3">
            {owed.filter((r) => r.overdue).map((r) => <FeeCard key={r.id} r={r} tz={tz} />)}
            {fund.filter(({ h }) => !saidSent(h)).map(({ h, i }) => <FundCard key={h.id} h={h} gate={fundGates[i]} tz={tz} face={faces[h.job_id]} to={to} />)}
            {owed.filter((r) => !r.overdue).map((r) => <FeeCard key={r.id} r={r} tz={tz} />)}
            {outside.map((o) => (
              <JobCard key={o.job_id} face={faces[o.job_id]} href={`/jobs/${o.code}`} title={o.title} who={o.holder_name} meta={<>To {o.holder_name ?? "the holder"}, outside Pantara</>}
                top={<Top amount={o.price} currency={o.currency}><span className={`${CHIP} bg-sunk text-ink-2`}>Pay directly</span></Top>} />
            ))}
            {fund.filter(({ h }) => saidSent(h)).map(({ h, i }) => <FundCard key={h.id} h={h} gate={fundGates[i]} tz={tz} face={faces[h.job_id]} to={to} />)}
          </ul>
        )}
        {owed.length > 0 && bank && <div id="owed" className="rounded-[14px] bg-sunk px-4 py-3 text-[12.5px] grid gap-0.5 scroll-mt-20"><b className="font-semibold">Pay Pantara to</b><span className="whitespace-pre-wrap">{bank}</span></div>}
      </section>

      {d.toTick.length > 0 && (
        <section aria-labelledby="tick-h" className="grid gap-3.5 min-w-0">
          <h2 id="tick-h" className={H2}>Confirm delivery <span className={COUNT}>{d.n.toTick}</span></h2>
          <ul className="grid gap-3">{d.toTick.map((h) => (
            <JobCard key={h.id} face={faces[h.job_id]} href={`/jobs/${h.code}`} title={h.title} who={h.payee_name} meta={<>By {h.payee_name ? <Faced face={h.payee_face}>{h.payee_name}</Faced> : "the holder"}</>}
              top={<Top amount={h.amount} currency={h.currency} note={feeNote(h)}><span className={`${CHIP} bg-[color-mix(in_srgb,var(--color-gold)_18%,transparent)] text-gold-ink`}>Delivered</span></Top>}>
              <div className="mt-auto flex justify-end"><ButtonLink href={`/jobs/${h.code}`} tone="line" size="sm">Confirm it is done</ButtonLink></div>
            </JobCard>
          ))}</ul>
        </section>
      )}
    </div>
  );
}
