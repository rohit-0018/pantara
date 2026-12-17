// Claims and vouches, read (Checklist 84-88; design/56). Every claim comes back with its strongest mark and who or what gave it; a
// confirmation with no checkable link comes back as "a contact says". Visibility: a claim is read wherever the record it sits on may be read
// (records/queries recordFor decides that); here only live claims leave, and a declined ask reads as still waiting to whoever asked.
import { sql, type Kysely } from "kysely";
import type { DB } from "@/core/db/types";
import { db } from "@/core/db/client";
import { faceSql } from "@/core/faces";
import { markOf, registerOnly, FALSE_VOUCH_DAYS, MARK_WORDS, OFFICIAL_WORDS, LINK_WORDS, type Mark, type Link } from "@/core/claims";
import { personCheckedSql } from "@/core/claims-sql";

type Q = Kysely<DB>;

/** Whom a person is "checked at": a company on Pantara they are on with their identity check passed, or a company named in one of their
 *  claims that is checked officially (a work email there, a register). Each as the company's id when it is on Pantara, and its name. */
async function checkedAt(q: Q, personId: string): Promise<{ ids: Set<string>; names: Set<string> }> {
  const [on, claims] = await Promise.all([
    q.selectFrom("memberships as m").innerJoin("companies as c", "c.id", "m.company_id").select(["c.id", "c.name"]).where("m.person_id", "=", personId).where("m.removed_at", "is", null)
      .where(personCheckedSql(personId)).execute(),
    q.selectFrom("claims").select(["org_company_id", "org_name"]).where("person_id", "=", personId).where("state", "=", "live").where("official_by", "is not", null).execute(),
  ]);
  const ids = new Set<string>([...on.map((o) => o.id), ...claims.flatMap((c) => (c.org_company_id ? [c.org_company_id] : []))]);
  const names = new Set<string>([...on.map((o) => o.name.toLowerCase()), ...claims.flatMap((c) => (c.org_name ? [c.org_name.toLowerCase()] : []))]);
  return { ids, names };
}
const meets = (a: { ids: Set<string>; names: Set<string> }, b: { ids: Set<string>; names: Set<string> }) => [...a.ids].some((x) => b.ids.has(x)) || [...a.names].some((x) => b.names.has(x));

/** The link that lets this voucher know the claim (item 86), strongest first: a receipt between their company and the claim's, the voucher
 *  checked at the company the claim is about, or both checked at the same company. Null: a contact, whose word changes no mark. */
export async function linkFor(q: Q, voucher: { personId: string; companyId: string }, claim: { company_id: string; person_id: string | null; org_company_id: string | null; org_name: string | null }): Promise<Link | null> {
  const receipt = await q.selectFrom("jobs").select("id").where("state", "in", ["confirmed", "paid"]).where("decided_by_operator", "=", false)
    .where((eb) => eb.or([eb.and([eb("company_id", "=", voucher.companyId), eb("holder_company_id", "=", claim.company_id)]), eb.and([eb("company_id", "=", claim.company_id), eb("holder_company_id", "=", voucher.companyId)])]))
    .limit(1).executeTakeFirst();
  if (receipt) return "receipt";
  const mine = await checkedAt(q, voucher.personId);
  if ((claim.org_company_id && mine.ids.has(claim.org_company_id)) || (claim.org_name && mine.names.has(claim.org_name.toLowerCase()))) return "at_company";
  // the person the claim is about; a company page's claim is about the company, so its people stand for it
  const theirs = claim.person_id ? [claim.person_id] : (await q.selectFrom("memberships").select("person_id").where("company_id", "=", claim.company_id).where("removed_at", "is", null).execute()).map((m) => m.person_id);
  for (const p of theirs) {
    const at = await checkedAt(q, p);
    // their own current company is the claim's company: that is "your own company", never a shared one
    at.ids.delete(claim.company_id); mine.ids.delete(claim.company_id);
    if (meets(mine, at)) return "same_company";
  }
  return null;
}

/** The person may not vouch until this date: a claim they confirmed was proven false within the last year (item 87). */
export async function barredUntil(personId: string, q: Q = db()): Promise<Date | null> {
  const r = await q.selectFrom("vouches").select(sql<Date | null>`max(proven_false_at)`.as("at")).where("offered_by_person_id", "=", personId).where("proven_false_at", "is not", null).executeTakeFirst();
  if (!r?.at) return null;
  const until = new Date(new Date(r.at).getTime() + FALSE_VOUCH_DAYS * 86400_000);
  return until > new Date() ? until : null;
}

export type Voice = { id: string; name: string; companyName: string; handle: string; face: string | null; howKnown: string | null; link: Link | null; linkWords: string | null; at: Date | null; mine: boolean };
export type ClaimView = {
  id: string; line: string; kind: string; card: string; orgName: string | null; orgHandle: string | null; fromYear: number | null; toYear: number | null;
  source: "said" | "imported"; importedFrom: string | null; personId: string | null;
  mark: Mark; markWords: string; /** who or what gave the mark, in words: "the register (Companies House 0123)", "Ana Ruiz and 2 others" */ by: string | null;
  official: { by: string; ref: string | null; at: Date | null } | null; receipt: { code: string; title: string; client: string } | null;
  confirmations: Voice[]; contacts: Voice[]; registerOnly: boolean;
};

/** The live claims on a record: the company page's (`personId` null) or one person's card, each with its mark and who gave it. `viewer` is
 *  the reading person, so "you confirmed this" reads true. */
export async function claimsOn(companyId: string, personId: string | null, viewerPersonId: string | null = null, q: Q = db()): Promise<ClaimView[]> {
  const rows = await q.selectFrom("claims as c").leftJoin("companies as oc", "oc.id", "c.org_company_id").leftJoin("jobs as j", (jn) => jn.onRef("j.id", "=", "c.receipt_job_id").on("j.state", "in", ["confirmed", "paid"]))
    .leftJoin("companies as jc", "jc.id", "j.company_id")
    .select(["c.id", "c.line", "c.kind", "c.card", "c.org_name", "oc.handle as org_handle", "c.from_year", "c.to_year", "c.source", "c.imported_from", "c.person_id", "c.official_by", "c.official_ref", "c.official_at", "j.code as job_code", "j.title as job_title", "jc.name as job_client", "c.created_at"])
    .where("c.company_id", "=", companyId).where("c.state", "=", "live").where((eb) => (personId ? eb("c.person_id", "=", personId) : eb("c.person_id", "is", null)))
    .orderBy(sql`c.to_year is not null`).orderBy(sql`coalesce(c.to_year, 9999)`, "desc").orderBy(sql`coalesce(c.from_year, 0)`, "desc").orderBy("c.created_at", "desc").execute();
  if (!rows.length) return [];
  const vouches = await q.selectFrom("vouches as v").innerJoin("persons as p", "p.id", "v.offered_by_person_id").innerJoin("companies as vc", "vc.id", "v.from_company_id")
    .select(["v.id", "v.claim_id", "v.how_known", "v.link", "v.confirmed_at", "v.offered_by_person_id", "p.name", "vc.name as company_name", "vc.handle", faceSql("vc.id").as("face")])
    .where("v.claim_id", "in", rows.map((r) => r.id)).where("v.kind", "=", "confirmation").where("v.state", "=", "confirmed").where("v.proven_false_at", "is", null)
    .orderBy("v.confirmed_at").execute();
  return rows.map((r) => {
    const voices: Voice[] = vouches.filter((v) => v.claim_id === r.id).map((v) => ({ id: v.id, name: v.name ?? v.company_name, companyName: v.company_name, handle: v.handle, face: v.face, howKnown: v.how_known,
      link: (v.link as Link | null) ?? null, linkWords: v.link ? LINK_WORDS[v.link as Link] : null, at: v.confirmed_at, mine: !!viewerPersonId && v.offered_by_person_id === viewerPersonId }));
    const confirmations = voices.filter((v) => v.link), contacts = voices.filter((v) => !v.link);
    const reg = registerOnly(r.kind);
    const mark = markOf({ official: !!r.official_by, proven: !!r.job_code, people: confirmations.length > 0, kind: r.kind });
    const by = mark === "official" ? `${OFFICIAL_WORDS[r.official_by!] ?? "an official check"}${r.official_ref ? ` (${r.official_ref})` : ""}`
      : mark === "proven" ? `a job both sides confirmed: ${r.job_code}, for ${r.job_client}`
      : mark === "people" ? `${confirmations[0]!.name}${confirmations.length > 1 ? ` and ${confirmations.length - 1} ${confirmations.length === 2 ? "other" : "others"}` : ""}`
      : r.source === "imported" ? `imported from ${r.imported_from === "cv" ? "a CV" : r.imported_from === "linkedin" ? "LinkedIn" : r.imported_from === "website" ? "their website" : "elsewhere"}` : null;
    return {
      id: r.id, line: r.line, kind: r.kind, card: r.card, orgName: r.org_name, orgHandle: r.org_handle ?? null, fromYear: r.from_year, toYear: r.to_year,
      source: r.source as "said" | "imported", importedFrom: r.imported_from, personId: r.person_id, mark, markWords: MARK_WORDS[mark], by,
      official: r.official_by ? { by: OFFICIAL_WORDS[r.official_by] ?? r.official_by, ref: r.official_ref, at: r.official_at } : null,
      receipt: r.job_code ? { code: r.job_code, title: r.job_title!, client: r.job_client! } : null,
      // a register-only claim lists its vouches as contacts: a vouch can't stand in for the register (item 85)
      confirmations: reg ? [] : confirmations, contacts: reg ? voices : contacts, registerOnly: reg,
    };
  });
}

/** Every live claim of one person, on whichever company record it sits: their own lines, for the page where they manage them. */
export async function claimsOf(personId: string, companyId: string) {
  const [mine, company] = await Promise.all([claimsOn(companyId, personId, personId), claimsOn(companyId, null, personId)]);
  return { mine, company };
}

/** The live recommendations on a record (item 86): praise from someone with a confirmed link, the voucher always named, newest first. A
 *  replaced one is not on the card; the record holds at most 3 a field. */
export async function recommendationsOn(companyId: string, q: Q = db()) {
  return q.selectFrom("vouches as v").innerJoin("persons as p", "p.id", "v.offered_by_person_id").innerJoin("companies as vc", "vc.id", "v.from_company_id").innerJoin("fields as f", "f.id", "v.field_id")
    .leftJoin("persons as tp", "tp.id", "v.to_person_id")
    .select(["v.id", "v.body", "v.year", "v.link", "v.confirmed_at", "v.to_person_id", "tp.name as to_person_name", "p.name as from_person", "vc.name as from_name", "vc.handle as from_handle", faceSql("vc.id").as("from_face"), "f.id as field_id", "f.name as field_name"])
    .where("v.to_company_id", "=", companyId).where("v.kind", "=", "recommendation").where("v.state", "=", "confirmed").orderBy("v.confirmed_at", "desc").execute();
}

/** What a company's people gave: confirmations and recommendations, live or replaced, and any old offer still waiting. */
export async function vouchesBy(companyId: string) {
  const rows = await db().selectFrom("vouches as v").innerJoin("companies as c", "c.id", "v.to_company_id").leftJoin("fields as f", "f.id", "v.field_id").leftJoin("claims as cl", "cl.id", "v.claim_id")
    .select(["v.id", "v.kind", "v.year", "v.state", "v.offered_at", "v.link", "v.proven_false_at", "c.name as to_name", "c.handle as to_handle", faceSql("c.id").as("to_face"), "f.name as field_name", "cl.line as claim_line"])
    .where("v.from_company_id", "=", companyId).where("v.state", "in", ["offered", "ignored", "confirmed", "superseded"]).orderBy("v.offered_at", "desc").execute();
  // an ignored offer reads as still offered: the offerer is never told it was refused (SPEC §Vouches · 4)
  return rows.map((r) => (r.state === "ignored" ? { ...r, state: "offered" as const } : r));
}

/** The vouches one person gave, for their own page: each with the line or the field, and whether it still stands. */
export async function givenBy(personId: string) {
  return db().selectFrom("vouches as v").innerJoin("companies as c", "c.id", "v.to_company_id").leftJoin("claims as cl", "cl.id", "v.claim_id").leftJoin("fields as f", "f.id", "v.field_id")
    .select(["v.id", "v.kind", "v.state", "v.link", "v.how_known", "v.body", "v.confirmed_at", "v.proven_false_at", "c.name as to_name", "c.handle as to_handle", "cl.line as claim_line", "cl.state as claim_state", "f.name as field_name"])
    .where("v.offered_by_person_id", "=", personId).where("v.state", "in", ["confirmed", "superseded"]).orderBy("v.confirmed_at", "desc").limit(100).execute();
}

/** Asks waiting on this person, each filled in: whose line, the line itself, and who asked (item 87). */
export async function asksFor(personId: string) {
  return db().selectFrom("vouch_asks as a").innerJoin("claims as c", "c.id", "a.claim_id").innerJoin("persons as p", "p.id", "a.asker_person_id").innerJoin("companies as ac", "ac.id", "a.asker_company_id")
    .select(["a.id", "a.note", "a.created_at", "c.id as claim_id", "c.line", "c.kind", "c.org_name", "c.from_year", "c.to_year", "p.name as asker_name", "ac.name as asker_company", "ac.handle as asker_handle"])
    .where("a.to_person_id", "=", personId).where("a.state", "=", "open").where("c.state", "=", "live").orderBy("a.created_at", "desc").execute();
}

/** What this person asked of others. A declined ask reads as still waiting: declining is private (item 87). */
export async function asksBy(personId: string) {
  const rows = await db().selectFrom("vouch_asks as a").innerJoin("claims as c", "c.id", "a.claim_id").innerJoin("persons as p", "p.id", "a.to_person_id").innerJoin("companies as tc", "tc.id", "a.to_company_id")
    .select(["a.id", "a.state", "a.correction", "a.how_known", "a.created_at", "a.decided_at", "c.line", "c.id as claim_id", "p.name as to_name", "tc.name as to_company", "tc.handle as to_handle"])
    .where("a.asker_person_id", "=", personId).where("a.state", "<>", "withdrawn").orderBy("a.created_at", "desc").limit(100).execute();
  return rows.map((r) => (r.state === "declined" ? { ...r, state: "open" as const, decided_at: null } : r));
}

/** Who on Pantara could confirm a claim (item 85): people with their own line at the same company, in overlapping years, and the people on
 *  that company's account; never the claim's own person, nobody on the claim's company, nobody already asked or confirming. */
export async function suggestionsFor(claimId: string, limit = 5) {
  const c = await db().selectFrom("claims").select(["id", "company_id", "person_id", "org_name", "org_company_id", "from_year", "to_year", "kind"]).where("id", "=", claimId).executeTakeFirst();
  if (!c || registerOnly(c.kind) || (!c.org_name && !c.org_company_id)) return [];
  const from = c.from_year ?? 1950, to = c.to_year ?? 2100;
  const rows = await db().selectFrom("persons as p").innerJoin("memberships as m", (jn) => jn.onRef("m.person_id", "=", "p.id").on("m.removed_at", "is", null)).innerJoin("companies as co", "co.id", "m.company_id")
    .select(["p.id", "p.name", "co.id as company_id", "co.name as company_name", "co.handle"]).distinctOn("p.id")
    .where("co.id", "<>", c.company_id).where("co.state", "=", "active").$if(!!c.person_id, (q) => q.where("p.id", "<>", c.person_id!))
    .where((eb) => eb.or([
      ...(c.org_company_id ? [eb("co.id", "=", c.org_company_id)] : []),
      eb.exists(eb.selectFrom("claims as o").select("o.id").whereRef("o.person_id", "=", "p.id").where("o.state", "=", "live").where("o.id", "<>", c.id)
        .where((x) => x.or([...(c.org_company_id ? [x("o.org_company_id", "=", c.org_company_id)] : []), ...(c.org_name ? [x(sql<string>`lower(o.org_name)`, "=", c.org_name.toLowerCase())] : [])]))
        .where(sql<boolean>`coalesce(o.from_year, 1950) <= ${to} and coalesce(o.to_year, 2100) >= ${from}`)),
    ]))
    .where((eb) => eb.not(eb.exists(eb.selectFrom("vouch_asks as a").select("a.id").where("a.claim_id", "=", c.id).whereRef("a.to_person_id", "=", "p.id").where("a.state", "in", ["open", "declined", "confirmed", "corrected"]))))
    .where((eb) => eb.not(eb.exists(eb.selectFrom("vouches as v").select("v.id").where("v.claim_id", "=", c.id).whereRef("v.offered_by_person_id", "=", "p.id").where("v.state", "=", "confirmed"))))
    .orderBy("p.id").limit(limit).execute();
  return rows.map((r) => ({ personId: r.id, name: r.name ?? r.company_name, companyName: r.company_name, handle: r.handle }));
}

/** Confirmed jobs this company did or paid for, newest first: what a "Proven on Pantara" claim may point at. */
export async function receiptsOf(companyId: string) {
  return db().selectFrom("jobs as j").innerJoin("companies as p", "p.id", "j.company_id").leftJoin("companies as h", "h.id", "j.holder_company_id")
    .select(["j.id", "j.code", "j.title", "p.name as client", "h.name as worker", "j.company_id"])
    .where((eb) => eb.or([eb("j.holder_company_id", "=", companyId), eb("j.company_id", "=", companyId)])).where("j.state", "in", ["confirmed", "paid"]).where("j.decided_by_operator", "=", false)
    .orderBy("j.confirmed_at", "desc").limit(50).execute();
}

/** For the register checks at /ops/claims: the live claims only a register can mark, and raises said closed, not checked yet. */
export async function claimsToCheck() {
  return db().selectFrom("claims as c").innerJoin("companies as co", "co.id", "c.company_id").leftJoin("persons as p", "p.id", "c.person_id")
    .select(["c.id", "c.line", "c.kind", "c.org_name", "c.from_year", "c.to_year", "c.created_at", "co.name as company", "co.handle", "p.name as person"])
    .where("c.state", "=", "live").where("c.official_by", "is", null).where("c.kind", "in", ["licence", "directorship", "investment"])
    .orderBy("c.created_at").limit(200).execute();
}

/** One claim with whose it is, for the acts. */
export async function claimRow(q: Q, id: string, lock = false) {
  const base = q.selectFrom("claims").selectAll().where("id", "=", id);
  return (lock ? base.forUpdate() : base).executeTakeFirst();
}

/** The person's check passed, so their vouch can count (item 87: a new account with no checks counts for nothing). */
export async function voucherChecked(personId: string): Promise<boolean> {
  const r = await db().selectNoFrom(personCheckedSql(personId).as("ok")).executeTakeFirst();
  return !!r?.ok;
}

/** Whether a voucher has a confirmed link to a record, for recommending it (item 86: only someone with a confirmed link). */
export async function recommendLink(q: Q, voucher: { personId: string; companyId: string }, toCompanyId: string, toPersonId: string | null): Promise<Link | null> {
  return linkFor(q, voucher, { company_id: toCompanyId, person_id: toPersonId, org_company_id: null, org_name: null });
}

/** For a record's Vouch menu: whether this person, acting for their company, has the confirmed link a recommendation needs, read now. */
export async function canRecommend(personId: string, companyId: string, toCompanyId: string): Promise<Link | null> {
  if (companyId === toCompanyId) return null;
  return recommendLink(db(), { personId, companyId }, toCompanyId, null);
}
