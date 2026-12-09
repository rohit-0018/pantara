// Every move a job allows, rendered only when may() allows it; the same forms serve /jobs/[code] and /work (SPEC §The work list · 5, U2; §Every screen · 7).
import type { Actor } from "@/core/session";
import { allowed } from "@/core/authz";
import { Field, Input, Textarea, Pill, Button } from "@/ui/prim";
import { fmtDateTime } from "@/core/when";
import { ActForm } from "@/ui/ActForm";
import { WhyNot } from "@/ui/WhyNot";
import * as A from "@/app/_actions/jobs";
import { takeBackRefusal, OVERDUE_GRACE_DAYS } from "../schema";

export type ControlJob = { id: string; code: string; state: string; company_id: string; holder_company_id: string | null; price: bigint; currency: string; deadline: Date | null; poster_name?: string; direct?: boolean; /** the holder company's state: suspended or removed opens Take it back at once (27 S-2) */ holder_state?: string | null;
  /** the poster said the transfer for this job is sent, and nothing arrived yet (0055): ending it now is said before the press */ sentSaid?: boolean;
  /** taken by request, approved by the poster (Take-Rate §5.2; 0082) */ approval?: boolean; /** this company's standing ask, its offer id */ myAsk?: string | null; /** the side that asked to cancel together (0129) */ cancel_asked_by?: string | null };


/** In a row, the less frequent moves fold under "More moves" rather than vanish: every move a job allows is reachable from the list (SPEC §The work list · 5). */
function more(compact: boolean, node: React.ReactNode) {
  if (!compact) return node;
  return <details className="text-[13px]"><summary className="cursor-pointer rounded-full bg-sunk px-3 py-1.5 inline-block font-semibold">More moves</summary><div className="mt-2 grid gap-2">{node}</div></details>;
}

// each folded move's sign, drawn on a 24-unit square (2026-11-25: a row with its sign and a chevron, not the word "opens")
const FOLD_SIGN: Record<string, React.ReactNode> = {
  "Hand it back": <><path d="M9 14 4 9l5-5" /><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" /></>,
  "Hand it on": <><path d="m15 14 5-5-5-5" /><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13" /></>,
  "Take it back": <><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5" /></>,
  "It is not what I asked for": <><path d="M5 21V4" /><path d="M5 4h11l-2 4 2 4H5" /></>,
  "Cancel the job": <><circle cx="12" cy="12" r="8.5" /><path d="M8 12h8" /></>,
  "Cancel together": <><circle cx="9" cy="12" r="5.5" /><circle cx="15" cy="12" r="5.5" /></>,
  "Withdraw it": <><circle cx="12" cy="12" r="8.5" /><path d="m9 9 6 6M15 9l-6 6" /></>,
  "Save it as a template": <><rect x="4" y="4" width="16" height="16" rx="3" /><path d="M4 10h16M10 10v10" /></>,
  "If you do not agree": <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5v5.5M12 16.2v.3" /></>,
};

/** In the job page's options column a move that changes the other side's position folds under its own name, as the brick draws
 *  Hand it back and Hand it on small beside the one bright move; the reason box opens only for whoever means it. A row of the column:
 *  its sign in a tile, its name, a chevron that turns as it opens. */
export function Fold({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <details className="group rounded-[14px] bg-surface shadow-[inset_0_0_0_1px_var(--color-line)] text-[13px] min-w-0">
      <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden flex items-center gap-3 min-h-12 px-3 rounded-[14px] group-open:rounded-b-none font-semibold text-[13.5px] text-ink transition-colors hover:bg-sunk focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
        <span aria-hidden className="grid place-items-center size-8 shrink-0 rounded-[10px] bg-sunk text-ink-2">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">{FOLD_SIGN[label] ?? <path d="m9 6 6 6-6 6" />}</svg>
        </span>
        <span className="flex-1 min-w-0">{label}</span>
        <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-ink-3 transition-transform duration-200 group-open:rotate-90 motion-reduce:transition-none"><path d="m9 6 6 6-6 6" /></svg>
      </summary>
      <div className="grid px-3 pb-3 pt-2">{children}</div>
    </details>
  );
}
const folded = (label: string, node: React.ReactNode) => <Fold label={label}>{node}</Fold>;


export function JobControls({ job, actor, compact = false, invitationId, iConfirmed, saved, quiet = false, acceptGate, stack = false, unfunded = false }: { job: ControlJob; actor: Actor | null; compact?: boolean; invitationId?: string | null; iConfirmed?: boolean; saved?: boolean; /** on a list the page says the reason once */ quiet?: boolean; /** from allowed(actor, "job.accept"): when closed, the reason stands where Accept would be */ acceptGate?: { ok: true } | { ok: false; why: string }; /** in the job page's narrow options column: one form per row, full width */ stack?: boolean; /** the hold is not paid in yet: delivering is allowed but not the bright move */ unfunded?: boolean }) {
  if (!actor?.companyId) return null;
  const can = allowed(actor, "company.act", null);
  if (!can.ok) return quiet ? null : <WhyNot why={can.why} />; // a viewer on either side reads; the controls are not drawn
  const poster = actor.companyId === job.company_id;
  const holder = !!job.holder_company_id && actor.companyId === job.holder_company_id;
  const party = poster || holder;
  const cls = compact ? "flex gap-2 flex-wrap items-start" : stack ? "grid gap-3 [&>form]:w-full [&_form]:min-w-0" : "flex gap-3 flex-wrap items-start";
  const open = job.state === "open" && !job.holder_company_id;
  const side = (label: string, node: React.ReactNode) => (stack ? folded(label, node) : more(compact, node));
  const own = (label: string, node: React.ReactNode) => (stack ? folded(label, node) : node); // drawn open on a work row, as before
  return (
    <div className={cls}>
      {open && !poster && (
        <>
          {invitationId ? (
            <>
              {/* the invitee reads why the button says "offer": it was put to them by name (C.md C6, C12) */}
              <p className="text-[13px] leading-[1.45] basis-full">{job.poster_name ?? "The poster"} offered this job to you directly{job.direct ? "; it is not on the market, and nobody else can take it" : ""}. Accept it and it is yours; decline and the poster can offer it to somebody else.</p>
              <ActForm gate={acceptGate} action={A.respondInvitationAction} submit="Accept the offer" tone="brand"><input type="hidden" name="invitationId" value={invitationId} /><input type="hidden" name="decision" value="accept" /></ActForm>
              <ActForm action={A.respondInvitationAction} submit="Decline" tone="line" follow={false}><input type="hidden" name="invitationId" value={invitationId} /><input type="hidden" name="decision" value="decline" /></ActForm>
            </>
          ) : (
            job.approval ? (job.myAsk ? (
              <>
                <p className="text-[13px] leading-[1.45] basis-full">You asked to take it. {job.poster_name ?? "The poster"} approves one company, and you hear either way.</p>
                <ActForm action={A.withdrawCounterOfferAction} submit="Withdraw the ask" tone="line" follow={false} confirm="Withdraw your ask? You can ask again while the job is open."><input type="hidden" name="offerId" value={job.myAsk} /></ActForm>
              </>
            ) : (
              <>
                {!compact && <p className="text-[13px] leading-[1.45] basis-full">Ask to take it as posted. {job.poster_name ?? "The poster"} approves one of the companies that ask; it is yours once they do.</p>}
                <ActForm gate={acceptGate} action={A.acceptAction} submit="Ask to take it" tone="brand"><input type="hidden" name="jobId" value={job.id} /></ActForm>
              </>
            )) : <ActForm gate={acceptGate} action={A.acceptAction} submit="Accept" tone="brand"><input type="hidden" name="jobId" value={job.id} /></ActForm>
          )}
          {more(compact, (acceptGate?.ok ?? true) && (
            // its own fold: drawn open under Accept, the price and deadline boxes read as Accept's (walkthrough 2026-10-17)
            <details id="counter" tabIndex={-1} className="rounded-[14px] bg-sunk px-3 py-2 text-[13px] scroll-mt-24">
              <summary className="cursor-pointer font-semibold">Propose different terms instead</summary>
              <ActForm action={A.counterOfferAction} submit="Propose these terms" tone="line" className={stack ? "grid gap-2 mt-2" : "grid md:grid-cols-3 gap-2 items-end mt-2"}>
                <input type="hidden" name="jobId" value={job.id} />
                <Field label="Price"><Input name="price" inputMode="decimal" /></Field>
                <Field label="Deadline"><Input name="deadline" type="datetime-local" /></Field>
                <Field label="Note"><Input name="note" maxLength={1000} /></Field>
              </ActForm>
            </details>
          ))}
          {more(compact, saved ? <ActForm action={A.unsaveJobAction} submit="Unsave" tone="line" follow={false}><input type="hidden" name="jobId" value={job.id} /></ActForm> : <ActForm action={A.saveJobAction} submit="Save for later" tone="line" follow={false}><input type="hidden" name="jobId" value={job.id} /></ActForm>)}
        </>
      )}
      {job.state === "accepted" && holder && (
        <>
          {unfunded && <p className="text-[12.5px] text-ink-2">Not funded yet: you can deliver, but at your own risk until the poster pays the hold in.</p>}
          <ActForm action={A.deliverAction} submit="Declare done" tone={unfunded ? "line" : "brand"} className={compact ? "" : "grid gap-2 min-w-[280px]"}><input type="hidden" name="jobId" value={job.id} />{!compact && <Field label="Note for the poster (optional)"><Textarea name="note" rows={2} maxLength={2000} /></Field>}</ActForm>
          {side("Hand it back", <ActForm action={A.handBackAction} submit="Hand back" tone="line" className="grid gap-2 min-w-[260px]"><input type="hidden" name="jobId" value={job.id} /><Field label="Why you are handing it back" hint="It goes on the job. Handing back before you deliver is not a failure."><Textarea name="reason" rows={2} maxLength={1000} required /></Field></ActForm>)}
          {side("Hand it on", <ActForm action={A.proposeHandOnAction} submit="Hand on to another company" tone="line" className="grid gap-2 min-w-[260px]"><input type="hidden" name="jobId" value={job.id} /><Field label="Their handle (as on their record)"><Input name="toCompanyId" required /></Field><Field label="Why"><Textarea name="reason" rows={2} maxLength={1000} required /></Field></ActForm>)}
        </>
      )}
      {job.state === "accepted" && poster && !takeBackRefusal(job, job.holder_state ?? null) && own("Take it back",
        // overdue past the grace, or the holder can no longer act: the poster's remedy (27 S-2)
        <ActForm action={A.takeBackAction} submit="Take it back" tone="line" confirm={`Take this job back from its holder? It ends here, any held money goes back to you, and you can re-post it.${job.sentSaid ? " You said the transfer was sent: if it arrives after this, an operator sends it back." : ""}`} className="grid gap-2 min-w-[260px]"><input type="hidden" name="jobId" value={job.id} />
          <Field label={job.holder_state === "suspended" || job.holder_state === "removed" ? "Why (recorded; the holder can no longer act on Pantara)" : `Why (recorded; not delivered ${OVERDUE_GRACE_DAYS} days after its deadline, it counts as not delivered on their record)`}><Textarea name="reason" rows={2} maxLength={1000} required /></Field></ActForm>)}
      {job.state === "accepted" && party && (() => { // cancelling after approval (Take-Rate §5.9): the poster alone, or both sides; the fee is kept either way
        const asked = job.cancel_asked_by ?? null;
        const theyAsked = !!asked && asked !== actor.companyId;
        const why = <Field label="Why (recorded on the job)"><Textarea name="reason" rows={2} maxLength={1000} required /></Field>;
        return (
          <>
            {theyAsked && <p className="text-[12.5px] text-ink-2 basis-full">The {poster ? "holder" : "poster"} asks to cancel this job together. Agree below to cancel it; what was paid in goes back to the poster and Pantara&apos;s fee on it is kept.</p>}
            {poster && own("Cancel the job", <ActForm action={A.cancelJobAction} submit="Cancel the job" tone="line" confirm="Cancel this job before it is delivered? What you paid in comes back to your balance, but Pantara's fee on it is kept and half of it goes to the holder, because the introduction was made." className="grid gap-2 min-w-[260px]"><input type="hidden" name="jobId" value={job.id} /><p className="text-[12.5px] text-ink-2">Pantara&apos;s fee is kept, half of it to the holder. Cancelling together keeps the fee too, with nothing to the holder.</p>{why}</ActForm>)}
            {asked === actor.companyId ? <ActForm action={A.cancelTogetherAction} submit="Withdraw your ask" tone="line" confirm="Withdraw your ask to cancel together? The job carries on." className="grid gap-2 min-w-[260px]"><input type="hidden" name="jobId" value={job.id} /><input type="hidden" name="reason" value="Withdrawn by the side that asked" /><p className="text-[12.5px] text-ink-2">You asked to cancel together; it waits for the {poster ? "holder" : "poster"}.</p></ActForm>
              : own("Cancel together", <ActForm action={A.cancelTogetherAction} submit={theyAsked ? "Agree to cancel" : "Ask to cancel together"} tone={theyAsked ? "dark" : "line"} className="grid gap-2 min-w-[260px]"><input type="hidden" name="jobId" value={job.id} /><p className="text-[12.5px] text-ink-2">{theyAsked ? "It is cancelled at once." : "The other side is asked; if they agree, it is cancelled."} What was paid in goes back to the poster; Pantara&apos;s fee on it is kept.</p>{why}</ActForm>)}
          </>
        );
      })()}
      {(() => { // overdue but inside the grace: the remedy is drawn, shut, with the minute it opens, so the poster knows it is coming (walkthrough 2026-10-24 J19)
        const no = job.state === "accepted" && poster && job.deadline && new Date(job.deadline) < new Date() ? takeBackRefusal(job, job.holder_state ?? null) : null;
        return no?.code === "not-overdue" && no.from ? (
          <div className="grid gap-1 min-w-[260px]"><Button type="button" tone="line" disabled aria-describedby={`tb-${job.id}`}>Take it back</Button>
            <span id={`tb-${job.id}`} className="text-[12.5px] text-ink-2">Opens {fmtDateTime(no.from, actor.settings)}, {OVERDUE_GRACE_DAYS} days after the deadline, if it is still not delivered.</span></div>
        ) : null;
      })()}
      {job.state === "delivered" && party && !iConfirmed && !compact && <p className="text-[12.5px] text-ink-2 max-w-[52ch]">Confirming ticks every criterion on your side. Once both sides have confirmed, any held money goes to the holder and cannot be taken back{poster ? "; dispute instead if something is not met" : ""}.</p>}
      {job.state === "delivered" && party && !iConfirmed && (
        <ActForm action={A.confirmAction} submit={`Confirm ${poster ? "it is done" : "delivery"}`} tone="brand" className={compact ? "" : "grid gap-2 min-w-[280px]"}><input type="hidden" name="jobId" value={job.id} />{!compact && <Field label="Note (optional)"><Textarea name="note" rows={2} maxLength={2000} /></Field>}</ActForm>
      )}
      {job.state === "delivered" && party && iConfirmed && <Pill>you confirmed · waiting on the other side</Pill>}
      {job.state === "delivered" && poster && !iConfirmed && side("It is not what I asked for",
        <ActForm action={A.disputeAction} submit="Dispute" tone="line" className="grid gap-2 min-w-[260px]"><input type="hidden" name="jobId" value={job.id} /><Field label="What is missing against the criteria"><Textarea name="reason" rows={2} maxLength={1000} required /></Field></ActForm>
      )}
    </div>
  );
}
