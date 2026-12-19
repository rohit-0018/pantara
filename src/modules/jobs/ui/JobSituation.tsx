// One sentence under the title of every job page: what is going on and whose move it is (clarity review, 2026-10-15).
// "Your move" when it is the viewer's; who it waits on otherwise; a closing sentence once the job has left the road. Drawn as the
// job's status card (2026-11-25): the state's own colours, its sign and its word over the sentence; persimmon when the move is yours.
import { saysItIsSent } from "@/modules/money/escrow-config";
import Link from "next/link";
import { fmt, RELEASE_CONFIRM_WITHIN, settledNote } from "@/core/money";
import { fmtDate, type Fmt } from "@/core/when";
import { possessive } from "@/ui/labels";
import { STATE_LABEL } from "../schema";

/** Each state's colour token (globals.css: --color-<t>, -room and -deep, each with its night value) and its sign. */
const TONE: Record<string, string> = { open: "open", accepted: "held", delivered: "delivered", confirmed: "verified", paid: "verified", disputed: "disputed" };
const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 2.2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
const SIGN: Record<string, React.ReactNode> = {
  accepted: <path {...stroke} d="M8 7V5.5A1.5 1.5 0 0 1 9.5 4h5A1.5 1.5 0 0 1 16 5.5V7M4 9a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM4 12.5h16" />,
  delivered: <path {...stroke} d="M12 3 4 7v10l8 4 8-4V7zM4 7l8 4 8-4M12 11v10" />,
  confirmed: <path {...stroke} d="m3 13 4 4 7.5-9M10.5 15.5 12 17l8.5-10" />,
  paid: <path {...stroke} d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8.5 12.5l2.5 2.5 4.5-5" />,
  disputed: <path {...stroke} d="M12 3 2.5 20h19zM12 10v4M12 17.2h.01" />,
  ended: <path {...stroke} d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8 12h8" />,
};

type Job = { code: string; state: string; price: bigint; currency: string; deadline: Date | null; poster_name: string; holder_name: string | null; viewerIsPoster: boolean; viewerIsHolder: boolean; withdrawn_reason: string | null; /** cancelled after it was taken (Take-Rate §5.9; 0129) */ cancelled_by?: string | null; paymentTerms: { hold: string } };
type Hold = { /** what Stripe said when it would not send it */ rail_says?: string | null; state: string; amount: bigint; currency: string; /** the payer said the transfer is on its way (0055); never money */ payer_sent_at?: Date | string | null; rail?: string; rail_ref?: string | null; payee_minor: string | number | bigint | null; /** Pantara's fee held on top of the price (the take rate); null under the old model */ fee_held_minor?: string | number | bigint | null; fee_minor: string | number | bigint | null; rail_release_ref: string | null; releasePending: boolean; fee_bps?: number | null; /** waits for the payee's Stripe account */ needs_account?: boolean | null; /** the payer's bank pulled the card payment back */ charged_back?: boolean | null } | null;
type Facts = { repostCode: string | null; disputedBy: string | null; disputedAt: Date | null; invoiceNumber: string | null; iConfirmed: boolean; posterTicked: boolean; holderTicked: boolean; confirmedBy: string[]; endedAt: Date | null; /** open, offered directly to these companies and waiting on them (24 T-7) */ offeredTo?: string[]; /** offers to fill it from the Wire, waiting in Requests (25 T-10) */ wireOffers?: { id: string; name: string }[]; /** an operator decided a dispute: the job closed on that, not on two ticks */ decided?: { decision: string; reason: string } | null; /** the poster took it back undelivered (27 S-2) */ takenBack?: boolean; /** confirmed work the holder's score leaves out until the poster is verified: their score's address */ unscored?: string | null };

const andList = (names: string[]) => names.length <= 1 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;

export function JobSituation({ job, hold, facts, tz, canAct = true, needsCheck = false, blocked = false, signedIn = true, waitsOnStep = false }: { job: Job; hold: Hold; facts: Facts; tz: Fmt; /** a stranger reading a public job is told what signing in gives */ signedIn?: boolean; /** a project step still waiting on an earlier one: not deliverable yet */ waitsOnStep?: boolean; canAct?: boolean; /** Accept waits only on the viewer's identity check */ needsCheck?: boolean; /** Accept is closed to the viewer for another reason, said under Your options */ blocked?: boolean }) {
  const me = job.viewerIsPoster || job.viewerIsHolder;
  const holder = job.holder_name ?? "the holder";
  const price = fmt(job.price, job.currency);
  const net = hold?.payee_minor !== null && hold?.payee_minor !== undefined ? fmt(BigInt(hold.payee_minor), hold.currency) : null;
  // the take rate: the buyer funds the price plus Pantara's fee and the holder gets the whole price (Take-Rate §3)
  const feeHeld = hold?.fee_held_minor != null ? BigInt(hold.fee_held_minor) : null;
  const incl = feeHeld ? `, including Pantara's ${fmt(feeHeld, hold!.currency)} fee` : "";
  let text: React.ReactNode = null;
  let move = false;
  // whether money was held, released or returned is the two sides' business (DEVIATIONS 2026-10-17): a stranger reads that the work
  // closed, never "£1,200 released to …" or "No money was held" (26 C-9). An operator is given the hold and reads it.
  const outsider = !me && !hold;
  // the decision's amounts and reason are the two sides' business; anyone else reads that an operator decided it, nothing more
  const d = facts.decided && ["confirmed", "paid", "handed_back"].includes(job.state) ? facts.decided : null;
  // who moves money not landed yet: the payee setting up Stripe, Stripe itself, or an operator (QA 2026-12-12 #30)
  const note = settledNote(hold?.rail_says);
  const whoSends = (what: string) => hold?.needs_account ? (job.viewerIsHolder ? " It is sent once your Stripe account is ready: set up Stripe under Money → Payouts." : ` It waits for ${holder} to set up Stripe; Stripe sends it by itself once ready.`)
    : hold?.rail === "stripe" && !hold.rail_says ? ` Stripe sends ${what}; you are told.` : `${note ? ` ${note}.` : ""} An operator confirms ${what}; you are told.`;
  // a card refund is Stripe's to send, not an operator's (QA 2026-12-12 #35)
  const owedBack = (amt: string) => hold?.rail === "stripe" && !hold.rail_says ? `${amt} is going back to your card: Stripe is returning it, and you are told.` : `${amt} is owed back to you; an operator sends it and you are told.`;
  if (d && !me) text = "Closed by an operator's decision on a dispute between the two sides.";
  else if (d && (!hold || ["pending", "cancelled"].includes(hold.state))) { // decided with nothing held: whose account stands, no money (27 S-1)
    const why = d.reason.replace(/[.!?]+$/, "");
    text = d.decision === "refund" ? <>An operator decided the dispute: {job.viewerIsPoster ? "your" : possessive(job.poster_name)} account of the work stands, and it is closed as not delivered. Nothing was held, so no money moves. Reason: {why}.</>
      : <>An operator decided the dispute: {job.viewerIsHolder ? "your" : possessive(holder)} account of the work stands, and it is closed as delivered. Nothing was held through Pantara{hold?.state === "pending" ? `; the ${fmt(hold.amount, hold.currency)} hold is still to be paid in` : ""}. Reason: {why}.</>;
  }
  else if (d && hold) {
    const back = BigInt(hold.amount) - (hold.payee_minor != null ? BigInt(hold.payee_minor) + BigInt(hold.fee_minor ?? 0) : 0n);
    const landed = !!hold.rail_release_ref;
    const why = d.reason.replace(/[.!?]+$/, "");
    text = d.decision === "refund"
      ? <>An operator decided the dispute: refunded. {fmt(hold.amount, hold.currency)} {landed ? "went back" : "goes back"} to {job.viewerIsPoster ? "you" : job.poster_name}. Reason: {why}.</>
      : d.decision === "split"
        ? <>An operator decided the dispute: split. {job.viewerIsHolder ? "You get" : `${holder} gets`} {net} after the fee; {fmt(back, hold.currency)} {hold.rail === "stripe" ? "goes back to the card that paid" /* never a balance: returnPart sends it to the card (live check 2026-12-11) */ : <>is credited to {job.viewerIsPoster ? "your" : possessive(job.poster_name)} Pantara balance</>}. Reason: {why}.{!landed && whoSends(job.viewerIsHolder ? "your share" : "the holder's share")}</>
        : <>An operator decided the dispute: released to {job.viewerIsHolder ? "you" : holder}, {net ?? price} after the fee. Reason: {why}.{!landed && whoSends("it")}</>;
  }
  // an unfunded hold was cancelled, not refunded: nothing was paid in, so nothing is owed back (walkthrough 2026-10-23 J16)
  const paidIn = !!hold && !["pending", "cancelled"].includes(hold.state);
  // the payer said the transfer was sent before the job ended: it may still come, and is then owed back (said once, after the switch)
  const lateSent = hold?.state === "cancelled" && !!hold.payer_sent_at;
  if (!d) switch (job.state) {
    case "open":
      text = job.viewerIsPoster && facts.offeredTo?.length ? <>Offered to {andList(facts.offeredTo)} directly; waiting on {facts.offeredTo.length === 1 ? "them" : "one of them"} to accept or decline. You are told either way.</>
        : job.viewerIsPoster && facts.wireOffers?.length ? <>{andList(facts.wireOffers.map((o) => o.name))} offered to fill it from the Wire; {facts.wireOffers.length === 1 ? "the offer waits" : "the offers wait"} on you in <Link className="underline" href={`/inbox/requests#${facts.wireOffers[0]!.id}`}>Requests</Link>. Or wait for a company to accept.</>
        : job.viewerIsPoster ? (canAct ? "Waiting for a company to accept. Nothing to do unless you want to offer it to one company below." : "Waiting for a company to accept.") : me ? null : canAct && needsCheck ? <>Open. Taking work needs a passed identity check, which a person reviews: <Link className="underline" href="/settings#verification">get verified</Link>, then accept it.</> : waitsOnStep ? "Open, but not takeable yet: it waits on earlier steps of its project, listed below." : canAct && blocked ? <>Open, but you cannot take it yet: <Link className="underline" href="#act">see why</Link>.</> : !signedIn ? <>Open. <Link className="underline" href={`/enter?to=${encodeURIComponent(`/jobs/${job.code}`)}`}>Sign in</Link> or <Link className="underline" href={`/join?to=${encodeURIComponent(`/jobs/${job.code}`)}`}>join</Link> to accept it or propose different terms.</> : canAct ? "Open: accept it and it is yours to deliver by its deadline; or propose different terms." : "Open: an owner or a manager on your side may accept it or propose different terms.";
      break;
    case "accepted":
      if (hold?.state === "pending" && hold.payer_sent_at) { // said to be sent: the operator's step now, not the poster's
        const amt = fmt(hold.amount, hold.currency);
        if (job.viewerIsPoster) text = <>You said the {amt} transfer is sent on {fmtDate(hold.payer_sent_at, tz)}. Waiting on an operator to see it arrive; then it is held and {holder} is told.</>;
        else if (job.viewerIsHolder) text = <>{job.poster_name} says {amt} is sent. Nothing is held until an operator sees it arrive; you are told when it does. You can mark it delivered before then, at your own risk until it is held.</>;
        else text = `Taken by ${holder}; ${job.poster_name} says the money is sent, and an operator confirms it arriving.`;
      } else if (hold?.state === "pending") {
        if (job.viewerIsPoster) { move = true; text = saysItIsSent({ rail: hold.rail ?? "", rail_ref: hold.rail_ref ?? null })
          ? <>Send {fmt(hold.amount, hold.currency)}{incl} quoting {hold.rail_ref} so {holder} can start, then <Link className="underline" href="/money#fund">say it is sent on Money</Link>.</>
          : <>Fund {fmt(hold.amount, hold.currency)}{incl} so {holder} can start · <Link className="underline" href="/money#fund">fund it on Money</Link>.</>; }
        else if (job.viewerIsHolder) text = <>Waiting for {job.poster_name} to fund {fmt(feeHeld ? BigInt(hold.amount) - feeHeld : hold.amount, hold.currency)}; you are told when the money is in. You can mark it delivered before then, at your own risk until it is funded.</>;
        else text = `Taken by ${holder}, waiting on ${job.poster_name} to fund it.`;
      } else if (job.viewerIsHolder && waitsOnStep) text = "Yours, but it waits on an earlier step of the project; the note below says which. You are told when it is unblocked.";
      else if (job.viewerIsHolder) { move = true; text = "Deliver the work, then press Declare done."; }
      else text = <>Waiting on {holder} to deliver{job.deadline && <> by {fmtDate(job.deadline, tz)}</>}.</>;
      break;
    case "delivered": {
      // "releases" only when the other tick is already in: one tick alone moves nothing
      const held = !!hold && hold.state === "held";
      const otherIn = job.viewerIsPoster ? facts.holderTicked : facts.posterTicked;
      const other = job.viewerIsPoster ? holder : job.poster_name;
      // before release the net is not booked yet: the price, less the fee by name
      const fee = net ? (net !== price ? " after the fee" : "") : hold?.fee_bps ? `, less the ${Number(hold.fee_bps) / 100}% fee` : "";
      const then = otherIn ? (held ? <>; that releases {net ?? price} to {job.viewerIsPoster ? holder : "you"}{fee}</> : "; that closes it") : <>; then it waits on {possessive(other)} tick{held ? " before the money is released" : ""}</>;
      if (job.viewerIsPoster && !facts.iConfirmed) { move = true; text = <>Confirm it is done{then}. Dispute it instead if it is not.</>; }
      else if (job.viewerIsHolder && !facts.iConfirmed) { move = true; text = <>Confirm delivery on your side{then}.</>; }
      else if (me) text = <>You ticked it. Waiting on {other} to confirm{held ? "; that releases the money" : ""}.</>;
      else text = !facts.posterTicked && !facts.holderTicked ? "Delivered. Waiting on both sides to confirm." : <>Waiting on {facts.posterTicked ? holder : job.poster_name} to confirm.</>;
      break;
    }
    case "confirmed":
      if (hold?.state === "pending" && !outsider) { // never paid in, so nothing is released until it is (27 M-1)
        const owed = fmt(hold.amount, hold.currency);
        if (hold.payer_sent_at) { text = <>Both confirmed. {job.viewerIsPoster ? "You said" : `${job.poster_name} says`} the {owed} transfer is sent; once an operator sees it arrive it is released to {job.viewerIsHolder ? "you" : holder}.</>; break; }
        if (job.viewerIsPoster) { move = true; text = saysItIsSent({ rail: hold.rail ?? "", rail_ref: hold.rail_ref ?? null })
          ? <>Both confirmed, but the {owed} was never paid in. Send it quoting {hold.rail_ref}, then <Link className="underline" href="/money#fund">say it is sent on Money</Link>; it is released to {holder} as soon as it arrives.</>
          : <>Both confirmed, but the {owed} hold was never paid in · <Link className="underline" href="/money#fund">fund it on Money</Link> and it is released to {holder} as soon as it is in.</>; }
        else text = <>Both confirmed. Waiting on {job.poster_name} to fund {owed}; it is released to {job.viewerIsHolder ? "you" : holder} as soon as it is in.</>;
        break;
      }
      text = outsider ? "Done: both sides confirmed the work. Nothing more to do." : job.paymentTerms.hold === "none" ? <>Done. No money moved through Pantara; {job.viewerIsPoster ? `pay ${holder} as agreed` : `${job.poster_name} pays you as agreed`}. Nothing more to do.</> : hold?.needs_account ? (job.viewerIsHolder ? <>Both confirmed. {net ?? price} is yours once your Stripe account is ready: set up Stripe under <Link className="underline" href="/money?tab=payouts#payouts">Money → Payouts</Link> to receive it.</> : <>Both confirmed. {net ?? price} waits for {holder} to set up Stripe; Stripe sends it by itself once it is ready.</>)
        : hold?.rail === "stripe" && !hold.rail_says ? <>Both confirmed. {net ?? price} is on its way to {job.viewerIsHolder ? "your" : `${possessive(holder)}`} Stripe account; you are told when it lands.</>
        : <>Both confirmed.{note ? ` ${note}.` : ""} {net ?? price} is being released to {job.viewerIsHolder ? "you" : holder}: an operator confirms it {RELEASE_CONFIRM_WITHIN}, and you are told when it lands.</>;
      break;
    case "paid":
      text = outsider ? "Done: both sides confirmed the work. Nothing more to do." : <>Settled: {job.viewerIsPoster ? <>you paid {feeHeld ? `${fmt(job.price + feeHeld, job.currency)} including Pantara's fee` : price}; {net ?? price} reached {holder}{net && net !== price ? " after the fee" : ""}</> : job.viewerIsHolder ? <>{net ?? price} released to you{net && net !== price ? ` (${price} less the fee)` : ""}</> : <>{price} released to {holder}</>}{facts.invoiceNumber && <> · <Link className="underline" href={`/money/invoices/${facts.invoiceNumber}`}>invoice {facts.invoiceNumber}</Link></>}. Nothing more to do.</>;
      break;
    case "disputed":
      text = <>Disputed{facts.disputedBy && ` by ${facts.disputedBy}`}{facts.disputedAt && ` on ${fmtDate(facts.disputedAt, tz)}`}. {hold && ["held", "frozen"].includes(hold.state) ? "An operator decides: release, refund or split" : me ? "Nothing is held on it; an operator decides whose account of the work stands" : "An operator decides it"}; both sides are told. Nothing to do here; add anything new in the room.</>;
      break;
    case "handed_back":
      if (facts.takenBack) { // the poster took it back undelivered (27 S-2)
        text = job.viewerIsHolder ? <>{job.poster_name} took it back{facts.endedAt && ` on ${fmtDate(facts.endedAt, tz)}`}: it was not delivered. {hold && !["pending", "cancelled"].includes(hold.state) ? `The ${fmt(hold.amount, hold.currency)} goes back to ${job.poster_name}.` : ""} Nothing to do.</>
          : job.viewerIsPoster ? <>You took it back from {holder}{facts.endedAt && ` on ${fmtDate(facts.endedAt, tz)}`}. {hold && !["pending", "cancelled"].includes(hold.state) ? (hold.rail_release_ref ? `${fmt(hold.amount, hold.currency)} was returned to you.` : owedBack(fmt(hold.amount, hold.currency))) : ""} Re-post it if you still need the work.</>
          : <>Taken back by {job.poster_name}{facts.endedAt && ` on ${fmtDate(facts.endedAt, tz)}`}. Nothing to do.</>;
        break;
      }
      text = job.viewerIsHolder ? <>You handed it back{facts.endedAt && ` on ${fmtDate(facts.endedAt, tz)}`}. {paidIn ? `The ${fmt(hold!.amount, hold!.currency)} goes back to ${job.poster_name}.` : ""} Nothing to do.</>
        : outsider ? <>Handed back by {holder}{facts.endedAt && ` on ${fmtDate(facts.endedAt, tz)}`}. Nothing to do.</>
        : <>Handed back by {holder}{facts.endedAt && ` on ${fmtDate(facts.endedAt, tz)}`}. {paidIn ? (hold!.rail_release_ref ? `${fmt(hold!.amount, hold!.currency)} was returned to you.` : owedBack(fmt(hold!.amount, hold!.currency))) : lateSent ? "No money had arrived when it ended." : "No money was held, so nothing is owed back."} Re-post it if you still need the work.</>;
      break;
    case "withdrawn":
      text = <>{job.cancelled_by ? `Cancelled after it was taken, ${job.cancelled_by === "both" ? "by both sides" : "by the poster"}` : "Withdrawn"}{facts.endedAt && ` on ${fmtDate(facts.endedAt, tz)}`}{job.withdrawn_reason && `: ${job.withdrawn_reason.replace(/[.!?]+$/, "")}`}. {facts.repostCode ? <>Re-posted as <Link className="underline" href={`/jobs/${facts.repostCode}`}>{facts.repostCode}</Link>.</> : "Nothing to do."}</>;
      break;
    case "expired":
      text = <>Expired{job.deadline && ` on ${fmtDate(job.deadline, tz)}`} with nobody holding it. {job.viewerIsPoster ? "Re-post it with a new deadline, or leave it." : "Nothing to do."}</>;
      break;
  }
  // released, then the payer's bank pulled the card payment back: never "nothing more to do" (QA 2026-12-12 #37)
  if (me && hold?.charged_back && ["confirmed", "paid"].includes(job.state)) {
    move = false;
    text = job.viewerIsHolder ? <>{possessive(job.poster_name)} bank took the card payment back through a chargeback after it was released to you. The {net ?? price} you were paid comes out of your Pantara balance; if that leaves it below zero you owe it, and payouts wait until it is back above zero.</>
      : <>Your bank took the {fmt(hold.amount, hold.currency)} card payment back through a chargeback after it was released to {holder}. Nothing more is owed to you for this job.</>;
  }
  if (text && job.viewerIsHolder && facts.unscored) text = <>{text} It counts in your <Link className="underline" href={facts.unscored}>score</Link> once {job.poster_name} is verified.</>;
  // the job ended before a transfer the payer said was sent arrived: it is owed back if it comes (opsMoney lateClaims)
  if (text && lateSent && job.viewerIsPoster) text = <>{text} You said the {fmt(hold!.amount, hold!.currency)} transfer was sent: if it arrives, an operator sends it back to you, and you are told either way.</>;
  if (!text) return null;
  if (move && !canAct) { move = false; text = <>An owner or a manager on your side has the move: {text}</>; } // a viewer reads; the move is the company's, not theirs
  // the card: the state's room, ringed in its colour, its sign on the solid colour and its word in the deep shade, the sentence in ink;
  // persimmon when the move is the viewer's
  const t = TONE[job.state] ?? "mute";
  const word = facts.decided ? "Decided by an operator" : STATE_LABEL[job.state] ?? job.state;
  return (
    <div className="grid gap-2.5 rounded-[18px] px-4 py-3.5" style={{ background: move ? "var(--tint-brand)" : `var(--color-${t}-room, var(--color-sunk))`, boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${move ? "var(--color-brand)" : `var(--color-${t})`} 32%, transparent)` }}>
      <span className="flex items-center gap-2.5">
        <span aria-hidden className="grid place-items-center size-8 shrink-0 rounded-[10px] text-white" style={{ background: move ? "var(--color-brand)" : `var(--color-${t})` }}>
          <svg width="17" height="17" viewBox="0 0 24 24">{SIGN[job.state] ?? SIGN.ended}</svg>
        </span>
        <span className="text-[14px] font-semibold" style={{ color: move ? "var(--color-brand-ink)" : `var(--color-${t}-deep, var(--color-ink-2))` }}>{word}</span>
      </span>
      <p className="text-[14.5px] leading-[1.55] text-ink max-md:[&_a]:py-[14px]">{move && <b>Your move: </b>}{text}</p>{/* a link in the sentence is 44 px to touch on a phone; inline padding leaves the lines where they are (QA 17 Dec) */}
    </div>
  );
}
