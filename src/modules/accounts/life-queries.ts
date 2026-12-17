// Pantara Life reads (Checklist 78-79, 82-83, design/58): your own card whole, someone else's line by line as each line's audience allows,
// and the people on Pantara Life. Looking at someone writes nothing and tells them nothing: only a match or an introduction request does.
// Each line the viewer may not read never leaves the server. The identity check and the trust score are the ones the work card shows.
import { sql } from "kysely";
import { db } from "@/core/db/client";
import type { Actor } from "@/core/session";
import { personTrustOf, type PersonTrust } from "@/core/person-trust";
import { readableLife, lifeAudiences, LIFE_KEYS, type LifeCard, type LifeLine, type LifeQuestion, type Investment, type Audience, type LookingKey } from "./cards";

const COLS = ["person_id", "line", "hobbies", "causes", "looking_for", "intro_to", "building", "join_something", "offer", "commit_hours", "commit_from", "commit_money_minor", "commit_currency", "would_move",
  "pace", "risk", "setting", "work_roles", "sports", "places", "cofounding", "investments", "shown", "posted_at", "asked_at", "answered", "drafted_at", "updated_at"] as const;
type Raw = { line: string | null; hobbies: string[]; causes: string[]; looking_for: string[]; intro_to: string | null; building: string | null; join_something: boolean; offer: string | null; commit_hours: number | null;
  commit_from: Date | string | null; commit_money_minor: string | null; commit_currency: string | null; would_move: boolean | null; pace: string | null; risk: string | null; setting: string | null; work_roles: string[];
  sports: string[]; places: string[]; cofounding: boolean; investments: unknown };

/** A date column as the day it names: the driver reads a date as local midnight, so its own calendar fields, not UTC's. */
const day = (d: Date | string | null) => (d ? (typeof d === "string" ? d.slice(0, 10) : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`) : null);

/** A stored row as the card. */
export function lifeFrom(r: Raw): LifeCard {
  return {
    line: r.line, lookingFor: r.looking_for as LookingKey[], introTo: r.intro_to, building: r.building, joinSomething: r.join_something, offer: r.offer,
    commit: { hours: r.commit_hours, from: day(r.commit_from), money: r.commit_money_minor !== null ? { minor: String(r.commit_money_minor), currency: r.commit_currency ?? "GBP" } : null, wouldMove: r.would_move },
    style: { pace: r.pace as LifeCard["style"]["pace"], risk: r.risk as LifeCard["style"]["risk"], setting: r.setting as LifeCard["style"]["setting"], roles: r.work_roles as LifeCard["style"]["roles"] },
    hobbies: r.hobbies, causes: r.causes, sports: r.sports, places: r.places, cofounding: r.cofounding, investments: (Array.isArray(r.investments) ? r.investments : []) as Investment[],
  };
}

export type MyLife = { card: LifeCard; shown: Record<LifeLine, Audience>; posted: boolean; postedAt: Date | null; askedAt: Date | null; answered: LifeQuestion[]; draftedAt: Date | null;
  /** the next question to ask: null once all six are answered or set aside */ next: LifeQuestion | null };

/** Your own card, whole, and where the first-time questions are. null when you have never opened Pantara Life. */
export async function myLife(personId: string): Promise<MyLife | null> {
  const r = await db().selectFrom("social_cards").select([...COLS]).where("person_id", "=", personId).executeTakeFirst();
  if (!r) return null;
  const answered = r.answered as LifeQuestion[];
  return { card: lifeFrom(r as unknown as Raw), shown: lifeAudiences(r.shown), posted: !!r.posted_at, postedAt: r.posted_at, askedAt: r.asked_at, answered, draftedAt: r.drafted_at,
    next: r.asked_at ? null : LIFE_KEYS.find((k) => !answered.includes(k)) ?? null };
}

export type TheirLife = { personId: string; name: string; picture: string | null; card: LifeCard; lines: LifeLine[]; trust: PersonTrust;
  /** their work card, for proof: the profile page on their company's record */ workHref: string | null; mine: boolean };

/** Someone's Pantara Life card as this viewer may read it: posted, and only the lines whose audience includes them. Reading it writes
 *  nothing: they are not told (Checklist 83). null when there is no posted card, or nothing on it is for this viewer. */
export async function lifeCardFor(personId: string, viewer: Pick<Actor, "personId" | "companyId" | "operator"> | null): Promise<TheirLife | null> {
  const r = await db().selectFrom("social_cards as s").innerJoin("persons as p", "p.id", "s.person_id").select([...COLS.map((c) => `s.${c}` as const), "p.name", "p.email", "p.picture"])
    .where("s.person_id", "=", personId).where("p.deleted_at", "is", null).executeTakeFirst();
  const mine = viewer?.personId === personId;
  if (!r || (!r.posted_at && !mine)) return null;
  const card = lifeFrom(r as unknown as Raw);
  const lines = readableLife(card, r.shown, mine ? "owner" : viewer ? "member" : "guest");
  if (!lines.length && !mine) return null;
  const trust = await personTrustOf(personId, viewer);
  return { personId, name: r.name ?? r.email.split("@")[0]!, picture: r.picture, card: keepOnly(card, lines), lines, trust, workHref: trust.company ? `/record/${trust.company.handle}/people/${personId}` : null, mine };
}

/** The card with every line the viewer may not read emptied, so nothing hidden reaches a component. */
function keepOnly(c: LifeCard, lines: LifeLine[]): LifeCard {
  const has = (k: LifeLine) => lines.includes(k);
  return {
    line: has("line") ? c.line : null, cofounding: has("cofounding") && c.cofounding, lookingFor: has("looking") ? c.lookingFor : [], introTo: has("looking") ? c.introTo : null,
    building: has("building") ? c.building : null, joinSomething: has("building") && c.joinSomething, offer: has("offer") ? c.offer : null,
    commit: has("commit") ? c.commit : { hours: null, from: null, money: null, wouldMove: null }, style: has("style") ? c.style : { pace: null, risk: null, setting: null, roles: [] },
    hobbies: has("hobbies") ? c.hobbies : [], causes: has("causes") ? c.causes : [], sports: has("sports") ? c.sports : [], places: has("places") ? c.places : [], investments: has("investments") ? c.investments : [],
  };
}

export type LifePerson = { personId: string; name: string; picture: string | null; line: string | null; building: string | null; lookingFor: LookingKey[]; cofounding: boolean };
const PAGE = 24;

/** The people on Pantara Life for a signed-in member, newest card first: only posted cards, only lines whose audience includes members,
 *  and never the viewer's own. `looking` keeps those looking for that; `cofounding` those open to co-founding. Paged by cursor. */
export async function lifePeople(viewer: Pick<Actor, "personId">, opts: { looking?: LookingKey; cofounding?: boolean; after?: string | null } = {}): Promise<{ people: LifePerson[]; next: string | null }> {
  const open = (k: string) => sql<boolean>`coalesce(s.shown->>${k}, 'members') in ('anyone', 'members')`;
  const [atText, idText] = (opts.after ?? "").split("_");
  const rows = await db().selectFrom("social_cards as s").innerJoin("persons as p", "p.id", "s.person_id")
    .select(["s.person_id", "p.name", "p.email", "p.picture", "s.updated_at", sql<string>`to_char(s.updated_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US')`.as("at_text"),
      sql<string | null>`case when ${open("line")} then s.line end`.as("line"), sql<string | null>`case when ${open("building")} then s.building end`.as("building"),
      sql<string[]>`case when ${open("looking")} then s.looking_for else '{}'::text[] end`.as("looking_for"), sql<boolean>`s.cofounding and ${open("cofounding")}`.as("cofounding")])
    .where("s.posted_at", "is not", null).where("p.deleted_at", "is", null).where("s.person_id", "<>", viewer.personId)
    .$if(!!opts.looking, (q) => q.where(open("looking")).where(sql<boolean>`${opts.looking!} = any(s.looking_for)`))
    .$if(!!opts.cofounding, (q) => q.where("s.cofounding", "=", true).where(open("cofounding")))
    .$if(!!atText && !!idText, (q) => q.where(sql<boolean>`(s.updated_at, s.person_id) < (${atText}::timestamp at time zone 'UTC', ${idText}::uuid)`))
    .orderBy("s.updated_at", "desc").orderBy("s.person_id", "desc").limit(PAGE + 1).execute();
  const page = rows.slice(0, PAGE), last = page.at(-1);
  return {
    people: page.map((r) => ({ personId: r.person_id, name: r.name ?? r.email.split("@")[0]!, picture: r.picture, line: r.line, building: r.building, lookingFor: r.looking_for as LookingKey[], cofounding: r.cofounding })),
    next: rows.length > PAGE && last ? `${last.at_text}_${last.person_id}` : null,
  };
}
