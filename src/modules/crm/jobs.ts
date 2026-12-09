// The mutuals watch (design/42 C4): every live watch looked at once a day for its 14 days (crm.watch, scheduled in seed-system), and once
// when it starts (crm.watchOne). Each find is kept once per watch (unique key) and told to the watcher once. Idempotent: a second run on
// the same day finds the same keys and writes nothing.
import { isHidden } from "@/ui/nav-places";
import { sql } from "kysely";
import { registerJob } from "@/core/jobs";
import { db, tx } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { notify } from "@/core/notify";
import "./events";

type Watch = { id: string; company_id: string; person_id: string; contact_id: string | null; target_company_id: string | null; label: string };
type Find = { kind: "path" | "team" | "contact"; key: string; line: string; href: string | null };

const DONE = sql`j.state in ('confirmed', 'paid') and j.holder_company_id is not null`;

/** Everything a watch can find today: companies you both worked with, teammates who know them, your contacts at their company. */
export async function findsFor(w: Watch): Promise<Find[]> {
  const out: Find[] = [];
  const t = w.target_company_id;
  if (t) {
    const direct = await sql<{ n: number }>`select count(*)::int as n from jobs j where ${DONE} and ((j.company_id = ${w.company_id} and j.holder_company_id = ${t}) or (j.company_id = ${t} and j.holder_company_id = ${w.company_id}))`.execute(db());
    if ((direct.rows[0]?.n ?? 0) > 0) out.push({ kind: "path", key: "direct", line: `You have already worked with ${w.label}: write to them directly.`, href: null });
    // a company that confirmed work with you and with them: one introduction away
    const via = await sql<{ id: string; name: string; handle: string }>`
      with mine as (select case when j.company_id = ${w.company_id} then j.holder_company_id else j.company_id end as id from jobs j where ${DONE} and (j.company_id = ${w.company_id} or j.holder_company_id = ${w.company_id})),
           theirs as (select case when j.company_id = ${t} then j.holder_company_id else j.company_id end as id from jobs j where ${DONE} and (j.company_id = ${t} or j.holder_company_id = ${t}))
      select c.id, c.name, c.handle from companies c where c.id in (select id from mine) and c.id in (select id from theirs) and c.id not in (${w.company_id}, ${t}) and c.state = 'active' order by c.name limit 8`.execute(db());
    for (const v of via.rows) out.push({ kind: "path", key: `via:${v.id}`, line: `${v.name} has worked with you and with ${w.label}: ask them for an introduction.`, href: `/record/${v.handle}` });
    // teammates already talking to them on Pantara
    const talk = await sql<{ id: string; name: string | null }>`
      select distinct p.id, p.name from messages m join conversation_members cm on cm.conversation_id = m.conversation_id and cm.company_id = ${t}
      join persons p on p.id = m.person_id where m.company_id = ${w.company_id} and m.person_id <> ${w.person_id} and m.deleted_at is null limit 5`.execute(db());
    for (const p of talk.rows) out.push({ kind: "team", key: `talk:${p.id}`, line: `${p.name ?? "A teammate"} has written to ${w.label} on Pantara.`, href: null });
    // your contacts at their company
    const at = await sql<{ id: string; name: string }>`select c.id, c.name from crm_contacts c where c.company_id = ${w.company_id} and c.linked_company_id = ${t}
      and (not c.private or c.owner_person_id = ${w.person_id}) and c.id is distinct from ${w.contact_id} order by c.name limit 8`.execute(db());
    for (const c of at.rows) out.push({ kind: "contact", key: `contact:${c.id}`, line: `${c.name} is in your contacts and works at ${w.label}.`, href: `/contacts/${c.id}` });
  }
  if (w.contact_id) {
    // teammates who logged or spoke with this person
    const team = await sql<{ id: string; name: string | null }>`select distinct p.id, p.name from crm_events e join persons p on p.id = e.person_id
      where e.contact_id = ${w.contact_id} and e.person_id <> ${w.person_id} limit 5`.execute(db());
    for (const p of team.rows) out.push({ kind: "team", key: `team:${p.id}`, line: `${p.name ?? "A teammate"} has been in touch with ${w.label}.`, href: `/contacts/${w.contact_id}` });
    // people in your contacts at the same organisation, by name
    const org = await sql<{ id: string; name: string; org: string }>`select c.id, c.name, c.org from crm_contacts c join crm_contacts w on w.id = ${w.contact_id}
      where c.company_id = ${w.company_id} and c.id <> w.id and w.org is not null and lower(c.org) = lower(w.org) and (not c.private or c.owner_person_id = ${w.person_id}) order by c.name limit 8`.execute(db());
    for (const c of org.rows) out.push({ kind: "contact", key: `contact:${c.id}`, line: `${c.name} is in your contacts and is at ${c.org} too.`, href: `/contacts/${c.id}` });
  }
  return out;
}

/** Look once for one watch: keep what is new and tell the watcher in one notice. */
export async function runWatch(watchId: string): Promise<number> {
  const w = await db().selectFrom("crm_watches").select(["id", "company_id", "person_id", "contact_id", "target_company_id", "label"]).where("id", "=", watchId)
    .where("stopped_at", "is", null).where("ends_at", ">", new Date()).executeTakeFirst();
  if (!w) return 0;
  const finds = await findsFor(w);
  return tx(async (t) => {
    let fresh = 0; let first: string | null = null;
    for (const f of finds) {
      const r = await t.insertInto("crm_finds").values({ id: uuidv7(), watch_id: w.id, kind: f.kind, key: f.key, line: f.line, href: f.href }).onConflict((oc) => oc.columns(["watch_id", "key"]).doNothing()).executeTakeFirst();
      const n = Number(r.numInsertedOrUpdatedRows ?? 0); fresh += n; if (n && !first) first = f.line; // the notice quotes a new find, never one told before
    }
    await t.updateTable("crm_watches").set({ last_run_at: new Date(), runs: sql`runs + 1` }).where("id", "=", w.id).execute();
    if (fresh) await notify(t, { personId: w.person_id, companyId: w.company_id, category: "messages", kind: "watch.found", title: `${fresh} new ${fresh === 1 ? "way" : "ways"} to ${w.label}`, body: first, href: "/contacts/watches", names: [w.label] });
    return fresh;
  });
}

// while Contacts is hidden (ui/nav-places) no watch runs, so no notice points at a page that is not found
registerJob("crm.watchOne", async (payload) => { if (!isHidden("/contacts")) await runWatch(String(payload.watchId)); });

registerJob("crm.watch", async (_payload, { cursor }) => {
  if (isHidden("/contacts")) return { done: true };
  const live = await db().selectFrom("crm_watches").select("id").where("stopped_at", "is", null).where("ends_at", ">", new Date())
    .$if(typeof cursor === "string", (q) => q.where("id", ">", cursor as string)).orderBy("id").limit(50).execute();
  for (const w of live) await runWatch(w.id);
  return live.length < 50 ? { done: true } : { done: false, cursor: live[live.length - 1]!.id };
});
