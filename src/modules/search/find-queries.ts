// What a search hit needs to be drawn as a compact row: a job's field, state and price; a company's fields (as its record shows
// them to this viewer) and confirmed deliveries; a post's field and topic. The hits themselves come from search() unchanged.
import { sql } from "kysely";
import { deliverySql } from "@/core/settled";
import { db } from "@/core/db/client";
import { redactForViewer } from "@/core/visibility";
import type { Actor } from "@/core/session";
import type { Hit } from "./queries";

type Hue = { solid: string; room: string; deep: string };
export type HitJob = { code: string; state: string; price: string; currency: string; field: { id: string; name: string; hue: Hue } };
export type HitCompany = { delivered: number; fields: { id: string; name: string; hue: Hue }[] };
export type HitPost = { field: { id: string; name: string; hue: Hue } | null; topic: string | null; created_at: Date };

export async function hitDetails(hits: { companies: Hit[]; jobs: Hit[]; posts: Hit[] }, viewer: Actor | null) {
  const jobIds = hits.jobs.map((h) => h.id); const companyIds = hits.companies.map((h) => h.id); const postIds = hits.posts.map((h) => h.id);
  const [jobs, companies, posts, fields] = await Promise.all([
    jobIds.length ? db().selectFrom("jobs").select(["id", "code", "state", "price", "currency", "field_id"]).where("id", "in", jobIds).execute() : [],
    companyIds.length ? db().selectFrom("companies as c")
      .select(["c.id", sql<string[]>`coalesce((select array_agg(cf.field_id order by cf.field_id) from company_fields cf where cf.company_id = c.id), '{}')`.as("fields"),
        sql<number>`(select count(*) from jobs j where j.holder_company_id = c.id and ${deliverySql("j")})`.as("delivered") /* the record's count (26 Q-12) */])
      .where("c.id", "in", companyIds).execute().then((rows) => redactForViewer(db(), viewer, rows)) : [],
    postIds.length ? db().selectFrom("posts").select(["id", "field_id", "topic", "created_at"]).where("id", "in", postIds).execute() : [],
    db().selectFrom("fields").select(["id", "name", "hue_solid", "hue_room", "hue_deep"]).execute(),
  ]);
  const f = new Map(fields.map((x) => [x.id, { id: x.id, name: x.name, hue: { solid: x.hue_solid, room: x.hue_room, deep: x.hue_deep } }]));
  const fallback = (id: string) => ({ id, name: id, hue: { solid: "#98a2b3", room: "#eef0f3", deep: "#5b6472" } });
  return {
    jobs: new Map<string, HitJob>(jobs.map((j) => [j.id, { code: j.code, state: j.state, price: String(j.price), currency: j.currency, field: f.get(j.field_id) ?? fallback(j.field_id) }])),
    companies: new Map<string, HitCompany>(companies.map((c) => [c.id, { delivered: Number(c.delivered), fields: Array.isArray(c.fields) ? c.fields.slice(0, 3).map((id) => f.get(id) ?? fallback(id)) : [] }])),
    posts: new Map<string, HitPost>(posts.map((p) => [p.id, { field: p.field_id ? f.get(p.field_id) ?? null : null, topic: p.topic, created_at: p.created_at }])),
  };
}
export type HitDetails = Awaited<ReturnType<typeof hitDetails>>;
