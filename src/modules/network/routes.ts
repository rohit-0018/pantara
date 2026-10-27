// "How do I reach this person?": routes through work, then confirmed vouches, then shared societies (Pantara-Plans.pdf p4).
import { sql, type Kysely } from "kysely";
import type { DB } from "@/core/db/types";
import { db } from "@/core/db/client";
import { planFor, featuresOf } from "@/core/plans";
import { redactForViewer } from "@/core/visibility";
import type { Actor } from "@/core/session";
import { mayWrite, noteWhy } from "@/modules/messages/contact";
import { lineFor, listedIds } from "./queries";
import { faceSql } from "@/core/faces";

export type Link = "work" | "vouch" | "society";
const RANK: Record<Link, number> = { work: 0, vouch: 1, society: 2 };
export const LINK_SAYS: Record<Link, string> = { work: "worked together", vouch: "vouched for each other", society: "share a society" };
const CAP = 2000;

type Adj = Map<string, Map<string, Link>>;
const put = (m: Adj, a: string, b: string, k: Link) => {
  if (a === b) return;
  const row = m.get(a) ?? new Map<string, Link>(); const was = row.get(b);
  if (!was || RANK[k] < RANK[was]) row.set(b, k);
  m.set(a, row);
};

/** Each of `ids`' neighbours (or only those in `others`) with the strongest link `self` may see; a hidden company links only to `self` (Plans p4); each kind is distinct pairs in id order up to `cap`. */
export async function linksOf(q: Kysely<DB>, self: string, ids: string[], others?: string[], cap = CAP): Promise<Adj> {
  const out: Adj = new Map();
  if (!ids.length || others?.length === 0) return out;
  const near = others ? sql`(company_id = any(${ids}::uuid[]) and holder_company_id = any(${others}::uuid[])) or (holder_company_id = any(${ids}::uuid[]) and company_id = any(${others}::uuid[]))`
    : sql`company_id = any(${ids}::uuid[]) or holder_company_id = any(${ids}::uuid[])`;
  const [work, vouches, rooms] = await Promise.all([
    sql<{ a: string; b: string }>`select distinct company_id as a, holder_company_id as b from jobs where ${lineFor(self)} and (${near}) order by 1, 2 limit ${cap}`.execute(q),
    q.selectFrom("vouches").select(["from_company_id as a", "to_company_id as b"]).where("state", "=", "confirmed")
      .where((eb) => eb.or([eb("from_company_id", "in", ids), eb("to_company_id", "in", ids)])).$if(!!others, (w) => w.where((eb) => eb.or([eb("from_company_id", "in", others!), eb("to_company_id", "in", others!)]))).distinct().orderBy("from_company_id").orderBy("to_company_id").limit(cap).execute(),
    sql<{ a: string; b: string }>`select distinct m.company_id as a, o.company_id as b from society_members m
      join society_members o on o.society_id = m.society_id and o.company_id <> m.company_id and o.left_at is null and o.removed_at is null
      where m.company_id = any(${ids}::uuid[]) and m.left_at is null and m.removed_at is null ${others ? sql`and o.company_id = any(${others}::uuid[])` : sql``} order by 1, 2 limit ${cap}`.execute(q),
  ]);
  const pairs: [string, string, Link][] = [...work.rows.map((r) => [r.a, r.b, "work"] as [string, string, Link]), ...vouches.map((r) => [r.a, r.b, "vouch"] as [string, string, Link]), ...rooms.rows.map((r) => [r.a, r.b, "society"] as [string, string, Link])];
  const ends = [...new Set(pairs.flatMap(([a, b]) => [a, b]))];
  const hidden = new Set(ends.length ? (await q.selectFrom("companies").select("id").where("id", "in", ends).where("hide_connections", "=", true).execute()).map((c) => c.id) : []);
  const want = new Set(ids);
  for (const [a, b, k] of pairs) {
    if (k !== "work" && a !== self && b !== self && (hidden.has(a) || hidden.has(b))) continue; // work already obeys it in OPEN_LINE
    if (want.has(a)) put(out, a, b, k);
    if (want.has(b)) put(out, b, a, k);
  }
  return out;
}

/** The strongest link between `a` and `b` that `self` may see, or null: what an introduction request asks over. */
export async function linkBetween(q: Kysely<DB>, self: string, a: string, b: string): Promise<Link | null> {
  return (await linksOf(q, self, [a], [b])).get(a)?.get(b) ?? null;
}

export type Step = { id: string; handle: string; name: string; face: string | null; by: Link };
/** Routes through at most `introductions` companies, the weakest link deciding the order; past the first link only listed companies (24 E-17). */
export async function routesTo(self: string, target: string, introductions: number, limit = 5): Promise<{ direct: Link | null; routes: Step[][] }> {
  const q = db();
  const mine = (await linksOf(q, self, [self])).get(self) ?? new Map<string, Link>();
  const direct = mine.get(target) ?? null;
  if (direct || introductions < 1 || self === target) return { direct, routes: [] };
  const theirs = (await linksOf(q, self, [target])).get(target) ?? new Map<string, Link>();
  const found: { path: string[]; by: Link[] }[] = [];
  for (const [x, k1] of mine) { const k2 = theirs.get(x); if (k2) found.push({ path: [x, target], by: [k1, k2] }); }
  if (introductions >= 2) {
    const firsts = [...mine.keys()].slice(0, 200);
    const out = await linksOf(q, self, firsts, [...theirs.keys()].filter((y) => y !== self && !mine.has(y)));
    for (const x of firsts) for (const [y, k2] of out.get(x) ?? []) found.push({ path: [x, y, target], by: [mine.get(x)!, k2, theirs.get(y)!] });
  }
  if (!found.length) return { direct, routes: [] };
  const ids = [...new Set(found.flatMap((f) => f.path))];
  const cos = new Map((await q.selectFrom("companies").select(["id", "handle", "name", "state", faceSql("companies.id").as("face")]).where("id", "in", ids).execute()).map((c) => [c.id, c]));
  const listed = await listedIds(ids);
  const worst = (f: { by: Link[] }) => Math.max(...f.by.map((k) => RANK[k]));
  const sum = (f: { by: Link[] }) => f.by.reduce((t, k) => t + RANK[k], 0);
  return {
    direct,
    routes: found.filter((f) => f.path.slice(0, -1).every((id, i) => cos.get(id)?.state === "active" && (i === 0 || listed.has(id))))
      .sort((x, y) => worst(x) - worst(y) || x.path.length - y.path.length || sum(x) - sum(y) || cos.get(x.path[0]!)!.name.localeCompare(cos.get(y.path[0]!)!.name))
      .slice(0, limit).map((f) => f.path.map((id, i) => ({ id, handle: cos.get(id)!.handle, name: cos.get(id)!.name, face: cos.get(id)!.face, by: f.by[i]! }))),
  };
}

/** Fields and societies in common, the target's contact rule, and the rooms and fields that would put the two together (Plans p4). */
export async function reachFacts(self: string, target: string, viewer: Actor) {
  const fieldsOf = (id: string) => db().selectFrom("company_fields as cf").innerJoin("fields as f", "f.id", "cf.field_id").select(["f.id", "f.name"]).where("cf.company_id", "=", id).where("cf.kind", "=", "worked").orderBy("f.position").execute();
  const roomsOf = (id: string) => db().selectFrom("society_members as m").innerJoin("societies as s", "s.id", "m.society_id").select(["s.id", "s.slug", "s.name"]).where("m.company_id", "=", id).where("m.left_at", "is", null).where("m.removed_at", "is", null).orderBy("s.member_count", "desc").limit(50).execute();
  const [myFields, theirFields, myRooms, theirRooms, contact, hid] = await Promise.all([
    fieldsOf(self), fieldsOf(target), roomsOf(self), roomsOf(target), db().transaction().execute((t) => mayWrite(t, self, target)),
    db().selectFrom("companies").select("hide_connections").where("id", "=", target).executeTakeFirst(),
  ]);
  const shown = (await redactForViewer(db(), viewer, [{ id: target, fields: theirFields }]))[0]!.fields as typeof theirFields; // as their record shows them
  const mineF = new Set(myFields.map((f) => f.id)); const mineR = new Set(myRooms.map((r) => r.id));
  return {
    fields: shown.filter((f) => mineF.has(f.id)), societies: theirRooms.filter((r) => mineR.has(r.id)),
    contact: contact.ok ? "They take messages from you." : `${noteWhy(contact.rule, "They")}; an introduction request still reaches them, without your note.`,
    hidden: !!hid?.hide_connections,
    // where no route exists: a room they sit in that you do not, and a field they work in, for a brick that would meet them there
    rooms: theirRooms.filter((r) => !mineR.has(r.id)).slice(0, 3), bricks: shown.filter((f) => !mineF.has(f.id)).slice(0, 3),
  };
}

/** The first moment of this calendar month and of the next, in UTC: the introduction allowance counts within it (Plans p3). */
export const monthOf = (now = new Date()) => ({ start: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)), next: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)) });

/** Introduction requests a company has sent this month: the asks it made, not the onward ones a middle company passes on. */
export async function introsThisMonth(q: Kysely<DB>, companyId: string, now = new Date()): Promise<number> {
  const r = await q.selectFrom("requests").select((eb) => eb.fn.countAll<number>().as("n")).where("kind", "=", "introduction").where("subject_type", "=", "company")
    .where("from_company_id", "=", companyId).where("created_at", ">=", monthOf(now).start).executeTakeFirstOrThrow();
  return Number(r.n);
}

/** The plan's introduction requests this month: Free none, Operator 10, House no limit (null), and the next plan up that allows more. */
export async function introAllowance(q: Kysely<DB>, companyId: string, now = new Date()) {
  const plan = await planFor(q, companyId);
  const allowance = plan.features.intro_monthly;
  const used = await introsThisMonth(q, companyId, now);
  const up = allowance === null ? null : (await q.selectFrom("plans").select(["name", "features"]).orderBy("monthly_minor").execute()).find((p) => { const m = featuresOf(p.features).intro_monthly; return m === null || m > allowance; })?.name ?? null;
  return { plan: plan.name, allowance, used, resets: monthOf(now).next, up };
}

/** The plan's network allowances for a page: introductions this month and whether it exports (Plans p3). */
export async function networkPlan(companyId: string) {
  const [plan, intros] = await Promise.all([planFor(db(), companyId), introAllowance(db(), companyId)]);
  return { exportWhy: plan.features.export_network ? null : `Exporting your lists and relationships comes with Operator and House; ${plan.name} does not include it.`, intros };
}

/** Why no introduction request can go now, or null: said before the button as after the press. `resets` is the reset day as the member reads dates. */
export function introRefusal(a: Awaited<ReturnType<typeof introAllowance>>, resets: string): string | null {
  if (a.allowance === 0) return `Introduction requests come with ${a.up ?? "a bigger plan"}; ${a.plan} has none. Move to ${a.up ?? "a bigger plan"} on Plans.`;
  if (a.allowance !== null && a.used >= a.allowance) return `${a.plan} allows ${a.allowance} introduction requests a month and you have sent ${a.used}; the count starts again on ${resets} (UTC).${a.up ? ` ${a.up} allows more.` : ""}`;
  return null;
}
