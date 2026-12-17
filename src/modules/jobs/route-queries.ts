// Reads for routing (Checklist 49-51, 55): who on the team works in a field, which companies the owner already knows that may take a job,
// how a company is linked to the owner, a job's route as its owner sees it, and a supplier invitation as the link holder meets it.
// Who may be offered work in a field that needs a licence is only a company whose licence has been checked (countedLicences).
import { sql } from "kysely";
import { db, type Db, type Tx } from "@/core/db/client";
import { countedLicences } from "@/core/trust";
import { sha256 } from "@/core/secret";
import { mayWrite } from "@/modules/messages/contact";
import type { Viewer } from "./queries";
import { KNOWN_MAX } from "./route";

type Q = Db | Tx;

/** The field's licence, if it needs one. */
export async function licenceOf(q: Q, fieldId: string): Promise<string | null> {
  return (await q.selectFrom("fields").select("requires_licence_kind").where("id", "=", fieldId).executeTakeFirst())?.requires_licence_kind ?? null;
}

/** Whether a company's licence of this kind has been checked. */
export async function licenceChecked(q: Q, companyId: string, kind: string | null): Promise<boolean> {
  if (!kind) return true;
  return !!(await countedLicences(q as Db, companyId).select("kind").where("kind", "=", kind).executeTakeFirst());
}

/** The people on a company's team who work in this field and can act for it (not viewers). Empty when the field needs a licence the
 *  company's own record has not had checked: the team works under the company's licence. */
export async function teamInField(q: Q, companyId: string, fieldId: string): Promise<{ personId: string; name: string }[]> {
  if (!(await licenceChecked(q, companyId, await licenceOf(q, fieldId)))) return [];
  const rows = await q.selectFrom("memberships as m").innerJoin("persons as p", "p.id", "m.person_id").select(["p.id", "p.name", "p.email"])
    .where("m.company_id", "=", companyId).where("m.removed_at", "is", null).where("m.role", "in", ["owner", "manager"]).where("p.state", "=", "active")
    .where(sql<boolean>`${fieldId} = any(m.works_in)`).orderBy("p.name").execute();
  return rows.map((r) => ({ personId: r.id, name: r.name ?? r.email }));
}

export type Link = "worked" | "brought" | "vouched" | "added";
export const LINK_WORDS: Record<Link, string> = { worked: "worked with you", brought: "you brought them in", vouched: "vouched for", added: "you added them" };

/** How each of `ids` is linked to the company, strongest first: worked together on settled work, brought in through a supplier invitation,
 *  a vouch either way, or kept on one of the company's shortlists or added by it as someone it met (Synergy, design/59). */
export async function linksTo(q: Q, companyId: string, ids: string[]): Promise<Map<string, Link>> {
  const out = new Map<string, Link>();
  if (!ids.length) return out;
  const [worked, brought, vouched, added, met] = await Promise.all([
    q.selectFrom("jobs").select(["company_id", "holder_company_id"]).where("state", "in", ["confirmed", "paid"])
      .where((eb) => eb.or([eb.and([eb("company_id", "=", companyId), eb("holder_company_id", "in", ids)]), eb.and([eb("holder_company_id", "=", companyId), eb("company_id", "in", ids)])])).execute(),
    q.selectFrom("supplier_invites").select("claimed_company_id as id").where("company_id", "=", companyId).where("claimed_company_id", "in", ids).execute(),
    q.selectFrom("vouches").select(["from_company_id", "to_company_id"]).where("state", "=", "confirmed")
      .where((eb) => eb.or([eb.and([eb("from_company_id", "=", companyId), eb("to_company_id", "in", ids)]), eb.and([eb("to_company_id", "=", companyId), eb("from_company_id", "in", ids)])])).execute(),
    q.selectFrom("shortlist_items as i").innerJoin("shortlists as s", "s.id", "i.shortlist_id").select("i.company_id as id").where("s.company_id", "=", companyId).where("i.company_id", "in", ids).execute(),
    q.selectFrom("synergy_added").select("added_company_id as id").where("owner_company_id", "=", companyId).where("added_company_id", "in", ids).where("removed_at", "is", null).execute(),
  ]);
  for (const r of [...added, ...met]) if (r.id) out.set(r.id, "added");
  for (const r of vouched) out.set(r.from_company_id === companyId ? r.to_company_id : r.from_company_id, "vouched");
  for (const r of brought) if (r.id) out.set(r.id, "brought");
  for (const r of worked) out.set(r.company_id === companyId ? r.holder_company_id! : r.company_id, "worked");
  return out;
}

/** linksTo for a page: how each company on a shortlist is linked to the viewer's company (the Market's shortlist, Checklist 49.7). */
export async function linksOf(viewer: Viewer, ids: string[]): Promise<Record<string, Link>> {
  if (!viewer?.companyId || !ids.length) return {};
  return Object.fromEntries(await linksTo(db(), viewer.companyId, ids));
}

/** The companies the owner already knows that this job may be offered to privately (step 5): linked to the owner (linksTo, which counts the
 *  people it added through Synergy), active, not the owner's own, working in the job's field (they said so on their record, delivered
 *  settled work in it, or Synergy found them able to do work the owner needs in it), holding a checked licence
 *  when the field needs one, and whose contact rule lets an offer in. Strongest link first, then score; at most KNOWN_MAX. */
export async function knownFor(q: Q, companyId: string, fieldId: string): Promise<{ id: string; name: string; link: Link }[]> {
  const linked = await q.selectFrom("companies as c").select(["c.id", "c.name", "c.score"])
    .where("c.state", "=", "active").where("c.id", "<>", companyId).where("c.demo", "=", false)
    .where(sql<boolean>`(exists (select 1 from jobs w where w.state in ('confirmed', 'paid') and ((w.company_id = ${companyId} and w.holder_company_id = c.id) or (w.holder_company_id = ${companyId} and w.company_id = c.id)))
      or exists (select 1 from supplier_invites si where si.company_id = ${companyId} and si.claimed_company_id = c.id)
      or exists (select 1 from vouches v where v.state = 'confirmed' and ((v.from_company_id = ${companyId} and v.to_company_id = c.id) or (v.to_company_id = ${companyId} and v.from_company_id = c.id)))
      or exists (select 1 from shortlist_items i join shortlists s on s.id = i.shortlist_id where s.company_id = ${companyId} and i.company_id = c.id)
      or exists (select 1 from synergy_added a where a.owner_company_id = ${companyId} and a.added_company_id = c.id and a.removed_at is null))`)
    .where(sql<boolean>`(exists (select 1 from company_fields cf where cf.company_id = c.id and cf.field_id = ${fieldId} and cf.kind = 'worked')
      or exists (select 1 from jobs d where d.holder_company_id = c.id and d.field_id = ${fieldId} and d.state in ('confirmed', 'paid'))
      or exists (select 1 from synergy_links l where l.kind = 'skills' and l.field_id = ${fieldId} and l.from_company_id = c.id and l.to_company_id = ${companyId}))`)
    .orderBy("c.score", (o) => o.desc().nullsLast()).orderBy("c.name").limit(40).execute();
  if (!linked.length) return [];
  const kind = await licenceOf(q, fieldId);
  const links = await linksTo(q, companyId, linked.map((c) => c.id));
  const rank: Record<Link, number> = { worked: 0, brought: 1, vouched: 2, added: 3 };
  const out: { id: string; name: string; link: Link }[] = [];
  for (const c of [...linked].sort((a, b) => rank[links.get(a.id) ?? "added"] - rank[links.get(b.id) ?? "added"])) {
    if (out.length >= KNOWN_MAX) break;
    if (!(await licenceChecked(q, c.id, kind))) continue;
    if (!(await mayWrite(q as Tx, companyId, c.id)).ok) continue;
    out.push({ id: c.id, name: c.name, link: links.get(c.id) ?? "added" });
  }
  return out;
}

/** A company's routing settings and its team with the fields each works in, for Settings. Its own company only. */
export async function routingOf(viewer: Viewer) {
  if (!viewer?.companyId) return null;
  const c = await db().selectFrom("companies").select(["route_team_first", "route_known_first", "route_moves_on"]).where("id", "=", viewer.companyId).executeTakeFirst();
  if (!c) return null;
  const team = await db().selectFrom("memberships as m").innerJoin("persons as p", "p.id", "m.person_id").select(["p.id", "p.name", "p.email", "m.role", "m.works_in"])
    .where("m.company_id", "=", viewer.companyId).where("m.removed_at", "is", null).orderBy("p.name").execute();
  return { teamFirst: c.route_team_first, knownFirst: c.route_known_first, movesOn: c.route_moves_on, team: team.map((t) => ({ personId: t.id, name: t.name ?? t.email, role: t.role, worksIn: t.works_in })) };
}

/** A job's route, for its owner and the companies it is offered to: the step, the wait, what comes next, who it is offered to now, the
 *  supplier invitations sent and the licence it needs. Null for anybody else, and for a job posted before routing. */
export async function routeOfJob(jobId: string, viewer: Viewer) {
  if (!viewer?.companyId) return null;
  const j = await db().selectFrom("jobs as j").innerJoin("fields as f", "f.id", "j.field_id").leftJoin("persons as tp", "tp.id", "j.team_person_id")
    .select(["j.id", "j.company_id", "j.state", "j.field_id", "j.route", "j.route_next", "j.route_until", "j.route_moves_on", "j.route_waiting_at", "j.route_held", "j.team_person_id", "j.team_taken_at", "j.society_id", "f.name as field_name", "f.requires_licence_kind", "tp.name as team_person_name"])
    .where("j.id", "=", jobId).executeTakeFirst();
  if (!j) return null;
  const owner = j.company_id === viewer.companyId;
  const invited = owner ? null : await db().selectFrom("job_invitations").select("id").where("job_id", "=", jobId).where("company_id", "=", viewer.companyId).where("state", "in", ["sent", "accepted"]).executeTakeFirst();
  if (!owner && !invited) return null;
  const [offered, suppliers, team] = owner ? await Promise.all([
    db().selectFrom("job_invitations as i").innerJoin("companies as c", "c.id", "i.company_id").select(["c.name", "c.handle", "i.state"]).where("i.job_id", "=", jobId).where("i.state", "in", ["sent", "accepted"]).orderBy("i.created_at").execute(),
    db().selectFrom("supplier_invites").select(["id", "email", "name", "created_at", "expires_at", "claimed_at", "withdrawn_at"]).where("job_id", "=", jobId).orderBy("created_at", "desc").limit(10).execute(),
    j.route === "team" ? teamInField(db(), j.company_id, j.field_id) : Promise.resolve([]),
  ]) : [[], [], []];
  return { ...j, owner, offered, suppliers, team };
}
export type JobRouteView = NonNullable<Awaited<ReturnType<typeof routeOfJob>>>;

/** Jobs of a company whose wait is over with nobody taking them, waiting on the owner (the to-do list and Home read this). */
export async function routeWaitingOf(companyId: string, limit = 20) {
  return db().selectFrom("jobs").select(["id", "code", "title", "route", "route_next", "route_waiting_at", "project_id"])
    .where("company_id", "=", companyId).where("state", "=", "open").where("route_waiting_at", "is not", null).orderBy("route_waiting_at").limit(limit).execute();
}

/** A supplier invitation as whoever holds the link meets it: the job, the company that invited them, and whether it still works. */
export async function supplierInviteByToken(token: string) {
  if (!/^[A-Za-z0-9_-]{10,200}$/.test(token)) return null;
  const r = await db().selectFrom("supplier_invites as s").innerJoin("jobs as j", "j.id", "s.job_id").innerJoin("companies as c", "c.id", "s.company_id").innerJoin("fields as f", "f.id", "j.field_id")
    .select(["s.id", "s.email", "s.name", "s.expires_at", "s.claimed_at", "s.claimed_company_id", "s.withdrawn_at", "j.id as job_id", "j.code", "j.title", "j.price", "j.currency", "j.deadline", "j.state", "c.name as company_name", "f.name as field_name", "f.requires_licence_kind"])
    .where("s.token_hash", "=", sha256(token)).executeTakeFirst();
  if (!r) return null;
  const state = r.withdrawn_at ? "withdrawn" : r.claimed_at ? "claimed" : r.state !== "open" ? "gone" : new Date(r.expires_at) <= new Date() ? "expired" : "open";
  return { ...r, linkState: state as "open" | "claimed" | "withdrawn" | "gone" | "expired" };
}
