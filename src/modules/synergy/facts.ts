// What the Synergy engine reads for every member and business (Checklist Part 6 item 89), in bulk, for the background job: only what each
// lets other members see. A record line kept from members (record_visibility: counterparties or nobody), a card line set to "Only me", a
// score the company shows to nobody, a job in a society or a private room: none of them is read. A project's plan rows and Pantara AI's gaps
// are read as private needs, so a link that comes from them is its owner's alone until they reveal it (95.2). Nothing about who someone is
// (age, gender, ethnicity, religion, photos) is selected here: persons are read for their id, name, timezone and card lines only.
import { sql } from "kysely";
import type { Db, Tx } from "@/core/db/client";
import { trustOf, investorTier } from "@/core/trust";
import { stageOfRaise, DEFAULT_WEIGHTS, type Facts, type Need, type PersonCard, type Taxonomy, type Weights, type FactorKey } from "./factors";

type Q = Db | Tx;
const MAX = 20_000;
/** A record line any member may read: no row (public) or public or members. */
const memberLine = (field: string) => sql<boolean>`not exists (select 1 from record_visibility rv where rv.company_id = c.id and rv.field = ${field} and rv.audience not in ('public', 'members'))`;
/** A card line open to members: anyone or members, with the card's own default. */
const cardOpen = (col: string, key: string, dflt: string) => sql<boolean>`coalesce(${sql.ref(col)}->>${key}, ${dflt}) in ('anyone', 'members')`;
const CHEQUE_MIN: Record<string, bigint> = { lt50k: 0n, "50k-250k": 5_000_000n, "250k-1m": 25_000_000n, "1m-10m": 100_000_000n, gt10m: 1_000_000_000n };
const CHEQUE_LABEL: Record<string, string> = { lt50k: "cheques under £50k", "50k-250k": "£50k–£250k cheques", "250k-1m": "£250k–£1m cheques", "1m-10m": "£1m–£10m cheques", gt10m: "cheques over £10m" };

/** The weights an operator set, over the defaults. */
export async function weightsOf(q: Q): Promise<Weights> {
  const rows = await q.selectFrom("synergy_factors").select(["key", "weight"]).execute();
  const w = { ...DEFAULT_WEIGHTS };
  for (const r of rows) if (r.key in w) w[r.key as FactorKey] = Number(r.weight);
  return w;
}

/** The supply map, the fields each industry needs, the complement pairs and the names, as the pure rules read them. */
export async function taxonomyOf(q: Q): Promise<Taxonomy> {
  const [inds, brackets, fields, supply, needs, complements] = await Promise.all([
    q.selectFrom("industries").select(["id", "name", "bracket_id"]).execute(),
    q.selectFrom("industry_brackets").select(["id", "name"]).execute(),
    q.selectFrom("fields").select(["id", "name"]).execute(),
    q.selectFrom("supply_map").select(["seller", "buyer", "weight", "why"]).where("weight", ">", "0").execute(),
    q.selectFrom("industry_field_needs").select(["industry", "field_id", "weight"]).where("weight", ">", "0").execute(),
    q.selectFrom("complement_pairs").select(["a", "b", "weight", "why"]).where("weight", ">", "0").execute(),
  ]);
  const names = new Map([...inds.map((i) => [i.id, i.name] as const), ...brackets.map((b) => [b.id, b.name] as const)]);
  const bracket = new Map(inds.map((i) => [i.id, i.bracket_id]));
  const fieldNames = new Map(fields.map((f) => [f.id, f.name]));
  return {
    industryName: (id) => names.get(id) ?? id, fieldName: (id) => fieldNames.get(id) ?? id, bracketOf: (id) => bracket.get(id) ?? id,
    supply: supply.map((r) => ({ seller: r.seller, buyer: r.buyer, weight: Number(r.weight), why: r.why })),
    needs: needs.map((r) => ({ industry: r.industry, fieldId: r.field_id, weight: Number(r.weight) })),
    complements: complements.map((r) => ({ a: r.a, b: r.b, weight: Number(r.weight), why: r.why })),
  };
}

const push = <K, V>(m: Map<K, V[]>, k: K, v: V) => { const l = m.get(k); if (l) l.push(v); else m.set(k, [v]); };
const add = <K, V>(m: Map<K, Set<V>>, k: K, v: V) => { const s = m.get(k); if (s) s.add(v); else m.set(k, new Set([v])); };

/** Every active business's facts, as members may see them. */
export async function factsOf(q: Q): Promise<Map<string, Facts>> {
  const cos = await q.selectFrom("companies as c").select(["c.id", "c.name", "c.handle", "c.demo", "c.hide_connections",
    sql<string | null>`case when ${memberLine("location")} then c.location end`.as("city"),
    sql<string | null>`case when ${memberLine("size")} then c.size end`.as("size"),
    sql<number | null>`case when c.score_audience in ('public', 'members') then c.score end`.as("score"),
    sql<boolean>`${memberLine("fields")}`.as("fields_open"), sql<boolean>`${memberLine("vouches")}`.as("vouches_open"),
    sql<string | null>`(select p.timezone from memberships m join persons p on p.id = m.person_id where m.company_id = c.id and m.removed_at is null and m.role = 'owner' and p.deleted_at is null order by m.created_at limit 1)`.as("timezone")])
    .where("c.state", "=", "active").orderBy("c.id").limit(MAX).execute();
  const ids = cos.map((c) => c.id);
  if (!ids.length) return new Map();
  const [industries, cfields, members, avail, done, jobs, plans, ideas, rooms, claims, worked, vouches, follows, added, contacts, offers, prefs, cards, raises] = await Promise.all([
    q.selectFrom("company_industries as ci").innerJoin("industries as i", "i.id", "ci.industry_id").select(["ci.company_id", "ci.industry_id", "i.bracket_id", "ci.main"]).orderBy("ci.main", "desc").execute(),
    q.selectFrom("company_fields").select(["company_id", "field_id", "kind"]).execute(),
    q.selectFrom("memberships as m").innerJoin("persons as p", "p.id", "m.person_id").select(["m.company_id", "m.person_id", "m.works_in", "m.role"]).where("m.removed_at", "is", null).where("p.deleted_at", "is", null).execute(),
    q.selectFrom("availability").select(["company_id", "fields"]).where("available", "=", true).execute(),
    q.selectFrom("jobs").select(["holder_company_id", "field_id", sql<number>`count(*)::int`.as("n")]).where("state", "in", ["confirmed", "paid"]).where("decided_by_operator", "=", false).where("holder_company_id", "is not", null).groupBy(["holder_company_id", "field_id"]).execute(),
    // open work any member may read: the Market's and members' jobs, never a society's or a private room's
    q.selectFrom("jobs").select(["id", "code", "company_id", "field_id", "title", "price", "currency"]).where("state", "=", "open").where("visibility", "in", ["public", "members"]).where("field_id", "not in", ["CP", "IT"]).orderBy("created_at", "desc").limit(MAX).execute(),
    q.selectFrom("studio_plans").select(["id", "company_id", "rows"]).where("project_id", "is not", null).where("state", "not in", ["cancelled", "refused"]).orderBy("updated_at", "desc").limit(MAX).execute(),
    q.selectFrom("project_ideas as i").innerJoin("projects as p", "p.id", "i.project_id").select(["i.id", "p.company_id", "i.field_id", "i.row_title"]).where("i.state", "in", ["open", "waiting"]).limit(MAX).execute(),
    q.selectFrom("society_members as m").innerJoin("societies as s", "s.id", "m.society_id").select(["m.company_id", "s.id", "s.name"]).where("m.left_at", "is", null).where("m.removed_at", "is", null).execute(),
    q.selectFrom("claims").select(["company_id", "org_name", "org_company_id"]).where("state", "=", "live").where("kind", "in", ["role", "work"]).where("org_name", "is not", null).execute(),
    q.selectFrom("jobs").select(["company_id", "holder_company_id", sql<number>`count(*)::int`.as("n")]).where("state", "in", ["confirmed", "paid"]).where("holder_company_id", "is not", null).groupBy(["company_id", "holder_company_id"]).execute(),
    q.selectFrom("vouches").select(["from_company_id", "to_company_id", "kind", "field_id"]).where("state", "=", "confirmed").where("ended_at", "is", null).where("proven_false_at", "is", null).execute(),
    q.selectFrom("topic_follows").select(["company_id", "topic"]).where("topic", "like", "company:%").execute(),
    q.selectFrom("synergy_added").select(["owner_company_id", "added_company_id"]).where("added_company_id", "is not", null).where("removed_at", "is", null).execute(),
    q.selectFrom("crm_contacts").select(["company_id", "linked_company_id"]).where("linked_company_id", "is not", null).execute(),
    q.selectFrom("work_offers as o").leftJoin("work_cards as w", "w.person_id", "o.person_id").select(["o.person_id", "o.title"]).where(cardOpen("w.shown", "sells", "anyone")).orderBy("o.position").execute(),
    q.selectFrom("onboarding_preferences as op").leftJoin("work_cards as w", "w.person_id", "op.person_id").select(["op.person_id", "op.sectors", "op.min_job_minor", "op.min_job_currency", "op.intents", "op.fund_industries", "op.fund_stages", "op.cheque_band", sql<boolean>`${cardOpen("w.shown", "sells", "anyone")}`.as("sells_open")]).execute(),
    q.selectFrom("social_cards as s").innerJoin("persons as p", "p.id", "s.person_id")
      .select(["s.person_id", "p.name", "p.email",
        sql<string[]>`case when ${cardOpen("s.shown", "looking", "members")} then s.looking_for else '{}'::text[] end`.as("looking_for"),
        sql<boolean>`s.cofounding and ${cardOpen("s.shown", "cofounding", "members")}`.as("cofounding"),
        sql<boolean>`s.join_something and ${cardOpen("s.shown", "building", "members")}`.as("join_something"),
        sql<string | null>`case when ${cardOpen("s.shown", "building", "members")} then s.building end`.as("building"),
        sql<string | null>`case when ${cardOpen("s.shown", "offer", "members")} then s.offer end`.as("offer"),
        sql<string[]>`case when ${cardOpen("s.shown", "style", "members")} then s.work_roles else '{}'::text[] end`.as("work_roles"),
        sql<string | null>`case when ${cardOpen("s.shown", "style", "members")} then s.setting end`.as("setting"),
        sql<string[]>`case when ${cardOpen("s.shown", "places", "members")} then s.places else '{}'::text[] end`.as("places")])
      .where("s.posted_at", "is not", null).where("p.deleted_at", "is", null).execute(),
    q.selectFrom("jobs").select(["id", "code", "company_id", "title", "description", "price", "currency"]).where("field_id", "=", "CP").where("state", "=", "open").where("visibility", "in", ["public", "members"]).orderBy("created_at", "desc").execute(),
  ]);

  const f = new Map<string, Facts>();
  for (const c of cos) f.set(c.id, {
    id: c.id, name: c.name, handle: c.handle, demo: c.demo, industries: [], brackets: [], works: new Set(), sells: [], needs: [], smallest: null,
    city: c.city?.trim() || null, timezone: c.timezone, size: c.size, score: c.score === null ? null : Number(c.score), confirmed: 0,
    societies: new Map(), pastCompanies: new Set(), known: new Map(), hidesConnections: c.hide_connections, recommendedIn: new Map(), raise: null, investor: null, people: [],
  });
  const open = new Map(cos.map((c) => [c.id, { fields: c.fields_open, vouches: c.vouches_open }]));
  for (const r of industries) { const x = f.get(r.company_id); if (!x) continue; if (!x.industries.includes(r.industry_id)) x.industries.push(r.industry_id); if (!x.brackets.includes(r.bracket_id)) x.brackets.push(r.bracket_id); }
  for (const r of cfields) {
    const x = f.get(r.company_id); if (!x || !open.get(r.company_id)?.fields) continue;
    if (r.kind === "worked") x.works.add(r.field_id);
    else if (r.kind === "wanted") x.needs.push({ fieldId: r.field_id, source: "wanted", sourceId: null, title: null, price: null, currency: null, private: false });
  }
  const companyOf = new Map<string, string[]>(); // a person's companies, their own (individual) one first
  for (const m of members) { push(companyOf, m.person_id, m.company_id); const x = f.get(m.company_id); if (x && m.role !== "viewer") for (const w of m.works_in) x.works.add(w); }
  for (const a of avail) { const x = f.get(a.company_id); if (x) for (const w of a.fields ?? []) x.works.add(w); }
  for (const d of done) { const x = f.get(d.holder_company_id!); if (x) { x.works.add(d.field_id); x.confirmed += Number(d.n); } }
  for (const j of jobs) { const x = f.get(j.company_id); if (x && x.needs.length < 40) x.needs.push({ fieldId: j.field_id, source: "job", sourceId: j.id, title: j.title.slice(0, 80), price: BigInt(j.price), currency: j.currency, private: false }); }
  for (const p of plans) {
    const x = f.get(p.company_id); if (!x) continue;
    const rows = (Array.isArray(p.rows) ? p.rows : []) as { fieldId?: string; title?: string; postedJobId?: string | null; by?: string; price?: string | null; currency?: string; capital?: string | null }[];
    for (const r of rows) {
      if (!r?.fieldId || r.postedJobId || r.by === "ai" || r.by === "you" || r.capital || x.needs.length >= 60) continue;
      x.needs.push({ fieldId: r.fieldId, source: "plan", sourceId: p.id, title: (r.title ?? "").slice(0, 80) || null, price: r.price ? BigInt(r.price) : null, currency: r.currency ?? null, private: true });
    }
  }
  for (const i of ideas) { const x = f.get(i.company_id); if (x && x.needs.length < 70) x.needs.push({ fieldId: i.field_id, source: "idea", sourceId: i.id, title: i.row_title.slice(0, 80), price: null, currency: null, private: true }); }
  for (const r of rooms) f.get(r.company_id)?.societies.set(r.id, r.name);
  for (const cl of claims) { const x = f.get(cl.company_id); if (x && cl.org_name && cl.org_company_id !== x.id && cl.org_name.toLowerCase() !== x.name.toLowerCase()) x.pastCompanies.add(cl.org_name.trim()); }
  const knowSet = (a: string, b: string, how: string) => { const x = f.get(a); if (x && a !== b && f.has(b) && !x.known.has(b)) x.known.set(b, how); };
  for (const w of worked) { const how = `Worked together on ${w.n === 1 ? "a job" : `${w.n} jobs`}`; knowSet(w.company_id, w.holder_company_id!, how); knowSet(w.holder_company_id!, w.company_id, how); }
  for (const v of vouches) {
    const how = v.kind === "recommendation" ? "One recommended the other" : "One vouched for the other";
    knowSet(v.from_company_id, v.to_company_id, how); knowSet(v.to_company_id, v.from_company_id, how);
    if (v.kind === "recommendation" && v.field_id && open.get(v.to_company_id)?.vouches) { const x = f.get(v.to_company_id); if (x) x.recommendedIn.set(v.field_id, (x.recommendedIn.get(v.field_id) ?? 0) + 1); }
  }
  for (const a of added) { knowSet(a.owner_company_id, a.added_company_id!, "One added the other"); knowSet(a.added_company_id!, a.owner_company_id, "One added the other"); }
  for (const c of contacts) { knowSet(c.company_id, c.linked_company_id!, "In each other's contacts"); }
  for (const t of follows) { const b = t.topic.slice("company:".length); knowSet(t.company_id, b, "One follows the other"); }
  const personOf = new Map<string, Facts>();
  for (const [pid, list] of companyOf) { const x = f.get(list[0]!); if (x) personOf.set(pid, x); }
  for (const o of offers) { const x = personOf.get(o.person_id); if (x && x.sells.length < 6) x.sells.push(o.title.slice(0, 80)); }
  const investors = new Set<string>();
  for (const p of prefs) {
    const x = personOf.get(p.person_id); if (!x) continue;
    for (const s of p.sectors) x.works.add(s);
    if (p.min_job_minor !== null && p.sells_open && !x.smallest) x.smallest = { minor: BigInt(p.min_job_minor), currency: p.min_job_currency ?? "GBP" };
    if (p.intents.includes("fund")) investors.add(x.id);
  }
  // an investor's focus is used only once the company is an accepted investor (the investor check passed and an investor plan held)
  for (const id of investors) {
    const x = f.get(id)!;
    const [t, tier] = await Promise.all([trustOf(q as Db, null, id), investorTier(q as Db, id)]);
    if (!t.investorPassed || !tier) continue;
    const mine = prefs.filter((p) => personOf.get(p.person_id)?.id === id && p.intents.includes("fund"));
    const band = mine.find((p) => p.cheque_band)?.cheque_band ?? null;
    x.investor = { industries: [...new Set(mine.flatMap((p) => p.fund_industries))], stages: [...new Set(mine.flatMap((p) => p.fund_stages))], chequeMin: band ? CHEQUE_MIN[band] ?? null : null, chequeLabel: band ? CHEQUE_LABEL[band] ?? null : null };
  }
  for (const r of raises) { const x = f.get(r.company_id); if (x && !x.raise) x.raise = { jobId: r.id, code: r.code, title: r.title, price: BigInt(r.price), currency: r.currency, stage: stageOfRaise(`${r.title} ${r.description}`) }; }
  for (const s of cards) {
    const x = personOf.get(s.person_id); if (!x) continue;
    const card: PersonCard = { personId: s.person_id, name: s.name ?? s.email.split("@")[0]!, lookingFor: s.looking_for, cofounding: s.cofounding, joinSomething: s.join_something, offer: s.offer, building: s.building, workRoles: s.work_roles, places: s.places, setting: s.setting };
    if (card.lookingFor.length || card.cofounding || card.joinSomething || card.offer) x.people.push(card);
  }
  return f;
}

export type { Need };

/** Which other businesses are worth weighing against `s`: the ones it knows, shares a society with, whose industry the map joins to its
 *  own, who work in what it needs or need what it works in, investors and raisers, and people with a card. Bounded, nearest first. */
export function candidatesFor(s: Facts, idx: Index, cap = 400): string[] {
  const out = new Set<string>();
  const take = (ids: Iterable<string> | undefined) => { if (!ids) return; for (const id of ids) { if (out.size >= cap) return; if (id !== s.id) out.add(id); } };
  take(s.known.keys());
  for (const room of s.societies.keys()) take(idx.rooms.get(room));
  for (const nd of s.needs) if (nd.source !== "industry") take(idx.workers.get(nd.fieldId));
  for (const w of s.works) take(idx.needers.get(w));
  for (const i of [...s.industries, ...s.brackets]) { for (const j of idx.sellsTo.get(i) ?? []) take(idx.inIndustry.get(j)); for (const j of idx.buysFrom.get(i) ?? []) take(idx.inIndustry.get(j)); for (const j of idx.pairs.get(i) ?? []) take(idx.inIndustry.get(j)); }
  if (s.investor) take(idx.raisers); if (s.raise) take(idx.investors);
  if (s.people.length) take(idx.people);
  for (const w of s.works) take(idx.industryNeeders.get(w));
  return [...out];
}

export type Index = {
  rooms: Map<string, Set<string>>; workers: Map<string, Set<string>>; needers: Map<string, Set<string>>; industryNeeders: Map<string, Set<string>>;
  inIndustry: Map<string, Set<string>>; sellsTo: Map<string, string[]>; buysFrom: Map<string, string[]>; pairs: Map<string, string[]>;
  investors: Set<string>; raisers: Set<string>; people: Set<string>;
};
/** The inverted lists candidatesFor reads, built once a run. */
export function indexOf(all: Map<string, Facts>, t: Taxonomy): Index {
  const idx: Index = { rooms: new Map(), workers: new Map(), needers: new Map(), industryNeeders: new Map(), inIndustry: new Map(), sellsTo: new Map(), buysFrom: new Map(), pairs: new Map(), investors: new Set(), raisers: new Set(), people: new Set() };
  const needsOf = new Map<string, string[]>(); for (const n of t.needs) push(needsOf, n.industry, n.fieldId);
  for (const x of all.values()) {
    for (const r of x.societies.keys()) add(idx.rooms, r, x.id);
    for (const w of x.works) add(idx.workers, w, x.id);
    for (const n of x.needs) add(idx.needers, n.fieldId, x.id);
    for (const i of [...x.industries, ...x.brackets]) { add(idx.inIndustry, i, x.id); for (const fId of needsOf.get(i) ?? []) add(idx.industryNeeders, fId, x.id); }
    if (x.investor) idx.investors.add(x.id); if (x.raise) idx.raisers.add(x.id); if (x.people.length) idx.people.add(x.id);
  }
  for (const s of t.supply) { push(idx.sellsTo, s.seller, s.buyer); push(idx.buysFrom, s.buyer, s.seller); }
  for (const p of t.complements) { push(idx.pairs, p.a, p.b); push(idx.pairs, p.b, p.a); }
  return idx;
}
