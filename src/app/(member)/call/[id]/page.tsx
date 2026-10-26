// A call's own page (prototype legacy/src/app/call/[id]/page.tsx): who it is with, the thread it came from, the time in both zones with
// its clock, where they meet, and the answer or the way to call it off. Only the two companies read it; anyone else is told nothing.
import Link from "next/link";
import { redirect } from "next/navigation";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { viewer } from "@/core/session";
import { allowed, sayOnce } from "@/core/authz";
import { callFor } from "@/modules/messages/queries";
import { CALL_STATE } from "@/modules/messages/schema";
import { CallAnswer } from "@/modules/messages/ui/inbox/CallAnswer";
import { cancelCallAction } from "@/app/_actions/messages";
import { ActForm } from "@/ui/ActForm";
import { PRoom, Label, Clock } from "@/ui/proto";
import { fmtDateTime, zoneLabel } from "@/core/when";
import { Faced } from "@/ui/FaceName";

export const metadata = { title: "A call" }; // never the subject or the other side: the tab is seen by whoever looks at the screen

/** The refusal a non-party reads; it names nothing about the call, not even whether there is one (prototype call page). */
const NOT_YOURS = (
  <PRoom className="grid gap-2 max-w-[64ch]">
    <Label>A call</Label>
    <h1 className="font-display font-[800] text-[28px] md:text-[36px] leading-[1] tracking-[-0.04em]">This call is not yours to read</h1>
    <p className="text-[14px] text-ink-2 leading-[1.55]">A call is between two companies. Yours is not one of them, so this page does not say who they are, what it is about or when it happens.</p>
    <Link href="/inbox" className="text-[13px] font-semibold underline justify-self-start">Back to your inbox</Link>
  </PRoom>
);

export default async function CallPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const actor = await viewer();
  if (!actor) redirect(`/enter?to=/call/${encodeURIComponent(id)}`);
  if (!actor.companyId) return <NeedsCompany actor={actor} place="A call" />;
  const c = await callFor(id, actor.companyId);
  if (!c) return <div className="pt-2">{NOT_YOURS}</div>;
  const tz = actor.settings;
  const gate = sayOnce(allowed(actor, "company.act", null)); // a viewer reads: forms give way to the reason
  // eslint-disable-next-line react-hooks/purity -- whether the time has come, as of the moment the page was rendered
  const upcoming = new Date(c.starts_at).getTime() > Date.now();
  const live = upcoming && (c.state === "proposed" || c.state === "accepted");
  const status = c.state === "proposed" && !upcoming ? "Its time passed without an answer." : c.state === "proposed" ? (c.mine ? `Waiting on ${c.them.name} to accept the time.` : "Waiting on your answer.") : c.state === "accepted" ? (upcoming ? "Agreed by both of you." : "This call's time has passed.") : c.state === "declined" ? `${c.mine ? c.them.name : "You"} declined it.` : "Called off.";
  return (
    <div className="grid gap-5 pt-2 min-w-0">
      <PRoom className="grid gap-4 min-w-0">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="grid gap-1.5 min-w-0">
            <Label>{CALL_STATE[c.state] ?? c.state} · a call</Label>
            <h1 className="font-display font-[800] text-[28px] md:text-[40px] leading-[1] tracking-[-0.04em] [overflow-wrap:anywhere]">Call with <Link className="hover:underline" href={`/record/${c.them.handle}`}><Faced face={c.them.face} size={14}>{c.them.name}</Faced></Link></h1>
            <p className="text-[13.5px] text-ink-2">About <Link className="font-semibold underline" href={`/inbox/${c.conversation_id}`}>your conversation with {c.them.name}</Link> · asked for by {c.proposer_name && c.proposer_name !== c.from_name ? `${c.proposer_name} of ` : ""}{c.mine ? "you" : c.from_name} on {fmtDateTime(c.created_at, tz)}</p>
          </div>
          <div className="grid gap-1 justify-items-start md:justify-items-end text-[13.5px]">
            <span className="font-display font-[800] text-[20px] md:text-[24px] tracking-[-0.03em]">{fmtDateTime(c.starts_at, tz)}</span>
            <span className="text-ink-2">your time, {zoneLabel(tz.timezone, new Date(c.starts_at))}</span>
            {c.theirZone && c.theirZone !== tz.timezone && <span className="text-ink-2"><b className="text-ink">{fmtDateTime(c.starts_at, { timezone: c.theirZone, dateFormat: tz.dateFormat })}</b> for {c.them.name}, {zoneLabel(c.theirZone, new Date(c.starts_at))}</span>}
            {live && <Clock to={c.starts_at} fallback="soon" className="font-semibold text-ink" />}
          </div>
        </div>
        <p role="status" className="text-[14px] font-semibold">{status}{c.next && <> <Link className="underline" href={`/call/${c.next}`}>Another time was suggested</Link>.</>}</p>
        {c.link && <p className="text-[13.5px] [overflow-wrap:anywhere]">Where you meet: <a className="font-semibold underline" href={c.link} target="_blank" rel="noopener noreferrer nofollow">{c.link}</a></p>}
        {c.note && <p className="rounded-[14px] bg-sunk px-4 py-3 text-[14px] leading-[1.5] whitespace-pre-wrap [overflow-wrap:anywhere]">{c.note}</p>}
        {live && !c.mine && c.state === "proposed" && <CallAnswer callId={c.id} gate={gate} />}
        {live && (c.mine || c.state === "accepted") && <div className="[&_form>div]:mt-0"><ActForm gate={gate()} action={cancelCallAction} submit="Call it off" tone="line" confirm={`${c.them.name} is told the call is off.`}><input type="hidden" name="callId" value={c.id} /></ActForm></div>}
      </PRoom>
    </div>
  );
}
