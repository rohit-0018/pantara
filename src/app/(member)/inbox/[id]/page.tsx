// One conversation, in the Inbox's two panes: the list beside it on a wide screen (What needs an answer pinned over it, as on /inbox), the
// conversation alone on a phone with its way back to the list.
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { viewer } from "@/core/session";
import { allowed, sayOnce } from "@/core/authz";
import { thread, conversationsFor, unreadMessages, roomCount } from "@/modules/messages/queries";
import { threadMarks, standingsFor, waitingOn, reachOf } from "@/modules/messages/inbox-queries";
import { since } from "@/modules/messages/ui/inbox/since";
import { fieldCatalogue } from "@/modules/public/queries";
import { ConversationList } from "@/modules/messages/ui/inbox/ConversationList";
import { ThreadPane } from "@/modules/messages/ui/inbox/ThreadPane";
import { MarkRead } from "@/modules/messages/ui/inbox/MarkRead";
import { Closing } from "@/modules/messages/ui/inbox/Closing";
import { Frame } from "@/modules/messages/ui/inbox/Frame";
import { readParams } from "@/core/params";

/** Named for who it is with, or a job room for its job, so a tab and a screen reader's page announcement say which conversation (25 X-5). */
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const actor = /^[0-9a-f-]{36}$/.test(id) ? await viewer() : null;
  const t = actor?.companyId ? await thread(id, actor.companyId) : null;
  if (!t || !actor?.companyId) return { title: "Inbox" };
  const title = t.job?.title ?? t.title ?? t.members.filter((m) => m.company_id !== actor.companyId).map((m) => m.name).join(", ");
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
  const [fields, marks, all, standings, waiting, unread, rooms, reach] = await Promise.all([fieldCatalogue(), threadMarks(id, actor.companyId), conversationsFor(actor.companyId, { archived, personId: actor.personId }), standingsFor(actor, t.members.map((m) => m.company_id)), waitingOn(actor.companyId), unreadMessages(actor.companyId, actor.personId), roomCount(actor.companyId), reachOf(actor.companyId)]);
  const rows = kind ? all.filter((c) => c.kind === kind) : all;
  const tz = actor.settings;
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const gate = sayOnce(canAct); // once on this page
  // eslint-disable-next-line react-hooks/purity -- the ages in the list are a snapshot of the moment the page was rendered
  const now = Date.now();
  const summary = { unread, rooms, oldest: waiting.length ? since(waiting[0]!.at, now) : null, href: `/inbox?view=requests${waiting[0] ? `#${waiting[0].kind}-${waiting[0].id}` : "#waiting"}` };
  return (
    <>
      {/* on a phone the conversation is the page; the list stays one tap away (the head's back), not repeated under it (26 V-9) */}
      <Frame phone="pane" list={
        <ConversationList all={all} rows={rows} kind={kind} archived={archived} hits={[]} openId={t.id} tz={tz} now={now} me={actor.companyId} requests={waiting.total} outside={reach.held} summary={summary} tools={<Closing reach={reach} />} />
      } pane={
        <ThreadPane t={t} me={actor.companyId} tz={tz} marks={marks} fields={fields} gate={gate} standings={standings} keep={{ archived, kind }} currency={actor.settings.currency} />
      } />
      {/* reading is an act fired once the thread is shown, not a side effect of rendering it (SPEC §Messages · U3) */}
      <MarkRead conversationId={t.id} unread={all.find((c) => c.id === t.id)?.unread ?? 0} />
    </>
  );
}
