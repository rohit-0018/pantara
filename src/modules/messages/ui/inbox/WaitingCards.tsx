// "Waiting for an answer" (prototype InboxView's request cards): one tinted card per decision waiting on this company, oldest
// first and the oldest spanning two columns; each says who, the sentence, how much is open between you, and its own controls.
// Every control is the act its module already owns; nothing here decides anything itself.
import Link from "next/link";
import { cx, H, Money, type Hue } from "@/ui/proto";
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
      <H level={3} right={<span className="font-mono text-[12px] text-ink-3">{items.total} waiting</span>}>Waiting for an answer</H>
      <div className="grid gap-3 md:grid-cols-2">
        {items.map((it, i) => <Card key={`${it.kind}-${it.id}`} it={it} wide={i === 0 && items.length % 2 === 1} between={it.from ? between.get(it.from.id) ?? 0 : 0} acceptGate={acceptGates.get(it.id)} gate={gate} tz={tz} now={now} />)}
      </div>
      {/* each kind shows its newest few; the rest are counted and listed in full where they live (25 F-1) */}
      {more.length > 0 && <p className="flex gap-x-4 gap-y-1 flex-wrap text-[13.5px]">{more.map(([k, n]) => <Link key={k} href={WAITING_MORE[k]} className="underline font-semibold">{n} more {n === 1 ? MORE_WORD[k][0] : MORE_WORD[k][1]}</Link>)}</p>}
    </section>
  );
}

function Card({ it, wide, between, acceptGate, gate, tz, now }: { it: WaitingItem; wide: boolean; between: number; acceptGate?: Verdict; gate: Gate; tz: Fmt; now: number }) {
  const hueKey = it.kind === "request" ? (HUE[it.requestKind] ? it.requestKind : "request") : it.kind;
  const h = HUE[hueKey]!;
  const c = content(it, gate, acceptGate, tz);
  return (
    <article id={`${it.kind}-${it.id}`} className={cx("rounded-[20px] p-5 grid gap-3 content-start min-w-0 scroll-mt-20 target:ring-2 target:ring-brand", wide && "md:col-span-2")} style={{ background: h.room, color: h.deep }}>
      <div className="flex items-center justify-between gap-2.5">
        <span className="text-[11.5px] font-bold">{c.label}</span>
        <span className="flex items-center gap-2 text-[11.5px]">
          {c.code && <Link href={`/jobs/${c.code}`} className="font-mono hover:underline whitespace-nowrap">{c.code}</Link>}
          <span className="font-mono" title={fmtDate(it.at, tz)}>{since(it.at, now)}</span>
        </span>
      </div>
      <div className="inline-flex items-center gap-2 min-w-0">
        <span aria-hidden className="w-[22px] h-[22px] shrink-0 rounded-[7px] grid place-items-center text-[10.5px] font-bold" style={{ background: "var(--color-surface)", color: h.deep }}>{c.who.slice(0, 1).toUpperCase()}</span>
        {c.whoHref ? <Link href={c.whoHref} className="text-[13.5px] font-semibold text-ink hover:underline truncate"><Faced face={it.from?.face}>{c.who}</Faced></Link> : <span className="text-[13.5px] font-semibold text-ink truncate">{c.who}</span>}
      </div>
      <p className="text-[13px] leading-[1.45] [overflow-wrap:anywhere]">{c.say}</p>
      {c.quote && <p className="text-[12.5px] leading-[1.45] rounded-[14px] bg-surface/70 px-3 py-2 text-ink-2 [overflow-wrap:anywhere]">{c.quote}</p>}
      {it.from && between > 0 && (
        <Link href={`/with/${it.from.handle}`} className="justify-self-start inline-flex items-center gap-1.5 min-h-[30px] px-3 rounded-full bg-surface text-[11.5px] font-semibold text-ink-2 hover:bg-sunk">
          <span className="font-mono font-bold text-ink">{between}</span> open between you
        </Link>
      )}
      <div className="flex gap-2 flex-wrap items-start pt-0.5 [&_form>div]:mt-0">{c.acts}</div>
    </article>
  );
}

function Act({ action, submit, tone, gate, fields, follow = false }: { action: FormAction; submit: string; tone: "dark" | "line" | "quiet"; gate: Verdict; fields: Record<string, string>; follow?: boolean }) {
  return <ActForm gate={gate} action={action} submit={submit} tone={tone} follow={follow}>{Object.entries(fields).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}</ActForm>;
}

function Door({ href, children }: { href: string; children: React.ReactNode }) {
  return <Link href={href} className="inline-flex items-center px-3.5 py-2.5 rounded-full bg-surface text-ink text-[14px] font-semibold hover:bg-sunk">{children}</Link>;
}

function content(it: WaitingItem, gate: Gate, acceptGate: Verdict | undefined, tz: Fmt): { label: string; who: string; whoHref?: string; say: React.ReactNode; quote?: string | null; code?: string; acts: React.ReactNode } {
  switch (it.kind) {
    case "request": {
      const who = it.from.name; const whoHref = `/record/${it.from.handle}`;
      if (it.requestKind === "vouch") return { label: REQUEST_LABEL.vouch!, who, whoHref, say: <>Offers to vouch for your work{it.vouch ? <> in {it.vouch.field_name}, {it.vouch.year}</> : null}. You confirm it or ignore it; nobody is told about an ignore.</>, acts: <>
        <Act action={confirmVouchAction} submit="Confirm" tone="dark" gate={acceptGate ?? gate()} fields={{ vouchId: it.subjectId }} />
        <Act action={ignoreVouchAction} submit="Ignore" tone="line" gate={acceptGate ?? gate()} fields={{ vouchId: it.subjectId }} />
        <Door href={whoHref}>Look first</Door></> };
      const second = it.requestKind === "introduction" && it.subjectType === "request"; // the middle party agreed; this company is the one introduced
      const accept = it.requestKind === "introduction" ? (second ? "Accept and open the room" : "Agree to introduce them") : "Accept";
      const say = it.requestKind === "offer" ? <>Offers to take {it.job ? <><b>{it.job.code}</b>, {it.job.title}</> : "a job of yours"}. Accepting invites them; it is theirs the moment they accept.</>
        : second ? <>{it.via ? <Link className="underline" href={`/record/${it.via.handle}`}><Faced face={it.via.face}>{it.via.name}</Faced></Link> : "A company you worked with"} would like to introduce {it.from.name} to you. Accepting opens a room with the three of you; declining tells nobody.</>
        : it.requestKind === "introduction" ? <>Asks you to introduce them to {it.via ? <Link className="underline" href={`/record/${it.via.handle}`}><Faced face={it.via.face}>{it.via.name}</Faced></Link> : "a company you worked with"}. If you agree, {it.via?.name ?? "they"} {it.via ? "is" : "are"} asked next, and a room with the three of you opens when they accept.</>
        : <>{REQUEST_LABEL[it.requestKind] ?? it.requestKind}.</>;
      return { label: REQUEST_LABEL[it.requestKind] ?? it.requestKind, who, whoHref, say, quote: it.body, code: it.job?.code, acts: <>
        <Act action={respondRequestAction} submit={accept} tone="dark" gate={gate()} fields={{ requestId: it.id, decision: "accept" }} />
        <Act action={respondRequestAction} submit="Decline" tone="line" gate={gate()} fields={{ requestId: it.id, decision: "decline" }} />
        <Door href={it.job ? `/jobs/${it.job.code}` : whoHref}>Look first</Door></> };
    }
    case "society_invite":
      return { label: "Invitation", who: it.society.name, whoHref: `/societies/${it.society.slug}`, say: <>Invited by {it.invitedBy ?? "a runner"} to {it.society.name}. The door is open to you; you still apply to walk in.</>, quote: it.society.purpose.slice(0, 160), acts: <>
        <Door href={`/societies/${it.society.slug}`}>Open and apply</Door>
        <Act action={declineSocietyInviteAction} submit="Decline" tone="line" gate={gate()} fields={{ inviteId: it.id }} /></> };
    case "invitation":
      return { label: "Invited to take a job", who: it.from.name, whoHref: `/record/${it.from.handle}`, code: it.job.code, say: <>Invites you to take <b>{it.job.code}</b>, {it.job.title}, at <Money minor={it.job.price} currency={it.job.currency} size={13} tone="currentColor" />. It is yours the moment you accept.</>, acts: <>
        <Act action={respondInvitationAction} submit="Accept the offer" tone="dark" gate={acceptGate ?? gate()} fields={{ invitationId: it.id, decision: "accept" }} follow />
        <Act action={respondInvitationAction} submit="Decline" tone="line" gate={gate()} fields={{ invitationId: it.id, decision: "decline" }} />
        <Door href={`/jobs/${it.job.code}`}>Look first</Door></> };
    case "hand_on":
      if (it.receiver) return { label: "Asked to take over a job", who: it.from.name, whoHref: `/record/${it.from.handle}`, code: it.job.code, say: <>Holds <b>{it.job.code}</b>, {it.job.title}, and asks to hand it on to you. The poster agreed; it is yours only if you accept.</>, quote: it.reason, acts: <>
        <Act action={respondHandOnAction} submit="Accept the job" tone="dark" gate={gate()} fields={{ handOnId: it.id, decision: "accept" }} follow />
        <Act action={respondHandOnAction} submit="Decline" tone="line" gate={gate()} fields={{ handOnId: it.id, decision: "decline" }} />
        <Door href={`/jobs/${it.job.code}`}>Look first</Door></> };
      return { label: "Somebody wants to hand your job on", who: it.from.name, whoHref: `/record/${it.from.handle}`, code: it.job.code, say: <>Holds <b>{it.job.code}</b> and asks to hand it on to <Link className="underline" href={`/record/${it.to.handle}`}><Faced face={it.to.face}>{it.to.name}</Faced></Link>. It moves only if you agree and they accept.</>, quote: it.reason, acts: <>
        <Act action={decideHandOnAction} submit="Agree" tone="dark" gate={gate()} fields={{ handOnId: it.id, decision: "agree" }} />
        <Act action={decideHandOnAction} submit="Refuse" tone="line" gate={gate()} fields={{ handOnId: it.id, decision: "refuse" }} />
        <Door href={`/jobs/${it.job.code}`}>Look first</Door></> };
    case "counter_offer":
      return { label: "Proposes different terms", who: it.from.name, whoHref: `/record/${it.from.handle}`, code: it.job.code, say: <>Would take <b>{it.job.code}</b> {it.price ? <>at <Money minor={it.price} currency={it.currency} size={13} tone="currentColor" /> instead of <Money minor={it.job.price} currency={it.job.currency} size={13} tone="currentColor" /></> : "at the posted price"}{it.deadline ? <>, due {fmtDate(it.deadline, tz)}</> : null}.</>, quote: it.note, acts: <>
        <Act action={decideCounterOfferAction} submit="Accept" tone="dark" gate={gate()} fields={{ offerId: it.id, decision: "accept" }} />
        <Act action={decideCounterOfferAction} submit="Refuse" tone="line" gate={gate()} fields={{ offerId: it.id, decision: "refuse" }} />
        <Door href={`/jobs/${it.job.code}`}>Look first</Door></> };
    case "delivery":
      return { label: "Asked to confirm a delivery", who: it.from.name, whoHref: `/record/${it.from.handle}`, code: it.job.code, say: it.poster
        ? <>Has delivered <b>{it.job.code}</b>, {it.job.title}. It closes when both sides confirm it, and nobody can confirm it for you.</>
        : <>You delivered <b>{it.job.code}</b>, {it.job.title}. It closes when both sides confirm it; yours is still to give.</>, acts: <>
        <Act action={confirmAction} submit={`Confirm ${it.poster ? "it is done" : "delivery"}`} tone="dark" gate={gate()} fields={{ jobId: it.job.id }} />
        <Door href={`/jobs/${it.job.code}`}>Look first</Door></> };
    case "application":
      return { label: "Application to a room you run", who: it.from.name, whoHref: `/record/${it.from.handle}`, say: <>Applied to {it.society.name}. You run it, so this one is yours to decide.</>, quote: it.reason, acts: <>
        <Act action={decideApplicationAction} submit="Admit" tone="dark" gate={gate()} fields={{ applicationId: it.id, decision: "admit" }} />
        <ActForm gate={gate()} action={decideApplicationAction} submit="Refuse" tone="line" follow={false} className="flex gap-1 items-end flex-wrap"><input type="hidden" name="applicationId" value={it.id} /><input type="hidden" name="decision" value="refuse" /><Input name="reason" required maxLength={1000} aria-label="Why they are refused" placeholder="why, they are told" className="py-1 w-44 bg-surface" /></ActForm>
        <Door href={`/societies/${it.society.slug}`}>See the room</Door></> };
    case "call":
      return { label: "Asks for a call", who: it.from.name, whoHref: `/record/${it.from.handle}`, say: <>Would like a call on <b>{fmtDateTime(it.startsAt, tz)}</b> your time. Accept it, or decline and suggest another.</>, quote: it.note, acts: <>
        <CallAnswer callId={it.id} gate={gate} />
        <Door href={`/call/${it.id}`}>Look first</Door></> };
  }
}
