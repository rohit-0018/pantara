// Synergy keeps checking as both sides change (Checklist 93.1, design/59): an event that changes what a company does, needs, knows or has
// proven queues a refresh of its links, merged into one waiting run so a busy minute costs one run. A job posted in a society is seen first
// by the members with a strong link to the poster (93.4), who are told, and the poster sees who they are. Someone added by email who joins
// Pantara is linked to the member who added them.
import { sql } from "kysely";
import { onEvent, type Emitted } from "@/core/events";
import { uuidv7 } from "@/core/ids";
import { notifyCompany } from "@/core/notify";
import type { Tx } from "@/core/db/client";
import { strongAt, strongInRoom } from "@/core/synergy";

/** Events that change a company's links, and how to find the companies they touch beyond the actor's own. */
const WATCHED: Record<string, "actor" | "job" | "vouch" | "company"> = {
  "company.changed": "company", "company.fields_changed": "company", "company.industries_changed": "company", "record.changed": "actor", "availability.changed": "company",
  "social_card.posted": "actor", "social_card.saved": "actor", "social_card.taken_down": "actor", "life.cofounding_set": "actor", "person.preferences_saved": "actor",
  "work_card.saved": "actor", "work_card.offer_added": "actor", "work_card.offer_removed": "actor", "society.admitted": "actor", "society.left": "actor",
  "job.posted": "job", "job.confirmed": "job", "job.paid": "job", "job.withdrawn": "job", "job.accepted": "job",
  "vouch.given": "vouch", "vouch.confirmed": "vouch", "vouch.withdrawn": "vouch", "plan.changed": "actor", "plan.md": "actor", "project.created": "actor", "synergy.added": "company", "synergy.removed": "company",
};

/** Queue (or join) the waiting refresh for these companies, a minute from now, inside the event's own transaction. */
export async function queueRefresh(t: Tx, companyIds: string[]): Promise<void> {
  const ids = [...new Set(companyIds.filter(Boolean))];
  if (!ids.length) return;
  const joined = await t.updateTable("jobs_queue").set({ payload: sql`jsonb_build_object('companyIds', (select coalesce(jsonb_agg(distinct x), '[]'::jsonb) from jsonb_array_elements_text(coalesce(payload->'companyIds', '[]'::jsonb) || ${JSON.stringify(ids)}::jsonb) x))` })
    .where("kind", "=", "synergy.refresh").where("locked_at", "is", null).where("done_at", "is", null).where("failed_at", "is", null).where("run_at", ">", sql<Date>`now()`)
    .returning("id").executeTakeFirst();
  if (joined) return;
  await t.insertInto("jobs_queue").values({ id: uuidv7(), kind: "synergy.refresh", payload: JSON.stringify({ companyIds: ids }), run_at: sql<Date>`now() + interval '1 minute'`, max_attempts: 3 }).execute();
}

async function touched(e: Emitted, t: Tx, how: (typeof WATCHED)[string]): Promise<string[]> {
  const ids = [e.actorCompanyId ?? ""];
  if (how === "company") ids.push(e.subjectId);
  if (how === "job") { const j = await t.selectFrom("jobs").select(["company_id", "holder_company_id"]).where("id", "=", e.subjectId).executeTakeFirst(); if (j) ids.push(j.company_id, j.holder_company_id ?? ""); }
  if (how === "vouch") { const v = await t.selectFrom("vouches").select(["from_company_id", "to_company_id"]).where("id", "=", e.subjectId).executeTakeFirst(); if (v) ids.push(v.from_company_id, v.to_company_id); }
  if (!e.actorCompanyId && e.actorPersonId) ids.push(...(await t.selectFrom("memberships").select("company_id").where("person_id", "=", e.actorPersonId).where("removed_at", "is", null).execute()).map((m) => m.company_id));
  return ids.filter((x) => /^[0-9a-f-]{36}$/i.test(x));
}

for (const [name, how] of Object.entries(WATCHED)) onEvent(name, "synergy.refresh", async (e, t) => { await queueRefresh(t, await touched(e, t, how)); });

// a job posted in a society: the members with a strong link see it first and are told; the poster sees who they are on the job
onEvent("job.posted", "synergy.firstLook", async (e, t) => {
  const j = await t.selectFrom("jobs").select(["id", "code", "title", "company_id", "society_id", "demo"]).where("id", "=", e.subjectId).executeTakeFirst();
  if (!j?.society_id || j.demo) return;
  const room = await t.selectFrom("societies").select(["name", "slug"]).where("id", "=", j.society_id).executeTakeFirst();
  const poster = await t.selectFrom("companies").select("name").where("id", "=", j.company_id).executeTakeFirstOrThrow();
  for (const m of await strongInRoom(t, j.company_id, j.society_id, await strongAt(t))) {
    await t.insertInto("synergy_first_looks").values({ job_id: j.id, company_id: m.companyId, link_key: m.key, strength: m.strength, why: m.why.slice(0, 200) || "A strong link with the poster" }).onConflict((oc) => oc.doNothing()).execute();
    await notifyCompany(t, m.companyId, { category: "societies", kind: "synergy.first_look", title: `First look in ${room?.name ?? "your society"}: ${j.title}`, body: `${poster.name} posted it, and you have a strong link with them${m.why ? `: ${m.why}` : ""}.`, href: `/jobs/${j.code}`, names: [poster.name, room?.name ?? null], eventId: e.id });
  }
});

// a member added by email adds the adder back: the adder's row by that email now points at them (QA 18 Dec H4)
onEvent("synergy.added", "synergy.claimByAddBack", async (e, t) => {
  if (!e.actorPersonId || !e.actorCompanyId || e.subjectId === e.actorCompanyId) return;
  const p = await t.selectFrom("persons").select(["email", "name"]).where("id", "=", e.actorPersonId).executeTakeFirst();
  if (!p) return;
  if (await t.selectFrom("synergy_added").select("id").where("owner_company_id", "=", e.subjectId).where("added_company_id", "=", e.actorCompanyId).where("removed_at", "is", null).executeTakeFirst()) return;
  const rows = await t.updateTable("synergy_added").set({ added_company_id: e.actorCompanyId, added_person_id: e.actorPersonId, claimed_at: new Date() })
    .where(sql<boolean>`lower(email) = lower(${p.email})`).where("owner_company_id", "=", e.subjectId).where("added_company_id", "is", null).where("removed_at", "is", null)
    .returning("owner_company_id").execute();
  for (const r of rows) await notifyCompany(t, r.owner_company_id, { category: "links", kind: "synergy.joined", title: `${p.name ?? "Someone you added"} added you back`, body: "See what you could do together.", href: "/network/links#added", names: [p.name] });
  if (rows.length) await queueRefresh(t, [e.actorCompanyId, e.subjectId]);
});

// someone added by email joins: the row points at their company, the member who added them is told, and both are checked again
onEvent("company.created", "synergy.claimAdded", async (e, t) => {
  if (!e.actorPersonId) return;
  const p = await t.selectFrom("persons").select(["email", "name"]).where("id", "=", e.actorPersonId).executeTakeFirst();
  if (!p) return;
  const rows = await t.updateTable("synergy_added").set({ added_company_id: e.subjectId, added_person_id: e.actorPersonId, claimed_at: new Date() })
    .where(sql<boolean>`lower(email) = lower(${p.email})`).where("added_company_id", "is", null).where("removed_at", "is", null).where("owner_company_id", "<>", e.subjectId)
    .returning(["owner_company_id", "name"]).execute();
  for (const r of rows) await notifyCompany(t, r.owner_company_id, { category: "links", kind: "synergy.joined", title: `${p.name ?? r.name ?? "Someone you added"} joined Pantara`, body: "See what you could do together.", href: "/network/links#added", names: [p.name ?? r.name] });
  if (rows.length) await queueRefresh(t, [e.subjectId, ...rows.map((r) => r.owner_company_id)]);
});
