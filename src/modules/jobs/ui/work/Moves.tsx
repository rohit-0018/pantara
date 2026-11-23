// The moves on one My Work card, the prototype's way (legacy WorkActs): Hand back · Hand on · Declare done, each opening a panel that
// says what the move does before it runs. The same acts and the same may() gate as the job page's controls.
// Funding, answering a question and deciding an offer or a hand-on open a panel too (walkthrough 2026-10-24 W2).
import Link from "next/link";
import type { Actor } from "@/core/session";
import { allowed } from "@/core/authz";
import { fmtDate } from "@/core/when";
import { Field, Input, Textarea } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import * as A from "@/app/_actions/jobs";
import type { WorkRow } from "../../queries";
import type { CardMove } from "../../work-queries";
import { fundHoldAction, markSentAction } from "@/app/_actions/money";
import { EscrowFund } from "@/modules/money/ui/money/EscrowFund";
import { escrowConfig } from "@/modules/money/escrow-config";
import { Amount } from "@/ui/Approx";
import { takeBackRefusal, HAND_ON_DAYS } from "../../schema";
import { Asks, type Ask } from "./Asks";

// the card's one move is persimmon, the house's one interactive colour (2026-11-23: on the night's surface the brand-deep door all but vanished)
const door = "inline-flex items-center justify-center min-h-10 px-5 rounded-full bg-brand text-[#1b1420] text-[14px] font-semibold whitespace-nowrap hover:bg-brand-lo";
const quiet = "inline-flex items-center justify-center min-h-10 px-4 rounded-full bg-sunk text-[13px] font-semibold text-ink-2 hover:bg-line whitespace-nowrap";
const flat = "[&>div]:mt-0";

/** What the move is called on a button, from the work list's own move sentence. */
export function moveLabel(move: string): string {
  if (move === "deliver") return "Declare done";
  if (move === "confirm") return "Confirm it";
  if (move === "decide an offer") return "Decide the offer";
  if (move === "answer a question") return "Answer the question";
  if (move === "decide a hand-on") return "Decide the hand-on";
  if (move === "accept a hand-on") return "Answer the hand-on";
  if (move.startsWith("fund ")) return "Fund it";
  return move.charAt(0).toUpperCase() + move.slice(1);
}

/** Where a move that is not a form on the card is made. */
export function moveHref(r: Pick<WorkRow, "code" | "move">): string {
  if (r.move?.startsWith("fund ")) return "/money#fund";
  if (r.move === "decide an offer" || r.move === "answer a question" || r.move === "accept a hand-on") return `/jobs/${r.code}#threads`;
  return `/jobs/${r.code}`;
}

const first = (name: string | null | undefined) => name ?? "the other side";

/** Your tick is in: since when, and where to ask them (the job room; there is no nudge act, so nothing is invented). Who it waits on is
 *  the card's own move line just above, so it is not said twice (Kirill 2026-11-22: less text, nothing duplicated). */
function Waiting({ r, actor }: { r: WorkRow; actor: Actor }) {
  return (
    <div className="grid gap-2">
      <p className="text-[13px] text-ink-2">Your tick is in{r.my_confirmed_at ? ` since ${fmtDate(r.my_confirmed_at, actor.settings)}` : ""}.</p>
      <Link href={r.room_id ? `/inbox/${r.room_id}` : `/jobs/${r.code}`} className={`${quiet} justify-self-start`}>Ask them to tick</Link>
    </div>
  );
}

/** The moves that wait on an answer, made on the card: what it is, said first, then the same act the job page or Money runs (W2). */
function answerAsks(r: WorkRow, x: CardMove, actor: Actor): Ask[] {
  const on = <Link href={`/jobs/${r.code}#threads`} className="underline">the whole thread on the job</Link>;
  if (r.move?.startsWith("fund ") && x.hold) {
    const h = x.hold; const wallet = escrowConfig();
    return [{ key: "fund", label: "Fund it", primary: true, q: `Pay in ${h.currency} for this job?`,
      note: <>You pay in <Amount minor={h.amount} currency={h.currency} />. Pantara holds it and releases it to {first(r.holder_name)} only when you both tick the job done.{h.rail === "manual" ? " You get the bank transfer details and a reference to quote; an operator confirms when it arrives." : h.rail === "usdc" ? (wallet ? " You pay it into the escrow from your own wallet; it is released to their wallet when you both tick." : " You get the address and a memo to quote; an operator confirms when it arrives.") : ""}</>,
      form: h.rail === "usdc" && wallet ? <EscrowFund holdId={h.id} config={wallet} />
        // the details are out: saying it is sent is the move, the details stay one press away (0055)
        : h.rail_ref && h.rail !== "stripe" ? <div className="grid gap-2 justify-items-start">
          <ActForm action={markSentAction} follow={false} submit={h.rail === "usdc" ? "I've sent the USDC" : "I've sent the transfer"} tone="brand" className={flat}><input type="hidden" name="holdId" value={h.id} /></ActForm>
          <ActForm action={fundHoldAction} follow={false} submit="Show the payment details again" tone="line" className={flat}><input type="hidden" name="holdId" value={h.id} /></ActForm>
        </div>
        : <ActForm action={fundHoldAction} follow={false} submit={h.rail === "stripe" ? (h.rail_ref ? "Back to the payment page" : "Pay by card") : h.rail === "usdc" ? "USDC instructions" : "Bank transfer details"} tone="brand" className={flat}><input type="hidden" name="holdId" value={h.id} /></ActForm> }];
  }
  if (r.move === "answer a question" && x.question) {
    const q = x.question;
    return [{ key: "answer", label: "Answer the question", primary: true, q: `${q.by} asks`,
      note: <>“{q.body}” Your answer is shown on the job to everyone who can see it.{r.questions > 1 && <> {r.questions - 1} more {r.questions === 2 ? "waits" : "wait"} on {on}.</>}</>,
      form: <ActForm action={A.answerAction} submit="Answer" tone="brand" className="grid gap-2"><input type="hidden" name="questionId" value={q.id} /><Field label="Your answer"><Textarea name="answer" rows={2} maxLength={4000} required /></Field></ActForm> }];
  }
  if (r.move === "decide an offer" && x.offer) {
    const o = x.offer; const fields = (d: string) => <><input type="hidden" name="offerId" value={o.id} /><input type="hidden" name="decision" value={d} /></>;
    return [{ key: "offer", label: "Decide the offer", primary: true, q: `${o.by} proposes different terms`,
      note: <>{o.price !== null ? <Amount minor={o.price} currency={o.currency} /> : "The same price"}, {o.deadline ? `by ${fmtDate(o.deadline, actor.settings)}` : "the same deadline"}.{o.note && <> “{o.note}”</>} Accepting gives them the job on these terms; refusing leaves it open.{r.offers > 1 && <> {r.offers - 1} more on {on}.</>}</>,
      form: <div className="flex gap-2 flex-wrap"><ActForm action={A.decideCounterOfferAction} submit="Accept these terms" tone="brand" className={flat}>{fields("accept")}</ActForm><ActForm action={A.decideCounterOfferAction} submit="Refuse" tone="dark" className={flat}>{fields("refuse")}</ActForm></div> }];
  }
  if ((r.move === "decide a hand-on" || r.move === "accept a hand-on") && x.handOn) {
    const h = x.handOn; const agree = r.move === "decide a hand-on";
    const fields = (d: string) => <><input type="hidden" name="handOnId" value={h.id} /><input type="hidden" name="decision" value={d} /></>;
    return [{ key: "handon", label: moveLabel(r.move), primary: true, q: agree ? `${h.from} wants to hand this to ${h.to}` : `${h.from} hands this job to you`,
      note: <>“{h.reason}” {agree ? `If you agree, ${h.to} is asked to accept it; until then it stays with ${h.from}.` : `Accepting makes it yours, at its price and deadline; ${r.poster_name} has agreed.`}</>,
      form: <div className="flex gap-2 flex-wrap">{agree
        ? <><ActForm action={A.decideHandOnAction} submit="Agree" tone="brand" className={flat}>{fields("agree")}</ActForm><ActForm action={A.decideHandOnAction} submit="Refuse" tone="dark" className={flat}>{fields("refuse")}</ActForm></>
        : <><ActForm action={A.respondHandOnAction} submit="Accept the job" tone="brand" className={flat}>{fields("accept")}</ActForm><ActForm action={A.respondHandOnAction} submit="Decline" tone="dark" className={flat}>{fields("decline")}</ActForm></>}</div> }];
  }
  return [];
}

export function Moves({ r, actor, x }: { r: WorkRow; actor: Actor; /** what the card's move needs, when it is made in place */ x?: CardMove }) {
  if (!actor.companyId || !allowed(actor, "company.act", null).ok) return null; // the page says why once
  const poster = actor.companyId === r.company_id;
  const holder = actor.companyId === r.holder_company_id;
  const hid = <input type="hidden" name="jobId" value={r.id} />;
  const asks: Ask[] = [];
  let lead: React.ReactNode = null;
  if (r.state === "accepted" && holder) {
    asks.push(
      { key: "back", label: "Hand back", q: "Hand this back?", note: `It goes back to ${r.poster_name}, who can post it again. Your reason is written on the job. Handing back before you deliver does not count as a failure on your record.`,
        form: <ActForm action={A.handBackAction} submit="Hand it back" tone="dark" className="grid gap-2">{hid}<Field label="Why you are handing it back"><Textarea name="reason" rows={2} maxLength={1000} required /></Field></ActForm> },
      { key: "on", label: "Hand on", q: "Hand this on?", note: `Another company takes it over. ${r.poster_name} has to agree and they have to accept within ${HAND_ON_DAYS} days; until then it stays yours and the deadline still runs against you.`,
        form: <ActForm action={A.proposeHandOnAction} submit="Send the offer" tone="dark" className="grid gap-2">{hid}<Field label="Hand it to (their handle)"><Input name="toCompanyId" required /></Field><Field label="Why"><Textarea name="reason" rows={2} maxLength={1000} required /></Field></ActForm> },
      { key: "done", label: "Declare done", primary: !r.fundWait, q: "Declare it done?",
        note: <>This tells {r.poster_name} the work is delivered. Then each of you confirms it against the criteria, and neither of you can confirm for the other.{r.fundWait && <> It is not funded yet, so delivering now is at your own risk.</>}</>,
        form: <ActForm action={A.deliverAction} submit="Declare done" tone="brand" className={flat}>{hid}</ActForm> },
    );
  } else if (r.state === "delivered" && (poster || holder)) {
    const them = first(poster ? r.holder_name : r.poster_name);
    const theyTicked = r.confirmedBy.length > 0 && !r.iConfirmed;
    if (r.iConfirmed) lead = <Waiting r={r} actor={actor} />;
    else asks.push({ key: "confirm", label: poster ? "Confirm it is done" : "Confirm delivery", primary: true, q: "Confirm it?",
      note: theyTicked ? `This is your tick, and ${them} has ticked already, so it closes the job.` : `This is your tick. ${them} still has to tick before it closes, and neither of you can tick for the other.`,
      form: <ActForm action={A.confirmAction} submit="Confirm" tone="brand" className={flat}>{hid}</ActForm> });
    if (poster) asks.unshift({ key: "dispute", label: "Dispute", q: "Say it is not done?", note: "Name what is missing against the criteria. Any held money stays frozen until an operator decides.",
      form: <ActForm action={A.disputeAction} submit="Raise the dispute" tone="dark" className="grid gap-2">{hid}<Field label="What is missing against the criteria"><Textarea name="reason" rows={2} maxLength={1000} required /></Field></ActForm> });
  } else if (r.move && x && answerAsks(r, x, actor).length) {
    asks.push(...answerAsks(r, x, actor));
  } else if (r.move) {
    lead = <Link href={moveHref(r)} className={`${door} justify-self-start`}>{moveLabel(r.move)}</Link>;
  }
  // the poster's own moves on a job nobody holds, or one that ended: the same acts as the job page's options (C.md C14)
  let edit: React.ReactNode = null;
  if (poster && allowed(actor, "job.poster", { companyId: r.company_id }).ok) {
    if (r.state === "open" && !r.holder_company_id) {
      edit = <Link href={`/jobs/${r.code}/edit`} className={quiet}>Edit</Link>;
      asks.push(
        { key: "offer", label: "Offer directly", q: "Offer it to one company?", note: "They are asked to take it. It stays on the market until somebody accepts.",
          form: <ActForm action={A.inviteAction} submit="Send the offer" tone="dark" className="grid gap-2">{hid}<Field label="Their handle, as on their record"><Input name="companyId" required /></Field></ActForm> },
        { key: "withdraw", label: "Withdraw", q: "Withdraw this job?", note: "It comes off the market at once. Your reason is written on the job, and you can post it again later.",
          form: <ActForm action={A.withdrawAction} submit="Withdraw it" tone="dark" className="grid gap-2">{hid}<Field label="Why you are withdrawing it"><Textarea name="reason" rows={2} maxLength={1000} required /></Field></ActForm> },
      );
    }
    if (r.state === "accepted" && !takeBackRefusal(r, null)) asks.push({ key: "takeback", label: "Take it back", q: "Take it back?", // overdue past the grace (27 S-2)
      note: `It ends here and any held money goes back to you. It counts as not delivered on ${first(r.holder_name)}'s record. You can post it again.`,
      form: <ActForm action={A.takeBackAction} submit="Take it back" tone="dark" className="grid gap-2">{hid}<Field label="Why you are taking it back"><Textarea name="reason" rows={2} maxLength={1000} required /></Field></ActForm> });
    if (["withdrawn", "handed_back", "expired"].includes(r.state) && allowed(actor, "job.post", null).ok) asks.push({ key: "repost", label: "Post it again", q: "Post this again?", // not offered while restricted (27 R-4)
      note: "A new job at a new code, with this one's brief and criteria. The old one stays as it is.",
      form: <ActForm action={A.repostAction} submit="Post it again" tone="dark" className="grid gap-2">{hid}<Field label="New deadline (optional)"><Input name="deadline" type="datetime-local" /></Field>{r.no_criteria && <Field label="What done means, one per line"><Textarea name="criteria" rows={3} required /></Field>}</ActForm> });
  }
  if (!lead && !edit && asks.length === 0) return null;
  return (
    // at the card's foot behind a hairline, so a row of cards lines its moves up
    <div className="grid gap-2.5 min-w-0 mt-auto pt-3.5 border-t border-line">
      {lead}
      {asks.length > 0 ? <Asks asks={asks} lead={edit} /> : edit && <div className="flex">{edit}</div>}
    </div>
  );
}
