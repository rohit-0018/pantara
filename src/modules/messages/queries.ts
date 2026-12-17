// Requests are rows with a state, shown as one inbox (SPEC §Messages · 4; §Vouches · 3).
import { sql } from "kysely";
import { db } from "@/core/db/client";
import { faceSql } from "@/core/faces";

export async function requestsFor(companyId: string) {
  return db().selectFrom("requests as r").innerJoin("companies as f", "f.id", "r.from_company_id")
    // what the request is about, in words: the job an offer is for, the company an introduction is to, the company introducing
    .leftJoin("jobs as j", (jn) => jn.onRef("j.id", "=", "r.subject_id").on("r.subject_type", "=", "job"))
    .leftJoin("companies as t", (jn) => jn.onRef("t.id", "=", "r.via_company_id").on("r.kind", "=", "introduction"))
    .select(["r.id", "r.kind", "r.subject_type", "r.subject_id", "r.body", "r.state", "r.created_at", "f.name as from_name", "f.handle as from_handle", faceSql("f.id").as("from_face"), "j.code as job_code", "j.title as job_title", "t.name as via_name", "t.handle as via_handle", faceSql("t.id").as("via_face")])
    .where("r.to_company_id", "=", companyId).orderBy("r.created_at", "desc").limit(100).execute();
}

/** Requests this company sent, newest first, with whom they went to and what they are about: the sender sees what it asked and where it
 *  stands, as the receiver does (25 T-13: an introduction asked for was shown nowhere to the one who asked). */
export async function requestsSentBy(companyId: string) {
  const rows = await db().selectFrom("requests as r").innerJoin("companies as t", "t.id", "r.to_company_id")
    .leftJoin("jobs as j", (jn) => jn.onRef("j.id", "=", "r.subject_id").on("r.subject_type", "=", "job"))
    .leftJoin("companies as v", (jn) => jn.onRef("v.id", "=", "r.via_company_id").on("r.kind", "=", "introduction"))
    .select(["r.id", "r.kind", "r.subject_type", "r.body", "r.state", "r.created_at", "t.name as to_name", "t.handle as to_handle", faceSql("t.id").as("to_face"), "j.code as job_code", "j.title as job_title", "v.name as via_name", "v.handle as via_handle", faceSql("v.id").as("via_face")])
    .where("r.from_company_id", "=", companyId).orderBy("r.created_at", "desc").limit(30).execute();
  // an ignored vouch still reads as waiting to its offerer, who is never told it was refused (SPEC §Vouches · 4; QA W3-2)
  return rows.map((r) => (r.kind === "vouch" && r.state === "declined" ? { ...r, state: "open" as const } : r));
}

/** Invitations to take a job that is still open, for the company invited (SPEC §Messages · 4: an invitation is a request). */
export async function jobInvitationsFor(companyId: string) {
  return db().selectFrom("job_invitations as i").innerJoin("jobs as j", "j.id", "i.job_id").innerJoin("companies as p", "p.id", "j.company_id").innerJoin("fields as f", "f.id", "j.field_id")
    .select(["i.id", "i.created_at", "j.id as job_id", "j.code", "j.title", sql<string>`j.price::text`.as("price"), "j.currency", "j.company_id", "j.field_id", "f.requires_licence_kind", "p.name as from_name", "p.handle as from_handle", faceSql("p.id").as("from_face")])
    .where("i.company_id", "=", companyId).where("i.state", "=", "sent").where("j.state", "=", "open").orderBy("i.created_at", "desc").execute();
}

/** The other company in a two-company thread, by name, for a page that points back to it. */
export async function otherInThread(conversationId: string, companyId: string) {
  return db().selectFrom("conversation_members as m").innerJoin("companies as co", "co.id", "m.company_id").select(["co.name", "co.handle"])
    .where("m.conversation_id", "=", conversationId).where("m.company_id", "<>", companyId).where("m.left_at", "is", null).executeTakeFirst();
}

/** The detail a vouch request shows: field and year, nothing else (SPEC §Vouches · 1). */
export async function vouchDetails(ids: string[]) {
  if (!ids.length) return new Map<string, { field_name: string; year: number | null }>();
  const rows = await db().selectFrom("vouches as v").innerJoin("fields as f", "f.id", "v.field_id").select(["v.id", "f.name as field_name", "v.year"]).where("v.id", "in", ids).execute();
  return new Map(rows.map((r) => [r.id, { field_name: r.field_name, year: r.year }]));
}

/** Every conversation this company is in, most recent first, with an accurate unread count (SPEC §Messages · 2, U3). */
/** Rooms this company is in, however many there are (Figure 8: "rooms that built themselves"). */
export async function roomCount(companyId: string): Promise<number> {
  const r = await db().selectFrom("conversation_members as me").innerJoin("conversations as c", "c.id", "me.conversation_id").select(db().fn.countAll<number>().as("n"))
    .where("me.company_id", "=", companyId).where("me.left_at", "is", null).where("me.archived", "=", false).where("c.kind", "=", "job").executeTakeFirst(); // archived rooms leave the count as they leave the list
  return Number(r?.n ?? 0);
}

/** Whether a company can open a conversation at all (a member who has not left). */
export async function canOpen(conversationId: string, companyId: string): Promise<boolean> {
  return !!(await db().selectFrom("conversation_members").select("conversation_id").where("conversation_id", "=", conversationId).where("company_id", "=", companyId).where("left_at", "is", null).executeTakeFirst());
}

/** A message the joined member (`me`) may read: written since it joined the room (null = since the room opened; 24 E-4). */
export const SINCE_JOINED = sql<boolean>`(me.joined_at is null or m.created_at >= me.joined_at)`;

/** How a thread names a company that has left the room (24 E-15). */
export const LEFT_ROOM = "A company that left";

/** Rooms on one page of the inbox; the rest are a More away (P3-8). 50, not 200: every room is a card with a preview (25 F-1). */
export const INBOX_PAGE = 50;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** A message is unread for this person when it arrived after they last read the thread (SPEC §Messages L339, L355: read state is each
 *  person's). A person who never opened it reads from when they joined the company; with no person given, the company's own read time
 *  (what the other side's receipt shows). The query names the member row `me` and the message `m`. */
function unreadBy(companyId: string, personId?: string) {
  const read = personId
    ? sql`coalesce((select cr.read_at from conversation_reads cr where cr.conversation_id = me.conversation_id and cr.person_id = ${personId}),
        (select min(mb.created_at) from memberships mb where mb.company_id = ${companyId} and mb.person_id = ${personId} and mb.removed_at is null))`
    : sql`me.last_read_at`;
  return sql<boolean>`(${read} is null or coalesce(m.delivered_at, m.created_at) > ${read})`;
}

export async function conversationsFor(companyId: string, opts: { archived?: boolean; before?: string; personId?: string } = {}) {
  return (await conversationsPage(companyId, opts)).rows;
}

/** A page of the inbox, latest first; `before` is the last conversation's id on the previous page, so every conversation can be reached (keyset, P3-8). */
export async function conversationsPage(companyId: string, opts: { archived?: boolean; before?: string; limit?: number; /** whose read state: each person's own (SPEC L339) */ personId?: string } = {}) {
  const personId = opts.personId;
  const limit = Math.max(1, Math.min(opts.limit ?? INBOX_PAGE, INBOX_PAGE));
  const before = opts.before && UUID.test(opts.before) ? opts.before : null;
  const got = await db().selectFrom("conversations as c").innerJoin("conversation_members as me", "me.conversation_id", "c.id")
    .leftJoin("jobs as j", "j.id", "c.job_id")
    .select(["c.id", "c.kind", "c.title", "c.last_message_at", "c.created_at", "me.muted", "me.archived", "me.last_read_at", "me.joined_at", "j.code as job_code", "j.state as job_state"])
    .where("me.company_id", "=", companyId).where("me.archived", "=", opts.archived ?? false).where("me.left_at", "is", null)
    // a direct conversation whose only messages are held shows to nobody but the sender (it has no delivered message yet)
    .where((eb) => eb.or([eb("c.kind", "<>", "direct"), eb("c.last_message_at", "is not", null), eb.exists(eb.selectFrom("messages as mm").select("mm.id").whereRef("mm.conversation_id", "=", "c.id").where("mm.company_id", "=", companyId))]))
    // a room with no delivered message yet sorts by when it was opened, not above everything (nulls sort first in Postgres)
    .$if(!!before, (q) => q.where(sql<boolean>`exists (select 1 from conversations b where b.id = ${before}::uuid and (coalesce(c.last_message_at, c.created_at), c.id) < (coalesce(b.last_message_at, b.created_at), b.id))`))
    .orderBy(sql`coalesce(c.last_message_at, c.created_at)`, "desc").orderBy("c.id", "desc").limit(limit + 1).execute();
  const rows = got.slice(0, limit);
  const next = got.length > limit ? rows[rows.length - 1]!.id : null;
  const ids = rows.map((r) => r.id);
  if (!ids.length) return { rows: [], next };
  const others = await db().selectFrom("conversation_members as m").innerJoin("companies as co", "co.id", "m.company_id").select(["m.conversation_id", "co.name", "co.handle", "co.logo_file_id as logo", faceSql("co.id").as("face")]).where("m.conversation_id", "in", ids).where("m.company_id", "<>", companyId).where("m.left_at", "is", null).execute(); // a company that left is no longer named (24 E-15); the logo draws its mark in the list
  const unread = await db().selectFrom("messages as m").innerJoin("conversation_members as me", (j) => j.onRef("me.conversation_id", "=", "m.conversation_id").on("me.company_id", "=", companyId))
    .select(["m.conversation_id", db().fn.countAll<number>().as("n")]).where("m.conversation_id", "in", ids).where("m.company_id", "<>", companyId).where("m.state", "<>", "held").where(SINCE_JOINED)
    .where(unreadBy(companyId, personId)).groupBy("m.conversation_id").execute();
  // the newest delivered message of each listed room, one per room, read since this company joined it (24 E-4; 25 F-9)
  const last = await db().selectFrom("conversation_members as me")
    .innerJoinLateral((eb) => eb.selectFrom("messages as m").select(["m.body", "m.created_at", "m.company_id"]).whereRef("m.conversation_id", "=", "me.conversation_id").where("m.state", "<>", "held").where(SINCE_JOINED).orderBy("m.created_at", "desc").limit(1).as("l"), (j) => j.onTrue())
    .select(["me.conversation_id", "l.body", "l.created_at", "l.company_id"]).where("me.company_id", "=", companyId).where("me.conversation_id", "in", ids).execute();
  const lastBy = new Map<string, { body: string; created_at: Date; company_id: string }>(last.map((l) => [l.conversation_id, { body: l.body, created_at: l.created_at, company_id: l.company_id }]));
  return { rows: rows.map((r) => ({ ...r, others: others.filter((o) => o.conversation_id === r.id), unread: Number(unread.find((u) => u.conversation_id === r.id)?.n ?? 0), last: lastBy.get(r.id) ?? null })), next };
}

/** Whether a company is in any conversation it has not left, for the places that open one after another (search/unlock: the Inbox). */
export async function hasConversation(companyId: string): Promise<boolean> {
  const r = await db().selectFrom("conversation_members").select("conversation_id").where("company_id", "=", companyId).where("left_at", "is", null).limit(1).executeTakeFirst();
  return !!r;
}

export async function unreadMessages(companyId: string, personId?: string): Promise<number> {
  const r = await db().selectFrom("messages as m").innerJoin("conversation_members as me", (j) => j.onRef("me.conversation_id", "=", "m.conversation_id").on("me.company_id", "=", companyId))
    .select(db().fn.countAll<number>().as("n")).where("m.company_id", "<>", companyId).where("m.state", "<>", "held").where("me.archived", "=", false).where("me.left_at", "is", null).where(SINCE_JOINED)
    .where(unreadBy(companyId, personId)).executeTakeFirst();
  return Number(r?.n ?? 0);
}

/** How many messages a thread shows at once; older ones are a page away (gap P3-5). */
export const THREAD_PAGE = 500;
/** A conversation for one of its member companies: the newest THREAD_PAGE messages, shown oldest first, or the page before message
 *  `before`. A thread past the page used to stop at its 500th message and hide the newest (gap P3-5); `older` is the cursor for the
 *  page before this one, or null at the start. Held messages show only to their sender. */
export async function thread(conversationId: string, companyId: string, opts: { before?: string | null } = {}) {
  const me = await db().selectFrom("conversation_members").selectAll().where("conversation_id", "=", conversationId).where("company_id", "=", companyId).where("left_at", "is", null).executeTakeFirst();
  if (!me) return null;
  const c = await db().selectFrom("conversations").selectAll().where("id", "=", conversationId).executeTakeFirstOrThrow();
  const members = await db().selectFrom("conversation_members as m").innerJoin("companies as co", "co.id", "m.company_id").select(["m.company_id", "m.archived", "co.name", "co.handle", "co.state", "co.logo_file_id as logo", faceSql("co.id").as("face")]).where("m.conversation_id", "=", conversationId).where("m.left_at", "is", null).execute();
  const page = (await db().selectFrom("messages as m").innerJoin("companies as co", "co.id", "m.company_id").leftJoin("persons as p", "p.id", "m.person_id").leftJoin("files as f", "f.id", "m.file_id")
    .select(["m.id", "m.body", "m.state", "m.held_reason", "m.created_at", "m.company_id", "m.file_id", "co.name as company_name", "p.name as person_name", "f.mime", "f.bytes"])
    .where("m.conversation_id", "=", conversationId).where("m.deleted_at", "is", null)
    .$if(!!me.joined_at, (q) => q.where("m.created_at", ">=", me.joined_at!)) // a company handed the job reads from its hand-on (24 E-4)
    .$if(!!opts.before, (q) => q.where(sql<boolean>`(m.created_at, m.id) < (select created_at, id from messages where id = ${opts.before!} and conversation_id = ${conversationId})`))
    .orderBy("m.created_at", "desc").orderBy("m.id", "desc").limit(THREAD_PAGE + 1).execute());
  const older = page.length > THREAD_PAGE ? page[THREAD_PAGE - 1]!.id : null;
  // a company that has left the room is spoken of as such, its people unnamed (24 E-15)
  const inRoom = new Set([companyId, ...members.map((x) => x.company_id)]);
  const messages = page.slice(0, THREAD_PAGE).reverse().filter((m) => m.state !== "held" || m.company_id === companyId)
    .map((m) => (inRoom.has(m.company_id) ? m : { ...m, company_name: LEFT_ROOM, person_name: null }));
  const job = c.job_id ? await db().selectFrom("jobs").select(["code", "title", "state"]).where("id", "=", c.job_id).executeTakeFirst() : null;
  // the call the header points at: the next one asked for or agreed here (prototype InboxView: "Book a call" leads to its page)
  const call = c.kind === "direct" ? (await db().selectFrom("calls").select(["id", "state", "starts_at", "from_company_id"]).where("conversation_id", "=", conversationId).where("state", "in", ["proposed", "accepted"]).where("starts_at", ">", new Date()).orderBy("starts_at").limit(1).executeTakeFirst()) ?? null : null;
  return { ...c, me, members, messages, job, call, older, paged: !!opts.before };
}

/** Searchable by their owner only (SPEC §Messages · 10, U7). */
export async function searchMessages(q: string, companyId: string) {
  // the same rule as the global search: a company that left or was removed from a room no longer reads it (SPEC §Societies · U4, §Search · U2)
  return db().selectFrom("messages as m").innerJoin("conversation_members as me", (j) => j.onRef("me.conversation_id", "=", "m.conversation_id").on("me.company_id", "=", companyId).on("me.left_at", "is", null))
    .innerJoin("companies as co", "co.id", "m.company_id").select(["m.id", "m.conversation_id", "m.body", "m.created_at", "co.name as company_name", faceSql("co.id").as("company_face")])
    .where(sql<boolean>`m.search @@ websearch_to_tsquery('english', ${q})`).where("m.state", "<>", "held").where("m.deleted_at", "is", null).where(SINCE_JOINED).orderBy("m.created_at", "desc").limit(50).execute();
}

/** Messages held under this company's contact rule right now: the setting is enforced, and the page can say by how much (SPEC §Settings · 4). */
export async function heldForMe(companyId: string): Promise<number> {
  const r = await db().selectFrom("messages as m").innerJoin("conversation_members as me", (j) => j.onRef("me.conversation_id", "=", "m.conversation_id").on("me.company_id", "=", companyId))
    .select(db().fn.countAll<number>().as("n")).where("m.state", "=", "held").where("m.dismissed_at", "is", null).where("m.deleted_at", "is", null).where("m.company_id", "<>", companyId).where("me.left_at", "is", null).executeTakeFirst();
  return Number(r?.n ?? 0);
}

export const HELD_PAGE = 50;
/** The messages held for this company and not dismissed, newest first: the Outside tab, where each is read held and released or dismissed (Scope p8 figure 8; SPEC §Messages · 8).
 *  A page at a time, so the list reaches every one heldForMe counts; `older` is the cursor for the page after, or null. */
export async function heldFor(companyId: string, opts: { before?: string; limit?: number } = {}) {
  const limit = opts.limit ?? HELD_PAGE;
  const before = opts.before && UUID.test(opts.before) ? opts.before : null;
  const page = await db().selectFrom("messages as m").innerJoin("conversation_members as me", (j) => j.onRef("me.conversation_id", "=", "m.conversation_id").on("me.company_id", "=", companyId).on("me.left_at", "is", null))
    .innerJoin("companies as co", "co.id", "m.company_id").leftJoin("persons as p", "p.id", "m.person_id")
    .select(["m.id", "m.conversation_id", "m.body", "m.file_id", "m.created_at", "co.name as company_name", "co.handle as company_handle", faceSql("co.id").as("company_face"), "p.name as person_name"])
    .where("m.state", "=", "held").where("m.dismissed_at", "is", null).where("m.deleted_at", "is", null).where("m.company_id", "<>", companyId)
    .$if(!!before, (q) => q.where(sql<boolean>`(m.created_at, m.id) < (select created_at, id from messages where id = ${before}::uuid)`))
    .orderBy("m.created_at", "desc").orderBy("m.id", "desc").limit(limit + 1).execute();
  return { rows: page.slice(0, limit), older: page.length > limit ? page[limit - 1]!.id : null };
}

/** The conversations two companies are both in (direct and job rooms, not a society's room), newest first, each with how many lines
 *  it holds and its latest delivered line, for the page the two share (pantara1 pair "What you have said to each other"). Read for the
 *  viewer's own company only: what is said in a room never reaches a third party through the shared page. */
export async function saidBetween(companyId: string, otherId: string, limit = 5) {
  const rows = await db().selectFrom("conversations as c")
    .innerJoin("conversation_members as me", (j) => j.onRef("me.conversation_id", "=", "c.id").on("me.company_id", "=", companyId).on("me.left_at", "is", null))
    .innerJoin("conversation_members as them", (j) => j.onRef("them.conversation_id", "=", "c.id").on("them.company_id", "=", otherId).on("them.left_at", "is", null))
    .leftJoin("jobs as j", "j.id", "c.job_id")
    .innerJoinLateral((eb) => eb.selectFrom("messages as m").select(["m.body", "m.created_at", "m.company_id"])
      .whereRef("m.conversation_id", "=", "c.id").where("m.state", "<>", "held").where("m.deleted_at", "is", null).where(SINCE_JOINED).orderBy("m.created_at", "desc").limit(1).as("l"), (j) => j.onTrue())
    .select(["c.id", "c.kind", "c.title", "j.code as job_code", "l.body", "l.created_at", "l.company_id as said_by",
      (eb) => eb.selectFrom("messages as m").select(sql<number>`count(*)`.as("n")).whereRef("m.conversation_id", "=", "c.id").where("m.state", "<>", "held").where("m.deleted_at", "is", null).where(SINCE_JOINED).as("lines")])
    .where("c.kind", "in", ["direct", "job"]).orderBy("l.created_at", "desc").limit(limit).execute();
  return rows.map((r) => ({ ...r, lines: Number(r.lines ?? 0), mine: r.said_by === companyId }));
}

/** A call for one of its two companies, with both sides' zones and what replaced it; null for anyone else, who is told nothing about it
 *  (prototype call page: "a refusal that names what it is refusing is not a refusal"). */
export async function callFor(callId: string, companyId: string) {
  if (!UUID.test(callId)) return null;
  const c = await db().selectFrom("calls as c").innerJoin("companies as f", "f.id", "c.from_company_id").innerJoin("companies as t", "t.id", "c.to_company_id")
    .innerJoin("persons as pp", "pp.id", "c.proposed_by").leftJoin("persons as dp", "dp.id", "c.decided_by")
    .select(["c.id", "c.conversation_id", "c.from_company_id", "c.to_company_id", "c.starts_at", "c.note", "c.link", "c.state", "c.decided_at", "c.cancelled_at", "c.created_at", "c.replaces",
      "f.name as from_name", "f.handle as from_handle", faceSql("f.id").as("from_face"), "t.name as to_name", "t.handle as to_handle", faceSql("t.id").as("to_face"), "pp.name as proposer_name", "pp.timezone as proposer_zone", "dp.timezone as decider_zone"])
    .where("c.id", "=", callId).where((eb) => eb.or([eb("c.from_company_id", "=", companyId), eb("c.to_company_id", "=", companyId)])).executeTakeFirst();
  if (!c) return null;
  const mine = c.from_company_id === companyId;
  // their zone: the person who answered or asked for them, or else their first owner's (zones are kept per person, SPEC §Settings · 5)
  const theirs = mine ? c.decider_zone : c.proposer_zone;
  const owner = theirs ? null : await db().selectFrom("memberships as ms").innerJoin("persons as p", "p.id", "ms.person_id").select("p.timezone").where("ms.company_id", "=", mine ? c.to_company_id : c.from_company_id).where("ms.role", "=", "owner").where("ms.removed_at", "is", null).orderBy("ms.created_at").limit(1).executeTakeFirst();
  const next = await db().selectFrom("calls").select("id").where("replaces", "=", c.id).executeTakeFirst();
  return { ...c, mine, them: mine ? { name: c.to_name, handle: c.to_handle, face: c.to_face } : { name: c.from_name, handle: c.from_handle, face: c.from_face }, theirZone: theirs ?? owner?.timezone ?? null, next: next?.id ?? null };
}
