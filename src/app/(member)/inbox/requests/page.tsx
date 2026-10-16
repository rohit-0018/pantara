import { fmtDateTime, fmtDate } from "@/core/when";
import { NeedsCompany } from "@/ui/NeedsCompany";
import Link from "next/link";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed, sayOnce } from "@/core/authz";
import { societyInvitesFor } from "@/modules/societies/queries";
import { requestsFor, vouchDetails } from "@/modules/messages/queries";
import { Room, Display, Lead, Card, Pill, Meta, ButtonLink } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { EmptyState } from "@/ui/EmptyState";
import { confirmVouchAction, ignoreVouchAction } from "@/app/_actions/vouches";
import { respondRequestAction } from "@/app/_actions/messages";
import { stateWord } from "@/ui/labels";

export const metadata = { title: "Requests" };

const KIND: Record<string, string> = { vouch: "offers to vouch for you", introduction: "asks for an introduction", offer: "offers to take a job of yours", invitation: "invites you", hand_on: "asks to hand a job on", counter_offer: "proposes different terms" };

export default async function Requests() {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/inbox/requests");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="Requests" />;
  const rows = await requestsFor(actor.companyId);
  const societyInvites = await societyInvitesFor(actor.companyId);
  const vouches = await vouchDetails(rows.filter((r) => r.kind === "vouch").map((r) => r.subject_id));
  const open = rows.filter((r) => r.state === "open");
  const tz = actor.settings;
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const gate = sayOnce(canAct); // the viewer reads the reason once on this page
  return (
    <div className="grid gap-5 pt-2">
      <Room><Display>Requests</Display><Lead className="mt-2">You accept or decline it; nobody is told about a decline unless the request says so.</Lead></Room>
      {societyInvites.length > 0 && (
        <Room>
          <Meta>Societies that invited you · {societyInvites.length}</Meta>
          <div className="grid gap-2 mt-2">{societyInvites.map((i) => <Card key={i.id} tone="sunk" className="py-3 flex items-center justify-between gap-3 flex-wrap text-[13.5px]"><span><b>{i.name}</b> · invited by {i.invited_by ?? "a runner"} · {fmtDate(i.created_at, tz)}<div className="text-ink-3 text-[12.5px]">{i.purpose.slice(0, 120)}</div></span><ButtonLink href={`/societies/${i.slug}`} tone="line">Open and apply</ButtonLink></Card>)}</div>
        </Room>
      )}
      {open.length === 0 ? <EmptyState title="Nothing waiting" what="Vouch offers, introductions and invitations arrive here as single requests." next={{ label: "Open the market", href: "/market" }} /> : (
        <Room>
          <div className="grid gap-2">{open.map((r) => {
            const v = r.kind === "vouch" ? vouches.get(r.subject_id) : null;
            return (
              <Card key={r.id} id={r.id} tone="sunk" className="py-3 flex items-center justify-between gap-3 flex-wrap text-[13.5px] target:ring-2 target:ring-brand">
                <div><Link className="font-semibold underline" href={`/record/${r.from_handle}`}>{r.from_name}</Link> {KIND[r.kind] ?? r.kind}{v && <> · {v.field_name} · {v.year}</>}{r.body && <div className="text-ink-2 mt-0.5">{r.body}</div>}<div className="text-[12px] text-ink-3">{fmtDateTime(r.created_at, tz)}</div></div>
                {r.kind !== "vouch" && <div className="flex gap-2"><ActForm gate={gate()} action={respondRequestAction} submit={r.kind === "introduction" ? "Agree and open a room" : "Accept"} tone="dark" follow={false}><input type="hidden" name="requestId" value={r.id} /><input type="hidden" name="decision" value="accept" /></ActForm><ActForm gate={gate()} action={respondRequestAction} submit="Decline" tone="line" follow={false}><input type="hidden" name="requestId" value={r.id} /><input type="hidden" name="decision" value="decline" /></ActForm></div>}
                {r.kind === "vouch" && <div className="flex gap-2"><ActForm gate={gate()} action={confirmVouchAction} submit="Confirm" tone="dark" follow={false}><input type="hidden" name="vouchId" value={r.subject_id} /></ActForm><ActForm gate={gate()} action={ignoreVouchAction} submit="Ignore" tone="line" follow={false}><input type="hidden" name="vouchId" value={r.subject_id} /></ActForm></div>}
              </Card>
            );
          })}</div>
        </Room>
      )}
      {rows.length > open.length && <Room><ul className="grid gap-1 text-[13px] text-ink-3">{rows.filter((r) => r.state !== "open").slice(0, 20).map((r) => <li key={r.id}>{r.from_name} · {KIND[r.kind] ?? r.kind} <Pill>{stateWord("request", r.state)}</Pill></li>)}</ul></Room>}
    </div>
  );
}
