import { fmtDate, fmtDateTime } from "@/core/when";
import Link from "next/link";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { STATE_LABEL } from "@/modules/jobs/schema";
import { allowed } from "@/core/authz";
import { unreadMessages, roomCount, conversationsFor, openRequestCount, searchMessages } from "@/modules/messages/queries";
import { societyInvitesFor } from "@/modules/societies/queries";
import { companyByHandle } from "@/modules/companies/queries";
import { Room, Display, Lead, Card, Meta, Pill, Mono, Field, Textarea, Input, ButtonLink } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { EmptyState } from "@/ui/EmptyState";
import { openAction } from "@/app/_actions/messages";

export const metadata = { title: "Inbox" };

export default async function Inbox({ searchParams }: { searchParams: Promise<{ with?: string; q?: string; archived?: string; kind?: string }> }) {
  const sp = await searchParams;
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/inbox");
  if (!actor.companyId) redirect("/settings");
  const [all, requests, unread, rooms, target, hits] = await Promise.all([conversationsFor(actor.companyId, { archived: sp.archived === "1" }), openRequestCount(actor.companyId).then(async (n) => n + (await societyInvitesFor(actor.companyId!)).length), unreadMessages(actor.companyId), roomCount(actor.companyId), sp.with ? companyByHandle(sp.with.toLowerCase()) : null, sp.q ? searchMessages(sp.q.slice(0, 120), actor.companyId) : []]);
  const rows = sp.kind && ["direct", "job", "society"].includes(sp.kind) ? all.filter((c) => c.kind === sp.kind) : all;
  const tz = actor.settings;
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  return (
    <div className="grid gap-5 pt-2">
      <Room>
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div><Display>Inbox</Display><Lead className="mt-2">Every conversation persists. A room opens for each job you are in, with both parties.</Lead>
            <p className="mt-2 text-[13px] text-ink-2">{requests} request{requests === 1 ? "" : "s"} waiting on you · {unread} unread · {rooms} job {rooms === 1 ? "room" : "rooms"}, opened when a job was accepted</p>
            <nav className="mt-3 flex gap-2 text-[12.5px]" aria-label="Kind">{([["", "All"], ["direct", "People"], ["job", "Job rooms"], ["society", "Societies"]] as const).map(([k, label]) => <Link key={k} href={k ? `/inbox?kind=${k}${sp.archived === "1" ? "&archived=1" : ""}` : sp.archived === "1" ? "/inbox?archived=1" : "/inbox"} className={`rounded-full px-3 py-1 ${(sp.kind ?? "") === k ? "bg-line" : "bg-sunk"}`}>{label}</Link>)}</nav>
          </div>
          <div className="flex gap-2"><ButtonLink href="/inbox/requests" tone={requests ? "brand" : "quiet"}>Requests{requests ? ` · ${requests}` : ""}</ButtonLink><ButtonLink href={sp.archived === "1" ? "/inbox" : "/inbox?archived=1"} tone="line">{sp.archived === "1" ? "Back to inbox" : "Archived"}</ButtonLink></div>
        </div>
        <form method="get" className="mt-4 flex gap-2 max-w-[480px]"><Input name="q" aria-label="Search your messages" defaultValue={sp.q ?? ""} placeholder="Search your messages" maxLength={120} /><button className="rounded-full bg-sunk px-4 text-[13px] font-semibold" type="submit">Search</button></form>
        {sp.q && <ul className="mt-3 grid gap-1 text-[13px]">{hits.length === 0 ? <li className="text-ink-3">Nothing matches.</li> : hits.map((h) => <li key={h.id}><Link className="underline" href={`/inbox/${h.conversation_id}`}>{h.company_name}</Link> · {h.body.slice(0, 120)} · <span className="text-ink-3">{fmtDate(h.created_at, tz)}</span></li>)}</ul>}
      </Room>
      {target && target.company.id !== actor.companyId && (
        <Room tone="soft">
          <Meta>Write to {target.company.name}</Meta>
          <ActForm gate={canAct} action={openAction} submit="Send" tone="dark" className="mt-3 grid gap-2 max-w-[640px]"><input type="hidden" name="toCompanyId" value={target.company.id} /><Field label="Message" hint="Their contact rule is applied when you send, not just shown: a message outside it is held, and delivered if they open up."><Textarea name="body" rows={3} required maxLength={4000} /></Field></ActForm>
        </Room>
      )}
      {rows.length === 0 ? <EmptyState title={sp.archived === "1" ? "Nothing archived" : "No conversations yet"} what="Write to a company from its record, or accept a job: a room with the poster opens at once." next={{ label: "Find a company", href: "/directory" }} /> : (
        <Room>
          <div className="grid gap-2">{rows.map((c) => (
            <Link key={c.id} href={`/inbox/${c.id}`} className="block">
              <Card tone={c.unread ? "sunk" : "paper"} className="py-3 flex items-center justify-between gap-3 flex-wrap text-[13.5px]">
                <div className="min-w-0"><span className={c.unread ? "font-semibold" : ""}>{c.kind === "job" ? <><Mono>{c.job_code}</Mono> · {c.title?.startsWith(`${c.job_code} · `) ? c.title.slice((c.job_code ?? "").length + 3) : c.title}</> : c.title ?? c.others.map((o) => o.name).join(", ")}</span>{c.kind === "job" && <Pill className="ml-2">{STATE_LABEL[c.job_state ?? ""] ?? c.job_state}</Pill>}{c.muted && <Pill className="ml-1">muted</Pill>}
                  <div className="text-[12.5px] text-ink-3 mt-0.5">{c.others.length > 3 ? `${c.others.length} people` : c.others.map((o) => o.name).join(", ")}{c.last ? <> · {c.last.body.slice(0, 80) || "a file"} · {fmtDateTime(c.last.created_at, tz)}</> : <> · no messages yet</>}</div></div>
                {c.unread > 0 && <Pill>{c.unread} new</Pill>}
              </Card>
            </Link>
          ))}</div>
        </Room>
      )}
    </div>
  );
}
