// One conversation, in the Inbox's split pane: the same two panes as /inbox under a compact head, the list beside it on a wide
// screen, the conversation first on a phone.
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { viewer } from "@/core/session";
import { allowed, sayOnce } from "@/core/authz";
import { thread, conversationsFor, unreadMessages, roomCount, heldForMe } from "@/modules/messages/queries";
import { threadMarks, standingsFor, waitingOn } from "@/modules/messages/inbox-queries";
import { InboxHead } from "@/modules/messages/ui/inbox/InboxHead";
import { since } from "@/modules/messages/ui/inbox/since";
import { fieldCatalogue } from "@/modules/public/queries";
import { ConversationList } from "@/modules/messages/ui/inbox/ConversationList";
import { ThreadPane } from "@/modules/messages/ui/inbox/ThreadPane";
import { MarkRead } from "@/modules/messages/ui/inbox/MarkRead";
import { readParams } from "@/core/params";
import { NightRoom } from "@/ui/NightRoom";

/** Named for who it is with, so a tab and a screen reader's page announcement say which conversation (25 X-5). */
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const actor = /^[0-9a-f-]{36}$/.test(id) ? await viewer() : null;
  const t = actor?.companyId ? await thread(id, actor.companyId) : null;
  if (!t || !actor?.companyId) return { title: "Inbox" };
  const title = t.title ?? t.members.filter((m) => m.company_id !== actor.companyId).map((m) => m.name).join(", ");
  return { title: title ? `${title} · Inbox` : "Inbox" };
}

export default async function Thread({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ archived?: string; kind?: string; before?: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const sp = await readParams(searchParams);
  const actor = await viewer();
  if (!actor) redirect(`/enter?to=/inbox/${id}`);
  if (!actor.companyId) return <NeedsCompany actor={actor} place="The Inbox" />;
  const t = await thread(id, actor.companyId, { before: sp.before && /^[0-9a-f-]{36}$/.test(sp.before) ? sp.before : null });
  if (!t) notFound();
  const archived = sp.archived === "1";
  const kind = sp.kind && ["direct", "job", "society"].includes(sp.kind) ? sp.kind : "";
  const [fields, marks, all, standings, waiting, unread, rooms, held] = await Promise.all([fieldCatalogue(), threadMarks(id, actor.companyId), conversationsFor(actor.companyId, { archived }), standingsFor(actor, t.members.map((m) => m.company_id)), waitingOn(actor.companyId), unreadMessages(actor.companyId), roomCount(actor.companyId), heldForMe(actor.companyId)]);
  const rows = kind ? all.filter((c) => c.kind === kind) : all;
  const tz = actor.settings;
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const gate = sayOnce(canAct); // once on this page
  // eslint-disable-next-line react-hooks/purity -- the ages in the list are a snapshot of the moment the page was rendered
  const now = Date.now();
  return (
    // the night room, as the inbox list wears it (hamilton/uiexperiment): the whole viewport goes dark while a conversation is open
    <div className="grid gap-5 pt-2 min-w-0">
    <NightRoom />
    <div className="hidden lg:block"><InboxHead compact oldest={waiting.length ? since(waiting[0]!.at, now) : null} oldestId={null} waiting={waiting.total} unread={unread} rooms={rooms} archived={archived} /></div>
    <div className="grid gap-5 items-start min-w-0 lg:grid-cols-[400px_minmax(0,1fr)] xl:grid-cols-[440px_minmax(0,1fr)]">
      {/* on a phone the conversation is the page; the list stays one tap away (← Inbox), not repeated under it (26 V-9) */}
      <div className="hidden lg:block min-w-0"><ConversationList all={all} rows={rows} kind={kind} archived={archived} hits={[]} openId={t.id} tz={tz} now={now} me={actor.companyId} requests={waiting.total} outside={held} /></div>
      <ThreadPane t={t} me={actor.companyId} tz={tz} marks={marks} fields={fields} gate={gate} standings={standings} keep={{ archived, kind }} currency={actor.settings.currency} />
      {/* reading is an act fired once the thread is shown, not a side effect of rendering it (SPEC §Messages · U3) */}
      <MarkRead conversationId={t.id} unread={all.find((c) => c.id === t.id)?.unread ?? 0} />
    </div>
    </div>
  );
}
