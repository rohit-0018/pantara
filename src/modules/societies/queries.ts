import { sql } from "kysely";
import { db } from "@/core/db/client";
import { redactForViewer } from "@/core/visibility";
import type { Actor } from "@/core/session";
import { evaluateDoor, refusalStands, seatsFull, seatsSay, seatsSayOf, votes } from "./doors";
import { visibleTo, realJob, type Viewer } from "@/modules/jobs/queries";
import { isRunner } from "./roles";
import { faceSql } from "@/core/faces";

export const SOCIETY_PAGE = 200;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Every room, a page at a time: most members first, then by name; `after` is the last room's id on the previous page (keyset, P3-8). */
export async function societies(viewer: Actor | null, page: { after?: string; limit?: number } = {}) {
  const limit = Math.max(1, Math.min(page.limit ?? SOCIETY_PAGE, SOCIETY_PAGE));
  let q = db().selectFrom("societies as s").innerJoin("door_kinds as d", "d.kind", "s.door_kind").innerJoin("companies as o", "o.id", "s.owner_company_id")
    .select(["s.id", "s.slug", "s.name", "s.purpose", "s.door_kind", "s.door_params", "s.member_count", "s.created_at", sql<boolean>`s.demo or o.demo`.as("demo") /* a demo company's room is a demonstration (25 T-20) */, "d.description as door_description", "o.name as owner_name", faceSql("o.id").as("owner_face")]).orderBy("s.member_count", "desc").orderBy("s.name").orderBy("s.id");
  if (page.after && UUID.test(page.after)) { const after = page.after; q = q.where(sql<boolean>`exists (select 1 from societies c where c.id = ${after}::uuid and (s.member_count < c.member_count or (s.member_count = c.member_count and (s.name > c.name or (s.name = c.name and s.id > c.id)))))`); }
  const got = await q.limit(limit + 1).execute();
  const rows = got.slice(0, limit);
  const mine = viewer?.companyId ? new Set((await db().selectFrom("society_members").select("society_id").where("company_id", "=", viewer.companyId).where("left_at", "is", null).execute()).map((m) => m.society_id)) : new Set<string>();
  // an application already in a room's queue is said on its card, as on the room's page, not offered again (25 T-2)
  const full = viewer?.companyId ? await seatsFull(db(), viewer.companyId) : null;
  const waiting = viewer?.companyId && rows.length ? new Set((await db().selectFrom("society_applications").select("society_id").where("company_id", "=", viewer.companyId).where("state", "=", "waiting").where("society_id", "in", rows.map((r) => r.id)).execute()).map((a) => a.society_id)) : new Set<string>();
  const out = [];
  for (const s of rows) {
    const verdict = viewer?.companyId && !mine.has(s.id) ? await evaluateDoor(db(), s.door_kind, viewer.companyId, s.id, s.door_params as Record<string, unknown>) : null;
    out.push({ ...s, member: mine.has(s.id), waiting: waiting.has(s.id), verdict, full: full && !mine.has(s.id) ? seatsSay(full) : null });
  }
  return { rows: out, next: got.length > limit ? rows[rows.length - 1]!.id : null };
}

export async function societyBySlug(slug: string, viewer: Actor | null) {
  const s = await db().selectFrom("societies as s").innerJoin("door_kinds as d", "d.kind", "s.door_kind").innerJoin("companies as o", "o.id", "s.owner_company_id").selectAll("s").select(["d.description as door_description", sql<boolean>`s.demo or o.demo`.as("demo")]).where("s.slug", "=", slug).executeTakeFirst();
  if (!s) return null;
  const me = viewer?.companyId ? await db().selectFrom("society_members").select("role").where("society_id", "=", s.id).where("company_id", "=", viewer.companyId).where("left_at", "is", null).executeTakeFirst() : null;
  const runner = isRunner(me?.role);
  const members = await db().selectFrom("society_members as m").innerJoin("companies as c", "c.id", "m.company_id").select(["m.company_id", "m.role", "m.joined_at", "c.name", "c.handle", "c.score", faceSql("c.id").as("face")]).where("m.society_id", "=", s.id).where("m.left_at", "is", null).orderBy("m.joined_at").execute();
  const verdict = viewer?.companyId && !me ? await evaluateDoor(db(), s.door_kind, viewer.companyId, s.id, s.door_params as Record<string, unknown>) : null;
  const lastApplication = viewer?.companyId ? await db().selectFrom("society_applications").select(["id", "state", "reason", "decided_at"]).where("society_id", "=", s.id).where("company_id", "=", viewer.companyId).orderBy("created_at", "desc").executeTakeFirst() : null;
  const refusalStale = lastApplication?.state === "refused" && viewer?.companyId ? !(await refusalStands(db(), s.id, viewer.companyId)) : false;
  const myApplication = lastApplication && !refusalStale ? lastApplication : null;
  const full = viewer?.companyId && !me ? await seatsFull(db(), viewer.companyId) : null;
  const queue = runner || votes(s.door_kind) && me ? await db().selectFrom("society_applications as a").innerJoin("companies as c", "c.id", "a.company_id")
    .leftJoin(db().selectFrom("society_votes as sv").innerJoin("society_members as sm", (j) => j.onRef("sm.company_id", "=", "sv.company_id").on("sm.society_id", "=", s.id).on("sm.left_at", "is", null)) /* only current members' votes count (gap P3-6) */
      .select(["sv.application_id", sql<number>`count(*) filter (where sv.vote)`.as("yes"), sql<number>`count(*)`.as("n")]).groupBy("sv.application_id").as("v"), (j) => j.onRef("v.application_id", "=", "a.id"))
    .select(["a.id", "a.company_id", "a.created_at", "c.name", "c.handle", "c.score", faceSql("c.id").as("face"), "v.yes", "v.n"]).where("a.society_id", "=", s.id).where("a.state", "=", "waiting").orderBy("a.created_at").execute() : [];
  // the room's messages are readable only by members (SPEC · 10, U4)
  // a company that has left the room is spoken of as such, its people unnamed (24 E-15)
  const stillIn = sql<boolean>`exists (select 1 from conversation_members cm where cm.conversation_id = m.conversation_id and cm.company_id = m.company_id and cm.left_at is null)`;
  // companies a runner removed, for the runners: each can be let back in (25 T-1)
  const removed = runner ? await db().selectFrom("society_members as m").innerJoin("companies as c", "c.id", "m.company_id")
    .select(["m.company_id", "m.removed_at", "m.removed_reason", "c.name", "c.handle", faceSql("c.id").as("face")]).where("m.society_id", "=", s.id).where("m.left_at", "is not", null).where("m.removed_at", "is not", null).orderBy("m.removed_at", "desc").limit(50).execute() : [];
  const room = me && s.conversation_id ? await db().selectFrom("messages as m").innerJoin("companies as c", "c.id", "m.company_id").leftJoin("persons as p", "p.id", "m.person_id")
    .select(["m.id", "m.body", "m.created_at", "m.reply_to", sql<string>`case when ${stillIn} then c.name else 'A company that left' end`.as("company_name"), sql<string | null>`case when ${stillIn} then c.handle end`.as("handle"), sql<string | null>`case when ${stillIn} then ${faceSql("c.id")} end`.as("face"), sql<string | null>`case when ${stillIn} then p.name end`.as("person_name")]).where("m.conversation_id", "=", s.conversation_id).where("m.deleted_at", "is", null).orderBy("m.created_at", "desc").limit(100).execute() : [];
  // jobs scoped to the room, for members only (SPEC · 11, U5)
  const jobs = me ? await db().selectFrom("jobs as j").innerJoin("companies as c", "c.id", "j.company_id").innerJoin("fields as f", "f.id", "j.field_id").select(["j.id", "j.code", "j.title", "j.price", "j.currency", "j.state", "j.deadline", "c.name as poster_name", "f.name as field_name", "f.hue_room", "f.hue_deep"]).where("j.society_id", "=", s.id).where("j.visibility", "=", "society").where("j.direct", "=", false) /* an offer to one member is not the room's */.where("j.state", "in", ["open", "accepted", "delivered"]).orderBy("j.posted_at", "desc").limit(50).execute() : [];
  const produced = await produced_(s.id, viewer);
  // each company's score follows its own audience, the same rule as its record (SPEC §How a record looks · 5)
  const scored = async <T extends { company_id: string; score: number | null }>(rows: T[]) => { const r = await redactForViewer(db(), viewer, rows.map((x) => ({ id: x.company_id, score: x.score }))); return rows.map((x, i) => ({ ...x, score: r[i]!.score })); };
  // replies sit under the post they answer, oldest first (25 T-3); a reply whose post is gone or out of the window stands on its own
  const posts = room.reverse();
  const ids = new Set(posts.map((m) => m.id));
  const threads = posts.filter((m) => !m.reply_to || !ids.has(m.reply_to)).map((m) => ({ ...m, replies: posts.filter((r) => r.reply_to === m.id) }));
  return { ...s, me: me?.role ?? null, runner, members: await scored(members), removed, verdict, myApplication, queue: await Promise.all((await scored(queue)).map(async (q) => { const f = await seatsFull(db(), q.company_id); return { ...q, yes: Number(q.yes ?? 0), n: Number(q.n ?? 0), full: f ? seatsSayOf(q.name, f) : null }; })), /* a full applicant waits; its runners and voters read why (Plans p3) */ room: threads, jobs: jobs.map((j) => ({ ...j, price: BigInt(j.price) })), produced, full: full ? seatsSay(full) : null, votes: votes(s.door_kind), threshold: Number((s.door_params as { threshold?: number }).threshold ?? 1) };
}

/** What the room has actually produced: confirmed work by its members since they joined (SPEC · 13, U7, L320), counting only the jobs this viewer may see and no demo
 *  job: a stranger reads the open-market work, a member the room's own jobs too, and a direct or other room's job moves no figure. In a room of
 *  one or two members the sum gave their private job values away (24 E-11). */
async function produced_(societyId: string, viewer: Viewer = null) {
  const r = await db().selectFrom("jobs").innerJoin("society_members as m", (jn) => jn.onRef("m.company_id", "=", "jobs.holder_company_id").on("m.society_id", "=", societyId).on("m.left_at", "is", null).onRef("jobs.confirmed_at", ">=", "m.joined_at"))
    // what the room produced is counter-signed work, not operator-decided disputes (0024)
    .select([sql<number>`count(*)`.as("jobs"), sql<number>`count(distinct jobs.holder_company_id)`.as("companies"), sql<number>`count(distinct jobs.field_id)`.as("fields"), sql<string>`coalesce(sum(jobs.price) filter (where jobs.currency = 'GBP'), 0)::text`.as("gbp")])
    .where("jobs.state", "in", ["confirmed", "paid"]).where("jobs.decided_by_operator", "=", false).where(visibleTo(viewer)).where(realJob).executeTakeFirstOrThrow();
  return { jobs: Number(r.jobs), companies: Number(r.companies), fields: Number(r.fields), gbp: BigInt(r.gbp) };
}
export const produced = produced_;

export async function mySocieties(companyId: string) {
  return db().selectFrom("society_members as m").innerJoin("societies as s", "s.id", "m.society_id").select(["s.id", "s.slug", "s.name", "m.role"]).where("m.company_id", "=", companyId).where("m.left_at", "is", null).orderBy("s.name").execute();
}

/** One room by id: name and address, for a job that belongs to it. */
export async function societyById(id: string) {
  return db().selectFrom("societies").select(["id", "slug", "name"]).where("id", "=", id).executeTakeFirst();
}


/** Invitations waiting for this company: the door is open to it, it still has to walk in (apply). */
export async function societyInvitesFor(companyId: string) {
  return db().selectFrom("society_invites as i").innerJoin("societies as s", "s.id", "i.society_id").innerJoin("persons as p", "p.id", "i.invited_by")
    .select(["i.id", "i.created_at", "s.slug", "s.name", "s.purpose", "p.name as invited_by"]).where("i.company_id", "=", companyId).where("i.state", "=", "sent")
    // already applied: it is in their queue now, not an invitation to answer
    .where(sql<boolean>`not exists (select 1 from society_applications a where a.society_id = i.society_id and a.company_id = i.company_id and a.state = 'waiting')`).orderBy("i.created_at", "desc").execute();
}

/** Whether the company may open or join another room under its plan; when not, the same sentence the act refuses with, said before the form (25 T-6). */
export async function roomCap(companyId: string): Promise<string | null> {
  const full = await seatsFull(db(), companyId);
  return full ? seatsSay(full) : null;
}

export const SUGGESTED = 4;
// rooms in the chosen fields (a field door on one, or a member listing one) whose door the company clears now (Milestones p1 §5 "societies with suggestions at sign-up")
export async function suggestedRooms(viewer: Actor, chosen: string[]) {
  if (!viewer.companyId) return { rooms: [], full: null };
  const companyId = viewer.companyId;
  const own = await db().selectFrom("company_fields").select("field_id").where("company_id", "=", companyId).execute();
  const fieldIds = [...new Set([...chosen, ...own.map((f) => f.field_id)])];
  if (!fieldIds.length) return { rooms: [], full: null };
  const rows = await db().selectFrom("societies as s").select(["s.id", "s.slug", "s.name", "s.purpose", "s.door_kind", "s.door_params", "s.member_count"])
    .where((eb) => eb.or([eb.and([eb("s.door_kind", "=", "field"), sql<boolean>`s.door_params->>'fieldId' in (${sql.join(fieldIds)})`]),
      eb.exists(eb.selectFrom("society_members as m").innerJoin("company_fields as cf", "cf.company_id", "m.company_id").select("m.company_id").whereRef("m.society_id", "=", "s.id").where("m.left_at", "is", null).where("cf.field_id", "in", fieldIds))]))
    .where(sql<boolean>`not exists (select 1 from society_members x where x.society_id = s.id and x.company_id = ${companyId} and x.left_at is null)`)
    .where(sql<boolean>`not exists (select 1 from society_applications a where a.society_id = s.id and a.company_id = ${companyId} and a.state = 'waiting')`)
    // a demonstration room is never suggested to a real company at sign-up (review W3-close)
    .where(sql<boolean>`(not s.demo or coalesce((select c.demo from companies c where c.id = ${companyId}), false))`)
    .orderBy("s.member_count", "desc").orderBy("s.name").limit(SUGGESTED * 5).execute();
  const out = [];
  for (const s of rows) {
    if (out.length === SUGGESTED) break;
    const verdict = await evaluateDoor(db(), s.door_kind, companyId, s.id, s.door_params as Record<string, unknown>);
    if (verdict.clears) out.push({ ...s, verdict });
  }
  const full = await seatsFull(db(), companyId);
  return { rooms: out, full: full ? seatsSay(full) : null };
}
