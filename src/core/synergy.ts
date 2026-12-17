// Synergy links as other modules read them (design/59): the shortlist and routing (jobs), Ideas, the plan and brick panels and the weekly
// brief (projects), the first look at a society's job (societies). The links are worked out by modules/synergy in the background and kept
// in synergy_links; these are plain indexed reads, and `linkSeen` is the one visibility rule, in SQL, that every read of a link applies:
// a link is shown to the companies it is between (an introduction to the member it is for, money to the accepted investor alone), a
// private one to its owner until revealed, never one the reader marked not useful, and never a route through a company that hid its
// connections (Checklist 95.2).
import { sql, type Kysely } from "kysely";
import type { DB } from "./db/types";
import { trustOf, investorTier } from "./trust";

type Q = Kysely<DB>;
export type LinkReason = { factor: string; says: string };

/** Whether link `l` (the alias) is one company `viewer` may see. `investor`: the viewer is an accepted investor, so money links show. */
export const linkSeen = (viewer: string, investor: boolean) => sql<boolean>`(
  (l.private_to_company_id is null or l.private_to_company_id = ${viewer} or l.revealed_at is not null)
  and not exists (select 1 from synergy_feedback fb where fb.link_key = l.key and fb.company_id = ${viewer} and fb.verdict = 'not_useful')
  and ((l.kind = 'intro' and l.for_company_id = ${viewer} and (l.via_company_id is null or not exists (select 1 from companies h where h.id = l.via_company_id and h.hide_connections)))
    or (l.kind = 'money' and l.from_company_id = ${viewer} and ${investor})
    or (l.kind not in ('intro', 'money') and (l.from_company_id = ${viewer} or l.to_company_id = ${viewer}))))`;

/** An accepted investor: the investor check passed (and not lapsed) and an investor plan held. Money links show to nobody else. */
export async function acceptedInvestor(q: Q, personId: string | null, companyId: string | null): Promise<boolean> {
  if (!companyId) return false;
  const [t, tier] = await Promise.all([trustOf(q, personId, companyId), investorTier(q, companyId)]);
  return t.investorPassed && !!tier;
}

/** The strength at which a link sends an alert, as an operator set it. */
export async function strongAt(q: Q): Promise<number> {
  return Number((await q.selectFrom("synergy_factors").select("weight").where("key", "=", "strong_at").executeTakeFirst())?.weight ?? 60);
}

const reasonsOf = (j: unknown): LinkReason[] => (Array.isArray(j) ? (j as LinkReason[]).filter((r) => r && typeof r.says === "string") : []);

/** How `companyId` knows each of `ids` through Synergy: added them (with when and the "met at" note, the adder's own), or a link between
 *  them, its strongest reason first. For the shortlist (Checklist 58: who the owner already knows) and routing step 5. */
export async function knownThrough(q: Q, companyId: string, ids: string[]): Promise<Map<string, { added: boolean; metAt: string | null; strength: number; says: string | null }>> {
  const out = new Map<string, { added: boolean; metAt: string | null; strength: number; says: string | null }>();
  if (!ids.length) return out;
  const [added, links] = await Promise.all([
    q.selectFrom("synergy_added").select(["added_company_id", "met_at"]).where("owner_company_id", "=", companyId).where("added_company_id", "in", ids).where("removed_at", "is", null).execute(),
    q.selectFrom("synergy_links as l").select(["l.from_company_id", "l.to_company_id", "l.strength", "l.reasons"]).where(linkSeen(companyId, false))
      .where((eb) => eb.or([eb.and([eb("l.from_company_id", "=", companyId), eb("l.to_company_id", "in", ids)]), eb.and([eb("l.to_company_id", "=", companyId), eb("l.from_company_id", "in", ids)])]))
      .where("l.kind", "not in", ["intro", "money"]).orderBy("l.strength", "desc").limit(400).execute(),
  ]);
  for (const l of links) {
    const other = l.from_company_id === companyId ? l.to_company_id : l.from_company_id;
    if (!out.has(other)) out.set(other, { added: false, metAt: null, strength: l.strength, says: reasonsOf(l.reasons)[0]?.says ?? null });
  }
  for (const a of added) { const was = out.get(a.added_company_id!); out.set(a.added_company_id!, { added: true, metAt: a.met_at, strength: was?.strength ?? 0, says: was?.says ?? null }); }
  return out;
}

export type KnownHelper = { companyId: string; name: string; handle: string; fieldId: string | null; kind: string; strength: number; says: string; added: boolean; metAt: string | null; linkId: string };
/** People `companyId` already knows (they worked together, vouched, one added the other, or they share a society) who could do or supply
 *  what it needs, by field: the skills and supply links that run to it from a company it knows. For each plan and brick (93.3), Ideas and
 *  the brief. Its own private links included: it is the one they are for. */
export async function knownHelpers(q: Q, companyId: string, fieldIds: string[] | null, limit = 30): Promise<KnownHelper[]> {
  const rows = await q.selectFrom("synergy_links as l").innerJoin("companies as c", "c.id", "l.from_company_id")
    .leftJoin("synergy_added as a", (j) => j.onRef("a.added_company_id", "=", "l.from_company_id").on("a.owner_company_id", "=", companyId).on("a.removed_at", "is", null))
    .select(["l.id", "l.from_company_id", "c.name", "c.handle", "l.field_id", "l.kind", "l.strength", "l.reasons", "a.id as added_id", "a.met_at"])
    .where("l.to_company_id", "=", companyId).where("l.kind", "in", ["skills", "supply"]).where("c.state", "=", "active").where(linkSeen(companyId, false))
    .where((eb) => eb.or([eb("l.known", "=", true), eb("a.id", "is not", null)]))
    .$if(!!fieldIds, (w) => w.where((eb) => eb.or([eb("l.field_id", "in", fieldIds!.length ? fieldIds! : ["--"]), eb("l.kind", "=", "supply")])))
    .orderBy("l.strength", "desc").limit(limit).execute();
  return rows.map((r) => ({ companyId: r.from_company_id, name: r.name, handle: r.handle, fieldId: r.field_id, kind: r.kind, strength: r.strength, says: reasonsOf(r.reasons)[0]?.says ?? "", added: !!r.added_id, metAt: r.met_at, linkId: r.id }));
}

/** The members of a society with a strong link to the poster, strongest first: they see a job posted there first (93.4). Never a link
 *  that is private to someone else, never money, an introduction or shared ground alone. */
export async function strongInRoom(q: Q, posterCompanyId: string, societyId: string, min: number, limit = 12) {
  return q.selectFrom("synergy_links as l").innerJoin("society_members as m", (j) => j.on("m.society_id", "=", societyId).on("m.left_at", "is", null).on("m.removed_at", "is", null)
    .on((eb) => eb.or([eb.and([eb("l.from_company_id", "=", eb.ref("m.company_id")), eb("l.to_company_id", "=", posterCompanyId)]), eb.and([eb("l.to_company_id", "=", eb.ref("m.company_id")), eb("l.from_company_id", "=", posterCompanyId)])])))
    .select(["m.company_id", "l.key", "l.strength", "l.reasons"]).where("l.kind", "not in", ["intro", "money", "shared"]).where("l.private_to_company_id", "is", null).where("l.strength", ">=", min)
    .where("m.company_id", "<>", posterCompanyId).orderBy("l.strength", "desc").limit(limit * 3).execute()
    .then((rows) => { const seen = new Set<string>(); return rows.filter((r) => (seen.has(r.company_id) ? false : (seen.add(r.company_id), true))).slice(0, limit).map((r) => ({ companyId: r.company_id, key: r.key, strength: r.strength, why: reasonsOf(r.reasons)[0]?.says ?? "" })); });
}

/** Who saw a society job first, for its poster only. */
export async function firstLooksOf(q: Q, jobId: string, viewerCompanyId: string | null) {
  if (!viewerCompanyId) return [];
  return q.selectFrom("synergy_first_looks as f").innerJoin("jobs as j", "j.id", "f.job_id").innerJoin("companies as c", "c.id", "f.company_id")
    .select(["c.name", "c.handle", "f.strength", "f.why", "f.created_at"]).where("f.job_id", "=", jobId).where("j.company_id", "=", viewerCompanyId).orderBy("f.strength", "desc").limit(20).execute();
}

/** New links worth acting on since `since`, strongest first: what the weekly brief lists (93.8). */
export async function newLinksFor(q: Q, companyId: string, since: Date, limit = 5) {
  const rows = await q.selectFrom("synergy_links as l").innerJoin("companies as f", "f.id", "l.from_company_id").innerJoin("companies as o", "o.id", "l.to_company_id")
    .select(["l.id", "l.kind", "l.from_company_id", "l.to_company_id", "l.strength", "l.reasons", "f.name as from_name", "o.name as to_name"])
    .where("l.first_seen_at", ">=", since).where(linkSeen(companyId, false)).where("l.kind", "<>", "money").orderBy("l.strength", "desc").limit(limit).execute();
  return rows.map((r) => ({ id: r.id, kind: r.kind, other: r.kind === "intro" ? `${r.from_name} and ${r.to_name}` : r.from_company_id === companyId ? r.to_name : r.from_name, strength: r.strength, says: reasonsOf(r.reasons)[0]?.says ?? "" }));
}
