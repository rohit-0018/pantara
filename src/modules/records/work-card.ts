// The work card (Checklist 78-79, design/58): the profile used for hiring and being hired. Fields of work, what they sell and at what
// price, licences, past work with receipts, what clients wrote, the trust score and badges. Read through the person's company record, so
// the record's own rules decide first (a line the record keeps from this viewer stays kept); then each line's own who-sees-it setting.
// The identity check and the trust score are the same ones the Pantara Life card shows (core/person-trust). A work card stands on its own:
// a member needs no social card to have one.
import { db } from "@/core/db/client";
import { fmt } from "@/core/money";
import type { Actor } from "@/core/session";
import { personTrustOf, type PersonTrust } from "@/core/person-trust";
import { AUDIENCES, type Audience } from "@/modules/accounts/cards";
import { recordFor } from "./queries";

export const WORK_LINES = [
  { key: "fields", label: "Fields of work" }, { key: "sells", label: "What they sell" }, { key: "licences", label: "Licences" }, { key: "past_work", label: "Past work" },
  { key: "clients_wrote", label: "What clients wrote" }, { key: "score", label: "Trust score" }, { key: "badges", label: "Badges" },
] as const;
export type WorkLine = (typeof WORK_LINES)[number]["key"];
export const WORK_LINE_KEYS = WORK_LINES.map((l) => l.key) as WorkLine[];
export const UNITS = { job: "a job", hour: "an hour", day: "a day", month: "a month" } as const;
/** The work card is for hiring: every line starts open to anyone the record itself allows. */
const WORK_DEFAULT: Audience = "anyone";

export function workAudiences(shown: unknown): Record<WorkLine, Audience> {
  const raw = (shown && typeof shown === "object" ? shown : {}) as Record<string, unknown>;
  return Object.fromEntries(WORK_LINE_KEYS.map((k) => [k, (AUDIENCES as readonly string[]).includes(raw[k] as string) ? raw[k] : WORK_DEFAULT])) as Record<WorkLine, Audience>;
}
export const workLineOpen = (a: Audience, viewer: "owner" | "member" | "guest") => viewer === "owner" || a === "anyone" || (a === "members" && viewer === "member");

export type WorkCard = {
  personId: string; name: string; headline: string | null; company: { name: string; handle: string } | null; mine: boolean;
  fields: { id: string; name: string }[] | null;
  sells: { id: string; title: string; price: string; unit: string }[] | null; smallestJob: string | null;
  licences: { kind: string; number: string }[] | null;
  pastWork: { code: string; title: string; client: string; confirmedAt: Date | null; receipt: string }[] | null;
  clientsWrote: { code: string; client: string; note: string }[] | null;
  score: number | null; badges: PersonTrust["badges"] | null; identity: boolean;
  /** their Pantara Life card, when they posted one */ lifeHref: string | null;
};

/** One person's work card as this viewer may read it; null when the person is on no company this viewer may read. A line set to someone
 *  else's eyes comes back null, never filled. */
export async function workCardFor(personId: string, viewer: Actor | null): Promise<WorkCard | null> {
  const [person, trust, wc, offers, prefs, life] = await Promise.all([
    db().selectFrom("persons").select(["id", "name", "email", "headline"]).where("id", "=", personId).where("deleted_at", "is", null).executeTakeFirst(),
    personTrustOf(personId, viewer),
    db().selectFrom("work_cards").select("shown").where("person_id", "=", personId).executeTakeFirst(),
    db().selectFrom("work_offers").select(["id", "title", "price_minor", "currency", "unit"]).where("person_id", "=", personId).orderBy("position").orderBy("created_at").execute(),
    db().selectFrom("onboarding_preferences").select(["min_job_minor", "min_job_currency"]).where("person_id", "=", personId).executeTakeFirst(),
    db().selectFrom("social_cards").select("person_id").where("person_id", "=", personId).where("posted_at", "is not", null).executeTakeFirst(),
  ]);
  if (!person || !trust.company) return null;
  const r = await recordFor(trust.company.handle, viewer);
  if (!r) return null;
  const mine = viewer?.personId === personId;
  const who = mine ? "owner" : viewer ? "member" : "guest";
  const a = workAudiences(wc?.shown);
  const open = (k: WorkLine) => workLineOpen(a[k], who);
  const past = r.deliveries.filter((d) => !d.hidden || mine);
  // what clients wrote: the note the client left when it confirmed, on the work this viewer may see
  const notes = open("clients_wrote") && past.length ? await db().selectFrom("confirmations as c").innerJoin("jobs as j", "j.id", "c.job_id").innerJoin("companies as p", "p.id", "c.by_company_id")
    .select(["j.code", "p.name", "c.note"]).where("j.id", "in", past.map((d) => d.id)).whereRef("c.by_company_id", "=", "j.company_id").where("c.note", "is not", null).where("c.note", "<>", "").orderBy("c.at", "desc").limit(12).execute() : [];
  return {
    personId, name: person.name ?? person.email.split("@")[0]!, headline: person.headline, company: { name: trust.company.name, handle: trust.company.handle }, mine,
    fields: open("fields") ? r.fields.filter((f) => f.kind === "worked").map((f) => ({ id: f.id, name: f.name })) : null,
    sells: open("sells") ? offers.map((o) => ({ id: o.id, title: o.title, price: fmt(BigInt(o.price_minor), o.currency), unit: UNITS[o.unit as keyof typeof UNITS] ?? o.unit })) : null,
    smallestJob: open("sells") && prefs?.min_job_minor != null ? fmt(BigInt(prefs.min_job_minor), prefs.min_job_currency ?? "GBP") : null,
    licences: open("licences") ? r.licences.filter((l) => l.confirmed_at).map((l) => ({ kind: l.kind, number: l.number })) : null,
    pastWork: open("past_work") ? past.slice(0, 12).map((d) => ({ code: d.code, title: d.title, client: d.poster_name, confirmedAt: d.confirmed_at, receipt: `/jobs/${d.code}/receipt` })) : null,
    clientsWrote: open("clients_wrote") ? notes.map((n) => ({ code: n.code, client: n.name, note: n.note! })) : null,
    score: open("score") ? r.score?.value ?? null : null,
    badges: open("badges") ? trust.badges : null, identity: trust.identity,
    lifeHref: life ? `/life/${personId}` : null,
  };
}

/** Your own work card's settings: who sees each line, and what you sell. */
export async function myWorkCard(personId: string) {
  const [wc, offers] = await Promise.all([
    db().selectFrom("work_cards").select("shown").where("person_id", "=", personId).executeTakeFirst(),
    db().selectFrom("work_offers").select(["id", "title", "price_minor", "currency", "unit"]).where("person_id", "=", personId).orderBy("position").orderBy("created_at").execute(),
  ]);
  return { shown: workAudiences(wc?.shown), offers: offers.map((o) => ({ id: o.id, title: o.title, price: fmt(BigInt(o.price_minor), o.currency), unit: o.unit })) };
}
