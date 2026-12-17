// The Synergy engine's judgement (Checklist Part 6 items 89-92, 95; design/59): from what two members or businesses let others see, the
// links between them, each with which way it runs, its reasons in plain words and how strong it is. Pure: the facts are read in facts.ts,
// the links kept by jobs.ts, so every rule here is tested without a database. Nothing about who someone is enters: there is no field for
// age, gender, ethnicity, religion or a photo in Facts, and none may become a factor (PROTECTED, checked by a test).

export const LINK_KINDS = ["supply", "skills", "complement", "money", "people", "intro", "shared"] as const;
export type LinkKind = (typeof LINK_KINDS)[number];
export const PEOPLE_ROLES = ["cofounder", "mentor", "collaborator"] as const;
export type PeopleRole = (typeof PEOPLE_ROLES)[number];

/** Every factor, with its starting weight. The weights live in `synergy_factors` (an operator changes them on /ops/synergy); these are
 *  what the seed writes and what counts when a row is missing. */
export const FACTORS = [
  { key: "supply", label: "One sells what the other buys", weight: 32, about: "From the supply map: their industry sells to yours, or yours to theirs." },
  { key: "skills", label: "One can do work the other has open or will need", weight: 30, about: "A field of work one works in and the other has an open job, a plan or a need in." },
  { key: "complement", label: "Same customers, different products", weight: 22, about: "From the complement pairs: partners who can send each other customers." },
  { key: "money", label: "What an investor backs, and a company raising", weight: 34, about: "Shown only to accepted investors, in the Capital tab." },
  { key: "people", label: "Co-founder, mentor or collaborator fit", weight: 26, about: "From the Pantara Life cards each person posted." },
  { key: "intro", label: "Two people you know who should meet", weight: 20, about: "Read from your own connections, never through someone who hid theirs." },
  { key: "known", label: "Already know each other", weight: 14, about: "Worked together, vouched, recommended, share a society, or one added the other." },
  { key: "recommended", label: "Recommended by people for it", weight: 6, about: "Live recommendations in the field: they count here, never in the trust score." },
  { key: "proof", label: "Their record and trust score", weight: 10, about: "Confirmed work and the trust score, as the record shows them to members." },
  { key: "shared_society", label: "In the same society", weight: 8, about: "Both members of one society." },
  { key: "shared_past_company", label: "Worked at the same company", weight: 9, about: "Both name the same company in their lines." },
  { key: "shared_city", label: "In the same place", weight: 6, about: "The same city or area on the record." },
  { key: "shared_field", label: "Work in the same field", weight: 5, about: "Both work in one field of work." },
  { key: "shared_timezone", label: "Close in time", weight: 3, about: "Working hours that overlap." },
  { key: "size_fit", label: "Size and stage fit", weight: 5, about: "A job at or above their smallest job; a raise inside an investor's cheque size and stage." },
  { key: "result_bonus", label: "Led to something before", weight: 15, about: "A link that led to an introduction, a paid job or a deal counts more next time." },
  { key: "useful_bonus", label: "Marked useful", weight: 8, about: "Members marked links of this kind useful." },
  { key: "strong_at", label: "Strong enough to send an alert", weight: 60, about: "Links at or above this strength send an alert; the rest wait in the Links list." },
  { key: "receipts_learn", label: "How fast receipts move the supply map", weight: 20, about: "Each paid job between two industries moves their weight by this share." },
] as const;
export type FactorKey = (typeof FACTORS)[number]["key"];
export type Weights = Record<FactorKey, number>;
export const DEFAULT_WEIGHTS = Object.fromEntries(FACTORS.map((f) => [f.key, f.weight])) as Weights;

/** Words that name who someone is rather than what they do. No factor, and no fact the engine reads, may carry one (Checklist 95.3). */
export const PROTECTED = ["age", "birth", "gender", "sex", "ethnic", "race", "religio", "faith", "photo", "picture", "face", "nationality", "marital", "disab", "pregnan", "orientation"] as const;
/** The facts the engine reads, by name, so a test can hold them to PROTECTED. */
export const FACT_NAMES = [
  "industries", "brackets", "works", "sells", "needs", "smallest", "city", "timezone", "size", "score", "confirmed", "societies", "pastCompanies", "known",
  "hidesConnections", "recommendedIn", "raise", "investor", "people", "lookingFor", "cofounding", "joinSomething", "offer", "workRoles", "places", "setting", "building",
] as const;

export type Need = {
  fieldId: string; source: "job" | "plan" | "idea" | "wanted" | "industry"; sourceId: string | null; title: string | null;
  /** the job's price, for the smallest-job fit */ price: bigint | null; currency: string | null;
  /** from a project only its company sees: the link is that company's to reveal */ private: boolean;
};
export type PersonCard = {
  personId: string; name: string; lookingFor: string[]; cofounding: boolean; joinSomething: boolean; offer: string | null; building: string | null;
  workRoles: string[]; places: string[]; setting: string | null;
};
export type Raise = { jobId: string; code: string; title: string; price: bigint; currency: string; stage: string | null };
export type InvestorFocus = { industries: string[]; stages: string[]; chequeMin: bigint | null; chequeLabel: string | null };
export type Facts = {
  id: string; name: string; handle: string; demo: boolean;
  /** sub-bracket ids, the main one first */ industries: string[]; brackets: string[];
  works: Set<string>; sells: string[]; needs: Need[];
  smallest: { minor: bigint; currency: string } | null;
  city: string | null; timezone: string | null; size: string | null;
  /** the trust score as members may see it; null when the record keeps it from them */ score: number | null; confirmed: number;
  societies: Map<string, string>; pastCompanies: Set<string>;
  /** companies this one knows, and how */ known: Map<string, string>;
  hidesConnections: boolean;
  recommendedIn: Map<string, number>;
  raise: Raise | null; investor: InvestorFocus | null; people: PersonCard[];
};
export type Taxonomy = {
  industryName: (id: string) => string; fieldName: (id: string) => string; bracketOf: (id: string) => string;
  supply: { seller: string; buyer: string; weight: number; why: string }[];
  needs: { industry: string; fieldId: string; weight: number }[];
  complements: { a: string; b: string; weight: number; why: string }[];
};

export type Reason = { factor: FactorKey; says: string; points: number };
export type Draft = {
  kind: LinkKind; role: PeopleRole | null; from: string; to: string; fromPerson: string | null; toPerson: string | null; via: string | null; forCo: string | null;
  mutual: boolean; reasons: Reason[]; known: boolean; fieldId: string | null; industryId: string | null;
  sourceType: "job" | "plan" | "idea" | "raise" | "card" | "offer" | "profile" | null; sourceId: string | null; privateTo: string | null;
};

/** What a link's facts sum to, as a strength out of 100: rises quickly at first and flattens, so many weak reasons never beat one strong one
 *  by much. `learn` multiplies it: what came of links before. */
export function strengthOf(reasons: Reason[], learn = 1): number {
  const sum = reasons.reduce((t, r) => t + r.points, 0) * learn;
  return Math.max(0, Math.min(100, Math.round(100 * (1 - Math.exp(-sum / 45)))));
}
/** The top three reasons, strongest first, as stored and shown (Checklist 95.1). */
export const topReasons = (reasons: Reason[]) => [...reasons].sort((a, b) => b.points - a.points).slice(0, 3);
/** The key that keeps a link the same row as it is worked out again. */
export const keyOf = (d: Pick<Draft, "kind" | "from" | "to" | "via" | "forCo" | "role">) => `${d.kind}:${d.from}:${d.to}:${d.via ?? ""}:${d.forCo ?? ""}${d.role ? `:${d.role}` : ""}`;

const n = (k: number, one: string, many = `${one}s`) => `${k} ${k === 1 ? one : many}`;
const inOf = (f: Facts) => new Set([...f.industries, ...f.brackets]);
const blank = (x: Partial<Draft> & Pick<Draft, "kind" | "from" | "to">): Draft => ({
  role: null, fromPerson: null, toPerson: null, via: null, forCo: null, mutual: false, reasons: [], known: false, fieldId: null, industryId: null, sourceType: null, sourceId: null, privateTo: null, ...x,
});
const STAGE_WORDS: [RegExp, string][] = [[/pre-?seed/i, "Pre-seed"], [/\bseed\b/i, "Seed"], [/series\s*a\b/i, "Series A"], [/series\s*b\b/i, "Series B"], [/growth/i, "Growth"], [/pre-?ipo/i, "Pre-IPO"]];
/** A raise's stage, from the words its owner wrote (a raise has no stage field): "Seed round for…" is Seed. */
export function stageOfRaise(text: string): string | null { for (const [re, s] of STAGE_WORDS) if (re.test(text)) return s; return null; }

/** Reasons that hold for every link between the two, whatever its kind: they already know each other, and the ground they share. */
export function groundOf(a: Facts, b: Facts, t: Taxonomy, w: Weights): { reasons: Reason[]; known: boolean; grounds: number } {
  const r: Reason[] = [];
  const how = a.known.get(b.id) ?? b.known.get(a.id);
  if (how) r.push({ factor: "known", says: how, points: w.known });
  const rooms = [...a.societies.keys()].filter((s) => b.societies.has(s));
  if (rooms.length) r.push({ factor: "shared_society", says: rooms.length === 1 ? `Both in ${a.societies.get(rooms[0]!)}` : `Both in ${n(rooms.length, "society", "societies")}, ${a.societies.get(rooms[0]!)} first`, points: w.shared_society * Math.min(rooms.length, 2) / 1.5 });
  const past = [...a.pastCompanies].filter((c) => b.pastCompanies.has(c));
  if (past.length) r.push({ factor: "shared_past_company", says: `Both worked at ${past[0]}`, points: w.shared_past_company });
  if (a.city && b.city && a.city.toLowerCase() === b.city.toLowerCase()) r.push({ factor: "shared_city", says: `Both in ${a.city}`, points: w.shared_city });
  const fields = [...a.works].filter((f) => b.works.has(f));
  if (fields.length) r.push({ factor: "shared_field", says: `Both work in ${t.fieldName(fields[0]!)}`, points: w.shared_field });
  if (a.timezone && b.timezone && a.timezone === b.timezone && !(a.city && b.city && a.city.toLowerCase() === b.city.toLowerCase())) r.push({ factor: "shared_timezone", says: "Working hours that overlap", points: w.shared_timezone });
  return { reasons: r, known: !!how, grounds: r.filter((x) => x.factor !== "known" && x.factor !== "shared_timezone").length };
}

/** The helper's own proof, for a link where it helps: its trust score and confirmed work, and recommendations in the field. */
function proofOf(helper: Facts, fieldId: string | null, t: Taxonomy, w: Weights): Reason[] {
  const r: Reason[] = [];
  if (helper.confirmed > 0 || (helper.score ?? 0) > 0) {
    const parts = [helper.score ? `trust score ${helper.score}` : null, helper.confirmed ? `${n(helper.confirmed, "job")} confirmed` : null].filter(Boolean).join(", ");
    r.push({ factor: "proof", says: parts.charAt(0).toUpperCase() + parts.slice(1), points: w.proof * Math.min(1, ((helper.score ?? 0) / 100) * 0.6 + Math.min(helper.confirmed, 10) / 25) });
  }
  const recs = fieldId ? helper.recommendedIn.get(fieldId) ?? 0 : 0;
  if (recs) r.push({ factor: "recommended", says: `${n(recs, "person recommends", "people recommend")} them for ${t.fieldName(fieldId!)}`, points: w.recommended * Math.min(recs, 3) / 2 });
  return r;
}

const NEED_WEIGHT: Record<Need["source"], number> = { job: 1, plan: 0.9, idea: 0.8, wanted: 0.7, industry: 0.45 };
function needWords(nd: Need, t: Taxonomy): string {
  const f = t.fieldName(nd.fieldId);
  switch (nd.source) {
    case "job": return `Has a job open in ${f}${nd.title ? `: ${nd.title}` : ""}`;
    case "plan": return `A plan needs ${f}${nd.title ? `: ${nd.title}` : ""}`;
    case "idea": return `Pantara AI found a gap in ${f}${nd.title ? `: ${nd.title}` : ""}`;
    case "wanted": return `Looking for ${f}`;
    default: return `Businesses like theirs need ${f}`;
  }
}

/** Skills (91.2): `doer` works in a field `needer` has open or will need. One link a direction, from the strongest need; private only when
 *  every need behind it is private. */
export function skillsLink(doer: Facts, needer: Facts, t: Taxonomy, w: Weights): Draft | null {
  const needs = [...needer.needs, ...industryNeeds(needer, t)].filter((nd) => doer.works.has(nd.fieldId));
  if (!needs.length) return null;
  const pub = needs.filter((x) => !x.private);
  const pool = pub.length ? pub : needs;
  const best = [...pool].sort((a, b) => NEED_WEIGHT[b.source] - NEED_WEIGHT[a.source])[0]!;
  const d = blank({ kind: "skills", from: doer.id, to: needer.id, fieldId: best.fieldId, sourceType: best.source === "job" ? "job" : best.source === "plan" ? "plan" : best.source === "idea" ? "idea" : "profile", sourceId: best.sourceId, privateTo: pub.length ? null : needer.id });
  d.reasons.push({ factor: "skills", says: `${needWords(best, t)}; ${doer.name} works in it`, points: w.skills * NEED_WEIGHT[best.source] });
  const more = new Set(pool.map((x) => x.fieldId)).size - 1;
  if (more > 0) d.reasons.push({ factor: "skills", says: `And ${n(more, "more field")} they need that ${doer.name} works in`, points: w.skills * 0.15 * Math.min(more, 3) });
  const offer = doer.sells[0];
  if (offer) d.reasons.push({ factor: "skills", says: `Sells ${offer}`, points: w.skills * 0.1 });
  if (best.price !== null && doer.smallest && best.currency === doer.smallest.currency && doer.smallest.minor > 0n) {
    if (best.price >= doer.smallest.minor) d.reasons.push({ factor: "size_fit", says: "The job is at or above their smallest job", points: w.size_fit });
    else d.reasons.push({ factor: "size_fit", says: "The job is below their smallest job", points: -w.size_fit });
  }
  d.reasons.push(...proofOf(doer, best.fieldId, t, w));
  return d;
}

/** The fields a business's industry usually needs (industry_field_needs), as needs of the weakest kind. */
function industryNeeds(f: Facts, t: Taxonomy): Need[] {
  const mine = inOf(f);
  return t.needs.filter((x) => mine.has(x.industry)).map((x) => ({ fieldId: x.fieldId, source: "industry" as const, sourceId: null, title: null, price: null, currency: null, private: false }));
}

/** Supply (91.1): `seller`'s industry sells to `buyer`'s, by the supply map (a sub-bracket row beats its bracket's). */
export function supplyLink(seller: Facts, buyer: Facts, t: Taxonomy, w: Weights): Draft | null {
  const s = inOf(seller), b = inOf(buyer);
  const rows = t.supply.filter((r) => s.has(r.seller) && b.has(r.buyer)).sort((x, y) => y.weight - x.weight || y.seller.length + y.buyer.length - (x.seller.length + x.buyer.length));
  const best = rows[0];
  if (!best) return null;
  const sellerInd = seller.industries.find((i) => i === best.seller || t.bracketOf(i) === best.seller) ?? best.seller;
  const buyerInd = buyer.industries.find((i) => i === best.buyer || t.bracketOf(i) === best.buyer) ?? best.buyer;
  const d = blank({ kind: "supply", from: seller.id, to: buyer.id, industryId: sellerInd, sourceType: "profile" });
  d.reasons.push({ factor: "supply", says: `${seller.name} is in ${t.industryName(sellerInd)}; ${buyer.name} is in ${t.industryName(buyerInd)}${best.why ? `: ${best.why}` : ""}`, points: w.supply * Math.min(best.weight, 3) / 3 });
  if (seller.sells[0]) d.reasons.push({ factor: "supply", says: `Sells ${seller.sells[0]}`, points: w.supply * 0.1 });
  d.reasons.push(...proofOf(seller, null, t, w));
  return d;
}

/** Same customers, different products (91.3): a complement pair between their industries. Runs both ways. */
export function complementLink(a: Facts, b: Facts, t: Taxonomy, w: Weights): Draft | null {
  const x = inOf(a), y = inOf(b);
  const row = t.complements.filter((p) => (x.has(p.a) && y.has(p.b)) || (x.has(p.b) && y.has(p.a))).sort((p, q) => q.weight - p.weight)[0];
  if (!row) return null;
  const [lo, hi] = a.id < b.id ? [a, b] : [b, a];
  const d = blank({ kind: "complement", from: lo.id, to: hi.id, mutual: true, industryId: row.a, sourceType: "profile" });
  d.reasons.push({ factor: "complement", says: `They can send each other customers${row.why ? `: ${row.why}` : ""}`, points: w.complement * Math.min(row.weight, 3) / 3 });
  return d;
}

/** Money (91.4): what an accepted investor backs, and a company raising. Only ever shown to the investor, in the Capital tab. */
export function moneyLink(investor: Facts, raiser: Facts, t: Taxonomy, w: Weights): Draft | null {
  const focus = investor.investor, raise = raiser.raise;
  if (!focus || !raise) return null;
  const theirs = inOf(raiser);
  const hit = focus.industries.find((i) => theirs.has(i));
  const stage = raise.stage && focus.stages.includes(raise.stage) ? raise.stage : null;
  if (!hit && !(focus.industries.length === 0 && stage)) return null;
  const d = blank({ kind: "money", from: investor.id, to: raiser.id, sourceType: "raise", sourceId: raise.jobId, industryId: hit ?? null });
  if (hit) d.reasons.push({ factor: "money", says: `You back ${t.industryName(hit)}; ${raiser.name} is raising in it (${raise.code})`, points: w.money });
  if (stage) d.reasons.push({ factor: "size_fit", says: `A ${stage} round, a stage you back`, points: w.size_fit * 1.5 });
  else if (raise.stage && focus.stages.length) d.reasons.push({ factor: "size_fit", says: `A ${raise.stage} round, not a stage you named`, points: -w.size_fit });
  if (focus.chequeMin !== null && raise.price >= focus.chequeMin) d.reasons.push({ factor: "size_fit", says: `Big enough for your ${focus.chequeLabel ?? "cheque size"}`, points: w.size_fit });
  d.reasons.push(...proofOf(raiser, null, t, w));
  return d;
}

/** People (91.5): co-founder, mentor or collaborator fit, from the lines each person let members read on their Pantara Life card. The one
 *  who would help is `from`; a co-founder pair where both look is mutual. */
export function peopleLinks(a: Facts, b: Facts, w: Weights): Draft[] {
  const out: Draft[] = [];
  for (const pa of a.people) for (const pb of b.people) {
    const add = (role: PeopleRole, helper: PersonCard, helped: PersonCard, says: string, mutual = false) => {
      const [hf, tf] = helper === pa ? [a, b] : [b, a];
      const d = blank({ kind: "people", role, from: hf.id, to: tf.id, fromPerson: helper.personId, toPerson: helped.personId, mutual, sourceType: "card" });
      d.reasons.push({ factor: "people", says, points: w.people });
      const places = helper.places.filter((p) => helped.places.map((x) => x.toLowerCase()).includes(p.toLowerCase()));
      if (places.length) d.reasons.push({ factor: "shared_city", says: `Both name ${places[0]}`, points: w.shared_city });
      if (helper.setting && helped.setting && (helper.setting === helped.setting || helper.setting === "either" || helped.setting === "either")) d.reasons.push({ factor: "people", says: helper.setting === "remote" || helped.setting === "remote" ? "Both happy to work remotely" : "Both like working the same way", points: w.people * 0.15 });
      const roles = helper.workRoles.filter((r) => !helped.workRoles.includes(r));
      if (role === "cofounder" && roles.length && helped.workRoles.length) d.reasons.push({ factor: "people", says: `${helper.name} likes ${roles[0]}, which ${helped.name} does not cover`, points: w.people * 0.3 });
      out.push(d);
    };
    const open = (p: PersonCard) => p.cofounding || p.joinSomething;
    if (pa.lookingFor.includes("cofounder") && pb.lookingFor.includes("cofounder") && open(pa) && open(pb)) add("cofounder", pa.personId < pb.personId ? pa : pb, pa.personId < pb.personId ? pb : pa, "Both are looking for a co-founder", true);
    else {
      if (pa.lookingFor.includes("cofounder") && open(pb)) add("cofounder", pb, pa, `${pa.name} is looking for a co-founder; ${pb.name} is open to co-founding`);
      if (pb.lookingFor.includes("cofounder") && open(pa)) add("cofounder", pa, pb, `${pb.name} is looking for a co-founder; ${pa.name} is open to co-founding`);
    }
    if (pa.lookingFor.includes("mentor") && pb.lookingFor.includes("mentee")) add("mentor", pb, pa, `${pa.name} is looking for a mentor; ${pb.name} wants someone to mentor`);
    if (pb.lookingFor.includes("mentor") && pa.lookingFor.includes("mentee")) add("mentor", pa, pb, `${pb.name} is looking for a mentor; ${pa.name} wants someone to mentor`);
    if (pa.lookingFor.includes("collaborators") && (pb.offer || pb.lookingFor.includes("collaborators"))) add("collaborator", pb, pa, pb.offer ? `${pa.name} is looking for collaborators; ${pb.name} offers: ${pb.offer.slice(0, 80)}` : "Both are looking for collaborators", !pb.offer && pa.personId < pb.personId);
    else if (pb.lookingFor.includes("collaborators") && pa.offer) add("collaborator", pa, pb, `${pb.name} is looking for collaborators; ${pa.name} offers: ${pa.offer.slice(0, 80)}`);
  }
  // one link a pair of people and role; a mutual collaborator pair found from both sides keeps one
  const seen = new Set<string>();
  return out.filter((d) => { const k = `${d.role}:${[d.fromPerson, d.toPerson].sort().join(":")}`; if (seen.has(k)) return false; seen.add(k); return true; });
}

/** Every link between two businesses, both ways, with the ground they share added to each; a pair with nothing but shared ground on two or
 *  more counts gets a "shared" link of its own (91.7). Investor and raiser are taken from the facts: `a.investor` and `b.raise` (and back). */
export function pairLinks(a: Facts, b: Facts, t: Taxonomy, w: Weights): Draft[] {
  if (a.id === b.id || a.demo !== b.demo) return [];
  const ground = groundOf(a, b, t, w);
  const drafts = [supplyLink(a, b, t, w), supplyLink(b, a, t, w), skillsLink(a, b, t, w), skillsLink(b, a, t, w), complementLink(a, b, t, w), moneyLink(a, b, t, w), moneyLink(b, a, t, w), ...peopleLinks(a, b, w)]
    .filter((d): d is Draft => !!d);
  if (!drafts.length && ground.grounds >= 2) {
    const [lo, hi] = a.id < b.id ? [a, b] : [b, a];
    drafts.push(blank({ kind: "shared", from: lo.id, to: hi.id, mutual: true, sourceType: "profile" }));
  }
  for (const d of drafts) { d.reasons.push(...ground.reasons); d.known = ground.known; }
  return drafts;
}

/** Introductions (91.6) for member `m`: two companies it knows who should meet (a strong link between them and they do not know each other
 *  yet), and someone it knows who can reach a company that does what `m` needs. Never through a company that hid its connections. */
export function introLinks(m: Facts, all: Map<string, Facts>, between: (x: string, y: string) => { strength: number; says: string } | null, t: Taxonomy, w: Weights, cap = 8): Draft[] {
  const out: Draft[] = [];
  const knows = [...m.known.keys()].filter((id) => all.has(id) && all.get(id)!.demo === m.demo).slice(0, 60);
  for (let i = 0; i < knows.length; i++) for (let j = 0; j < knows.length; j++) {
    if (i === j) continue;
    const x = all.get(knows[i]!)!, y = all.get(knows[j]!)!;
    if (x.known.has(y.id) || y.known.has(x.id)) continue;
    const link = between(x.id, y.id);
    if (!link || link.strength < 35) continue;
    const d = blank({ kind: "intro", from: x.id, to: y.id, forCo: m.id, sourceType: "profile" });
    d.reasons.push({ factor: "intro", says: `You know both: ${x.name} (${m.known.get(x.id)!.toLowerCase()}) and ${y.name} (${m.known.get(y.id)!.toLowerCase()})`, points: w.intro });
    d.reasons.push({ factor: "intro", says: link.says, points: w.intro * link.strength / 100 });
    out.push(d);
  }
  const need = m.needs.find((nd) => nd.source === "job" || nd.source === "plan") ?? m.needs[0];
  if (need) {
    for (const xid of knows) {
      const x = all.get(xid)!;
      if (x.hidesConnections) continue; // never a route through someone who hid their connections (95.2)
      for (const [yid, how] of x.known) {
        if (yid === m.id || m.known.has(yid)) continue;
        const y = all.get(yid);
        if (!y || y.demo !== m.demo || !y.works.has(need.fieldId)) continue;
        const d = blank({ kind: "intro", from: y.id, to: m.id, via: x.id, forCo: m.id, fieldId: need.fieldId, sourceType: need.source === "job" ? "job" : need.source === "plan" ? "plan" : "profile", sourceId: need.sourceId });
        d.reasons.push({ factor: "intro", says: `${y.name} works in ${t.fieldName(need.fieldId)}, which you need`, points: w.intro });
        d.reasons.push({ factor: "intro", says: `${x.name} knows them: ${how.toLowerCase()}; you know ${x.name}: ${m.known.get(x.id)!.toLowerCase()}`, points: w.intro * 0.6 });
        d.reasons.push(...proofOf(y, need.fieldId, t, w));
        out.push(d);
      }
    }
  }
  return out.sort((p, q) => strengthOf(q.reasons) - strengthOf(p.reasons)).slice(0, cap);
}

/** What came of a link, and what members said of its kind, as a multiplier: each result adds result_bonus, each useful mark of the kind a
 *  little, each "not useful" takes a little away; held between 0.6 and 1.6. */
export function learnOf(ledTo: number, kind: { useful: number; notUseful: number }, w: Weights): number {
  const fromResults = ledTo * (w.result_bonus / 100);
  const fromMarks = ((kind.useful - kind.notUseful) / (kind.useful + kind.notUseful + 4)) * (w.useful_bonus / 20);
  return Math.max(0.6, Math.min(1.6, 1 + fromResults + fromMarks));
}

/** Which kinds of link an alert may be sent for, and to whom: the helped and the helper, an introduction's member, the investor alone for
 *  money, and a private link's owner alone. */
export function audienceOf(d: Pick<Draft, "kind" | "from" | "to" | "forCo" | "privateTo">): string[] {
  if (d.privateTo) return [d.privateTo];
  if (d.kind === "intro") return d.forCo ? [d.forCo] : [];
  if (d.kind === "money") return [d.from];
  return [d.from, d.to];
}

/** The words for each kind of link, as a member reads them. */
export const KIND_WORDS: Record<LinkKind, { title: string; one: string }> = {
  supply: { title: "Supply", one: "One sells what the other buys" },
  skills: { title: "Skills", one: "One can do work the other needs" },
  complement: { title: "Partners", one: "Same customers, different products" },
  money: { title: "Investment", one: "What you back, and a company raising" },
  people: { title: "People", one: "Co-founder, mentor or collaborator" },
  intro: { title: "Introduction", one: "People you know who should meet" },
  shared: { title: "Shared ground", one: "The same society, company, place or field" },
};
export const ROLE_WORDS: Record<PeopleRole, string> = { cofounder: "Co-founder", mentor: "Mentor", collaborator: "Collaborator" };
