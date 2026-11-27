import { fmtDateTime, fmtDate } from "@/core/when";
import { NeedsCompany } from "@/ui/NeedsCompany";
import Link from "next/link";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed, sayOnce } from "@/core/authz";
import { societyInvitesFor } from "@/modules/societies/queries";
import { requestsFor, requestsSentBy, vouchDetails, jobInvitationsFor } from "@/modules/messages/queries";
import { acceptGatesFor } from "@/modules/jobs/queries";
import { waitingOn } from "@/modules/messages/inbox-queries";
import { Pill, ButtonLink, Select } from "@/ui/prim";
import { Money } from "@/ui/proto";
import { ActForm } from "@/ui/ActForm";
import { EmptyState } from "@/ui/EmptyState";
import { confirmVouchAction, ignoreVouchAction } from "@/app/_actions/vouches";
import { respondRequestAction } from "@/app/_actions/messages";
import { respondInvitationAction, respondHandOnAction, decideHandOnAction, decideCounterOfferAction } from "@/app/_actions/jobs";
import { declineSocietyInviteAction } from "@/app/_actions/societies";
import { stateWord } from "@/ui/labels";
import { invitesInOutbox, ROLE_SAYS } from "@/modules/companies/invites";
import { joinRequestsFor } from "@/modules/companies/queries";
import { decideJoinRequestAction } from "@/app/_actions/onboarding-who";
import { CallAnswer } from "@/modules/messages/ui/inbox/CallAnswer";
import { Faced } from "@/ui/FaceName";
import { BackIcon, iconBtn } from "@/modules/messages/ui/inbox/marks";
import "./requests-depth.css";

export const metadata = { title: "Requests" };

const KIND: Record<string, string> = { vouch: "offers to vouch for you", introduction: "asks for an introduction", offer: "offers to take a job of yours", invitation: "invites you", hand_on: "asks to hand a job on", counter_offer: "proposes different terms" };
type Row = Awaited<ReturnType<typeof requestsFor>>[number];
/** The sentence after the sender's name, naming what the request is about: the job an offer is for, the company an introduction is to. */
function about(r: Row): React.ReactNode {
  if (r.kind === "offer" && r.job_code) return <>offers to take <Link className="font-semibold hover:underline" href={`/jobs/${r.job_code}`}>{r.job_title}</Link></>;
  if (r.kind === "introduction" && r.subject_type === "request") return <>is introduced to you by {r.via_name && r.via_handle ? <Link className="font-semibold hover:underline" href={`/record/${r.via_handle}`}><Faced face={r.via_face}>{r.via_name}</Faced></Link> : "a company you worked with"}. Accepting opens a room with the three of you</>;
  if (r.kind === "introduction") return <>asks you to introduce them to {r.via_name && r.via_handle ? <Link className="font-semibold hover:underline" href={`/record/${r.via_handle}`}><Faced face={r.via_face}>{r.via_name}</Faced></Link> : "a company you worked with"}. If you agree, they are asked next</>;
  return KIND[r.kind] ?? r.kind;
}
const aboutText = (r: Row) => r.kind === "offer" && r.job_code ? `offers to take ${r.job_title}` : r.kind === "introduction" && r.subject_type === "request" ? `is introduced to you by ${r.via_name ?? "a company you worked with"}` : r.kind === "introduction" ? `asks for an introduction to ${r.via_name ?? "a company"}` : KIND[r.kind] ?? r.kind;

const LABEL: Record<string, string> = { vouch: "Offers to vouch for you", introduction: "Asks for an introduction", offer: "Offer to fill your job", invitation: "Invitation", hand_on: "Asks to hand a job on", counter_offer: "Proposes different terms" };
const TINT: Record<string, string> = { vouch: "d-cp", introduction: "d-fe", offer: "d-le", invitation: "d-pr", hand_on: "held", counter_offer: "d-rs", society: "d-gr", call: "d-fe" };
type Sent = Awaited<ReturnType<typeof requestsSentBy>>[number];
/** A sent request in the sender's words: who it went to and what it asks. */
function sentAbout(r: Sent): React.ReactNode {
  const to = <Link className="font-semibold text-ink hover:underline" href={`/record/${r.to_handle}`}><Faced face={r.to_face}>{r.to_name}</Faced></Link>;
  const via = r.via_name && r.via_handle ? <Link className="font-semibold text-ink hover:underline" href={`/record/${r.via_handle}`}><Faced face={r.via_face}>{r.via_name}</Faced></Link> : "a company";
  if (r.kind === "introduction" && r.subject_type === "request") return <>{via} introduced you to {to}. If they accept, a room with the three of you opens</>;
  if (r.kind === "introduction") return <>You asked {to} to introduce you to {via}</>;
  if (r.kind === "offer" && r.job_code) return <>You offered {to} to take <Link className="font-semibold text-ink hover:underline" href={`/jobs/${r.job_code}`}>{r.job_title}</Link></>;
  if (r.kind === "vouch") return <>You offered to vouch for {to}</>;
  return <>To {to}: {(LABEL[r.kind] ?? r.kind).toLowerCase()}</>;
}


function colleagueInviteCard(i: Awaited<ReturnType<typeof invitesInOutbox>>[number]) {
  const t = TINT.invitation ?? "open";
  return (
    <article key={i.id} className="req-card rounded-[20px] p-5 grid gap-3 content-start min-w-0" style={{ "--kind": `var(--color-${t})` } as React.CSSProperties}>
      <div className="flex items-center justify-between gap-2 text-[11.5px]"><span className="font-bold">Invitation to a company</span><span>Test host: no email is sent</span></div>
      <p className="text-[14px] text-ink leading-snug [overflow-wrap:anywhere]"><b>{i.inviter}</b> invites you to {i.companyName} as {i.role}: {ROLE_SAYS[i.role] ?? i.role}.</p>
      <div className="flex gap-2 flex-wrap items-center [&_form>div]:mt-0"><ButtonLink href={`/invite/${i.token}`} tone="brand">Open the invitation</ButtonLink></div>
    </article>
  );
}

export default async function Requests() {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/inbox/requests");
  // a test host sends no mail, so the invitation link is shown here, as the verify page shows its code (QA 53)
  const colleagueInvites = actor.verified ? await invitesInOutbox(actor.email) : [];
  if (!actor.companyId) return colleagueInvites.length ? (
    <div className="grid gap-6 pt-2"><NeedsCompany actor={actor} place="Requests" /><section aria-label="Waiting on you" className="grid gap-3">{colleagueInvites.map(colleagueInviteCard)}</section></div>
  ) : <NeedsCompany actor={actor} place="Requests" />;
  const rows = await requestsFor(actor.companyId);
  const [societyInvites, invitations, jobAsks, sent] = await Promise.all([societyInvitesFor(actor.companyId), jobInvitationsFor(actor.companyId), waitingOn(actor.companyId, 200), requestsSentBy(actor.companyId)]);
  const joinAsks = await joinRequestsFor(actor); // this page lists every hand-on and counter-offer the inbox counts
  // hand-ons and counter-offers waiting on this company: the inbox counted them, so they are listed here too (24 T-2)
  const handOns = jobAsks.flatMap((w) => (w.kind === "hand_on" ? [w] : [])); const counters = jobAsks.flatMap((w) => (w.kind === "counter_offer" ? [w] : [])); const calls = jobAsks.flatMap((w) => (w.kind === "call" ? [w] : []));
  const gates = await acceptGatesFor(actor, invitations); // one trust read for every invitation (25 F-14)
  const acceptGates = new Map(invitations.map((i, n) => [i.id, gates[n]!]));
  const vouches = await vouchDetails(rows.filter((r) => r.kind === "vouch").map((r) => r.subject_id));
  const open = rows.filter((r) => r.state === "open");
  const tz = actor.settings;
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const gate = sayOnce(canAct); // the viewer reads the reason once on this page
  const vouchGate = sayOnce(allowed(actor, "company.record", null)); // confirming a vouch is the owner's (Spec l.35)
  // each kind keeps its colour as one thin bar by its label; the card is the house's flat surface (user 2026-11-27: "normalize the colors")
  const tint = (k: string) => ({ "--kind": `var(--color-${TINT[k] ?? "open"})` }) as React.CSSProperties;
  const row = "flex gap-2 flex-wrap items-center [&_form>div]:mt-0";
  const waiting = open.length + societyInvites.length + invitations.length + handOns.length + counters.length + calls.length + colleagueInvites.length + joinAsks.length;
  return (
    <div className="grid gap-6 pt-2">
      {/* a flat head, as the Inbox's panes have: the way back, the title, what it holds (the dark hue room went with the inbox's X layout) */}
      <header className="flex items-center gap-3 min-w-0 rounded-[22px] bg-surface border border-line px-4 md:px-5 py-4">
        <Link href="/inbox" aria-label="Back to the inbox" title="Back to the inbox" className={iconBtn}><BackIcon /></Link>
        <div className="grid gap-1 min-w-0">
          <h1 className="font-sans font-[800] text-[22px] leading-none tracking-[-0.03em]">Requests</h1>
          <p className="text-[14px] text-ink-2">{waiting > 0 ? <><b className="text-ink">{waiting}</b> waiting on you. </> : null}Nobody is told about a decline, except someone asking to join.</p>
        </div>
      </header>
      {waiting === 0 ? <EmptyState title="Nothing waiting" what="Vouch offers, introductions, job offers, invitations, hand-ons, counter-offers and calls asked for arrive here as single requests." next={{ label: "Open the market", href: "/market" }} /> : (
        <section aria-label="Waiting on you" className="grid gap-3">
          {colleagueInvites.map(colleagueInviteCard)}
          {joinAsks.map((j) => (
            <article key={j.id} id={j.id} className="req-card rounded-[20px] p-5 grid gap-3 content-start min-w-0 scroll-mt-20 target:ring-2 target:ring-brand" style={tint("invitation")}>
              <div className="flex items-center justify-between gap-2 text-[11.5px]"><span className="font-bold">Asks to join your company</span><time className="tabular-nums" dateTime={new Date(j.created_at).toISOString()}>{fmtDateTime(j.created_at, tz)}</time></div>
              <p className="text-[14px] text-ink leading-snug [overflow-wrap:anywhere]"><b>{j.name ?? j.email}</b>{j.handle ? ` · @${j.handle}` : ""} asks to be added. They stay on Pantara as themselves until you answer.</p>
              <div className={row}>
                <ActForm action={decideJoinRequestAction} submit="Accept" tone="brand" follow={false}><input type="hidden" name="requestId" value={j.id} /><input type="hidden" name="decision" value="accept" />
                  <Select name="role" defaultValue="manager" aria-label="Their role" className="h-9 w-auto"><option value="manager">as manager</option><option value="viewer">as viewer</option></Select></ActForm>
                <ActForm action={decideJoinRequestAction} submit="Decline" tone="line" follow={false}><input type="hidden" name="requestId" value={j.id} /><input type="hidden" name="decision" value="decline" /></ActForm>
              </div>
            </article>
          ))}
          {open.map((r) => {
            const v = r.kind === "vouch" ? vouches.get(r.subject_id) : null;
            return (
              <article key={r.id} id={r.id} className="req-card rounded-[20px] p-5 grid gap-3 content-start min-w-0 scroll-mt-20 target:ring-2 target:ring-brand" style={tint(r.kind)}>
                <div className="flex items-center justify-between gap-2 text-[11.5px]"><span className="font-bold">{LABEL[r.kind] ?? r.kind}</span><time className="tabular-nums" dateTime={new Date(r.created_at).toISOString()}>{fmtDateTime(r.created_at, tz)}</time></div>
                <p className="text-[14px] text-ink leading-snug [overflow-wrap:anywhere]"><Link className="font-semibold hover:underline" href={`/record/${r.from_handle}`}><Faced face={r.from_face}>{r.from_name}</Faced></Link> {about(r)}{v && <> · {v.field_name} · {v.year}</>}.</p>
                {r.body && <p className="text-[13px] leading-[1.45] rounded-[12px] bg-sunk px-3 py-2 text-ink-2 [overflow-wrap:anywhere]">{r.body}</p>}
                {r.kind !== "vouch" && <div className={row}><ActForm gate={gate()} action={respondRequestAction} submit={r.kind === "introduction" ? (r.subject_type === "request" ? "Accept and open the room" : "Agree to introduce them") : "Accept"} tone="brand" follow={false}><input type="hidden" name="requestId" value={r.id} /><input type="hidden" name="decision" value="accept" /></ActForm><ActForm gate={gate()} action={respondRequestAction} submit="Decline" tone="line" follow={false}><input type="hidden" name="requestId" value={r.id} /><input type="hidden" name="decision" value="decline" /></ActForm></div>}
                {r.kind === "vouch" && <div className={row}><ActForm gate={vouchGate()} action={confirmVouchAction} submit="Confirm" tone="brand" follow={false}><input type="hidden" name="vouchId" value={r.subject_id} /></ActForm><ActForm gate={vouchGate()} action={ignoreVouchAction} submit="Ignore" tone="line" follow={false}><input type="hidden" name="vouchId" value={r.subject_id} /></ActForm></div>}
              </article>
            );
          })}
          {invitations.map((i) => (
            <article key={i.id} id={i.id} className="req-card rounded-[20px] p-5 grid gap-3 content-start min-w-0 scroll-mt-20 target:ring-2 target:ring-brand" style={tint("invitation")}>
              <div className="flex items-center justify-between gap-2 text-[11.5px]"><span className="font-bold">Invited to take a job</span><time className="tabular-nums" dateTime={new Date(i.created_at).toISOString()}>{fmtDateTime(i.created_at, tz)}</time></div>
              <p className="text-[14px] text-ink leading-snug [overflow-wrap:anywhere]"><Link className="font-semibold hover:underline" href={`/record/${i.from_handle}`}><Faced face={i.from_face}>{i.from_name}</Faced></Link> invites you to take <Link className="font-semibold hover:underline" href={`/jobs/${i.code}`}>{i.title}</Link> at <Money minor={i.price} currency={i.currency} size={14} tone="currentColor" />. It is yours the moment you accept.</p>
              <div className={row}><ActForm gate={acceptGates.get(i.id) ?? gate()} action={respondInvitationAction} submit="Accept the offer" tone="brand"><input type="hidden" name="invitationId" value={i.id} /><input type="hidden" name="decision" value="accept" /></ActForm><ActForm gate={gate()} action={respondInvitationAction} submit="Decline" tone="line" follow={false}><input type="hidden" name="invitationId" value={i.id} /><input type="hidden" name="decision" value="decline" /></ActForm><ButtonLink href={`/jobs/${i.code}`} tone="quiet">Look first</ButtonLink></div>
            </article>
          ))}
          {handOns.map((h) => (
            <article key={h.id} id={h.id} className="req-card rounded-[20px] p-5 grid gap-3 content-start min-w-0 scroll-mt-20 target:ring-2 target:ring-brand" style={tint("hand_on")}>
              <div className="flex items-center justify-between gap-2 text-[11.5px]"><span className="font-bold">{h.receiver ? "Asked to take over a job" : "Asks to hand your job on"}</span><time className="tabular-nums" dateTime={h.at.toISOString()}>{fmtDateTime(h.at, tz)}</time></div>
              <p className="text-[14px] text-ink leading-snug [overflow-wrap:anywhere]"><Link className="font-semibold hover:underline" href={`/record/${h.from.handle}`}><Faced face={h.from.face}>{h.from.name}</Faced></Link> holds <Link className="font-semibold hover:underline" href={`/jobs/${h.job.code}`}>{h.job.title}</Link> and {h.receiver ? <>asks to hand it on to you. The poster agreed; it is yours only if you accept.</> : <>asks to hand it on to <Link className="font-semibold hover:underline" href={`/record/${h.to.handle}`}><Faced face={h.to.face}>{h.to.name}</Faced></Link>. It moves only if you agree and they accept.</>}</p>
              {h.reason && <p className="text-[13px] leading-[1.45] rounded-[12px] bg-sunk px-3 py-2 text-ink-2 [overflow-wrap:anywhere]">{h.reason}</p>}
              <div className={row}>{h.receiver
                ? <><ActForm gate={gate()} action={respondHandOnAction} submit="Accept the job" tone="brand"><input type="hidden" name="handOnId" value={h.id} /><input type="hidden" name="decision" value="accept" /></ActForm><ActForm gate={gate()} action={respondHandOnAction} submit="Decline" tone="line" follow={false}><input type="hidden" name="handOnId" value={h.id} /><input type="hidden" name="decision" value="decline" /></ActForm></>
                : <><ActForm gate={gate()} action={decideHandOnAction} submit="Agree" tone="brand" follow={false}><input type="hidden" name="handOnId" value={h.id} /><input type="hidden" name="decision" value="agree" /></ActForm><ActForm gate={gate()} action={decideHandOnAction} submit="Refuse" tone="line" follow={false}><input type="hidden" name="handOnId" value={h.id} /><input type="hidden" name="decision" value="refuse" /></ActForm></>}
                <ButtonLink href={`/jobs/${h.job.code}`} tone="quiet">Look first</ButtonLink></div>
            </article>
          ))}
          {counters.map((o) => (
            <article key={o.id} id={o.id} className="req-card rounded-[20px] p-5 grid gap-3 content-start min-w-0 scroll-mt-20 target:ring-2 target:ring-brand" style={tint("counter_offer")}>
              <div className="flex items-center justify-between gap-2 text-[11.5px]"><span className="font-bold">Proposes different terms</span><time className="tabular-nums" dateTime={o.at.toISOString()}>{fmtDateTime(o.at, tz)}</time></div>
              <p className="text-[14px] text-ink leading-snug [overflow-wrap:anywhere]"><Link className="font-semibold hover:underline" href={`/record/${o.from.handle}`}><Faced face={o.from.face}>{o.from.name}</Faced></Link> would take <Link className="font-semibold hover:underline" href={`/jobs/${o.job.code}`}>{o.job.title}</Link> {o.price ? <>at <Money minor={o.price} currency={o.currency} size={14} tone="currentColor" /> instead of <Money minor={o.job.price} currency={o.job.currency} size={14} tone="currentColor" /></> : "at the posted price"}{o.deadline ? <>, due {fmtDate(o.deadline, tz)}</> : null}.</p>
              {o.note && <p className="text-[13px] leading-[1.45] rounded-[12px] bg-sunk px-3 py-2 text-ink-2 [overflow-wrap:anywhere]">{o.note}</p>}
              <div className={row}><ActForm gate={gate()} action={decideCounterOfferAction} submit="Accept" tone="brand" follow={false}><input type="hidden" name="offerId" value={o.id} /><input type="hidden" name="decision" value="accept" /></ActForm><ActForm gate={gate()} action={decideCounterOfferAction} submit="Refuse" tone="line" follow={false}><input type="hidden" name="offerId" value={o.id} /><input type="hidden" name="decision" value="refuse" /></ActForm><ButtonLink href={`/jobs/${o.job.code}`} tone="quiet">Look first</ButtonLink></div>
            </article>
          ))}
          {calls.map((c) => (
            <article key={c.id} id={c.id} className="req-card rounded-[20px] p-5 grid gap-3 content-start min-w-0 scroll-mt-20 target:ring-2 target:ring-brand" style={tint("call")}>
              <div className="flex items-center justify-between gap-2 text-[11.5px]"><span className="font-bold">Asks for a call</span><time className="tabular-nums" dateTime={c.at.toISOString()}>{fmtDateTime(c.at, tz)}</time></div>
              <p className="text-[14px] text-ink leading-snug [overflow-wrap:anywhere]"><Link className="font-semibold hover:underline" href={`/record/${c.from.handle}`}><Faced face={c.from.face}>{c.from.name}</Faced></Link> would like a call on <b>{fmtDateTime(c.startsAt, tz)}</b> your time.</p>
              {c.note && <p className="text-[13px] leading-[1.45] rounded-[12px] bg-sunk px-3 py-2 text-ink-2 [overflow-wrap:anywhere]">{c.note}</p>}
              <div className={row}><CallAnswer callId={c.id} gate={gate} /><ButtonLink href={`/call/${c.id}`} tone="quiet">Look first</ButtonLink></div>
            </article>
          ))}
          {societyInvites.map((i) => (
            <article key={i.id} className="req-card rounded-[20px] p-5 grid gap-3 content-start min-w-0" style={tint("society")}>
              <div className="flex items-center justify-between gap-2 text-[11.5px]"><span className="font-bold">Society invitation</span><span className="tabular-nums">{fmtDate(i.created_at, tz)}</span></div>
              <p className="text-[14px] text-ink leading-snug"><b>{i.name}</b> · invited by {i.invited_by ?? "a runner"}</p>
              <p className="text-[13px] leading-[1.45] rounded-[12px] bg-sunk px-3 py-2 text-ink-2">{i.purpose.slice(0, 160)}</p>
              <div className={row}><ButtonLink href={`/societies/${i.slug}`} tone="brand">Open and apply</ButtonLink><ActForm gate={gate()} action={declineSocietyInviteAction} submit="Decline" tone="line" follow={false}><input type="hidden" name="inviteId" value={i.id} /></ActForm></div>
            </article>
          ))}
        </section>
      )}
      {sent.length > 0 && (
        // what this company asked of others and where it stands: an introduction asked for lands here (25 T-13)
        <section aria-labelledby="sent-h" className="grid gap-2">
          <h2 id="sent-h" className="flex items-center gap-2 text-[12px] font-semibold text-ink-3 px-1"><span aria-hidden className="sec-mark" style={{ "--mark": "var(--color-d-fe)" } as React.CSSProperties} />Sent by you</h2>
          <ul className="req-list rounded-[20px] bg-surface divide-y divide-line-2 text-[13px]">{sent.map((r) => (
            <li key={r.id} id={`sent-${r.id}`} className="grid gap-1 px-4 py-2.5 scroll-mt-20 target:ring-2 target:ring-brand target:rounded-[14px]">
              <div className="flex items-center justify-between gap-3"><span className="text-ink-2 min-w-0 [overflow-wrap:anywhere]">{sentAbout(r)}</span><span className="flex items-center gap-2 shrink-0"><time className="tabular-nums text-[12px] text-ink-3" dateTime={new Date(r.created_at).toISOString()}>{fmtDate(r.created_at, tz)}</time><Pill>{r.state === "open" ? "waiting on them" : stateWord("request", r.state)}</Pill></span></div>
              {r.body && r.state === "open" && <p className="text-[12.5px] text-ink-3 [overflow-wrap:anywhere]">{r.body}</p>}
            </li>
          ))}</ul>
        </section>
      )}
      {rows.length > open.length && (
        <section aria-label="Answered" className="grid gap-2">
          <h2 className="flex items-center gap-2 text-[12px] font-semibold text-ink-3 px-1"><span aria-hidden className="sec-mark" style={{ "--mark": "var(--color-ink-3)" } as React.CSSProperties} />Answered</h2>
          <ul className="req-list rounded-[20px] bg-surface divide-y divide-line-2 text-[13px]">{rows.filter((r) => r.state !== "open").slice(0, 20).map((r) => <li key={r.id} className="flex items-center justify-between gap-3 px-4 py-2.5"><span className="text-ink-2 min-w-0 truncate"><b className="text-ink"><Faced face={r.from_face}>{r.from_name}</Faced></b> {aboutText(r)}</span><Pill>{stateWord("request", r.state)}</Pill></li>)}</ul>
        </section>
      )}
    </div>
  );
}
