// Contacts' reads (design/42). Visibility in SQL on every one: a company's contacts are read by its members, a private one by its owner
// alone, and a person's marks and topics by that person alone (`seen`).
import { sql } from "kysely";
import { db } from "@/core/db/client";
import type { Actor } from "@/core/session";
import type { Channel, EventChannel, EventKind, Mark } from "./schema";

export type Viewer = Pick<Actor, "personId" | "companyId">;

/** The contacts this viewer may read: their company's, less their teammates' private ones. */
export const seen = (v: Viewer, alias = "c") =>
  sql<boolean>`(${sql.ref(`${alias}.company_id`)} = ${v.companyId ?? "00000000-0000-0000-0000-000000000000"} and (not ${sql.ref(`${alias}.private`)} or ${sql.ref(`${alias}.owner_person_id`)} = ${v.personId}))`;

export type Handle = { channel: Channel; value: string; source: string };
export type ListRow = { id: string; name: string; headline: string | null; org: string | null; private: boolean; last_touch_at: Date | null; linked_name: string | null; linked_handle: string | null;
  channels: Channel[]; marks: Mark[]; last_kind: EventKind | null; last_direction: string | null; last_channel: EventChannel | null; demo: boolean };

export type ListFilter = { q?: string; mark?: Mark; channel?: Channel; awaiting?: boolean; before?: string | null; limit?: number };

/** One page of contacts, most recently touched first (never touched last, by name), with each one's channels and the viewer's marks. */
export async function contactsPage(v: Viewer, f: ListFilter = {}): Promise<{ rows: ListRow[]; next: string | null; total: number }> {
  if (!v.companyId) return { rows: [], next: null, total: 0 };
  const limit = Math.min(f.limit ?? 40, 100);
  const q = f.q?.trim().toLowerCase().slice(0, 80);
  let query = db().selectFrom("crm_contacts as c").leftJoin("companies as lc", "lc.id", "c.linked_company_id")
    .select(["c.id", "c.name", "c.headline", "c.org", "c.private", "c.last_touch_at", "c.demo", "lc.name as linked_name", "lc.handle as linked_handle",
      sql<Channel[]>`coalesce((select array_agg(distinct h.channel) from crm_handles h where h.contact_id = c.id), '{}')`.as("channels"),
      sql<Mark[]>`coalesce((select array_agg(m.mark) from crm_marks m where m.contact_id = c.id and m.person_id = ${v.personId}), '{}')`.as("marks"),
      sql<EventKind | null>`(select e.kind from crm_events e where e.contact_id = c.id order by e.at desc limit 1)`.as("last_kind"),
      sql<string | null>`(select e.direction from crm_events e where e.contact_id = c.id and e.kind in ('message', 'reply') order by e.at desc limit 1)`.as("last_direction"),
      sql<EventChannel | null>`(select e.channel from crm_events e where e.contact_id = c.id order by e.at desc limit 1)`.as("last_channel"),
      sql<string>`lpad(coalesce(extract(epoch from c.last_touch_at)::bigint, 0)::text, 12, '0') || ':' || c.id`.as("cursor")])
    .where(seen(v));
  if (q) query = query.where((eb) => eb.or([eb(sql`lower(c.name)`, "like", `%${q}%`), eb(sql`lower(coalesce(c.org, ''))`, "like", `%${q}%`), eb(sql`lower(coalesce(c.headline, ''))`, "like", `%${q}%`),
    eb.exists(eb.selectFrom("crm_handles as h").select("h.contact_id").whereRef("h.contact_id", "=", "c.id").where("h.value", "like", `%${q.replace(/^@/, "")}%`))]));
  if (f.mark) query = query.where((eb) => eb.exists(eb.selectFrom("crm_marks as m").select("m.contact_id").whereRef("m.contact_id", "=", "c.id").where("m.person_id", "=", v.personId).where("m.mark", "=", f.mark!)));
  if (f.channel) query = query.where((eb) => eb.exists(eb.selectFrom("crm_handles as h").select("h.contact_id").whereRef("h.contact_id", "=", "c.id").where("h.channel", "=", f.channel!)));
  if (f.awaiting) query = query.where(sql<boolean>`(select e.direction from crm_events e where e.contact_id = c.id and e.kind in ('message', 'reply') order by e.at desc limit 1) = 'in'`);
  const total = Number((await query.clearSelect().select((eb) => eb.fn.countAll<number>().as("n")).executeTakeFirst())?.n ?? 0);
  if (f.before) query = query.where(sql<boolean>`lpad(coalesce(extract(epoch from c.last_touch_at)::bigint, 0)::text, 12, '0') || ':' || c.id < ${f.before}`);
  const rows = await query.orderBy(sql`lpad(coalesce(extract(epoch from c.last_touch_at)::bigint, 0)::text, 12, '0') || ':' || c.id`, "desc").limit(limit + 1).execute();
  const more = rows.length > limit;
  const page = rows.slice(0, limit);
  return { rows: page.map(({ cursor: _c, ...r }) => r), next: more ? page[page.length - 1]!.cursor : null, total };
}

export type TimelineRow = { id: string; kind: EventKind; channel: EventChannel; direction: string; title: string | null; body: string; url: string | null; at: Date; by: string | null; demo: boolean };

/** One contact with everything on its page, or null when the viewer may not read it. */
export async function contactOf(v: Viewer, id: string) {
  if (!v.companyId || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  const c = await db().selectFrom("crm_contacts as c").leftJoin("companies as lc", "lc.id", "c.linked_company_id").leftJoin("persons as owner", "owner.id", "c.owner_person_id")
    .select(["c.id", "c.name", "c.headline", "c.org", "c.private", "c.topics", "c.last_touch_at", "c.created_at", "c.owner_person_id", "c.linked_company_id", "c.demo",
      "lc.name as linked_name", "lc.handle as linked_handle", "lc.headline as linked_headline", "owner.name as owner_name"])
    .where("c.id", "=", id).where(seen(v)).executeTakeFirst();
  if (!c) return null;
  const [handles, marks, timeline, team, watch] = await Promise.all([
    db().selectFrom("crm_handles").select(["channel", "value", "source"]).where("contact_id", "=", id).orderBy("created_at").execute() as Promise<Handle[]>,
    db().selectFrom("crm_marks").select("mark").where("contact_id", "=", id).where("person_id", "=", v.personId).execute(),
    db().selectFrom("crm_events as e").leftJoin("persons as p", "p.id", "e.person_id").select(["e.id", "e.kind", "e.channel", "e.direction", "e.title", "e.body", "e.url", "e.at", "e.demo", "p.name as by"])
      .where("e.contact_id", "=", id).orderBy("e.at", "desc").limit(60).execute() as Promise<TimelineRow[]>,
    whoKnows(v, id, c.owner_person_id, c.linked_company_id),
    db().selectFrom("crm_watches").select(["id", "ends_at"]).where("contact_id", "=", id).where("person_id", "=", v.personId).where("stopped_at", "is", null).where("ends_at", ">", new Date()).executeTakeFirst(),
  ]);
  return { ...c, handles, marks: marks.map((m) => m.mark as Mark), timeline, team, watch: watch ?? null };
}

/** Who on the team knows this contact (C8): who added them, who logged anything on them, who wrote to their company on Pantara. Never
 *  anyone's marks, which are their own. */
export async function whoKnows(v: Viewer, contactId: string, ownerId: string, linked: string | null): Promise<{ id: string; name: string | null; how: string }[]> {
  const rows = await sql<{ id: string; name: string | null; how: string }>`
    select p.id, p.name, 'Added them' as how from persons p where p.id = ${ownerId}
    union all select p.id, p.name, 'Logged ' || count(*)::text || case when count(*) = 1 then ' thing' else ' things' end from crm_events e join persons p on p.id = e.person_id where e.contact_id = ${contactId} group by p.id, p.name
    union all select p.id, p.name, 'Wrote to their company' from messages m join conversation_members cm on cm.conversation_id = m.conversation_id and cm.company_id = ${linked}
      join persons p on p.id = m.person_id where ${linked}::uuid is not null and m.company_id = ${v.companyId} and m.deleted_at is null group by p.id, p.name`.execute(db());
  const by = new Map<string, { id: string; name: string | null; how: string }>();
  for (const r of rows.rows) { const had = by.get(r.id); by.set(r.id, had ? { ...had, how: `${had.how} · ${r.how}` } : r); }
  return [...by.values()];
}

/** Other contacts of the viewer's that could be the same person: the same name, or the same organisation and first name. */
export async function lookalikes(v: Viewer, c: { id: string; name: string; org: string | null; private: boolean }) {
  const first = c.name.split(/\s+/)[0]!.toLowerCase();
  return db().selectFrom("crm_contacts as c").select(["c.id", "c.name", "c.org"]).where(seen(v)).where("c.id", "<>", c.id).where("c.private", "=", c.private)
    .where((eb) => eb.or([eb(sql`lower(c.name)`, "=", c.name.toLowerCase()), ...(c.org ? [eb.and([eb(sql`lower(c.org)`, "=", c.org.toLowerCase()), eb(sql`split_part(lower(c.name), ' ', 1)`, "=", first)])] : [])]))
    .limit(5).execute();
}

/** News from a linked company the viewer may read: its Wire posts, the jobs it opened to the market, the work it confirmed. */
export async function companyNews(companyIds: string[], sinceDays = 14, limit = 20) {
  if (!companyIds.length) return [];
  const since = new Date(Date.now() - sinceDays * 86_400_000);
  const rows = await sql<{ kind: "post" | "job" | "delivered"; id: string; company_id: string; company_name: string; company_handle: string; text: string; href: string; at: Date; topic: string | null }>`
    select 'post' as kind, p.id, c.id as company_id, c.name as company_name, c.handle as company_handle, p.body as text, '/wire/' || p.id as href, p.created_at as at, p.topic
      from posts p join companies c on c.id = p.company_id where p.company_id in (${sql.join(companyIds)}) and p.deleted_at is null and p.parent_id is null and c.state = 'active' and p.created_at > ${since}
    union all
    select 'job', j.id, c.id, c.name, c.handle, j.title, '/jobs/' || j.code, j.created_at, null from jobs j join companies c on c.id = j.company_id
      where j.company_id in (${sql.join(companyIds)}) and j.state = 'open' and j.visibility in ('public', 'members') and not j.direct and j.field_id <> 'CP' and c.state = 'active' and j.created_at > ${since}
    union all
    select 'delivered', j.id, c.id, c.name, c.handle, j.title, '/record/' || c.handle, coalesce(j.paid_at, j.confirmed_at), null from jobs j join companies c on c.id = j.holder_company_id
      where j.holder_company_id in (${sql.join(companyIds)}) and j.state in ('confirmed', 'paid') and j.visibility in ('public', 'members') and not j.direct and c.state = 'active' and coalesce(j.paid_at, j.confirmed_at) > ${since}
    order by at desc limit ${limit}`.execute(db());
  return rows.rows;
}

/** The viewer's topics for Reading. */
export const topicsOf = async (personId: string) => (await db().selectFrom("crm_topics").select("topic").where("person_id", "=", personId).orderBy("created_at").execute()).map((t) => t.topic);

/** The viewer's watches, live first, with what each found. */
export async function watchesOf(v: Viewer) {
  if (!v.companyId) return [];
  const ws = await db().selectFrom("crm_watches as w").leftJoin("companies as tc", "tc.id", "w.target_company_id")
    .select(["w.id", "w.label", "w.contact_id", "w.target_company_id", "w.started_at", "w.ends_at", "w.stopped_at", "w.last_run_at", "w.runs", "tc.handle as target_handle"])
    .where("w.person_id", "=", v.personId).where("w.company_id", "=", v.companyId)
    // a watch on a contact the viewer can no longer see (made private by its owner) is not theirs to read
    .where(sql<boolean>`w.contact_id is null or exists (select 1 from crm_contacts c where c.id = w.contact_id and (not c.private or c.owner_person_id = ${v.personId}))`)
    .orderBy(sql`(w.stopped_at is null and w.ends_at > now())`, "desc").orderBy("w.started_at", "desc").limit(60).execute();
  const finds = ws.length ? await db().selectFrom("crm_finds").select(["id", "watch_id", "kind", "line", "href", "found_at"]).where("watch_id", "in", ws.map((w) => w.id)).orderBy("found_at", "desc").execute() : [];
  const now = Date.now();
  return ws.map((w) => ({ ...w, live: !w.stopped_at && +new Date(w.ends_at) > now, left: Math.max(0, Math.ceil((+new Date(w.ends_at) - now) / 86_400_000)), finds: finds.filter((f) => f.watch_id === w.id) }));
}

/** Channels (C1): how many of the viewer's contacts are on each, which the viewer asked to connect, and how many teammates asked. */
export async function channelsOf(v: Viewer) {
  if (!v.companyId) return { counts: {} as Record<string, number>, asked: new Set<string>(), team: {} as Record<string, number> };
  const [counts, mine, team] = await Promise.all([
    db().selectFrom("crm_handles as h").innerJoin("crm_contacts as c", "c.id", "h.contact_id").select(["h.channel", sql<number>`count(distinct h.contact_id)::int`.as("n")]).where(seen(v)).groupBy("h.channel").execute(),
    db().selectFrom("crm_channel_asks").select("channel").where("person_id", "=", v.personId).execute(),
    db().selectFrom("crm_channel_asks").select(["channel", sql<number>`count(*)::int`.as("n")]).where("company_id", "=", v.companyId).groupBy("channel").execute(),
  ]);
  return { counts: Object.fromEntries(counts.map((c) => [c.channel, c.n])), asked: new Set(mine.map((m) => m.channel)), team: Object.fromEntries(team.map((t) => [t.channel, t.n])) };
}

/** Active companies in the directory by name, for linking a contact (at most 8); one that keeps out of the directory is never offered. */
export async function companiesNamed(q: string, exceptId: string | null) {
  const s = q.trim().toLowerCase().slice(0, 60);
  if (s.length < 2) return [];
  return db().selectFrom("companies").select(["id", "name", "handle"]).where("state", "=", "active").where("in_directory", "=", true).where(sql`lower(name)`, "like", `%${s}%`)
    .$if(!!exceptId, (qq) => qq.where("id", "<>", exceptId!)).orderBy("name").limit(8).execute();
}
