// The Inbox, ported from the prototype (legacy/src/app/inbox/page.tsx) into a messenger's two panes (the X layout, in the house's colours):
// the list on the left with What needs an answer pinned over it, the newest conversation already open on the right with its composer (no
// page hop), the decisions waiting on this company in the Requests view, the held messages in Outside, and who may reach it behind the
// list's gear. A phone shows the list alone; a chosen view, a first message or an empty inbox shows its pane. The thread opened unasked
// counts as read only once it has stayed in view (MarkRead `after`), so on a phone, where it is not shown, it is not read.
import { redirect } from "next/navigation";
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
import { ConversationList } from "@/modules/messages/ui/inbox/ConversationList";
import { WritePane, ThreadPane } from "@/modules/messages/ui/inbox/ThreadPane";
import { MarkRead } from "@/modules/messages/ui/inbox/MarkRead";
import { RequestsPane } from "@/modules/messages/ui/inbox/RequestsPane";
import { OutsidePane } from "@/modules/messages/ui/inbox/OutsidePane";
import { Closing } from "@/modules/messages/ui/inbox/Closing";
import { Frame } from "@/modules/messages/ui/inbox/Frame";
import { since } from "@/modules/messages/ui/inbox/since";
import { readParams } from "@/core/params";

export const metadata = { title: "Inbox" };

export default async function Inbox({ searchParams }: { searchParams: Promise<{ with?: string; q?: string; archived?: string; kind?: string; before?: string; view?: string; held?: string }> }) {
  const sp = await readParams(searchParams);
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/inbox");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="The Inbox" />;
  const me = actor.companyId;
  const archived = sp.archived === "1";
  const [{ rows: all, next }, waiting, unread, rooms, target, hits, reach] = await Promise.all([conversationsPage(me, { archived, before: sp.before, personId: actor.personId }), waitingOn(me), unreadMessages(me, actor.personId), roomCount(me), sp.with ? companyByHandle(sp.with.toLowerCase()) : null, sp.q ? searchMessages(sp.q.slice(0, 120), me) : [], reachOf(me)]);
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
  const summary = { unread, rooms, oldest, href: `/inbox?view=requests${waiting[0] ? `#${waiting[0].kind}-${waiting[0].id}` : "#waiting"}` };
  // a phone shows one pane: the list, or the view asked for; an inbox with nothing in it shows its head over the empty state
  const phone = writing || onRequests || onOutside ? "pane" : opened ? "list" : all.length === 0 ? "both" : "list";
  return (
    <Frame phone={phone} list={
      <ConversationList all={all} rows={rows} kind={kind} archived={archived} q={sp.q} hits={hits} tz={tz} now={now} me={me} next={next} paged={!!sp.before} openId={opened?.id} requests={waiting.total} onRequests={onRequests} outside={reach.held} onOutside={onOutside}
        write={{ with: sp.with, missing: !!sp.with && !target }} level={1} summary={summary} tools={<Closing reach={reach} />} />
    } pane={
      writing ? <WritePane company={{ id: writing.id, name: writing.name, handle: writing.handle, logo: writing.logo_file_id }} gate={gate()} />
      : onOutside ? <OutsidePane rows={held.rows} older={held.older} paged={!!sp.held} gate={gate} tz={tz} />
      : onRequests ? <RequestsPane waiting={waiting} between={between} acceptGates={acceptGates} gate={gate} tz={tz} now={now} />
      : opened && marks ? <>
          <ThreadPane t={opened} me={me} tz={tz} marks={marks} fields={fields} gate={gate} standings={standings} keep={{ archived, kind }} currency={actor.settings.currency} level={2} back={false} />
          {/* opened unasked, so read only after it has been on screen for a moment (SPEC §Messages · U3) */}
          <MarkRead conversationId={opened.id} unread={rows[0]?.unread ?? 0} watch={`thread-${opened.id}`} after={2500} />
        </>
      : all.length === 0 && !archived ? <div className="grid h-full content-center p-4 md:p-8"><EmptyState wide title="No conversations yet" what="Write to a company from its record, or accept a job: a room with the poster opens at once." next={{ label: "Find a company", href: "/directory" }} /></div>
      : <div className="grid h-full content-center p-4 md:p-8"><Empty title={archived ? "Nothing archived" : "Nothing in this view"}>{archived ? "A conversation you archive waits here until somebody writes in it." : "Pick another view, or write to a company."} {unread > 0 ? `${unread} unread across your rooms.` : "Nothing unread."}</Empty></div>
    } />
  );
}
