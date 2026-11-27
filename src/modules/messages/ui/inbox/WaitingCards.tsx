// "Waiting for an answer" (prototype InboxView's request cards): one row per decision waiting on this company, oldest first, in one
// hairline list (user 2026-11-27: "this page looks bad, normalize the colors"; it was a wall of differently tinted cards in two columns
// of uneven height). Each row is the house's flat surface: who and how long ago, what kind of request as a short label with a thin bar in
// its colour (the only colour on the row), the sentence (a job named by its title, never its code) in the body ink, how much is open
// between you, then its controls: one persimmon primary, an outlined second, and Look first as a quiet door. Every control is the act its
// module already owns; nothing here decides.
import Link from "next/link";
import { Money, type Hue } from "@/ui/proto";
import { fmtDate, fmtDateTime, type Fmt } from "@/core/when";
import { ActForm, type FormAction } from "@/ui/ActForm";
import { respondRequestAction } from "@/app/_actions/messages";
import { confirmVouchAction, ignoreVouchAction } from "@/app/_actions/vouches";
import { respondInvitationAction, decideHandOnAction, respondHandOnAction, decideCounterOfferAction, confirmAction } from "@/app/_actions/jobs";
import { decideApplicationAction, declineSocietyInviteAction } from "@/app/_actions/societies";
import { Input } from "@/ui/prim";
import { WAITING_MORE, type WaitingItem, type Waiting } from "../../inbox-queries";
import { since } from "./since";
import { CallAnswer } from "./CallAnswer";
import { Faced } from "@/ui/FaceName";

type Verdict = { ok: true } | { ok: false; why: string };
type Gate = () => Verdict;

const tok = (k: string): Hue => ({ solid: `var(--color-${k})`, room: `var(--color-${k}-room)`, deep: `var(--color-${k}-deep)` });
const HUE: Record<string, Hue> = {
  hand_on: tok("held"), society_invite: tok("d-gr"), application: tok("d-gr"), invitation: tok("d-pr"), offer: tok("d-le"),
  counter_offer: tok("d-rs"), delivery: tok("verified"), vouch: tok("d-cp"), introduction: tok("d-fe"), request: tok("open"), call: tok("d-fe"),
};
const REQUEST_LABEL: Record<string, string> = { vouch: "Offers to vouch for you", introduction: "Asks for an introduction", offer: "Offer to fill your job", invitation: "Invitation", hand_on: "Asks to hand a job on", counter_offer: "Proposes different terms" };

const MORE_WORD: Record<WaitingItem["kind"], [string, string]> = { request: ["request", "requests"], society_invite: ["room invitation", "room invitations"], invitation: ["job invitation", "job invitations"], hand_on: ["hand-on", "hand-ons"], counter_offer: ["counter-offer", "counter-offers"], delivery: ["delivery to tick", "deliveries to tick"], application: ["application", "applications"], call: ["call asked for", "calls asked for"] };

export function WaitingCards({ items, between, acceptGates, gate, tz, now }: { items: Waiting; between: Map<string, number>; acceptGates: Map<string, Verdict>; gate: Gate; tz: Fmt; now: number }) {
  if (!items.length) return null;
  const more = Object.entries(items.more) as [WaitingItem["kind"], number][];
  return (
    <section id="waiting" className="grid gap-3 scroll-mt-20" aria-label="Waiting for an answer">
      <div className="grid gap-px rounded-[18px] overflow-hidden bg-line shadow-[0_0_0_1px_var(--color-line)]">
        {items.map((it) => <Card key={`${it.kind}-${it.id}`} it={it} between={it.from ? between.get(it.from.id) ?? 0 : 0} acceptGate={acceptGates.get(it.id)} gate={gate} tz={tz} now={now} />)}
      </div>
      {/* each kind shows its newest few; the rest are counted and listed in full where they live (25 F-1) */}
      {more.length > 0 && <p className="flex gap-x-4 gap-y-1 flex-wrap text-[13.5px]">{more.map(([k, n]) => <Link key={k} href={WAITING_MORE[k]} className="underline font-semibold">{n} more {n === 1 ? MORE_WORD[k][0] : MORE_WORD[k][1]}</Link>)}</p>}
    </section>
  );
}

function Card({ it, between, acceptGate, gate, tz, now }: { it: WaitingItem; between: number; acceptGate?: Verdict; gate: Gate; tz: Fmt; now: number }) {
  const hueKey = it.kind === "request" ? (HUE[it.requestKind] ? it.requestKind : "request") : it.kind;
  const h = HUE[hueKey]!;
  const c = content(it, gate, acceptGate, tz);
  return (
    <article id={`${it.kind}-${it.id}`} className="arrive bg-surface px-4 sm:px-5 py-4 grid grid-cols-[40px_minmax(0,1fr)] gap-x-3 gap-y-2.5 min-w-0 scroll-mt-20 target:shadow-[inset_3px_0_0_var(--color-brand)]">
      {/* who: the sender's initial on the quiet well, the same for every kind; the kind's colour is the thin bar by its label alone */}
      <span aria-hidden className="row-span-2 size-10 rounded-[12px] bg-sunk text-ink grid place-items-center text-[14px] font-bold">{c.who.slice(0, 1).toUpperCase()}</span>
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 min-w-0">
        {c.whoHref ? <Link href={c.whoHref} className="text-[15px] font-semibold text-ink hover:underline truncate min-w-0"><Faced face={it.from?.face}>{c.who}</Faced></Link> : <span className="text-[15px] font-semibold text-ink truncate min-w-0">{c.who}</span>}
        <span className="shrink-0 text-[12.5px] text-ink-3 tabular-nums" title={fmtDate(it.at, tz)}>{since(it.at, now)}</span>
        {it.from && between > 0 && (
          <Link href={`/with/${it.from.handle}`} className="ml-auto shrink-0 inline-flex items-center gap-1 h-7 px-2.5 rounded-full bg-sunk text-[12px] font-semibold text-ink-2 hover:text-ink">
            <span className="font-bold text-ink tabular-nums">{between}</span> open between you
          </Link>
        )}
      </div>
      <span className="col-start-2 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-ink-2"><span aria-hidden className="w-[3px] h-3.5 rounded-[2px]" style={{ background: h.solid }} />{c.label}</span>
      <p className="col-start-2 text-[14px] leading-[1.5] text-ink-2 [overflow-wrap:anywhere] [&_b]:text-ink [&_b]:font-semibold">{c.say}</p>
      {c.quote && <p className="col-start-2 text-[13px] leading-[1.45] rounded-[12px] bg-sunk px-3 py-2 text-ink-2 [overflow-wrap:anywhere]">{c.quote}</p>}
      <div className="col-start-2 flex gap-2 flex-wrap items-center pt-0.5 [&_form>div]:mt-0">{c.acts}</div>
    </article>
  );
}

function Act({ action, submit, tone, gate, fields, follow = false }: { action: FormAction; submit: string; tone: "brand" | "line"; gate: Verdict; fields: Record<string, string>; follow?: boolean }) {
  return <ActForm gate={gate} action={action} submit={submit} tone={tone} follow={follow}>{Object.entries(fields).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}</ActForm>;
}

function Door({ href, children }: { href: string; children: React.ReactNode }) {
  return <Link href={href} className="inline-flex items-center px-3.5 py-2.5 rounded-full text-ink-2 text-[14px] font-semibold hover:text-ink hover:bg-sunk">{children}</Link>;
}

function content(it: WaitingItem, gate: Gate, acceptGate: Verdict | undefined, tz: Fmt): { label: string; who: string; whoHref?: string; say: React.ReactNode; quote?: string | null; acts: React.ReactNode } {
  switch (it.kind) {
    case "request": {
      const who = it.from.name; const whoHref = `/record/${it.from.handle}`;
      if (it.requestKind === "vouch") return { label: REQUEST_LABEL.vouch!, who, whoHref, say: <>Offers to vouch for your work{it.vouch ? <> in {it.vouch.field_name}, {it.vouch.year}</> : null}. You confirm it or ignore it; nobody is told about an ignore.</>, acts: <>
        <Act action={confirmVouchAction} submit="Confirm" tone="brand" gate={acceptGate ?? gate()} fields={{ vouchId: it.subjectId }} />
        <Act action={ignoreVouchAction} submit="Ignore" tone="line" gate={acceptGate ?? gate()} fields={{ vouchId: it.subjectId }} />
        <Door href={whoHref}>Look first</Door></> };
      const second = it.requestKind === "introduction" && it.subjectType === "request"; // the middle party agreed; this company is the one introduced
      const accept = it.requestKind === "introduction" ? (second ? "Accept and open the room" : "Agree to introduce them") : "Accept";
      const say = it.requestKind === "offer" ? <>Offers to take {it.job ? <b>{it.job.title}</b> : "a job of yours"}. Accepting invites them; it is theirs the moment they accept.</>
        : second ? <>{it.via ? <Link className="underline" href={`/record/${it.via.handle}`}><Faced face={it.via.face}>{it.via.name}</Faced></Link> : "A company you worked with"} would like to introduce {it.from.name} to you. Accepting opens a room with the three of you; declining tells nobody.</>
        : it.requestKind === "introduction" ? <>Asks you to introduce them to {it.via ? <Link className="underline" href={`/record/${it.via.handle}`}><Faced face={it.via.face}>{it.via.name}</Faced></Link> : "a company you worked with"}. If you agree, {it.via?.name ?? "they"} {it.via ? "is" : "are"} asked next, and a room with the three of you opens when they accept.</>
        : <>{REQUEST_LABEL[it.requestKind] ?? it.requestKind}.</>;
      return { label: REQUEST_LABEL[it.requestKind] ?? it.requestKind, who, whoHref, say, quote: it.body, acts: <>
        <Act action={respondRequestAction} submit={accept} tone="brand" gate={gate()} fields={{ requestId: it.id, decision: "accept" }} />
        <Act action={respondRequestAction} submit="Decline" tone="line" gate={gate()} fields={{ requestId: it.id, decision: "decline" }} />
        <Door href={it.job ? `/jobs/${it.job.code}` : whoHref}>Look first</Door></> };
    }
    case "society_invite":
      return { label: "Invitation", who: it.society.name, whoHref: `/societies/${it.society.slug}`, say: <>Invited by {it.invitedBy ?? "a runner"} to {it.society.name}. The door is open to you; you still apply to walk in.</>, quote: it.society.purpose.slice(0, 160), acts: <>
        <Door href={`/societies/${it.society.slug}`}>Open and apply</Door>
        <Act action={declineSocietyInviteAction} submit="Decline" tone="line" gate={gate()} fields={{ inviteId: it.id }} /></> };
    case "invitation":
      return { label: "Invited to take a job", who: it.from.name, whoHref: `/record/${it.from.handle}`, say: <>Invites you to take <b>{it.job.title}</b> at <Money minor={it.job.price} currency={it.job.currency} size={13} tone="currentColor" />. It is yours the moment you accept.</>, acts: <>
        <Act action={respondInvitationAction} submit="Accept the offer" tone="brand" gate={acceptGate ?? gate()} fields={{ invitationId: it.id, decision: "accept" }} follow />
        <Act action={respondInvitationAction} submit="Decline" tone="line" gate={gate()} fields={{ invitationId: it.id, decision: "decline" }} />
        <Door href={`/jobs/${it.job.code}`}>Look first</Door></> };
    case "hand_on":
      if (it.receiver) return { label: "Asked to take over a job", who: it.from.name, whoHref: `/record/${it.from.handle}`, say: <>Holds <b>{it.job.title}</b> and asks to hand it on to you. The poster agreed; it is yours only if you accept.</>, quote: it.reason, acts: <>
        <Act action={respondHandOnAction} submit="Accept the job" tone="brand" gate={gate()} fields={{ handOnId: it.id, decision: "accept" }} follow />
        <Act action={respondHandOnAction} submit="Decline" tone="line" gate={gate()} fields={{ handOnId: it.id, decision: "decline" }} />
        <Door href={`/jobs/${it.job.code}`}>Look first</Door></> };
      return { label: "Somebody wants to hand your job on", who: it.from.name, whoHref: `/record/${it.from.handle}`, say: <>Holds <b>{it.job.title}</b> and asks to hand it on to <Link className="underline" href={`/record/${it.to.handle}`}><Faced face={it.to.face}>{it.to.name}</Faced></Link>. It moves only if you agree and they accept.</>, quote: it.reason, acts: <>
        <Act action={decideHandOnAction} submit="Agree" tone="brand" gate={gate()} fields={{ handOnId: it.id, decision: "agree" }} />
        <Act action={decideHandOnAction} submit="Refuse" tone="line" gate={gate()} fields={{ handOnId: it.id, decision: "refuse" }} />
        <Door href={`/jobs/${it.job.code}`}>Look first</Door></> };
    case "counter_offer":
      return { label: "Proposes different terms", who: it.from.name, whoHref: `/record/${it.from.handle}`, say: <>Would take <b>{it.job.title}</b> {it.price ? <>at <Money minor={it.price} currency={it.currency} size={13} tone="currentColor" /> instead of <Money minor={it.job.price} currency={it.job.currency} size={13} tone="currentColor" /></> : "at the posted price"}{it.deadline ? <>, due {fmtDate(it.deadline, tz)}</> : null}.</>, quote: it.note, acts: <>
        <Act action={decideCounterOfferAction} submit="Accept" tone="brand" gate={gate()} fields={{ offerId: it.id, decision: "accept" }} />
        <Act action={decideCounterOfferAction} submit="Refuse" tone="line" gate={gate()} fields={{ offerId: it.id, decision: "refuse" }} />
        <Door href={`/jobs/${it.job.code}`}>Look first</Door></> };
    case "delivery":
      return { label: "Asked to confirm a delivery", who: it.from.name, whoHref: `/record/${it.from.handle}`, say: it.poster
        ? <>Has delivered <b>{it.job.title}</b>. It closes when both sides confirm it, and nobody can confirm it for you.</>
        : <>You delivered <b>{it.job.title}</b>. It closes when both sides confirm it; yours is still to give.</>, acts: <>
        <Act action={confirmAction} submit={`Confirm ${it.poster ? "it is done" : "delivery"}`} tone="brand" gate={gate()} fields={{ jobId: it.job.id }} />
        <Door href={`/jobs/${it.job.code}`}>Look first</Door></> };
    case "application":
      return { label: "Application to a room you run", who: it.from.name, whoHref: `/record/${it.from.handle}`, say: <>Applied to {it.society.name}. You run it, so this one is yours to decide.</>, quote: it.reason, acts: <>
        <Act action={decideApplicationAction} submit="Admit" tone="brand" gate={gate()} fields={{ applicationId: it.id, decision: "admit" }} />
        <ActForm gate={gate()} action={decideApplicationAction} submit="Refuse" tone="line" follow={false} className="flex gap-2 items-center flex-wrap [&>div]:contents"><input type="hidden" name="applicationId" value={it.id} /><input type="hidden" name="decision" value="refuse" /><Input name="reason" required maxLength={1000} aria-label="Why they are refused" placeholder="Why, they are told" className="py-2 w-48! shrink-0" /></ActForm>
        <Door href={`/societies/${it.society.slug}`}>See the room</Door></> };
    case "call":
      return { label: "Asks for a call", who: it.from.name, whoHref: `/record/${it.from.handle}`, say: <>Would like a call on <b>{fmtDateTime(it.startsAt, tz)}</b> your time. Accept it, or decline and suggest another.</>, quote: it.note, acts: <>
        <CallAnswer callId={it.id} gate={gate} />
        <Door href={`/call/${it.id}`}>Look first</Door></> };
  }
}
