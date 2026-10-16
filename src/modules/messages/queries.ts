// Requests are rows with a state, shown as one inbox (SPEC §Messages · 4; §Vouches · 3).
import { sql } from "kysely";
import { db } from "@/core/db/client";

export async function requestsFor(companyId: string) {
  return db().selectFrom("requests as r").innerJoin("companies as f", "f.id", "r.from_company_id")
    .select(["r.id", "r.kind", "r.subject_type", "r.subject_id", "r.body", "r.state", "r.created_at", "f.name as from_name", "f.handle as from_handle"])
    .where("r.to_company_id", "=", companyId).orderBy("r.created_at", "desc").limit(100).execute();
}

export async function openRequestCount(companyId: string): Promise<number> {
  const r = await db().selectFrom("requests").select((eb) => eb.fn.countAll<number>().as("n")).where("to_company_id", "=", companyId).where("state", "=", "open").executeTakeFirst();
  return Number(r?.n ?? 0);
}

/** The detail a vouch request shows: field and year, nothing else (SPEC §Vouches · 1). */
export async function vouchDetails(ids: string[]) {
  if (!ids.length) return new Map<string, { field_name: string; year: number }>();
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

export async function conversationsFor(companyId: string, opts: { archived?: boolean } = {}) {
  const rows = await db().selectFrom("conversations as c").innerJoin("conversation_members as me", "me.conversation_id", "c.id")
    .leftJoin("jobs as j", "j.id", "c.job_id")
    .select(["c.id", "c.kind", "c.title", "c.last_message_at", "c.created_at", "me.muted", "me.archived", "me.last_read_at", "j.code as job_code", "j.state as job_state"])
    .where("me.company_id", "=", companyId).where("me.archived", "=", opts.archived ?? false).where("me.left_at", "is", null)
    // a direct conversation whose only messages are held shows to nobody but the sender (it has no delivered message yet)
    .where((eb) => eb.or([eb("c.kind", "<>", "direct"), eb("c.last_message_at", "is not", null), eb.exists(eb.selectFrom("messages as mm").select("mm.id").whereRef("mm.conversation_id", "=", "c.id").where("mm.company_id", "=", companyId))]))
    // a room with no delivered message yet sorts by when it was opened, not above everything (nulls sort first in Postgres)
    .orderBy(sql`coalesce(c.last_message_at, c.created_at)`, "desc").limit(200).execute();
  const ids = rows.map((r) => r.id);
  if (!ids.length) return [];
  const others = await db().selectFrom("conversation_members as m").innerJoin("companies as co", "co.id", "m.company_id").select(["m.conversation_id", "co.name", "co.handle"]).where("m.conversation_id", "in", ids).where("m.company_id", "<>", companyId).execute();
  const unread = await db().selectFrom("messages as m").innerJoin("conversation_members as me", (j) => j.onRef("me.conversation_id", "=", "m.conversation_id").on("me.company_id", "=", companyId))
    .select(["m.conversation_id", db().fn.countAll<number>().as("n")]).where("m.conversation_id", "in", ids).where("m.company_id", "<>", companyId).where("m.state", "<>", "held")
    .where((eb) => eb.or([eb("me.last_read_at", "is", null), eb(sql`coalesce(m.delivered_at, m.created_at)`, ">", eb.ref("me.last_read_at"))])).groupBy("m.conversation_id").execute();
  const last = await db().selectFrom("messages").select(["conversation_id", "body", "created_at", "company_id"]).where("conversation_id", "in", ids).where("state", "<>", "held").orderBy("created_at", "desc").execute();
  const seen = new Set<string>(); const lastBy = new Map<string, { body: string; created_at: Date; company_id: string }>();
  for (const l of last) if (!seen.has(l.conversation_id)) { seen.add(l.conversation_id); lastBy.set(l.conversation_id, l); }
  return rows.map((r) => ({ ...r, others: others.filter((o) => o.conversation_id === r.id), unread: Number(unread.find((u) => u.conversation_id === r.id)?.n ?? 0), last: lastBy.get(r.id) ?? null }));
}

export async function unreadMessages(companyId: string): Promise<number> {
  const r = await db().selectFrom("messages as m").innerJoin("conversation_members as me", (j) => j.onRef("me.conversation_id", "=", "m.conversation_id").on("me.company_id", "=", companyId))
    .select(db().fn.countAll<number>().as("n")).where("m.company_id", "<>", companyId).where("m.state", "<>", "held").where("me.archived", "=", false).where("me.left_at", "is", null)
    .where((eb) => eb.or([eb("me.last_read_at", "is", null), eb(sql`coalesce(m.delivered_at, m.created_at)`, ">", eb.ref("me.last_read_at"))])).executeTakeFirst();
  return Number(r?.n ?? 0);
}

/** One thread, for a member of it: held messages show only to their sender. */
export async function thread(conversationId: string, companyId: string) {
  const me = await db().selectFrom("conversation_members").selectAll().where("conversation_id", "=", conversationId).where("company_id", "=", companyId).where("left_at", "is", null).executeTakeFirst();
  if (!me) return null;
  const c = await db().selectFrom("conversations").selectAll().where("id", "=", conversationId).executeTakeFirstOrThrow();
  const members = await db().selectFrom("conversation_members as m").innerJoin("companies as co", "co.id", "m.company_id").select(["m.company_id", "m.archived", "co.name", "co.handle"]).where("m.conversation_id", "=", conversationId).where("m.left_at", "is", null).execute();
  const messages = (await db().selectFrom("messages as m").innerJoin("companies as co", "co.id", "m.company_id").leftJoin("persons as p", "p.id", "m.person_id").leftJoin("files as f", "f.id", "m.file_id")
    .select(["m.id", "m.body", "m.state", "m.held_reason", "m.created_at", "m.company_id", "m.file_id", "co.name as company_name", "p.name as person_name", "f.mime", "f.bytes"])
    .where("m.conversation_id", "=", conversationId).where("m.deleted_at", "is", null).orderBy("m.created_at").limit(500).execute())
    .filter((m) => m.state !== "held" || m.company_id === companyId);
  const job = c.job_id ? await db().selectFrom("jobs").select(["code", "title", "state"]).where("id", "=", c.job_id).executeTakeFirst() : null;
  return { ...c, me, members, messages, job };
}

/** Searchable by their owner only (SPEC §Messages · 10, U7). */
export async function searchMessages(q: string, companyId: string) {
  return db().selectFrom("messages as m").innerJoin("conversation_members as me", (j) => j.onRef("me.conversation_id", "=", "m.conversation_id").on("me.company_id", "=", companyId))
    .innerJoin("companies as co", "co.id", "m.company_id").select(["m.id", "m.conversation_id", "m.body", "m.created_at", "co.name as company_name"])
    .where(sql<boolean>`m.search @@ websearch_to_tsquery('english', ${q})`).where("m.state", "<>", "held").orderBy("m.created_at", "desc").limit(50).execute();
}

/** Messages held under this company's contact rule right now: the setting is enforced, and the page can say by how much (SPEC §Settings · 4). */
export async function heldForMe(companyId: string): Promise<number> {
  const r = await db().selectFrom("messages as m").innerJoin("conversation_members as me", (j) => j.onRef("me.conversation_id", "=", "m.conversation_id").on("me.company_id", "=", companyId))
    .select(db().fn.countAll<number>().as("n")).where("m.state", "=", "held").where("m.company_id", "<>", companyId).executeTakeFirst();
  return Number(r?.n ?? 0);
}
