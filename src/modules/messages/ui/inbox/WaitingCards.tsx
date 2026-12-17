// "Waiting for an answer" (prototype InboxView's request cards): one card per decision waiting on this company, oldest first. 2026-12-08
// (the owner: "a request reads at a glance"): each is the house's request card (RequestCard): what kind it is as a chip, the amount where
// there is one, the ask in the title with who and how long ago under it, the words they wrote, then the buttons: the one that answers it
// brightest, the second outlined, Look first quiet. Every control is the act its module already owns; nothing here decides.
import Link from "next/link";
import { fmt } from "@/core/money";
import { fmtDate, fmtDateTime, type Fmt } from "@/core/when";
import { ActForm, type FormAction } from "@/ui/ActForm";
import { ButtonLink, Input } from "@/ui/prim";
import { respondRequestAction } from "@/app/_actions/messages";
import { confirmVouchAction, ignoreVouchAction } from "@/app/_actions/vouches";
import { respondInvitationAction, decideHandOnAction, respondHandOnAction, decideCounterOfferAction, confirmAction } from "@/app/_actions/jobs";
import { decideApplicationAction, declineSocietyInviteAction } from "@/app/_actions/societies";
import { WAITING_MORE, type WaitingItem, type Waiting } from "../../inbox-queries";
import { since } from "./since";
import { CallAnswer } from "./CallAnswer";
import { Faced } from "@/ui/FaceName";
import { RequestCard, CHIP_QUIET, IN_LINK, LOOK } from "./RequestCard";

type Verdict = { ok: true } | { ok: false; why: string };
type Gate = () => Verdict;

/** A request's kind as its chip says it. */
export const KIND_CHIP: Record<string, string> = { vouch: "Vouch", introduction: "Introduction", offer: "Job offer", invitation: "Job invitation", hand_on: "Hand-on", counter_offer: "New terms" };

const MORE_WORD: Record<WaitingItem["kind"], [string, string]> = { request: ["request", "requests"], society_invite: ["room invitation", "room invitations"], invitation: ["job invitation", "job invitations"], hand_on: ["hand-on", "hand-ons"], counter_offer: ["counter-offer", "counter-offers"], delivery: ["delivery to tick", "deliveries to tick"], application: ["application", "applications"], call: ["call asked for", "calls asked for"] };

export function WaitingCards({ items, between, acceptGates, gate, tz, now }: { items: Waiting; between: Map<string, number>; acceptGates: Map<string, Verdict>; gate: Gate; tz: Fmt; now: number }) {
  if (!items.length) return null;
  const more = Object.entries(items.more) as [WaitingItem["kind"], number][];
  return (
    <section id="waiting" className="grid gap-3 scroll-mt-20" aria-label="Waiting for an answer">
      {items.map((it, i) => <Card key={`${it.kind}-${it.id}`} i={i} it={it} between={it.from ? between.get(it.from.id) ?? 0 : 0} acceptGate={acceptGates.get(it.id)} gate={gate} tz={tz} now={now} />)}
      {/* each kind shows its newest few; the rest are counted and listed in full where they live (25 F-1) */}
      {more.length > 0 && <div className="flex gap-2 flex-wrap">{more.map(([k, n]) => <ButtonLink key={k} href={WAITING_MORE[k]} tone="line" size="sm">{n} more {n === 1 ? MORE_WORD[k][0] : MORE_WORD[k][1]}</ButtonLink>)}</div>}
    </section>
  );
}

function Card({ it, i, between, acceptGate, gate, tz, now }: { it: WaitingItem; i: number; between: number; acceptGate?: Verdict; gate: Gate; tz: Fmt; now: number }) {
  const c = content(it, gate, acceptGate, tz);
  const who = it.from ? <Link href={`/record/${it.from.handle}`} className={IN_LINK}><Faced face={it.from.face}>{it.from.name}</Faced></Link> : null;
  const ago = <span className="tabular-nums" title={fmtDate(it.at, tz)}>{since(it.at, now)}</span>;
  return (
    <RequestCard id={`${it.kind}-${it.id}`} i={i} name={it.from?.name ?? c.name ?? "?"} handle={it.from?.handle}
      chips={<>
        <span className={CHIP_QUIET}>{c.chip}</span>
        {c.extra}
        {it.from && between > 0 && <Link href={`/with/${it.from.handle}`} className={`${CHIP_QUIET} hover:text-ink hover:underline underline-offset-2`}>{between} open between you</Link>}
      </>}
      amount={c.amount} title={c.title} meta={<>{c.meta ?? who}{(c.meta ?? who) ? " · " : null}{ago}</>} quote={c.quote} acts={c.acts} />
  );
}

function Act({ action, submit, tone, gate, fields, follow = false }: { action: FormAction; submit: string; tone: "brand" | "line"; gate: Verdict; fields: Record<string, string>; follow?: boolean }) {
  return <ActForm gate={gate} action={action} submit={submit} tone={tone} follow={follow}>{Object.entries(fields).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}</ActForm>;
}

/** The quiet door at the row's start, as a society card's View: the answers stay the only buttons. */
const Look = ({ href, children = "Look first" }: { href: string; children?: React.ReactNode }) => <Link href={href} className={LOOK}>{children}</Link>;
const Job = ({ job }: { job: { code: string; title: string } }) => <Link className="hover:underline underline-offset-2" href={`/jobs/${job.code}`}>{job.title}</Link>;

type Content = { chip: string; title: React.ReactNode; acts: React.ReactNode; extra?: React.ReactNode; amount?: { minor: bigint | number | string; currency: string; note?: string } | null; quote?: string | null; /** the line under the title, when it is not the sender */ meta?: React.ReactNode; /** the square's name, when there is no sender */ name?: string };

function content(it: WaitingItem, gate: Gate, acceptGate: Verdict | undefined, tz: Fmt): Content {
  switch (it.kind) {
    case "request": {
      const whoHref = `/record/${it.from.handle}`;
      if (it.requestKind === "vouch") return { chip: KIND_CHIP.vouch!, title: "Offers to vouch for you", extra: it.vouch ? <span className={CHIP_QUIET}>{it.vouch.field_name}{it.vouch.year ? ` · ${it.vouch.year}` : ""}</span> : null, acts: <>
        <Act action={confirmVouchAction} submit="Confirm" tone="brand" gate={acceptGate ?? gate()} fields={{ vouchId: it.subjectId }} />
        <Act action={ignoreVouchAction} submit="Ignore" tone="line" gate={acceptGate ?? gate()} fields={{ vouchId: it.subjectId }} />
        <Look href={whoHref} /></> };
      const second = it.requestKind === "introduction" && it.subjectType === "request"; // the middle party agreed; this company is the one introduced
      const accept = it.requestKind === "introduction" ? (second ? "Accept and open the room" : "Agree to introduce them") : "Accept";
      const via = it.via ? <Link className="hover:underline underline-offset-2" href={`/record/${it.via.handle}`}><Faced face={it.via.face}>{it.via.name}</Faced></Link> : "a company you worked with";
      const title = it.requestKind === "offer" ? <>Offers to take {it.job ? <Job job={it.job} /> : "a job of yours"}</>
        : second ? <>Introduced to you by {via}</>
        : it.requestKind === "introduction" ? <>Asks to be introduced to {via}</>
        : <>{KIND_CHIP[it.requestKind] ?? it.requestKind}</>;
      return { chip: KIND_CHIP[it.requestKind] ?? "Request", title, quote: it.body, acts: <>
        <Act action={respondRequestAction} submit={accept} tone="brand" gate={gate()} fields={{ requestId: it.id, decision: "accept" }} />
        <Act action={respondRequestAction} submit="Decline" tone="line" gate={gate()} fields={{ requestId: it.id, decision: "decline" }} />
        <Look href={it.job ? `/jobs/${it.job.code}` : whoHref} /></> };
    }
    case "society_invite":
      return { chip: "Society invitation", name: it.society.name, title: <Link className="hover:underline underline-offset-2" href={`/societies/${it.society.slug}`}>{it.society.name}</Link>, meta: <>From {it.invitedBy ?? "a runner"}</>, quote: it.society.purpose.slice(0, 160), acts: <>
        <ButtonLink href={`/societies/${it.society.slug}`} tone="brand">Open and apply</ButtonLink>
        <Act action={declineSocietyInviteAction} submit="Decline" tone="line" gate={gate()} fields={{ inviteId: it.id }} /></> };
    case "invitation":
      return { chip: KIND_CHIP.invitation!, title: <>Invites you to take <Job job={it.job} /></>, amount: { minor: it.job.price, currency: it.job.currency }, acts: <>
        <Act action={respondInvitationAction} submit="Accept the offer" tone="brand" gate={acceptGate ?? gate()} fields={{ invitationId: it.id, decision: "accept" }} follow />
        <Act action={respondInvitationAction} submit="Decline" tone="line" gate={gate()} fields={{ invitationId: it.id, decision: "decline" }} />
        <Look href={`/jobs/${it.job.code}`} /></> };
    case "hand_on":
      if (it.receiver) return { chip: KIND_CHIP.hand_on!, title: <>Hands <Job job={it.job} /> on to you</>, quote: it.reason, acts: <>
        <Act action={respondHandOnAction} submit="Accept the job" tone="brand" gate={gate()} fields={{ handOnId: it.id, decision: "accept" }} follow />
        <Act action={respondHandOnAction} submit="Decline" tone="line" gate={gate()} fields={{ handOnId: it.id, decision: "decline" }} />
        <Look href={`/jobs/${it.job.code}`} /></> };
      return { chip: KIND_CHIP.hand_on!, title: <>Asks to hand <Job job={it.job} /> on to <Link className="hover:underline underline-offset-2" href={`/record/${it.to.handle}`}><Faced face={it.to.face}>{it.to.name}</Faced></Link></>, quote: it.reason, acts: <>
        <Act action={decideHandOnAction} submit="Agree" tone="brand" gate={gate()} fields={{ handOnId: it.id, decision: "agree" }} />
        <Act action={decideHandOnAction} submit="Refuse" tone="line" gate={gate()} fields={{ handOnId: it.id, decision: "refuse" }} />
        <Look href={`/jobs/${it.job.code}`} /></> };
    case "counter_offer":
      return { chip: KIND_CHIP.counter_offer!, title: <>New terms for <Job job={it.job} /></>,
        extra: it.deadline ? <span className={CHIP_QUIET}>Due {fmtDate(it.deadline, tz)}</span> : null,
        amount: it.price ? { minor: it.price, currency: it.currency, note: `was ${fmt(it.job.price, it.job.currency)}` } : { minor: it.job.price, currency: it.job.currency, note: "posted price" },
        quote: it.note, acts: <>
        <Act action={decideCounterOfferAction} submit="Accept" tone="brand" gate={gate()} fields={{ offerId: it.id, decision: "accept" }} />
        <Act action={decideCounterOfferAction} submit="Refuse" tone="line" gate={gate()} fields={{ offerId: it.id, decision: "refuse" }} />
        <Look href={`/jobs/${it.job.code}`} /></> };
    case "delivery":
      return { chip: "Delivery", title: it.poster ? <>Delivered <Job job={it.job} /></> : <>You delivered <Job job={it.job} /></>, acts: <>
        <Act action={confirmAction} submit={`Confirm ${it.poster ? "it is done" : "delivery"}`} tone="brand" gate={gate()} fields={{ jobId: it.job.id }} />
        <Look href={`/jobs/${it.job.code}`} /></> };
    case "application":
      return { chip: "Application", title: <>Applies to <Link className="hover:underline underline-offset-2" href={`/societies/${it.society.slug}`}>{it.society.name}</Link></>, quote: it.reason, acts: <>
        <Act action={decideApplicationAction} submit="Admit" tone="brand" gate={gate()} fields={{ applicationId: it.id, decision: "admit" }} />
        <ActForm gate={gate()} action={decideApplicationAction} submit="Refuse" tone="line" follow={false} className="flex gap-2 items-center flex-wrap [&>div]:contents"><input type="hidden" name="applicationId" value={it.id} /><input type="hidden" name="decision" value="refuse" /><Input name="reason" required maxLength={1000} aria-label="Why they are refused" placeholder="Reason" className="py-2 w-48! shrink-0" /></ActForm>
        <Look href={`/societies/${it.society.slug}`}>See the room</Look></> };
    case "call":
      return { chip: "Call", title: <>Asks for a call on {fmtDateTime(it.startsAt, tz)}</>, quote: it.note, acts: <>
        <CallAnswer callId={it.id} gate={gate} />
        <Look href={`/call/${it.id}`} /></> };
  }
}
