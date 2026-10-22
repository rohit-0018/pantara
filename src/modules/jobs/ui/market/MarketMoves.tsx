// A market card's moves: the one move that matters as the card's only button, every other move the job allows behind a single "More"
// (design/21 rule 3). The same acts and gates as JobControls; only the arrangement differs, so a card never draws a control twice.
import type { Actor } from "@/core/session";
import { allowed } from "@/core/authz";
import { Field, Input, Textarea, ButtonLink } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import type { ControlJob } from "@/modules/jobs/ui/JobControls";
import * as A from "@/app/_actions/jobs";

// ActForm puts its button under the fields with a top margin; on a card the button is the form, so the margin goes
const BARE = "[&>div]:mt-0";
const STACK = "grid gap-2 [&>div]:mt-1";

function More({ children }: { children: React.ReactNode }) {
  return (
    <details data-menu className="group text-[13px] [&[open]]:basis-full [&[open]>summary]:bg-line">
      <summary className="list-none [&::-webkit-details-marker]:hidden cursor-pointer inline-flex items-center gap-1.5 rounded-full bg-sunk hover:bg-line px-4 h-[41px] text-[14px] font-semibold">
        More<span aria-hidden className="transition-transform group-open:rotate-180">▾</span>
      </summary>
      <div className="mt-3 grid gap-4 rounded-[14px] bg-sunk p-3.5">{children}</div>
    </details>
  );
}

/** `needsCheck`: Accept is held back only by the member's identity check; the card sends them to the check, not to a refusal. */
export function MarketMoves({ job, actor, saved, needsCheck = false, blocked = false, waiting = false }: { job: ControlJob; actor: Actor | null; saved: boolean; needsCheck?: boolean; /** Accept would refuse for another reason: the card links to it */ blocked?: boolean; /** a project step waiting on unconfirmed work: no Accept (26 C-12) */ waiting?: boolean }) {
  if (!actor?.companyId) return null;
  if (!allowed(actor, "company.act", null).ok) return null; // a viewer reads; the page says why once
  const poster = actor.companyId === job.company_id;
  const holder = !!job.holder_company_id && actor.companyId === job.holder_company_id;
  const hidden = <input type="hidden" name="jobId" value={job.id} />;

  if (job.state === "open" && !job.holder_company_id && !poster) return (
    <div className="flex gap-2 flex-wrap items-start w-full">
      {waiting
        ? <ButtonLink href={`/jobs/${job.code}#act`} tone="line">Waits on an earlier step</ButtonLink>
        : needsCheck
        ? <ButtonLink href="/settings#verification" tone="dark">Get verified to take work</ButtonLink>
        : blocked ? <ButtonLink href={`/jobs/${job.code}#act`} tone="line">See why you cannot take it</ButtonLink>
        : <ActForm action={A.acceptAction} submit="Accept" tone="dark" className={BARE}>{hidden}</ActForm>}
      <More>
        {saved
          ? <ActForm action={A.unsaveJobAction} submit="Unsave" tone="line" follow={false} className={BARE}>{hidden}<p className="text-[12.5px] text-ink-2">Saved: it waits under Market → Saved.</p></ActForm>
          : <ActForm action={A.saveJobAction} submit="Save for later" tone="line" follow={false} className={BARE}>{hidden}</ActForm>}
        {/* other terms go through the same accept rule, so they wait for the check too */}
        {!needsCheck && !blocked && !waiting && <ActForm action={A.counterOfferAction} submit="Propose different terms" tone="line" className={STACK}>
          {hidden}
          <Field label="Your price"><Input name="price" inputMode="decimal" /></Field>
          <Field label="Your deadline"><Input name="deadline" type="datetime-local" /></Field>
          <Field label="A note"><Input name="note" maxLength={1000} /></Field>
        </ActForm>}
      </More>
    </div>
  );

  if (job.state === "accepted" && holder) return (
    <div className="flex gap-2 flex-wrap items-start w-full">
      <ActForm action={A.deliverAction} submit="Declare done" tone="dark" className={BARE}>{hidden}</ActForm>
      <More>
        <ActForm action={A.handBackAction} submit="Hand back" tone="line" className={STACK}>{hidden}<Field label="Why you are handing it back" hint="It goes on the job. Handing back before you deliver is not a failure."><Textarea name="reason" rows={2} maxLength={1000} required /></Field></ActForm>
        <ActForm action={A.proposeHandOnAction} submit="Hand on to another company" tone="line" className={STACK}>{hidden}<Field label="Their handle (as on their record)"><Input name="toCompanyId" required /></Field><Field label="Why"><Textarea name="reason" rows={2} maxLength={1000} required /></Field></ActForm>
      </More>
    </div>
  );

  if (job.state === "delivered" && (poster || holder)) return (
    <div className="flex gap-2 flex-wrap items-start w-full">
      <ActForm action={A.confirmAction} submit={`Confirm ${poster ? "it is done" : "delivery"}`} tone="dark" className={BARE}>{hidden}</ActForm>
      {poster && <More><ActForm action={A.disputeAction} submit="Dispute" tone="line" className={STACK}>{hidden}<Field label="What is missing against the criteria"><Textarea name="reason" rows={2} maxLength={1000} required /></Field></ActForm></More>}
    </div>
  );
  return null;
}
