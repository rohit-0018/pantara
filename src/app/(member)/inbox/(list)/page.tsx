// The Inbox, ported from the prototype (legacy/src/app/inbox/page.tsx): what needs an answer, the list on the left and the newest
// conversation already open on the right with its composer (no page hop), the decisions waiting on this company in the Requests
// tab, and who may reach it. The thread opened unasked counts as read only once it has stayed in view (MarkRead `after`).
import { redirect } from "next/navigation";
import Link from "next/link";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { viewer } from "@/core/session";
import { allowed, sayOnce } from "@/core/authz";
import { unreadMessages, roomCount, conversationsPage, searchMessages, thread, heldFor } from "@/modules/messages/queries";
import { waitingOn, openBetween, reachOf, threadMarks, standingsFor } from "@/modules/messages/inbox-queries";
import { fieldCatalogue } from "@/modules/public/queries";
import { companyByHandle } from "@/modules/companies/queries";
import { acceptGatesFor } from "@/modules/jobs/queries";
import { EmptyState } from "@/ui/EmptyState";
import { Empty } from "@/ui/proto";
import { InboxHead } from "@/modules/messages/ui/inbox/InboxHead";
import { ConversationList } from "@/modules/messages/ui/inbox/ConversationList";
import { WritePane, ThreadPane } from "@/modules/messages/ui/inbox/ThreadPane";
import { MarkRead } from "@/modules/messages/ui/inbox/MarkRead";
import { WaitingCards } from "@/modules/messages/ui/inbox/WaitingCards";
import { OutsidePane } from "@/modules/messages/ui/inbox/OutsidePane";
import { Closing } from "@/modules/messages/ui/inbox/Closing";
import { since } from "@/modules/messages/ui/inbox/since";
import { readParams } from "@/core/params";
import { NightRoom } from "@/ui/NightRoom";

export const metadata = { title: "Inbox" };

export default async function Inbox({ searchParams }: { searchParams: Promise<{ with?: string; q?: string; archived?: string; kind?: string; before?: string; view?: string; held?: string }> }) {
  const sp = await readParams(searchParams);
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/inbox");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="The Inbox" />;
  const me = actor.companyId;
  const archived = sp.archived === "1";
  const [{ rows: all, next }, waiting, unread, rooms, target, hits, reach] = await Promise.all([conversationsPage(me, { archived, before: sp.before }), waitingOn(me), unreadMessages(me), roomCount(me), sp.with ? companyByHandle(sp.with.toLowerCase()) : null, sp.q ? searchMessages(sp.q.slice(0, 120), me) : [], reachOf(me)]);
  const kind = sp.kind && ["direct", "job", "society"].includes(sp.kind) ? sp.kind : "";
  const rows = kind ? all.filter((c) => c.kind === kind) : all;
  const writing = target && target.company.id !== me ? target.company : null;
  // the right pane: a first message being written, the Requests or Outside view (asked for, or all there is), or the newest conversation open
  const onOutside = !writing && (sp.view === "outside" || (!sp.view && all.length === 0 && waiting.length === 0 && reach.held > 0));
  const onRequests = !writing && !onOutside && (sp.view === "requests" || (rows.length === 0 && all.length === 0 && waiting.length > 0));
  const opened = !writing && !onRequests && !onOutside && rows[0] ? await thread(rows[0].id, me) : null;
  const held = onOutside ? await heldFor(me, { before: sp.held }) : { rows: [], older: null };
  const [between, acceptGates, fields, marks, standings] = await Promise.all([
    openBetween(me, waiting.flatMap((w) => (w.from ? [w.from.id] : []))),
    (async () => { const inv = waiting.flatMap((w) => (w.kind === "invitation" ? [w] : [])); const g = await acceptGatesFor(actor, inv.map((w) => w.job)); return new Map(inv.map((w, i) => [w.id, g[i]!])); })(), // one trust read for all (25 F-14)
    opened ? fieldCatalogue() : [],
    opened ? threadMarks(opened.id, me) : null,
    opened ? standingsFor(actor, opened.members.map((m) => m.company_id)) : new Map<string, number | null>(),
  ]);
  const tz = actor.settings;
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const gate = sayOnce(canAct);
  const vouchGate = allowed(actor, "company.record", null); // a manager reads a vouch offer; confirming it is the owner's (Spec l.35)
  if (!vouchGate.ok) for (const w of waiting) if (w.kind === "request" && w.requestKind === "vouch") acceptGates.set(w.id, vouchGate);
  // eslint-disable-next-line react-hooks/purity -- the ages are a snapshot of the moment the page was rendered
  const now = Date.now();
  const oldest = waiting.length ? since(waiting[0]!.at, now) : null;
  return (
    // the page walks in (design/11 motion): the door, then the list and the open pane; travel only
    <div className="grid gap-7 pt-2 min-w-0">
      <NightRoom />
      <div className="arrive grid min-w-0"><InboxHead oldest={oldest} oldestId={waiting[0] ? `${waiting[0].kind}-${waiting[0].id}` : null} waiting={waiting.total} unread={unread} rooms={rooms} archived={archived} /></div>
      {/* on a phone the list comes first and the open conversation under it (walkthrough 2026-10-23) */}
      <div className="arrive grid gap-5 items-start lg:grid-cols-[400px_minmax(0,1fr)] xl:grid-cols-[440px_minmax(0,1fr)]" style={{ "--delay": "60ms" } as React.CSSProperties}>
        <ConversationList all={all} rows={rows} kind={kind} archived={archived} q={sp.q} hits={hits} tz={tz} now={now} me={me} next={next} paged={!!sp.before} openId={opened?.id} requests={waiting.total} onRequests={onRequests} outside={reach.held} onOutside={onOutside} write={{ with: sp.with, missing: !!sp.with && !target }} />
        {writing ? <WritePane company={writing} gate={gate()} />
          : onOutside ? <OutsidePane rows={held.rows} older={held.older} paged={!!sp.held} gate={gate} tz={tz} />
          : onRequests ? (
            <section className="rounded-[40px] bg-surface px-5 py-6 md:px-7 grid gap-4 min-w-0" aria-label="Requests">
              <div className="flex items-baseline justify-between gap-3 flex-wrap">
                <h2 className="font-display font-[800] text-[22px] md:text-[24px] tracking-[-0.04em]">Requests</h2>
                <Link href="/inbox/requests" className="text-[13px] font-semibold underline">Every request, and the ones you sent</Link>
              </div>
              {waiting.length > 0 ? <WaitingCards items={waiting} between={between} acceptGates={acceptGates} gate={gate} tz={tz} now={now} />
                : <Empty title="Nothing waits on you">Vouch offers, introductions, job offers, invitations, hand-ons and counter-offers arrive here, one card each.</Empty>}
            </section>
          )
          : opened && marks ? <>
              <ThreadPane t={opened} me={me} tz={tz} marks={marks} fields={fields} gate={gate} standings={standings} keep={{ archived, kind }} currency={actor.settings.currency} level={2} back={false} />
              {/* opened unasked, so read only after it has been on screen for a moment (SPEC §Messages · U3) */}
              <MarkRead conversationId={opened.id} unread={rows[0]?.unread ?? 0} watch={`thread-${opened.id}`} after={2500} />
            </>
          : all.length === 0 && !archived ? <EmptyState title="No conversations yet" what="Write to a company from its record, or accept a job: a room with the poster opens at once." next={{ label: "Find a company", href: "/directory" }} />
          : <section className="rounded-[40px] bg-surface px-6 py-8 md:px-10 grid gap-3 content-start" aria-label="Conversation">
              <Empty title={archived ? "Nothing archived" : "Nothing in this view"}>{archived ? "A conversation you archive waits here until somebody writes in it." : "Pick another tab, or write to a company."} {unread > 0 ? `${unread} unread across your rooms.` : "Nothing unread."}</Empty>
            </section>}
      </div>
      {writing && <WaitingCards items={waiting} between={between} acceptGates={acceptGates} gate={gate} tz={tz} now={now} />}
      <Closing reach={reach} rooms={rooms} />
    </div>
  );
}
