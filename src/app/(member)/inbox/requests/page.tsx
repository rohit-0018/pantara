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
import { ButtonLink, Select } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { confirmVouchAction, ignoreVouchAction } from "@/app/_actions/vouches";
import { respondRequestAction } from "@/app/_actions/messages";
import { respondInvitationAction, respondHandOnAction, decideHandOnAction, decideCounterOfferAction } from "@/app/_actions/jobs";
import { declineSocietyInviteAction } from "@/app/_actions/societies";
import { stateWord } from "@/ui/labels";
import { fmt } from "@/core/money";
import { invitesInOutbox } from "@/modules/companies/invites";
import { joinRequestsFor } from "@/modules/companies/queries";
import { decideJoinRequestAction } from "@/app/_actions/onboarding-who";
import { CallAnswer } from "@/modules/messages/ui/inbox/CallAnswer";
import { RequestCard, Nothing, H2, COUNT, CHIP, CHIP_QUIET, SIDE, SIDE_H, IN_LINK, LOOK } from "@/modules/messages/ui/inbox/RequestCard";
import { KIND_CHIP } from "@/modules/messages/ui/inbox/WaitingCards";
import { Faced } from "@/ui/FaceName";

export const metadata = { title: "Requests" };

// 2026-12-08 (the owner: "a request reads at a glance"): two columns, as Money's overview. The wide one is what waits on you, one request
// card each (RequestCard: what it is as a chip, the amount, the ask in the title with who and when under it, what they wrote, the buttons
// with the one that answers it brightest). The narrow one is what you sent and what you answered, as the record's quiet side cards. No
// sentence explains a kind or what follows an answer.

type Row = Awaited<ReturnType<typeof requestsFor>>[number];
type Sent = Awaited<ReturnType<typeof requestsSentBy>>[number];
const A = "hover:underline underline-offset-2";

/** The ask in a received request's title: the job an offer is for, the company an introduction is to. */
function ask(r: Row): React.ReactNode {
  const via = r.via_name && r.via_handle ? <Link className={A} href={`/record/${r.via_handle}`}><Faced face={r.via_face}>{r.via_name}</Faced></Link> : "a company you worked with";
  if (r.kind === "vouch") return "Offers to vouch for you";
  if (r.kind === "offer" && r.job_code) return <>Offers to take <Link className={A} href={`/jobs/${r.job_code}`}>{r.job_title}</Link></>;
  if (r.kind === "introduction" && r.subject_type === "request") return <>Introduced to you by {via}</>;
  if (r.kind === "introduction") return <>Asks to be introduced to {via}</>;
  return KIND_CHIP[r.kind] ?? r.kind;
}
/** A request in a side row's second line, in a few words. */
function brief(r: { kind: string; subject_type: string; via_name: string | null; job_title: string | null; job_code: string | null }): string {
  if (r.kind === "introduction" && r.subject_type === "request") return `Introduced by ${r.via_name ?? "a company"}`;
  if (r.kind === "introduction") return `Introduction to ${r.via_name ?? "a company"}`;
  if (r.kind === "offer" && r.job_code) return `Offer on ${r.job_title}`;
  return KIND_CHIP[r.kind] ?? r.kind;
}
/** A request's state as a chip: waiting in gold, accepted in green, the rest quiet. */
function StateChip({ state, sent }: { state: string; sent?: boolean }) {
  const tone = state === "open" ? "bg-[color-mix(in_srgb,var(--color-gold)_18%,transparent)] text-gold-ink" : state === "accepted" ? "bg-verified-room text-verified-deep" : "bg-sunk text-ink-2";
  return <span className={`${CHIP} ${tone} shrink-0`}>{state === "open" && sent ? "Waiting on them" : stateWord("request", state)}</span>;
}

function colleagueInviteCard(i: Awaited<ReturnType<typeof invitesInOutbox>>[number], n = 0) {
  return (
    <RequestCard key={i.id} i={n} name={i.inviter}
      chips={<><span className={CHIP_QUIET}>Company invitation</span><span className={CHIP_QUIET}>As {i.role}</span><span className={CHIP_QUIET}>Test host</span></>}
      title={<>Invites you to {i.companyName}</>} meta={<>From {i.inviter}</>}
      acts={<ButtonLink href={`/invite/${i.token}`} tone="brand">Open the invitation</ButtonLink>} />
  );
}

export default async function Requests() {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/inbox/requests");
  // a test host sends no mail, so the invitation link is shown here, as the verify page shows its code (QA 53)
  const colleagueInvites = actor.verified ? await invitesInOutbox(actor.email) : [];
  if (!actor.companyId) return colleagueInvites.length ? (
    <div className="grid gap-6 pt-2"><NeedsCompany actor={actor} place="Requests" /><section aria-label="Waiting on you" className="grid gap-3">{colleagueInvites.map((i, n) => colleagueInviteCard(i, n))}</section></div>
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
  const answered = rows.filter((r) => r.state !== "open");
  const tz = actor.settings;
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const gate = sayOnce(canAct); // the viewer reads the reason once on this page
  const vouchGate = sayOnce(allowed(actor, "company.record", null)); // confirming a vouch is the owner's (Spec l.35)
  const waiting = open.length + societyInvites.length + invitations.length + handOns.length + counters.length + calls.length + colleagueInvites.length + joinAsks.length;
  const side = sent.length > 0 || answered.length > 0;
  let n = 0; // each card's turn in the walk-in
  const at = (d: Date | string) => <time className="tabular-nums" dateTime={new Date(d).toISOString()}>{fmtDateTime(d, tz)}</time>;
  const who = (handle: string, face: Parameters<typeof Faced>[0]["face"], name: string) => <Link className={IN_LINK} href={`/record/${handle}`}><Faced face={face}>{name}</Faced></Link>;
  const look = (href: string) => <Link href={href} className={LOOK}>Look first</Link>;
  const job = (j: { code: string; title: string }) => <Link className={A} href={`/jobs/${j.code}`}>{j.title}</Link>;
  return (
    <div className="grid gap-8 pt-2 min-w-0">
      {/* the head: the title alone; the top bar holds the way back to the inbox, as on every page */}
      <h1 className="arrive font-display font-[800] text-[28px] md:text-[32px] tracking-[-0.035em] leading-none">Requests</h1>
      <div className={`arrive grid gap-7 items-start min-w-0 ${side ? "xl:grid-cols-[minmax(0,1fr)_360px]" : ""}`} style={{ "--delay": "60ms" } as React.CSSProperties}>
        <section aria-labelledby="waiting-h" className="grid gap-3.5 content-start min-w-0">
          <h2 id="waiting-h" className={H2}>Waiting on you{waiting > 0 && <> <span className={COUNT}>{waiting}</span></>}</h2>
          {waiting === 0 ? <Nothing title="No requests" /> : (
            <div className="grid gap-3">
              {colleagueInvites.map((i) => colleagueInviteCard(i, n++))}
              {joinAsks.map((j) => (
                <RequestCard key={j.id} id={j.id} i={n++} name={j.name ?? j.email}
                  chips={<span className={CHIP_QUIET}>Join request</span>}
                  title="Asks to join your company" meta={<>{j.name ?? j.email}{j.handle ? ` · @${j.handle}` : ""} · {at(j.created_at)}</>}
                  acts={<>
                    <ActForm action={decideJoinRequestAction} submit="Accept" tone="brand" follow={false} className="flex gap-2 items-center flex-wrap"><input type="hidden" name="requestId" value={j.id} /><input type="hidden" name="decision" value="accept" />
                      <Select name="role" defaultValue="manager" aria-label="Their role" className="h-9 w-auto"><option value="manager">as manager</option><option value="viewer">as viewer</option></Select></ActForm>
                    <ActForm action={decideJoinRequestAction} submit="Decline" tone="line" follow={false}><input type="hidden" name="requestId" value={j.id} /><input type="hidden" name="decision" value="decline" /></ActForm>
                  </>} />
              ))}
              {open.map((r) => {
                const v = r.kind === "vouch" ? vouches.get(r.subject_id) : null;
                return (
                  <RequestCard key={r.id} id={r.id} i={n++} name={r.from_name} handle={r.from_handle}
                    chips={<><span className={CHIP_QUIET}>{KIND_CHIP[r.kind] ?? "Request"}</span>{v && <span className={CHIP_QUIET}>{v.field_name} · {v.year}</span>}</>}
                    title={ask(r)} meta={<>{who(r.from_handle, r.from_face, r.from_name)} · {at(r.created_at)}</>} quote={r.body}
                    acts={r.kind === "vouch" ? <>
                      <ActForm gate={vouchGate()} action={confirmVouchAction} submit="Confirm" tone="brand" follow={false}><input type="hidden" name="vouchId" value={r.subject_id} /></ActForm>
                      <ActForm gate={vouchGate()} action={ignoreVouchAction} submit="Ignore" tone="line" follow={false}><input type="hidden" name="vouchId" value={r.subject_id} /></ActForm>
                    </> : <>
                      <ActForm gate={gate()} action={respondRequestAction} submit={r.kind === "introduction" ? (r.subject_type === "request" ? "Accept and open the room" : "Agree to introduce them") : "Accept"} tone="brand" follow={false}><input type="hidden" name="requestId" value={r.id} /><input type="hidden" name="decision" value="accept" /></ActForm>
                      <ActForm gate={gate()} action={respondRequestAction} submit="Decline" tone="line" follow={false}><input type="hidden" name="requestId" value={r.id} /><input type="hidden" name="decision" value="decline" /></ActForm>
                      {r.kind === "offer" && r.job_code && look(`/jobs/${r.job_code}`)}
                    </>} />
                );
              })}
              {invitations.map((i) => (
                <RequestCard key={i.id} id={i.id} i={n++} name={i.from_name} handle={i.from_handle}
                  chips={<span className={CHIP_QUIET}>{KIND_CHIP.invitation}</span>} amount={{ minor: i.price, currency: i.currency }}
                  title={<>Invites you to take {job(i)}</>} meta={<>{who(i.from_handle, i.from_face, i.from_name)} · {at(i.created_at)}</>}
                  acts={<>
                    <ActForm gate={acceptGates.get(i.id) ?? gate()} action={respondInvitationAction} submit="Accept the offer" tone="brand"><input type="hidden" name="invitationId" value={i.id} /><input type="hidden" name="decision" value="accept" /></ActForm>
                    <ActForm gate={gate()} action={respondInvitationAction} submit="Decline" tone="line" follow={false}><input type="hidden" name="invitationId" value={i.id} /><input type="hidden" name="decision" value="decline" /></ActForm>
                    {look(`/jobs/${i.code}`)}
                  </>} />
              ))}
              {handOns.map((h) => (
                <RequestCard key={h.id} id={h.id} i={n++} name={h.from.name} handle={h.from.handle}
                  chips={<span className={CHIP_QUIET}>{KIND_CHIP.hand_on}</span>}
                  title={h.receiver ? <>Hands {job(h.job)} on to you</> : <>Asks to hand {job(h.job)} on to <Link className={A} href={`/record/${h.to.handle}`}><Faced face={h.to.face}>{h.to.name}</Faced></Link></>}
                  meta={<>{who(h.from.handle, h.from.face, h.from.name)} · {at(h.at)}</>} quote={h.reason}
                  acts={<>{h.receiver
                    ? <><ActForm gate={gate()} action={respondHandOnAction} submit="Accept the job" tone="brand"><input type="hidden" name="handOnId" value={h.id} /><input type="hidden" name="decision" value="accept" /></ActForm><ActForm gate={gate()} action={respondHandOnAction} submit="Decline" tone="line" follow={false}><input type="hidden" name="handOnId" value={h.id} /><input type="hidden" name="decision" value="decline" /></ActForm></>
                    : <><ActForm gate={gate()} action={decideHandOnAction} submit="Agree" tone="brand" follow={false}><input type="hidden" name="handOnId" value={h.id} /><input type="hidden" name="decision" value="agree" /></ActForm><ActForm gate={gate()} action={decideHandOnAction} submit="Refuse" tone="line" follow={false}><input type="hidden" name="handOnId" value={h.id} /><input type="hidden" name="decision" value="refuse" /></ActForm></>}
                    {look(`/jobs/${h.job.code}`)}</>} />
              ))}
              {counters.map((o) => (
                <RequestCard key={o.id} id={o.id} i={n++} name={o.from.name} handle={o.from.handle}
                  chips={<><span className={CHIP_QUIET}>{KIND_CHIP.counter_offer}</span>{o.deadline && <span className={CHIP_QUIET}>Due {fmtDate(o.deadline, tz)}</span>}</>}
                  amount={o.price ? { minor: o.price, currency: o.currency, note: `was ${fmt(o.job.price, o.job.currency)}` } : { minor: o.job.price, currency: o.job.currency, note: "posted price" }}
                  title={<>New terms for {job(o.job)}</>} meta={<>{who(o.from.handle, o.from.face, o.from.name)} · {at(o.at)}</>} quote={o.note}
                  acts={<>
                    <ActForm gate={gate()} action={decideCounterOfferAction} submit="Accept" tone="brand" follow={false}><input type="hidden" name="offerId" value={o.id} /><input type="hidden" name="decision" value="accept" /></ActForm>
                    <ActForm gate={gate()} action={decideCounterOfferAction} submit="Refuse" tone="line" follow={false}><input type="hidden" name="offerId" value={o.id} /><input type="hidden" name="decision" value="refuse" /></ActForm>
                    {look(`/jobs/${o.job.code}`)}
                  </>} />
              ))}
              {calls.map((c) => (
                <RequestCard key={c.id} id={c.id} i={n++} name={c.from.name} handle={c.from.handle}
                  chips={<span className={CHIP_QUIET}>Call</span>}
                  title={<>Asks for a call on {fmtDateTime(c.startsAt, tz)}</>} meta={<>{who(c.from.handle, c.from.face, c.from.name)} · {at(c.at)}</>} quote={c.note}
                  acts={<><CallAnswer callId={c.id} gate={gate} />{look(`/call/${c.id}`)}</>} />
              ))}
              {societyInvites.map((i) => (
                <RequestCard key={i.id} i={n++} name={i.name}
                  chips={<span className={CHIP_QUIET}>Society invitation</span>}
                  title={<Link className={A} href={`/societies/${i.slug}`}>{i.name}</Link>} meta={<>From {i.invited_by ?? "a runner"} · {fmtDate(i.created_at, tz)}</>} quote={i.purpose.slice(0, 160)}
                  acts={<>
                    <ButtonLink href={`/societies/${i.slug}`} tone="brand">Open and apply</ButtonLink>
                    <ActForm gate={gate()} action={declineSocietyInviteAction} submit="Decline" tone="line" follow={false}><input type="hidden" name="inviteId" value={i.id} /></ActForm>
                  </>} />
              ))}
            </div>
          )}
        </section>
        {side && (
          <aside aria-label="Sent and answered" className="grid gap-4 content-start min-w-0">
            {sent.length > 0 && (
              // what this company asked of others and where it stands: an introduction asked for lands here (25 T-13)
              <section aria-labelledby="sent-h" className={SIDE}>
                <h2 id="sent-h" className={SIDE_H}>Sent by you <span className={COUNT}>{sent.length}</span></h2>
                <ul className="grid -mx-2">{sent.map((r: Sent) => (
                  <li key={r.id} id={`sent-${r.id}`} className="rq-row grid gap-1 rounded-[12px] px-2 py-2 min-w-0 scroll-mt-20">
                    <div className="flex items-start justify-between gap-3 min-w-0">
                      <span className="grid gap-0.5 min-w-0">
                        <Link className="text-[14px] font-semibold text-ink truncate hover:underline underline-offset-2" href={`/record/${r.to_handle}`}><Faced face={r.to_face}>{r.to_name}</Faced></Link>
                        <span className="text-[12.5px] text-ink-2 [overflow-wrap:anywhere]">{brief(r)} · {fmtDate(r.created_at, tz)}</span>
                      </span>
                      <StateChip state={r.state} sent />
                    </div>
                    {r.body && r.state === "open" && <p className="text-[12.5px] text-ink-3 line-clamp-2 [overflow-wrap:anywhere]">{r.body}</p>}
                  </li>
                ))}</ul>
              </section>
            )}
            {answered.length > 0 && (
              <section aria-labelledby="answered-h" className={SIDE}>
                <h2 id="answered-h" className={SIDE_H}>Answered <span className={COUNT}>{answered.length}</span></h2>
                <ul className="grid -mx-2">{answered.slice(0, 20).map((r) => (
                  <li key={r.id} className="flex items-start justify-between gap-3 rounded-[12px] px-2 py-2 min-w-0">
                    <span className="grid gap-0.5 min-w-0">
                      <span className="text-[14px] font-semibold text-ink truncate"><Faced face={r.from_face}>{r.from_name}</Faced></span>
                      <span className="text-[12.5px] text-ink-2 truncate">{brief(r)}</span>
                    </span>
                    <StateChip state={r.state} />
                  </li>
                ))}</ul>
              </section>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}
