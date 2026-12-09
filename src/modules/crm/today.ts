// Today, the daily view (design/42 C3; the client's "central nerve portal"): what changed for the people the viewer tracks, their close friends'
// news, reading from favourites on the viewer's topics, who is waiting on a reply, who to engage next and what the watches found.
// Read from rows every time; nothing is generated or stored.
import { sql } from "kysely";
import { db } from "@/core/db/client";
import { seen, companyNews, topicsOf, type Viewer } from "./queries";
import { engage, type Engage } from "./engage";
import { fitsOf, type FieldRow, type Fit, type Partner } from "./verticals";
import type { EventChannel, EventKind, Mark } from "./schema";

const DAY = 86_400_000;

type Ev = { id: string; contact_id: string; name: string; kind: EventKind; channel: EventChannel; direction: string; title: string | null; body: string; url: string | null; at: Date; demo: boolean };

async function eventsFor(v: Viewer, opts: { mark?: Mark; kinds: EventKind[]; days: number; limit: number; direction?: string }) {
  let q = db().selectFrom("crm_events as e").innerJoin("crm_contacts as c", "c.id", "e.contact_id")
    .select(["e.id", "e.contact_id", "c.name", "e.kind", "e.channel", "e.direction", "e.title", "e.body", "e.url", "e.at", "e.demo"])
    .where(seen(v)).where("e.kind", "in", opts.kinds).where("e.at", ">", new Date(Date.now() - opts.days * DAY));
  if (opts.mark) q = q.where((eb) => eb.exists(eb.selectFrom("crm_marks as m").select("m.contact_id").whereRef("m.contact_id", "=", "c.id").where("m.person_id", "=", v.personId).where("m.mark", "=", opts.mark!)));
  if (opts.direction) q = q.where("e.direction", "=", opts.direction);
  return (await q.orderBy("e.at", "desc").limit(opts.limit).execute()) as Ev[];
}

async function markedLinked(v: Viewer, mark: Mark) {
  return db().selectFrom("crm_contacts as c").innerJoin("crm_marks as m", (j) => j.onRef("m.contact_id", "=", "c.id").on("m.person_id", "=", v.personId).on("m.mark", "=", mark))
    .select(["c.id", "c.name", "c.linked_company_id"]).where(seen(v)).where("c.linked_company_id", "is not", null).limit(200).execute();
}

export type Candidate = { id: string; name: string; headline: string | null; org: string | null; linked_name: string | null; linked_company_id: string | null; channel: EventChannel | null; channels: EventChannel[]; engage: Engage };

/** Engage next (C7): every contact scored, the strongest `max` with their reasons. */
export async function engageNext(v: Viewer, max = 6): Promise<Candidate[]> {
  if (!v.companyId) return [];
  const rows = await db().selectFrom("crm_contacts as c").leftJoin("companies as lc", "lc.id", "c.linked_company_id")
    .select(["c.id", "c.name", "c.headline", "c.org", "c.linked_company_id", "c.last_touch_at", "lc.name as linked_name",
      sql<Mark[]>`coalesce((select array_agg(m.mark) from crm_marks m where m.contact_id = c.id and m.person_id = ${v.personId}), '{}')`.as("marks"),
      sql<EventChannel[]>`coalesce((select array_agg(distinct h.channel) from crm_handles h where h.contact_id = c.id and h.channel not in ('web', 'granola')), '{}')`.as("handles"),
      sql<string | null>`(select e.direction from crm_events e where e.contact_id = c.id and e.kind in ('message', 'reply') order by e.at desc limit 1)`.as("last_dir"),
      sql<EventChannel | null>`(select e.channel from crm_events e where e.contact_id = c.id and e.direction = 'in' order by e.at desc limit 1)`.as("in_channel"),
      sql<number>`(select count(*)::int from crm_events e where e.contact_id = c.id and e.kind in ('update', 'life', 'article') and e.at > now() - interval '7 days')`.as("fresh"),
      sql<number>`(select count(*)::int from crm_finds f join crm_watches w on w.id = f.watch_id where w.contact_id = c.id and w.person_id = ${v.personId} and f.found_at > now() - interval '7 days')`.as("finds"),
      sql<number>`(select count(*)::int from company_fields t join company_fields y on y.field_id = t.field_id and y.company_id = ${v.companyId} and y.kind <> t.kind where t.company_id = c.linked_company_id)`.as("fits"),
      sql<number>`(select count(*)::int from posts p where p.company_id = c.linked_company_id and p.deleted_at is null and p.parent_id is null and p.created_at > now() - interval '7 days')`.as("posts")])
    .where(seen(v)).where((eb) => eb.or([eb("c.linked_company_id", "is", null), eb("c.linked_company_id", "<>", v.companyId!)]))
    .orderBy(sql`c.last_touch_at desc nulls last`).limit(400).execute();
  const now = Date.now();
  return rows.map((r) => ({
    id: r.id, name: r.name, headline: r.headline, org: r.org, linked_name: r.linked_name, linked_company_id: r.linked_company_id, channel: r.in_channel, channels: [...(r.linked_company_id ? ["pantara" as const] : []), ...r.handles],
    engage: engage({ marks: r.marks, quietDays: r.last_touch_at ? Math.floor((now - new Date(r.last_touch_at).getTime()) / DAY) : null, awaiting: r.last_dir === "in", fits: r.fits, finds: r.finds, fresh: r.fresh + r.posts, linked: !!r.linked_company_id }),
  })).filter((c) => c.engage.score > 0 && c.engage.reasons.length).sort((a, z) => z.engage.score - a.engage.score).slice(0, max);
}

export async function today(v: Viewer) {
  if (!v.companyId) return null;
  const [priority, close, favourite, topics] = await Promise.all([markedLinked(v, "priority"), markedLinked(v, "close"), markedLinked(v, "favourite"), topicsOf(v.personId)]);
  const [priorityEvents, priorityNews, lifeEvents, favEvents, favNews, awaiting, engageList, finds, counts] = await Promise.all([
    eventsFor(v, { mark: "priority", kinds: ["update", "message", "article"], days: 7, limit: 20 }),
    companyNews([...new Set(priority.map((p) => p.linked_company_id!))], 7, 20),
    eventsFor(v, { mark: "close", kinds: ["life"], days: 30, limit: 12 }),
    eventsFor(v, { mark: "favourite", kinds: ["article", "update"], days: 30, limit: 40 }),
    companyNews([...new Set(favourite.map((p) => p.linked_company_id!))], 30, 40),
    db().selectFrom("crm_contacts as c").select(["c.id", "c.name", "c.org",
      sql<string>`(select e.body from crm_events e where e.contact_id = c.id and e.kind in ('message', 'reply') order by e.at desc limit 1)`.as("body"),
      sql<EventChannel>`(select e.channel from crm_events e where e.contact_id = c.id and e.kind in ('message', 'reply') order by e.at desc limit 1)`.as("channel"),
      sql<Date>`(select e.at from crm_events e where e.contact_id = c.id and e.kind in ('message', 'reply') order by e.at desc limit 1)`.as("at")])
      .where(seen(v)).where(sql<boolean>`(select e.direction from crm_events e where e.contact_id = c.id and e.kind in ('message', 'reply') order by e.at desc limit 1) = 'in'`).orderBy(sql`6`, "desc").limit(8).execute(), // the 6th column, `at`: the most recent first
    engageNext(v, 6),
    db().selectFrom("crm_finds as f").innerJoin("crm_watches as w", "w.id", "f.watch_id").select(["f.id", "f.line", "f.href", "f.found_at", "w.label", "w.id as watch_id"])
      .where("w.person_id", "=", v.personId).where("w.company_id", "=", v.companyId).where("f.found_at", ">", new Date(Date.now() - 7 * DAY)).orderBy("f.found_at", "desc").limit(8).execute(),
    db().selectFrom("crm_contacts as c").select([sql<number>`count(*)::int`.as("all"),
      sql<number>`count(*) filter (where c.last_touch_at > now() - interval '7 days')::int`.as("week"),
      // every contact whose last message was to you, not only the eight listed
      sql<number>`count(*) filter (where (select e.direction from crm_events e where e.contact_id = c.id and e.kind in ('message', 'reply') order by e.at desc limit 1) = 'in')::int`.as("waiting"),
      sql<number>`(select count(*)::int from crm_watches w where w.person_id = ${v.personId} and w.company_id = ${v.companyId} and w.stopped_at is null and w.ends_at > now())`.as("watches")]).where(seen(v)).executeTakeFirstOrThrow(),
  ]);
  const byCompany = new Map<string, { id: string; name: string }>();
  for (const p of [...priority, ...favourite]) if (!byCompany.has(p.linked_company_id!)) byCompany.set(p.linked_company_id!, { id: p.id, name: p.name });
  // Reading (C3c): what favourites wrote, on the viewer's topics when there are any
  const words = topics.map((t) => t.toLowerCase());
  const esc = (w: string) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const res = words.map((w) => ({ w, re: new RegExp(`\\b${esc(w)}`, "i") }));
  const topicOf = (s: string) => res.find((r) => r.re.test(s))?.w ?? null;
  const matches = (s: string) => !words.length || !!topicOf(s);
  const reading = [
    ...favEvents.filter((e) => matches(`${e.title ?? ""} ${e.body}`)).map((e) => ({ key: e.id, who: e.name, contactId: e.contact_id, title: e.title, text: e.body, href: e.url, at: e.at, channel: e.channel as string, topic: topicOf(`${e.title ?? ""} ${e.body}`) })),
    ...favNews.filter((n) => n.kind === "post" && matches(`${n.topic ?? ""} ${n.text}`)).map((n) => ({ key: n.id, who: byCompany.get(n.company_id)?.name ?? n.company_name, contactId: byCompany.get(n.company_id)?.id ?? null, title: null, text: n.text, href: n.href, at: n.at, channel: "pantara", topic: topicOf(`${n.topic ?? ""} ${n.text}`) })),
  ].sort((a, z) => +new Date(z.at) - +new Date(a.at)).slice(0, 8);
  // From people you track (C3a): their logged updates and their companies' news, newest first
  const updates = [
    ...priorityEvents.map((e) => ({ key: e.id, who: e.name, contactId: e.contact_id as string | null, what: e.kind === "message" ? "wrote" : e.kind === "article" ? "published" : "had news", text: e.title ? `${e.title}: ${e.body}` : e.body, href: e.url ?? `/contacts/${e.contact_id}`, at: e.at, channel: e.channel as string })),
    ...priorityNews.map((n) => ({ key: `${n.kind}:${n.id}`, who: n.company_name, contactId: byCompany.get(n.company_id)?.id ?? null, what: `${n.kind === "post" ? "posted on the Wire" : n.kind === "job" ? "opened a job" : "delivered work"}${byCompany.get(n.company_id) ? ` · ${byCompany.get(n.company_id)!.name}'s company` : ""}`, text: n.text, href: n.href, at: n.at, channel: "pantara" })),
  ].sort((a, z) => +new Date(z.at) - +new Date(a.at)).slice(0, 8);
  return { counts: { ...counts, priority: priority.length, close: close.length }, topics, updates, life: lifeEvents, reading, awaiting, engage: engageList, finds, marked: { priority: priority.length, close: close.length, favourite: favourite.length } };
}

/** Where you fit with a company (C9): both companies' fields, the companies it confirmed work with, and which of those joined in the last 60 days. */
export async function fitsWith(viewerCompanyId: string | null | undefined, companyId: string, name: string): Promise<{ fits: Fit[]; mine: boolean }> {
  if (!viewerCompanyId || viewerCompanyId === companyId) return { fits: [], mine: false };
  const fieldsOf = (id: string) => db().selectFrom("company_fields as cf").innerJoin("fields as f", "f.id", "cf.field_id").select(["f.name", "cf.kind"]).where("cf.company_id", "=", id).execute() as Promise<FieldRow[]>;
  const [theirs, yours, partners] = await Promise.all([
    fieldsOf(companyId), fieldsOf(viewerCompanyId),
    sql<{ id: string; name: string; handle: string; days: number; worked: string[] | null; wanted: string[] | null }>`
      select c.id, c.name, c.handle, floor(extract(epoch from now() - c.created_at) / 86400)::int as days,
        (select array_agg(f.name) from company_fields cf join fields f on f.id = cf.field_id where cf.company_id = c.id and cf.kind = 'worked') as worked,
        (select array_agg(f.name) from company_fields cf join fields f on f.id = cf.field_id where cf.company_id = c.id and cf.kind = 'wanted') as wanted
      from companies c where c.state = 'active' and c.in_directory and c.id not in (${companyId}, ${viewerCompanyId}) and c.id in (
        select case when j.company_id = ${companyId} then j.holder_company_id else j.company_id end from jobs j
        where j.state in ('confirmed', 'paid') and j.holder_company_id is not null and not j.direct and (j.company_id = ${companyId} or j.holder_company_id = ${companyId}))
      order by c.created_at desc limit 30`.execute(db()),
  ]);
  const ps: Partner[] = partners.rows.map((p) => ({ name: p.name, handle: p.handle, worked: p.worked ?? [], wanted: p.wanted ?? [], joinedDays: p.days }));
  return { fits: fitsOf(name, theirs, yours, ps.filter((p) => (p.joinedDays ?? 999) > 60), ps.filter((p) => (p.joinedDays ?? 999) <= 60)), mine: true };
}
