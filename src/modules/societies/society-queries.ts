// What the Societies screens draw beyond the base queries: each room's hue (taken from the field palette in a fixed order, so a
// directory of rooms is not one colour), the first faces on its roster, what its members have confirmed, the open work inside it
// (for its members only, SPEC §Societies · 11, U5), and the platform's own counts. Every figure is a row count, never typed.
import { sql } from "kysely";
import { db } from "@/core/db/client";
import type { Actor } from "@/core/session";
import { societies, societyBySlug } from "./queries";
import { visibleTo, realJob, type Viewer } from "@/modules/jobs/queries";
import { faceSql } from "@/core/faces";

export type RoomHue = { solid: string; room: string; deep: string };
const BRAND: RoomHue = { solid: "#ff4d2e", room: "#ffe9e3", deep: "#a32c17" };
const LIVE = ["open", "accepted", "delivered"] as const;
const SEATS = 7;

function h32(s: string) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

async function palette(): Promise<RoomHue[]> {
  const rows = await db().selectFrom("fields").select(["hue_solid as solid", "hue_room as room", "hue_deep as deep"]).orderBy("position").execute();
  return rows;
}
const hueOf = (id: string, pal: RoomHue[]) => (pal.length ? pal[h32(id) % pal.length]! : BRAND);

/** The first faces on each roster, oldest first: the same names the room's own page lists to anybody. */
async function seats(ids: string[]) {
  if (!ids.length) return new Map<string, { name: string; handle: string }[]>();
  const ranked = db().selectFrom("society_members as m").innerJoin("companies as c", "c.id", "m.company_id")
    .select(["m.society_id", "c.name", "c.handle", sql<number>`row_number() over (partition by m.society_id order by m.joined_at)`.as("rn")])
    .where("m.society_id", "in", ids).where("m.left_at", "is", null).as("r");
  const rows = await db().selectFrom(ranked).selectAll().where("r.rn", "<=", SEATS).orderBy("r.society_id").orderBy("r.rn").execute();
  const out = new Map<string, { name: string; handle: string }[]>();
  for (const r of rows) out.set(r.society_id, [...(out.get(r.society_id) ?? []), { name: r.name, handle: r.handle }]);
  return out;
}

/** Confirmed work held by each room's current members since they joined: the same count as "jobs its members completed" on the room's page. */
async function confirmedBy(ids: string[], viewer: Viewer) {
  if (!ids.length) return new Map<string, number>();
  const rows = await db().selectFrom("jobs").innerJoin("society_members as m", (jn) => jn.onRef("m.company_id", "=", "jobs.holder_company_id").on("m.left_at", "is", null).onRef("jobs.confirmed_at", ">=", "m.joined_at"))
    // the same count as produced(): no operator-decided disputes (0024), only jobs this viewer may see, no demo job (24 E-11)
    .select(["m.society_id", sql<number>`count(*)`.as("n")]).where("m.society_id", "in", ids).where("jobs.state", "in", ["confirmed", "paid"]).where("jobs.decided_by_operator", "=", false)
    .where(visibleTo(viewer)).where(realJob).groupBy("m.society_id").execute();
  return new Map(rows.map((r) => [r.society_id, Number(r.n)]));
}

/** Work scoped to a room and still running, counted only for rooms the reader is in. */
async function openWork(ids: string[]) {
  if (!ids.length) return new Map<string, number>();
  const rows = await db().selectFrom("jobs").select(["society_id", sql<number>`count(*)`.as("n")]).where("society_id", "in", ids).where("visibility", "=", "society").where("state", "in", [...LIVE]).groupBy("society_id").execute();
  return new Map(rows.filter((r) => r.society_id).map((r) => [r.society_id!, Number(r.n)]));
}

export async function societyDirectory(viewer: Actor | null, page: { after?: string } = {}) {
  const { rows, next } = await societies(viewer, page);
  const ids = rows.map((r) => r.id);
  const mineIds = rows.filter((r) => r.member).map((r) => r.id);
  const [pal, faces, confirmed, work, behind, totals, mineAll] = await Promise.all([
    palette(), seats(ids), confirmedBy(ids, viewer), openWork(mineIds),
    db().selectFrom("jobs").select(sql<number>`count(*)`.as("n")).where("visibility", "=", "society").where("society_id", "is not", null).executeTakeFirstOrThrow(),
    // the figures count every room, not only this page (P3-8)
    db().selectFrom("societies").select(["door_kind", sql<number>`count(*)`.as("n"), sql<number>`coalesce(sum(member_count), 0)`.as("members")]).groupBy("door_kind").execute(),
    viewer?.companyId ? db().selectFrom("society_members").select(sql<number>`count(*)`.as("n")).where("company_id", "=", viewer.companyId).where("left_at", "is", null).executeTakeFirstOrThrow() : null,
  ]);
  const rooms = rows.map((s) => ({
    ...s, hue: hueOf(s.id, pal), seats: faces.get(s.id) ?? [], confirmed: confirmed.get(s.id) ?? 0,
    openWork: s.member ? work.get(s.id) ?? 0 : null, // members only: an outsider gets no count, not a zero
  }));
  const doors = Object.fromEntries(totals.map((t) => [t.door_kind, Number(t.n)])) as Record<string, number>;
  return {
    rooms, next, paged: !!(next || page.after),
    figures: {
      rooms: totals.reduce((t, r) => t + Number(r.n), 0),
      memberships: totals.reduce((t, r) => t + Number(r.members), 0),
      behindDoor: Number(behind.n),
      mine: mineAll ? Number(mineAll.n) : mineIds.length,
      canEnter: rows.filter((s) => !s.member && s.verdict?.clears).length,
      inYourRooms: [...work.values()].reduce((t, n) => t + n, 0),
    },
    doors,
  };
}
export type DirectoryRoom = Awaited<ReturnType<typeof societyDirectory>>["rooms"][number];

const TRAIL = ["society.created", "society.admitted", "society.left", "society.role_changed", "society.door_changed", "society.transferred"] as const;

/** What happened lately in the reader's own rooms (pantara1 societies, "The trail"; 2026-11-28): who came in, who left or was removed, a
 *  runner made or unmade, a door changed, the running handed on; newest first, read from the events those acts emitted. Only rooms the
 *  reader is in now, and never the reason a removal gave (the room's runners keep that). */
export async function roomTrail(viewer: Actor | null, limit = 8) {
  if (!viewer?.companyId) return [];
  const rooms = await db().selectFrom("society_members as m").innerJoin("societies as s", "s.id", "m.society_id").select(["s.id", "s.name", "s.slug"])
    .where("m.company_id", "=", viewer.companyId).where("m.left_at", "is", null).execute();
  if (!rooms.length) return [];
  const rows = await db().selectFrom("events").select(["id", "name", "subject_id", "data", "at"]).where("subject_type", "=", "society")
    .where("subject_id", "in", rooms.map((r) => r.id)).where("name", "in", [...TRAIL]).orderBy("at", "desc").limit(Math.max(1, Math.min(limit, 20))).execute();
  type D = { companyId?: string; to?: string; removed?: boolean; role?: string; door?: string };
  const who = [...new Set(rows.map((e) => { const d = (e.data ?? {}) as D; return d.companyId ?? d.to; }).filter((x): x is string => !!x))];
  const cos = who.length ? await db().selectFrom("companies as c").select(["c.id", "c.name", "c.handle", faceSql("c.id").as("face")]).where("c.id", "in", who).execute() : [];
  const co = new Map(cos.map((c) => [c.id, c]));
  const room = new Map(rooms.map((r) => [r.id, r]));
  return rows.map((e) => {
    const d = (e.data ?? {}) as D;
    return { id: e.id, kind: e.name.replace(/^society\./, ""), at: e.at, room: room.get(e.subject_id)!, company: co.get(d.companyId ?? d.to ?? "") ?? null,
      removed: !!d.removed, admin: d.role === "admin", door: d.door ?? null };
  });
}
export type TrailRow = Awaited<ReturnType<typeof roomTrail>>[number];

/** One room's page: the base read, plus its hue, who runs it, and its open work with the field marks a job card draws. */
export async function societyRoom(slug: string, viewer: Actor | null) {
  const s = await societyBySlug(slug, viewer);
  if (!s) return null;
  const ids = s.jobs.map((j) => j.id);
  const [pal, owner, marks] = await Promise.all([
    palette(),
    db().selectFrom("companies as c").select(["c.name", "c.handle", faceSql("c.id").as("face")]).where("c.id", "=", s.owner_company_id).executeTakeFirst(),
    ids.length ? db().selectFrom("jobs as j").innerJoin("fields as f", "f.id", "j.field_id").select(["j.id", "f.id as field_id", "f.hue_solid", "j.posted_at", "j.holder_company_id"]).where("j.id", "in", ids).execute() : Promise.resolve([]),
  ]);
  const markOf = new Map(marks.map((m) => [m.id, m]));
  return {
    ...s, hue: hueOf(s.id, pal), owner: owner ?? null,
    jobs: s.jobs.map((j) => { const m = markOf.get(j.id); return { ...j, field_id: m?.field_id ?? "", hue_solid: m?.hue_solid ?? j.hue_deep, posted_at: m?.posted_at ?? null }; }),
  };
}
export type SocietyRoom = NonNullable<Awaited<ReturnType<typeof societyRoom>>>;
