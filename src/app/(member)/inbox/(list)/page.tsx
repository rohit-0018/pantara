// The Inbox, ported from the prototype (legacy/src/app/inbox/page.tsx): what needs an answer, the conversations beside the one
// open, the decisions waiting on this company, and who may reach it. Nothing is opened (or read) by landing here.
import { redirect } from "next/navigation";
import Form from "next/form";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { viewer } from "@/core/session";
import { allowed, sayOnce } from "@/core/authz";
import { unreadMessages, roomCount, conversationsPage, searchMessages } from "@/modules/messages/queries";
import { waitingOn, openBetween, reachOf, REQUEST_PAGE_KINDS } from "@/modules/messages/inbox-queries";
import { companyByHandle } from "@/modules/companies/queries";
import { acceptGatesFor } from "@/modules/jobs/queries";
import { EmptyState } from "@/ui/EmptyState";
import { Empty } from "@/ui/proto";
import { InboxHead } from "@/modules/messages/ui/inbox/InboxHead";
import { ConversationList } from "@/modules/messages/ui/inbox/ConversationList";
import { WritePane } from "@/modules/messages/ui/inbox/ThreadPane";
import { WaitingCards } from "@/modules/messages/ui/inbox/WaitingCards";
import { Closing } from "@/modules/messages/ui/inbox/Closing";
import { since } from "@/modules/messages/ui/inbox/since";
import { readParams } from "@/core/params";

export const metadata = { title: "Inbox" };

export default async function Inbox({ searchParams }: { searchParams: Promise<{ with?: string; q?: string; archived?: string; kind?: string; before?: string }> }) {
  const sp = await readParams(searchParams);
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/inbox");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="The Inbox" />;
  const me = actor.companyId;
  const archived = sp.archived === "1";
  const [{ rows: all, next }, waiting, unread, rooms, target, hits, reach] = await Promise.all([conversationsPage(me, { archived, before: sp.before }), waitingOn(me), unreadMessages(me), roomCount(me), sp.with ? companyByHandle(sp.with.toLowerCase()) : null, sp.q ? searchMessages(sp.q.slice(0, 120), me) : [], reachOf(me)]);
  const kind = sp.kind && ["direct", "job", "society"].includes(sp.kind) ? sp.kind : "";
  const rows = kind ? all.filter((c) => c.kind === kind) : all;
  const [between, acceptGates] = await Promise.all([
    openBetween(me, waiting.flatMap((w) => (w.from ? [w.from.id] : []))),
    (async () => { const inv = waiting.flatMap((w) => (w.kind === "invitation" ? [w] : [])); const g = await acceptGatesFor(actor, inv.map((w) => w.job)); return new Map(inv.map((w, i) => [w.id, g[i]!])); })(), // one trust read for all (25 F-14)
  ]);
  const tz = actor.settings;
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const gate = sayOnce(canAct);
  // eslint-disable-next-line react-hooks/purity -- the ages are a snapshot of the moment the page was rendered
  const now = Date.now();
  const oldest = waiting.length ? since(waiting[0]!.at, now) : null;
  const requests = waiting.filter((w) => REQUEST_PAGE_KINDS.has(w.kind)).length + Object.entries(waiting.more).reduce((t, [k, v]) => t + (REQUEST_PAGE_KINDS.has(k as never) ? v : 0), 0); // what /inbox/requests lists, shown or not
  const writing = target && target.company.id !== me ? target.company : null;
  return (
    <div className="grid gap-7 pt-2 min-w-0">
      <InboxHead oldest={oldest} oldestId={waiting[0] ? `${waiting[0].kind}-${waiting[0].id}` : null} waiting={waiting.total} requests={requests} unread={unread} rooms={rooms} archived={archived} />
      {/* a conversation could only be started from a company's record; this is the inbox's own door to a new one (walkthrough 2026-10-17) */}
      <details className="rounded-[20px] bg-surface px-5 py-3" open={!!sp.with && !writing}>
        <summary className="cursor-pointer font-semibold text-[14px]">New message</summary>
        <Form action="/inbox" scroll={false} className="mt-3 flex gap-2 items-end flex-wrap">
          <label className="grid gap-1 text-[12.5px] text-ink-2">To the company with the handle<input name="with" required defaultValue={sp.with ?? ""} placeholder="e.g. northwind" pattern="[a-z0-9\-]{2,40}" className="rounded-[10px] bg-surface border border-[#9b929f] px-3 py-2 text-[14px] text-ink w-[240px]" /></label>
          <button type="submit" className="rounded-full bg-ink text-paper px-4 py-2 text-[13.5px] font-semibold">Write to them</button>
          <a href="/directory" className="text-[12.5px] underline text-ink-2 pb-2">Find a company and its handle</a>
        </Form>
        {sp.with && !target && <p className="mt-2 text-[13px] text-disputed-deep">No company has the handle {sp.with}. Find it on Companies; the handle is on its record, after the @.</p>}
      </details>
      <div className="grid gap-5 items-start lg:grid-cols-[360px_minmax(0,1fr)]">
        <ConversationList all={all} rows={rows} kind={kind} archived={archived} q={sp.q} hits={hits} tz={tz} now={now} me={me} next={next} paged={!!sp.before} />
        {writing ? <WritePane company={writing} gate={gate()} />
          : waiting.length > 0 ? <WaitingCards items={waiting} between={between} acceptGates={acceptGates} gate={gate} tz={tz} now={now} />
          : rows.length === 0 ? <EmptyState title={archived ? "Nothing archived" : "No conversations yet"} what="Write to a company from its record, or accept a job: a room with the poster opens at once." next={{ label: "Find a company", href: "/directory" }} />
          : <section className="hidden lg:grid lg:sticky lg:top-6 rounded-[40px] bg-surface px-6 py-8 md:px-10 gap-3 content-start" aria-label="Conversation">{/* on a phone the list is the page; the empty pane under it said nothing (26 V-9) */}
              <Empty title="Nothing waits on you">Open a conversation to read it and answer; reading it is what marks it read. {unread > 0 ? `${unread} unread across your rooms.` : "Nothing unread."}</Empty>
            </section>}
      </div>
      {writing && <WaitingCards items={waiting} between={between} acceptGates={acceptGates} gate={gate} tz={tz} now={now} />}
      <Closing reach={reach} rooms={rooms} />
    </div>
  );
}
