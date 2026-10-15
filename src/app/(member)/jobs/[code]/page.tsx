import type { Metadata } from "next";
import { fmtDateTime, DEFAULT_FMT } from "@/core/when";
import Link from "next/link";
import { look } from "@/modules/jobs/acts/look";
import { typicalPrice } from "@/modules/prices/queries";
import { notFound } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { fmt } from "@/core/money";
import { jobByCode, historyOf, invitationFor, confirmationsOf, isSaved, lookingNow, acceptGateFor, situationFacts } from "@/modules/jobs/queries";
import { JobSituation } from "@/modules/jobs/ui/JobSituation";
import { StateStrip } from "@/modules/jobs/ui/StateStrip";
import { JobControls } from "@/modules/jobs/ui/JobControls";
import { JobThreads } from "@/modules/jobs/ui/JobThreads";
import { holdForJob, invoiceForJob } from "@/modules/money/queries";
import { canOpen } from "@/modules/messages/queries";
import { suppliersFor } from "@/modules/directory/queries";
import { PairLink } from "@/modules/pairs/ui/PairLink";
import { STATE_LABEL } from "@/modules/jobs/schema";
import { Room, Display, Lead, Card, Meta, Pill, Mono, DemoMark, Field, Textarea, Input, ButtonLink } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { withdrawAction, repostAction, saveTemplateAction, inviteAction } from "@/app/_actions/jobs";
import { stateWord } from "@/ui/labels";

// an offer or an invitation is between the poster and one company; a third reader sees the job's road, not who bid on it
const BETWEEN_TWO = new Set(["job.counter_offered", "job.counter_decided", "job.invited", "job.invitation_declined"]);
const HISTORY: Record<string, string> = { "job.posted": "Posted", "job.edited": "Edited", "job.withdrawn": "Withdrawn", "job.reposted": "Re-posted", "job.accepted": "Accepted", "job.invitation_declined": "Invitation declined", "job.hand_on_proposed": "Hand-on proposed", "job.hand_on_decided": "Hand-on decided", "dispute.decided": "Dispute decided", "job.hand_on_requested": "Hand-on proposed", "job.delivered": "Delivered", "job.confirmed_by": "Confirmed by one side", "job.confirmed": "Both confirmed", "job.handed_back": "Handed back", "job.handed_on": "Handed on", "job.disputed": "Disputed", "job.expired": "Expired", "job.paid": "Settled", "job.question": "Question asked", "job.answered": "Question answered", "job.counter_offered": "Counter-offer made", "job.counter_decided": "Counter-offer decided", "job.invited": "Company invited" };

/** The tab and a shared link name the job (SPEC §Platform · link previews); what a viewer may not see stays "Job". */
export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const { code } = await params;
  if (!/^J-[A-Z0-9]{2,8}$/i.test(code)) return { title: "Job" };
  const job = await jobByCode(code, await viewer());
  if (!job) return { title: "Job" };
  const line = `${job.code} · ${job.field_name ?? ""} · ${job.price.toString() !== "0" ? job.currency : ""}`.replace(/( · )+$/, "");
  return { title: `${job.title}`, description: line, openGraph: { title: job.title, description: line, type: "article" } };
}
export default async function JobPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!/^J-[A-Z0-9]{2,8}$/i.test(code)) notFound();
  const actor = await viewer();
  const job = await jobByCode(code, actor);
  if (!job) notFound();
  const [history, invitation, confirmations, saved, hold] = await Promise.all([historyOf(job.id), actor?.companyId ? invitationFor(job.id, actor.companyId) : null, confirmationsOf(job.id), isSaved(job.id, actor?.companyId ?? null), holdForJob(job.id)]);
  // the reasons Accept would refuse, known before the button is drawn (SPEC §Every screen · 7)
  const acceptGate = actor?.companyId && job.state === "open" && !job.viewerIsPoster ? await acceptGateFor(actor, job) : undefined;
  const [facts, invoice] = await Promise.all([situationFacts(job.id), job.state === "paid" ? invoiceForJob(job.id) : null]);
  const ended = history.filter((e) => ["job.withdrawn", "job.handed_back", "job.expired"].includes(e.name)).at(-1)?.at ?? null;
  const canPost = actor ? allowed(actor, "job.poster", { companyId: job.company_id }) : { ok: false as const, why: "Sign in to act." };
  const suppliers = canPost.ok && job.state === "open" ? await suppliersFor(job.id, 10, actor) : [];
  if (actor?.companyId) await look({ jobId: job.id }, { actor }); // counted, never listed
  const [looking, typical] = await Promise.all([lookingNow(job.id), typicalPrice(job.field_id, job.job_type_code, job.currency)]);
  const tz = actor?.settings ?? DEFAULT_FMT;
  const when = (d: Date | null) => d ? fmtDateTime(d, tz) : null;
  const overdue = job.deadline && job.deadline < new Date() && ["open", "accepted", "delivered"].includes(job.state); // the same rule as the work list
  // a job cut from a message names its thread, for a viewer who can open that thread (a later holder from the market cannot)
  const cutEvent = history.find((e) => (e.data as { fromConversation?: string } | null)?.fromConversation);
  const cutId = cutEvent ? (cutEvent.data as { fromConversation: string }).fromConversation : null;
  const cutFrom = cutId && actor?.companyId && (await canOpen(cutId, actor.companyId)) ? cutId : null;
  return (
    <div className="grid gap-6 pt-2">
      <Room>
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <Meta><Mono>{job.code}</Mono> · <Pill hue={{ room: job.hue_room, deep: job.hue_deep }}>{job.field_name}</Pill>{job.job_type_name && <> · {job.job_type_name}</>} · <Pill>{STATE_LABEL[job.state] ?? job.state}</Pill>{job.demo && <DemoMark />}</Meta>
            <Display className="mt-2">{job.title}</Display>
            <StateStrip state={job.state} holdsFunds={job.paymentTerms.hold !== "none"} />
            <JobSituation job={job} hold={hold} tz={tz} canAct={!!actor && allowed(actor, "company.act", null).ok} facts={{ ...facts, invoiceNumber: invoice?.number ?? null, iConfirmed: !!actor?.companyId && confirmations.some((c) => c.by_company_id === actor.companyId), confirmedBy: confirmations.map((c) => c.name), endedAt: ended }} />
            {cutFrom && <p className="mt-2 text-[13px]">Cut from a message · <Link className="underline" href={`/inbox/${cutFrom}`}>open the thread</Link></p>}
            {job.room_id && (job.viewerIsPoster || job.viewerIsHolder) && <p className="mt-2 text-[13px]"><Link className="underline" href={`/inbox/${job.room_id}`}>Open the room with {job.viewerIsPoster ? job.holder_name : job.poster_name}</Link> · it opened on acceptance, with both parties</p>}
            <Lead className="mt-2">Posted by <Link className="underline" href={`/record/${job.poster_handle}`}>{job.poster_name}</Link>{job.holder_name && <> · held by <Link className="underline" href={`/record/${job.holder_handle}`}>{job.holder_name}</Link></>}{job.holder_handle && (job.viewerIsPoster || job.viewerIsHolder) && <> · <PairLink handle={job.viewerIsPoster ? job.holder_handle! : job.poster_handle} /></>}</Lead>
          </div>
          <div className="text-right">
            <div className="font-display font-[800] text-[36px] tracking-[-0.04em] leading-none">{fmt(job.price, job.currency)}</div>
            <div className="text-[12.5px] text-ink-3 mt-1">{job.deadline ? <>due {when(job.deadline)}{overdue && <Pill className="ml-1">overdue</Pill>}</> : "no deadline"}</div>
            <div className="text-[12px] text-ink-3 mt-1">{typical.thin ? `typical price for ${job.field_name}: too few settled jobs to say (${typical.n} so far)` : `typical price for ${job.field_name}: ${fmt(typical.p50!, typical.currency)}, from ${typical.n} settled jobs`}</div>
            {job.state === "open" && looking > 0 && <div className="text-[12px] text-ink-3 mt-1">{looking} compan{looking === 1 ? "y" : "ies"} looked this week</div>}
          </div>
        </div>
        {job.description && <p className="text-[14px] text-ink-2 mt-5 max-w-[72ch] whitespace-pre-wrap">{job.description}</p>}
        {job.withdrawn_reason && <p className="text-[13px] mt-4"><b>{job.state === "handed_back" ? "Handed back" : "Withdrawn"}:</b> {job.withdrawn_reason}</p>}
        {confirmations.length > 0 && <p className="text-[13px] mt-3">Confirmed by {confirmations.map((c) => c.name).join(" and ")}.</p>}
        <div className="mt-5"><JobControls job={job} actor={actor} acceptGate={acceptGate} invitationId={invitation?.state === "sent" ? invitation.id : null} iConfirmed={!!actor?.companyId && confirmations.some((c) => c.by_company_id === actor.companyId)} saved={saved} /></div>
        {actor && !actor.companyId && <p className="text-[13px] text-ink-3 mt-4">Pick a company in Settings to act on jobs.</p>}
        {!actor && <p className="text-[13px] text-ink-3 mt-4"><Link className="underline" href={`/enter?to=/jobs/${job.code}`}>Sign in</Link> to accept it, ask a question or propose different terms.</p>}
      </Room>

      <JobThreads job={job} actor={actor} tz={tz} />

      <div className="grid md:grid-cols-2 gap-4">
        <Card>
          <Meta>What done means</Meta>
          {job.criteria.length === 0 ? <p className="text-[13px] text-ink-3 mt-2">No criteria were written. Both sides confirm against the description.</p> : <ol className="mt-2 grid gap-1.5 text-[13.5px] list-decimal pl-5">{job.criteria.map((c, i) => <li key={i}>{c.text}</li>)}</ol>}
        </Card>
        <Card>
          <Meta>Payment terms</Meta>
          <ul className="mt-2 text-[13.5px] grid gap-1">
            <li>Funds {job.paymentTerms.hold === "none" ? "are not held through Pantara" : job.paymentTerms.hold === "on_post" ? "held from posting" : "held when accepted"}.</li>
            <li>Paid in {job.paymentTerms.kinds.map((k) => k === "fiat" ? "bank, card or neobank" : k === "usdc" ? "USDC" : "something agreed").join(", ")}.</li>
            {job.paymentTerms.upfrontPct > 0 && <li>{job.paymentTerms.upfrontPct}% up front.</li>}
            {hold && (job.viewerIsPoster || job.viewerIsHolder || actor?.operator) && <li>Hold: {fmt(hold.amount, hold.currency)} · {hold.state === "split" ? `split: ${fmt(BigInt(hold.payee_minor ?? 0), hold.currency)} to the payee, the rest back${hold.releasePending ? ", release pending" : ""}` : hold.state === "refunded" ? (hold.rail_release_ref ? "refunded to the payer" : "refund owed to the payer; an operator sends it and both sides are told") : hold.releasePending ? "release pending" : stateWord("hold_prose", hold.state)}{hold.decision_reason && <> · {hold.decision_reason}</>}{hold.rail_ref && hold.rail !== "stripe" && (hold.state === "held" || hold.state === "pending") && <> · reference <Mono>{hold.rail_ref}</Mono></>}{hold.state === "pending" && job.viewerIsPoster && <> · <Link className="underline" href="/money#fund">fund it</Link></>}</li>}
            <li>Visible to {job.visibility === "public" ? "everyone" : job.visibility === "members" ? "members" : "one society"}.</li>
          </ul>
        </Card>
      </div>

      {canPost.ok && (
        <Room tone="soft">
          <Meta>You posted this</Meta>
          <div className="mt-3 flex gap-3 flex-wrap items-start">
            {job.state === "open" && !job.holder_company_id && <ButtonLink href={`/jobs/${job.code}/edit`} tone="line">Edit</ButtonLink>}
            {job.state === "open" && (
              <ActForm action={withdrawAction} submit="Withdraw" tone="line" className="grid gap-2 min-w-[280px]"><input type="hidden" name="jobId" value={job.id} /><Field label="Why (recorded on the job)"><Textarea name="reason" rows={2} maxLength={1000} required /></Field></ActForm>
            )}
            {["withdrawn", "handed_back", "expired"].includes(job.state) && (
              <ActForm action={repostAction} submit="Re-post" tone="dark" className="grid gap-2"><input type="hidden" name="jobId" value={job.id} /><Field label="New deadline (optional)"><Input name="deadline" type="datetime-local" /></Field></ActForm>
            )}
            <ActForm action={saveTemplateAction} submit="Save as template" tone="line" className="grid gap-2 min-w-[240px]" follow={false}><input type="hidden" name="jobId" value={job.id} /><Field label="Template name"><Input name="name" maxLength={120} required /></Field></ActForm>
          </div>
          {job.state === "open" && (
            <div className="mt-5">
              <Meta>Suppliers who have delivered this kind of work</Meta>
              {suppliers.length === 0 ? <p className="text-[13px] text-ink-3 mt-1">Nobody has delivered confirmed work in this field yet, so there is nobody to suggest.</p> : (
                <ul className="mt-2 grid gap-1 text-[13px]">{suppliers.map((s) => <li key={s.id} className="flex items-center gap-2 flex-wrap"><Link className="underline" href={`/record/${s.handle}`}>{s.name}</Link> · {s.n} delivered{s.same_type > 0 && <>, {s.same_type} of this type</>}{s.score !== null && <> · score {s.score}</>}{s.available && <Pill>available</Pill>}<ActForm action={inviteAction} submit="Offer it to them" tone="line" follow={false}><input type="hidden" name="jobId" value={job.id} /><input type="hidden" name="companyId" value={s.id} /></ActForm></li>)}</ul>
              )}
            </div>
          )}
        </Room>
      )}

      <Room>
        <Meta>History</Meta>
        <ul className="mt-3 grid gap-1.5 text-[13px]">
          {history.filter((e) => !BETWEEN_TWO.has(e.name) || job.viewerIsPoster || job.viewerIsHolder || actor?.operator || (!!actor?.companyHandle && e.actor_handle === actor.companyHandle)).map((e) => (
            <li key={e.id} className="flex gap-3 flex-wrap"><span className="text-ink-3 w-[150px] shrink-0">{when(e.at)}</span><span className="font-semibold w-[170px] shrink-0">{HISTORY[e.name] ?? e.name}</span><span className="text-ink-2">{e.actor_company ?? e.actor_name ?? e.actor_email ?? "system"}{e.actor_company && e.actor_name && <span className="text-ink-3"> ({e.actor_name})</span>}{describe(e.name, e.data as Record<string, unknown>)}</span></li>
          ))}
        </ul>
      </Room>
    </div>
  );
}

function describe(name: string, data: Record<string, unknown>): string {
  if (name === "job.edited" && data.changed && typeof data.changed === "object") return ` · changed ${Object.keys(data.changed as object).join(", ")}`;
  if (name === "job.withdrawn" && data.reason) return ` · ${String(data.reason)}`;
  if (name === "job.reposted" && data.from) return ` · from ${String(data.from)}`;
  if (name === "job.handed_back" && data.reason) return ` · ${String(data.reason)}`;
  return "";
}
