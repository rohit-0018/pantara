// The moves on one My Work card: the one that is yours now as the card's only filled button, every other move the job allows in
// one quiet "More" (design/21 rule 3). The same acts and the same may() gate as the job page's controls.
import Link from "next/link";
import type { Actor } from "@/core/session";
import { allowed } from "@/core/authz";
import { Field, Input, Textarea } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import * as A from "@/app/_actions/jobs";
import type { WorkRow } from "../../queries";
import { takeBackRefusal } from "../../schema";

const door = "inline-flex items-center justify-center min-h-10 px-5 rounded-full bg-brand-deep text-oink text-[14px] font-semibold whitespace-nowrap hover:bg-brand-deep2";

/** What the move is called on a button, from the work list's own move sentence. */
export function moveLabel(move: string): string {
  if (move === "deliver") return "Mark delivered";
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

export function Moves({ r, actor }: { r: WorkRow; actor: Actor }) {
  if (!actor.companyId || !allowed(actor, "company.act", null).ok) return null; // the page says why once
  const poster = actor.companyId === r.company_id;
  const holder = actor.companyId === r.holder_company_id;
  const flat = "[&>div]:mt-0";
  let primary: React.ReactNode = null;
  const more: React.ReactNode[] = [];
  if (r.state === "accepted" && holder) {
    // unfunded: still allowed, but a quiet button that names the risk, not the card's filled one
    primary = r.fundWait
      ? <div className="grid gap-1"><ActForm action={A.deliverAction} submit="Mark delivered" tone="line" className={flat}><input type="hidden" name="jobId" value={r.id} /></ActForm><span className="text-[12px] text-ink-2">At your own risk until it is funded.</span></div>
      : <ActForm action={A.deliverAction} submit="Mark delivered" tone="dark" className={flat}><input type="hidden" name="jobId" value={r.id} /></ActForm>;
    more.push(
      <ActForm key="back" action={A.handBackAction} submit="Hand back" tone="line" className="grid gap-2"><input type="hidden" name="jobId" value={r.id} /><Field label="Why (recorded; not a failure before delivery)"><Textarea name="reason" rows={2} maxLength={1000} required /></Field></ActForm>,
      <ActForm key="on" action={A.proposeHandOnAction} submit="Hand on to another company" tone="line" className="grid gap-2"><input type="hidden" name="jobId" value={r.id} /><Field label="Their handle (as on their record)"><Input name="toCompanyId" required /></Field><Field label="Why"><Textarea name="reason" rows={2} maxLength={1000} required /></Field></ActForm>,
    );
  } else if (r.state === "delivered" && (poster || holder)) {
    // once ticked, the card's next-hand line already says whom it waits on
    if (!r.iConfirmed) primary = <ActForm action={A.confirmAction} submit={`Confirm ${poster ? "it is done" : "delivery"}`} tone="dark" className={flat}><input type="hidden" name="jobId" value={r.id} /></ActForm>;
    if (poster) more.push(<ActForm key="dispute" action={A.disputeAction} submit="Dispute" tone="line" className="grid gap-2"><input type="hidden" name="jobId" value={r.id} /><Field label="What is missing against the criteria"><Textarea name="reason" rows={2} maxLength={1000} required /></Field></ActForm>);
  } else if (r.move) {
    primary = <Link href={moveHref(r)} className={door}>{moveLabel(r.move)}</Link>;
  }
  // the poster's own moves on a job nobody holds, or one that ended: the same forms and acts as the job page's options (C.md C14:
  // a poster's open job had no Withdraw, Edit, Re-post or Offer here, though the SPEC asks for every move a job allows)
  if (poster && allowed(actor, "job.poster", { companyId: r.company_id }).ok) {
    if (r.state === "open" && !r.holder_company_id) more.push(
      <Link key="edit" href={`/jobs/${r.code}/edit`} className="inline-flex items-center justify-center min-h-10 px-4 rounded-full border border-line bg-surface text-[13px] font-semibold justify-self-start hover:bg-line">Edit</Link>,
      <ActForm key="offer" action={A.inviteAction} submit="Offer directly" tone="line" className="grid gap-2"><input type="hidden" name="jobId" value={r.id} /><Field label="Their handle (as on their record, e.g. northwind)"><Input name="companyId" required /></Field></ActForm>,
      <ActForm key="withdraw" action={A.withdrawAction} submit="Withdraw" tone="line" confirm="Withdraw this job? It comes off the market at once; the reason is recorded, and you can re-post it later." className="grid gap-2"><input type="hidden" name="jobId" value={r.id} /><Field label="Why (recorded on the job)"><Textarea name="reason" rows={2} maxLength={1000} required /></Field></ActForm>,
    );
    if (r.state === "accepted" && !takeBackRefusal(r, null)) more.push( // overdue past the grace: the poster's remedy, as on the job page (27 S-2)
      <ActForm key="takeback" action={A.takeBackAction} submit="Take it back" tone="line" confirm="Take this job back from its holder? It ends here, any held money goes back to you, and you can re-post it." className="grid gap-2"><input type="hidden" name="jobId" value={r.id} /><Field label="Why (recorded; it counts as not delivered on their record)"><Textarea name="reason" rows={2} maxLength={1000} required /></Field></ActForm>,
    );
    if (["withdrawn", "handed_back", "expired"].includes(r.state) && allowed(actor, "job.post", null).ok) more.push( // not offered while restricted (27 R-4)
      <ActForm key="repost" action={A.repostAction} submit="Re-post" tone="line" className="grid gap-2"><input type="hidden" name="jobId" value={r.id} /><Field label="New deadline (optional)"><Input name="deadline" type="datetime-local" /></Field>{r.no_criteria && <Field label="What 'done' means, one per line (re-posting needs at least one)"><Textarea name="criteria" rows={3} required /></Field>}</ActForm>,
    );
  }
  if (!primary && more.length === 0) return null;
  return (
    <div className="flex gap-2 flex-wrap items-start">
      {primary}
      {more.length > 0 && (
        <details className="group basis-full sm:basis-auto [&>summary::-webkit-details-marker]:hidden">
          <summary className="cursor-pointer list-none inline-flex items-center gap-1.5 min-h-10 px-4 rounded-full bg-sunk text-[13px] font-semibold text-ink-2 hover:bg-line">More<span aria-hidden className="text-[10px] transition-transform group-open:rotate-180">▾</span></summary>
          <div className="mt-2 grid gap-3 rounded-[14px] bg-sunk p-3.5">{more}</div>
        </details>
      )}
    </div>
  );
}
