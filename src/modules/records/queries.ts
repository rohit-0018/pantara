// The record read, resolver-driven (SPEC §A company record, §How a record looks · U1, U2, U3, U6).
import { cache } from "react";
import { sql } from "kysely";
import { deliverySql } from "@/core/settled";
import { demoConfirmer } from "@/core/trust";
import { db } from "@/core/db/client";
import type { Actor } from "@/core/session";
import { viewerKindFor, visibilityOf, visible, type ViewerKind, type Audience, type VisibilityMap } from "@/core/visibility";
import { computeScore, scoreSplit, type Components } from "./score";
import { sectionOrder } from "./schema";
import { realJob } from "@/modules/jobs/queries";
import { readableItems, type SocialCard } from "@/modules/accounts/cards";

export type RecordView = NonNullable<Awaited<ReturnType<typeof recordRead>>>;

/** The company behind a handle for this viewer, and what the viewer may see of it: the first step of recordFor and recordHead. */
async function companyFor(handle: string, viewer: Actor | null, previewAs?: ViewerKind | null) {
  let company = await db().selectFrom("companies").selectAll().where("handle", "=", handle).executeTakeFirst();
  let redirectedFrom: string | null = null;
  if (!company) {
    const h = await db().selectFrom("handle_history").select("company_id").where("old_handle", "=", handle).executeTakeFirst();
    if (!h) return null;
    company = await db().selectFrom("companies").selectAll().where("id", "=", h.company_id).executeTakeFirstOrThrow();
    redirectedFrom = handle;
  }
  const kind = await viewerKindFor(db(), viewer, company.id, previewAs);
  const self = kind === "self" || kind === "operator";
  // a restricted company is still a company its counterparties deal with: members read it (the state says so); the public does not.
  // Leaving the directory takes a company out of the directory and search only; its record still opens by its address to whoever its
  // field rules allow (SPEC §How a record looks · 7 is a listing choice, apart from what a record shows; walkthrough B19)
  const listed = company.state === "active" || (company.state === "restricted" && kind !== "public");
  if (!self && !listed) return null;
  const map = await visibilityOf(db(), company.id);
  const can = (f: Parameters<typeof visible>[1]) => visible(kind, f, map, company.score_audience as Audience);
  return { company, redirectedFrom, kind, self, map, can };
}

/** The people on a record, each with the cards the viewer may read: the work side when the company attaches personal profiles, and the
 *  social side when its owner posted it, item by item as its owner allows (accounts/cards.ts). An item the viewer may not read never leaves here.
 *  Nobody reads the "only me" items on a record, the owner included: the record shows what others see; Settings shows the whole card. */
async function profilesFor(owners: { id: string; name: string | null; headline: string | null; bio: string | null; role: string }[], work: boolean, kind: ViewerKind) {
  const cards = owners.length ? await db().selectFrom("social_cards").select(["person_id", "line", "hobbies", "causes", "charities", "goals", "place", "shown"])
    .where("person_id", "in", owners.map((o) => o.id)).where("posted_at", "is not", null).execute() : [];
  const byPerson = new Map(cards.map((c) => [c.person_id, readableItems(c as SocialCard, c.shown, kind === "public" ? "guest" : "member")]));
  return owners.map((o) => {
    const social = byPerson.get(o.id) ?? {};
    return { ...o, headline: work ? o.headline : null, bio: work ? o.bio : null, social: Object.keys(social).length ? social : null };
  }).filter((o) => o.headline || o.bio || o.social);
}

/** What a shared link says of a record: the stranger's view of its name and one line, without reading the whole record (25 F-11). */
export const recordHead = cache(async (handle: string) => {
  const r = await companyFor(handle, null, null);
  if (!r) return null;
  const c = r.company;
  return { name: c.name, demo: c.demo, in_directory: c.in_directory, headline: r.can("headline") ? c.headline : null, trade: r.can("trade") ? c.trade : null, location: r.can("location") ? c.location : null };
});

/** null means "not found for this viewer". Fields the viewer may not see are absent (null), never blanked client-side.
 *  Kept for the request (React cache), so a page and its metadata asking the same read it once (25 F-11). */
export const recordFor = cache(recordRead);
async function recordRead(handle: string, viewer: Actor | null, previewAs?: ViewerKind | null) {
  const found = await companyFor(handle, viewer, previewAs);
  if (!found) return null;
  const { company, redirectedFrom, kind, self, map, can } = found;
  const [fields, people, documents, licences, deliveries, pins, hidden, sections, social, owners, vouches, views, viewOpt, history, tallyAccepted] = await Promise.all([
    db().selectFrom("company_fields as cf").innerJoin("fields as f", "f.id", "cf.field_id").select(["f.id", "f.name", "f.hue_room", "f.hue_deep", "cf.kind"]).where("cf.company_id", "=", company.id).orderBy("f.position").execute(),
    db().selectFrom("memberships").select((eb) => eb.fn.countAll<number>().as("n")).where("company_id", "=", company.id).where("removed_at", "is", null).executeTakeFirst(),
    db().selectFrom("documents as d").innerJoin("files as fl", "fl.id", "d.file_id").select(["d.id", "d.kind", "d.title", "d.issued_by", "d.valid_until", "d.created_at", "d.file_id", "fl.mime", "fl.bytes"]).where("d.company_id", "=", company.id).orderBy("d.created_at", "desc").execute(),
    db().selectFrom("licences as l").leftJoin("persons as p", "p.id", "l.confirmed_by_person_id").select(["l.id", "l.kind", "l.number", "l.confirmed_at", "l.document_id", "p.name as confirmed_by_name",
      // the company the confirmer acted for; a row from before that was kept reads the confirmer's first company
      sql<string | null>`(select x.name from companies x where x.id = coalesce(l.confirmed_by_company_id, (select m.company_id from memberships m where m.person_id = l.confirmed_by_person_id order by m.removed_at is not null, m.created_at limit 1)))`.as("confirmed_by_company"),
      // a demonstration company's confirmation is marked and, on a real company, not counted (26 C-3)
      sql<boolean>`exists (select 1 from companies dx where dx.demo and (dx.id = l.confirmed_by_company_id or (l.confirmed_by_company_id is null and dx.id in (select dm.company_id from memberships dm where dm.person_id = l.confirmed_by_person_id))))`.as("confirmed_by_demo")]).where("l.company_id", "=", company.id).orderBy("l.created_at").execute(),
    db().selectFrom("jobs as j").innerJoin("companies as poster", "poster.id", "j.company_id").innerJoin("fields as f", "f.id", "j.field_id")
      .leftJoin("confirmations as c", (jn) => jn.onRef("c.job_id", "=", "j.id").onRef("c.by_company_id", "=", "j.company_id")).leftJoin("persons as signer", "signer.id", "c.by_person_id")
      .select(["j.id", "j.code", "j.title", "j.price", "j.currency", "j.confirmed_at", "j.paid_at", "j.state", "poster.name as poster_name", "poster.handle as poster_handle", "f.name as field_name", "f.hue_room", "f.hue_deep", "signer.name as signer_name", sql<boolean>`j.demo or poster.demo`.as("demo")])
      .where("j.holder_company_id", "=", company.id).where("j.state", "in", ["confirmed", "paid"])
      .where("j.decided_by_operator", "=", false) // the wall is work the poster counter-signed; an operator-decided dispute is not (0024)
      .orderBy("j.confirmed_at", "desc").limit(200).execute(),
    db().selectFrom("record_pins").select(["job_id", "position"]).where("company_id", "=", company.id).execute(),
    db().selectFrom("record_hidden_jobs").select("job_id").where("company_id", "=", company.id).execute(),
    db().selectFrom("record_sections").select(["section", "position", "shown"]).where("company_id", "=", company.id).orderBy("position").execute(),
    db().selectFrom("social_links").select(["id", "kind", "url"]).where("company_id", "=", company.id).execute(),
    db().selectFrom("memberships as m").innerJoin("persons as p", "p.id", "m.person_id").select(["p.id", "p.name", "p.headline", "p.bio", "m.role"]).where("m.company_id", "=", company.id).where("m.removed_at", "is", null).where("m.role", "in", ["owner", "manager"]).orderBy("m.created_at").execute(),
    db().selectFrom("vouches as v").innerJoin("companies as o", "o.id", "v.from_company_id").innerJoin("fields as f", "f.id", "v.field_id").select(["v.id", "v.year", "v.confirmed_at", "o.name as from_name", "o.handle as from_handle", "f.name as field_name"]).where("v.to_company_id", "=", company.id).where("v.state", "=", "confirmed").orderBy("v.confirmed_at", "desc").execute(),
    db().selectFrom("record_views").select([sql<number>`count(*)`.as("n"), sql<string[]>`array_remove(array_agg(distinct country), null)`.as("countries")]).where("company_id", "=", company.id).where("at", ">", new Date(Date.now() - 30 * 86400_000)).executeTakeFirst(),
    db().selectFrom("record_view_opt").select("show_viewers").where("company_id", "=", company.id).executeTakeFirst(),
    db().selectFrom("score_history as h").leftJoin("events as e", "e.id", "h.cause_event_id").select(["h.at", "h.score", "h.components", "h.cause_event_id", "e.name as cause_name", "e.data as cause_data"]).where("h.company_id", "=", company.id).orderBy("h.at", "desc").orderBy("h.id", "desc").limit(60).execute(),
    db().selectFrom("jobs").select(sql<number>`count(*)`.as("n")).where("holder_company_id", "=", company.id).where("state", "in", ["accepted", "delivered", "confirmed", "paid", "disputed", "handed_back"])
      .$if(!company.demo, (q) => q.where(realJob)).executeTakeFirst(), // Figure 5: jobs this company took on, ever; a real company's tallies count no demo job (24 E-8)
  ]);
  const hiddenIds = new Set(hidden.map((h) => h.job_id));
  const pinPos = new Map(pins.map((p) => [p.job_id, p.position]));
  // a demo job shows with its mark but never counts toward a real company's figures, as pulse() counts none (24 E-8)
  const counted = company.demo ? deliveries : deliveries.filter((d) => !d.demo);
  const party = (d: { poster_handle: string }) => self || (!!viewer?.companyHandle && d.poster_handle === viewer.companyHandle);
  const visibleDeliveries = deliveries
    .filter((d) => self || !hiddenIds.has(d.id) || (kind === "counterparty" && viewer?.companyId && d.poster_handle === viewer.companyHandle))
    // the person who counter-signed is named to the two sides only; anyone else reads the poster company (24 E-8)
    .map(({ signer_name, ...d }) => ({ ...d, demo: !!d.demo || company.demo, price: BigInt(d.price), signed_by: (party(d) ? signer_name : null) ?? d.poster_name, pinned: pinPos.has(d.id), hidden: hiddenIds.has(d.id) }))
    .sort((a, b) => (pinPos.has(a.id) ? pinPos.get(a.id)! : 99) - (pinPos.has(b.id) ? pinPos.get(b.id)! : 99));
  const components = company.score_components as Components;
  const detail = self || company.score_detail === "full";
  // concentration: the share of confirmed deliveries with the single largest counterparty (computed, never hideable)
  const byPoster = new Map<string, number>();
  for (const d of counted) byPoster.set(d.poster_handle, (byPoster.get(d.poster_handle) ?? 0) + 1);
  const concentration = counted.length ? Math.max(...byPoster.values()) / counted.length : 0;
  const order = sectionOrder(sections); // computed sections come back shown whatever is stored, for every path that reads the record
  return {
    company: {
      id: company.id, handle: company.handle, name: company.name, kind: company.kind, state: company.state, created_at: company.created_at, demo: company.demo, in_directory: company.in_directory,
      trade: can("trade") ? company.trade : null, location: can("location") ? company.location : null, size: can("size") ? company.size : null,
      description: can("description") ? company.description : null, headline: can("headline") ? company.headline : null, summary: can("summary") ? company.summary : null,
      logo_file_id: can("logo") ? company.logo_file_id : null, photo_file_id: can("photo") ? company.photo_file_id : null, personal_profile_attached: company.personal_profile_attached, score_audience: company.score_audience, score_detail: company.score_detail,
    },
    viewerKind: kind, redirectedFrom, map, visibility: map as VisibilityMap,
    // how the score is made (its parts and every change) goes to others only when the company shows it; the company always reads its own (0047)
    score: can("score") ? { value: company.score, components: detail ? components : null } : null,
    scoreHistory: can("score") && detail ? history.map((h) => ({ ...h, components: h.components as Components })) : [],
    fields: can("fields") ? fields : [], people: Number(people?.n ?? 0),
    documents: can("documents") ? documents : [], licences: can("licences") ? licences : [],
    deliveries: visibleDeliveries, deliveriesTotal: counted.length, concentration,
    tallies: { delivered: counted.length, accepted: Number(tallyAccepted?.n ?? 0), failed: components?.delivery?.failures ?? 0 },
    social: can("social") ? social : [],
    profiles: await profilesFor(owners, can("personal_profile") && company.personal_profile_attached, kind),
    vouches: can("vouches") ? vouches : [],
    views: self && viewOpt?.show_viewers ? { n: Number(views?.n ?? 0), countries: views?.countries ?? [] } : null,
    sections: order,
  };
}

export async function credentialByToken(token: string) {
  const c = await db().selectFrom("credentials as c").innerJoin("companies as co", "co.id", "c.company_id").select(["c.id", "c.company_id", "c.fields", "c.created_at", "c.expires_at", "c.revoked_at", "co.handle", "co.name", "co.score", "co.score_components", "co.state", "co.kind", "co.demo"]).where("c.token", "=", token).executeTakeFirst();
  if (!c) return null;
  const status = c.revoked_at ? "revoked" : c.expires_at && c.expires_at < new Date() ? "expired" : c.state !== "active" ? "company-inactive" : "valid";
  // a revoked, expired or inactive credential shows its status and whose it is, never the live record: revoking must stop the facts (24 A-5)
  const fields = status === "valid" ? c.fields as string[] : [];
  const none = Promise.resolve(null);
  const [deliveries, cfields, licences, checks] = await Promise.all([
    !fields.includes("deliveries") ? none : db().selectFrom("jobs").select((eb) => eb.fn.countAll<number>().as("n")).where("holder_company_id", "=", c.company_id).where(deliverySql()).executeTakeFirst(), // the record's count (0024, 24 E-8, 26 Q-12)
    !fields.includes("fields") ? [] : db().selectFrom("company_fields as cf").innerJoin("fields as f", "f.id", "cf.field_id").select("f.name").where("cf.company_id", "=", c.company_id).where("cf.kind", "=", "worked").execute(),
    !fields.includes("licences") ? [] : db().selectFrom("licences").select(["kind", "number", "confirmed_at", demoConfirmer.as("by_demo")]).where("company_id", "=", c.company_id).where("confirmed_at", "is not", null).orderBy("created_at").execute(), // marked as the record marks it (27 S-11)
    // "identity" is the person check of somebody on the account (as the score reads it), and for a company its entity check beside it
    // (walkthrough B5: it printed only the entity check, never the person's)
    !fields.includes("identity") ? [] : db().selectFrom("identity_checks as ic").select(["ic.kind", "ic.checked_at"]).where("ic.state", "=", "passed").where((eb) => eb.or([
      eb.and([eb("ic.kind", "=", "entity"), eb("ic.company_id", "=", c.company_id)]),
      eb.and([eb("ic.kind", "=", "person"), eb("ic.person_id", "in", eb.selectFrom("memberships").select("person_id").where("company_id", "=", c.company_id).where("removed_at", "is", null))]),
    ])).orderBy("ic.checked_at").execute(),
  ]);
  const passed = (k: string) => checks.find((x) => x.kind === k)?.checked_at ?? null;
  const comp = c.score_components as Partial<Components> | null;
  return {
    status, handle: c.handle, name: c.name, kind: c.kind, issuedAt: c.created_at, expiresAt: c.expires_at, checkedAt: new Date(),
    facts: {
      ...(fields.includes("name") ? { name: c.name } : {}),
      // the part of the score that rests on what the company says about itself, so the page can say so rather than claim it is all confirmed
      ...(fields.includes("score") ? { score: c.score, scoreSelfStated: comp?.identity && comp.profile ? scoreSplit({ identity: comp.identity, profile: comp.profile }).said : comp?.profile?.points ?? 0 } : {}), // the record's own split (26 C-8)
      ...(fields.includes("deliveries") ? { deliveries: Number(deliveries?.n ?? 0) } : {}),
      ...(fields.includes("fields") ? { fields: cfields.map((f) => f.name) } : {}),
      ...(fields.includes("licences") ? { licences: licences.map((l) => `${l.kind.toUpperCase()} ${l.number}${l.by_demo && !c.demo ? " · a demonstration company's confirmation, not counted" : ""}`) } : {}),
      ...(fields.includes("identity") ? { identity: { personPassedAt: passed("person"), entityPassedAt: c.kind === "individual" ? undefined : passed("entity") } } : {}),
    },
  };
}
export type CheckedCredential = NonNullable<Awaited<ReturnType<typeof credentialByToken>>>;

export async function credentialsOf(companyId: string) {
  return db().selectFrom("credentials").select(["id", "token", "fields", "created_at", "expires_at", "revoked_at"]).where("company_id", "=", companyId).orderBy("created_at", "desc").execute();
}

/** The CVs the joining wizard saved (onboarding-who.ts), on the person's own account only: a shared company's documents are nobody's CV. */
export async function cvsOf(companyId: string) {
  return db().selectFrom("documents as d").innerJoin("files as f", "f.id", "d.file_id").innerJoin("companies as c", "c.id", "d.company_id").select(["d.id", "d.file_id", "d.created_at", "f.bytes"])
    .where("d.company_id", "=", companyId).where("c.kind", "=", "individual").where("d.kind", "=", "other").where("d.title", "=", "CV").orderBy("d.created_at", "desc").execute();
}

/** Whether this person may confirm a licence: the act needs their own passed identity check (acts/documents.ts confirmLicence). */
export async function personCheckPassed(personId: string): Promise<boolean> {
  return !!(await db().selectFrom("identity_checks").select("id").where("person_id", "=", personId).where("kind", "=", "person").where("state", "=", "passed").executeTakeFirst());
}

export async function licencesToConfirm(personId: string) {
  // licences declared by other companies that this verified person could confirm
  return db().selectFrom("licences as l").innerJoin("companies as c", "c.id", "l.company_id").select(["l.id", "l.kind", "l.number", "c.name", "c.handle"]).where("l.confirmed_at", "is", null)
    .where(sql<boolean>`not exists (select 1 from memberships m where m.person_id = ${personId} and m.company_id = l.company_id and m.removed_at is null)`).orderBy("l.created_at", "desc").limit(50).execute();
}

/** The home card: the score, how much counter-signed work stands behind it, and what went wrong (the record's own failure tally). */
export async function recordSummary(companyId: string) {
  const c = await db().selectFrom("companies").select(["score", "score_components", "demo"]).where("id", "=", companyId).executeTakeFirst();
  const d = await db().selectFrom("jobs").select([sql<number>`count(*)`.as("n"), sql<number>`count(distinct company_id)`.as("c")]).where("holder_company_id", "=", companyId)
    .where(deliverySql()).executeTakeFirst(); // counter-signed real work; a demo company counts its own (0024, 24 E-8, 26 Q-12)
  const failed = (c?.score_components as Components | undefined)?.delivery?.failures ?? 0;
  // where the score has been over the last 90 days, from its own history (the prototype's dial showed a range it made up; this one is kept)
  const since = new Date(Date.now() - 90 * 86_400_000);
  const h = await db().selectFrom("score_history").select([sql<number | null>`min(score)`.as("lo"), sql<number | null>`max(score)`.as("hi")]).where("company_id", "=", companyId).where("at", ">=", since).executeTakeFirst();
  const score = c?.score ?? 0;
  const range = h?.lo !== null && h?.lo !== undefined ? { lo: Math.min(Number(h.lo), score), hi: Math.max(Number(h.hi), score) } : null;
  return { score, confirmed: Number(d?.n ?? 0), counterparties: Number(d?.c ?? 0), failed, range: range && range.lo !== range.hi ? range : null };
}

/** A new member's first steps on Home, each from the row that decides it; the description counts as the score counts it (40+ characters). */
export async function firstSteps(personId: string, companyId: string) {
  const [co, field, check] = await Promise.all([
    db().selectFrom("companies").select(["description", "location"]).where("id", "=", companyId).executeTakeFirst(),
    db().selectFrom("company_fields").select("field_id").where("company_id", "=", companyId).limit(1).executeTakeFirst(),
    db().selectFrom("identity_checks").select("state").where("kind", "=", "person").where("person_id", "=", personId).where("state", "in", ["started", "passed"])
      .orderBy(sql`state = 'passed'`, "desc").limit(1).executeTakeFirst(),
  ]);
  return { identity: (check?.state ?? null) as "started" | "passed" | null, description: (co?.description?.trim().length ?? 0) >= 40, location: !!co?.location?.trim(), fields: !!field };
}

/** score.ts run now, read-only: for one's own record before its first count, so the steps to raise it can be shown. Never stored here. */
export async function liveComponents(companyId: string): Promise<Components> {
  return (await computeScore(db(), companyId)).components;
}
