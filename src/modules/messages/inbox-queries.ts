// What the Inbox screen reads beyond the conversation list: every decision waiting on this company in one list, how many
// jobs are open between it and each sender, who the contact rule lets through, and the delivered/read marks on a thread.
// Reads only; every act behind these cards is the act its own module already owns.
import { sql } from "kysely";
import { db } from "@/core/db/client";
import { redactForViewer } from "@/core/visibility";
import type { Actor } from "@/core/session";
import { requestsFor, vouchDetails, heldForMe, jobInvitationsFor } from "./queries";
import { societyInvitesFor } from "@/modules/societies/queries";
import { HAND_ON_DAYS } from "@/modules/jobs/schema";
import { RUNNER_ROLES } from "@/modules/societies/roles";
import { faceSql } from "@/core/faces";

export type Party = { id: string; name: string; handle: string; face?: string | null };
type JobRef = { id: string; code: string; title: string };

export type WaitingItem =
  | { kind: "request"; id: string; at: Date; from: Party; requestKind: string; subjectType: string; body: string | null; subjectId: string; vouch: { field_name: string; year: number | null } | null; job: JobRef | null; via: Omit<Party, "id"> | null }
  | { kind: "society_invite"; id: string; at: Date; from: null; society: { name: string; slug: string; purpose: string }; invitedBy: string | null }
  | { kind: "invitation"; id: string; at: Date; from: Party; job: JobRef & { price: string; currency: string; company_id: string; field_id: string; requires_licence_kind: string | null } }
  | { kind: "hand_on"; id: string; at: Date; from: Party; to: Party; reason: string; job: JobRef; receiver: boolean }
  | { kind: "counter_offer"; id: string; at: Date; from: Party; price: string | null; currency: string; deadline: Date | null; note: string | null; job: JobRef & { price: string; currency: string } }
  | { kind: "delivery"; id: string; at: Date; from: Party; poster: boolean; job: JobRef & { price: string; currency: string } }
  | { kind: "application"; id: string; at: Date; from: Party; reason: string | null; society: { name: string; slug: string } }
  | { kind: "call"; id: string; at: Date; from: Party; startsAt: Date; note: string | null; link: string | null };

/** The waiting kinds /inbox/requests lists, so the inbox's Requests count and that page agree (24 T-2). */
export const REQUEST_PAGE_KINDS: ReadonlySet<WaitingItem["kind"]> = new Set(["request", "society_invite", "invitation", "hand_on", "counter_offer", "call"]);

/** How many cards of one kind the inbox shows, the longest waiting first (the order the screen asks them in); the rest are counted and one link away (25 F-1). */
export const WAITING_CAP = 20;
/** Where the rest of a capped kind are listed in full. */
export const WAITING_MORE: Record<WaitingItem["kind"], string> = { request: "/inbox/requests", society_invite: "/inbox/requests", invitation: "/inbox/requests", hand_on: "/inbox/requests", counter_offer: "/inbox/requests", delivery: "/work?state=delivered", application: "/societies", call: "/inbox/requests" };
export type Waiting = WaitingItem[] & { /** every item waiting, shown or not */ total: number; /** per kind, how many are not shown */ more: Partial<Record<WaitingItem["kind"], number>> };
const total = sql<string>`count(*) over ()`.as("total"); // what the kind holds before the cap

/** Everything waiting on this company's answer, oldest first: the order the screen asks them in. Each kind shows at most `cap`
 *  (the longest waiting), so a company with thousands of deliveries is not sent a card for each (25 F-1); `total` and `more` count every one. */
export async function waitingOn(companyId: string, cap = WAITING_CAP): Promise<Waiting> {
  const [requestsAll, societyInvitesAll, invitationsAll, handOns, counters, deliveries, applications, calls] = await Promise.all([
    requestsFor(companyId).then((rows) => rows.filter((r) => r.state === "open")),
    societyInvitesFor(companyId),
    jobInvitationsFor(companyId), // invitations to take a job that is still open
    // a holder asks to hand one of this company's jobs on: the poster agrees or refuses; once agreed, the receiver accepts or declines (gap P2-11)
    db().selectFrom("hand_ons as h").innerJoin("jobs as j", "j.id", "h.job_id").innerJoin("companies as fr", "fr.id", "h.from_company_id").innerJoin("companies as t", "t.id", "h.to_company_id")
      .select(["h.id", "h.created_at", "h.reason", "j.id as job_id", "j.code", "j.title", "fr.id as from_id", "fr.name as from_name", "fr.handle as from_handle", faceSql("fr.id").as("from_face"), "t.id as to_id", "t.name as to_name", "t.handle as to_handle", faceSql("t.id").as("to_face")])
      // only while the job is still with the company that proposed it, and an agreement only until it lapses: never a stale Accept (review 23 R-3)
      .select("h.to_company_id").where("j.state", "=", "accepted").whereRef("j.holder_company_id", "=", "h.from_company_id")
      .where((eb) => eb.or([eb.and([eb("j.company_id", "=", companyId), eb("h.state", "=", "proposed")]), eb.and([eb("h.to_company_id", "=", companyId), eb("h.state", "=", "poster_agreed"), eb("h.decided_at", ">=", new Date(Date.now() - HAND_ON_DAYS * 86400_000))])]))
      .select(total).orderBy("h.created_at").limit(cap).execute(),
    // different terms proposed on one of this company's jobs
    db().selectFrom("counter_offers as o").innerJoin("jobs as j", "j.id", "o.job_id").innerJoin("companies as b", "b.id", "o.by_company_id")
      .select(["o.id", "o.created_at", sql<string | null>`o.price::text`.as("price"), "o.currency", "o.deadline", "o.note", "j.id as job_id", "j.code", "j.title", sql<string>`j.price::text`.as("job_price"), "j.currency as job_currency", "b.id as from_id", "b.name as from_name", "b.handle as from_handle", faceSql("b.id").as("from_face")])
      .where("j.company_id", "=", companyId).where("o.state", "=", "proposed").select(total).orderBy("o.created_at").limit(cap).execute(),
    // delivered, and this side has not ticked it yet
    db().selectFrom("jobs as j").innerJoin("companies as p", "p.id", "j.company_id").innerJoin("companies as hd", "hd.id", "j.holder_company_id")
      .select(["j.id", "j.code", "j.title", sql<string>`j.price::text`.as("price"), "j.currency", "j.delivered_at", "j.updated_at", "j.company_id", "p.id as poster_id", "p.name as poster_name", "p.handle as poster_handle", faceSql("p.id").as("poster_face"), "hd.id as holder_id", "hd.name as holder_name", "hd.handle as holder_handle", faceSql("hd.id").as("holder_face")])
      .where("j.state", "=", "delivered").where((eb) => eb.or([eb("j.company_id", "=", companyId), eb("j.holder_company_id", "=", companyId)]))
      .where((eb) => eb.not(eb.exists(eb.selectFrom("confirmations as c").select("c.job_id").whereRef("c.job_id", "=", "j.id").where("c.by_company_id", "=", companyId))))
      .select(total).orderBy(sql`coalesce(j.delivered_at, j.updated_at)`).limit(cap).execute(),
    // applications waiting in a room this company runs
    db().selectFrom("society_applications as a").innerJoin("societies as s", "s.id", "a.society_id").innerJoin("companies as co", "co.id", "a.company_id")
      .innerJoin("society_members as me", (j) => j.onRef("me.society_id", "=", "a.society_id").on("me.company_id", "=", companyId).on("me.left_at", "is", null))
      .select(["a.id", "a.created_at", "a.reason", "s.name as society_name", "s.slug", "co.id as from_id", "co.name as from_name", "co.handle as from_handle", faceSql("co.id").as("from_face")])
      .where("a.state", "=", "waiting").where("me.role", "in", [...RUNNER_ROLES]).select(total).orderBy("a.created_at").limit(cap).execute(),
    // a call asked for in a thread, while its time is still to come (a proposal whose time passed unanswered lapses)
    db().selectFrom("calls as c").innerJoin("companies as f", "f.id", "c.from_company_id")
      .select(["c.id", "c.created_at", "c.starts_at", "c.note", "c.link", "f.id as from_id", "f.name as from_name", "f.handle as from_handle", faceSql("f.id").as("from_face")])
      .where("c.to_company_id", "=", companyId).where("c.state", "=", "proposed").where("c.starts_at", ">", new Date()).select(total).orderBy("c.created_at").limit(cap).execute(),
  ]);
  // the three read through their own module's query are bounded there; the oldest `cap` of each show here too
  const oldest = <T extends { created_at: Date | string }>(rows: T[]) => [...rows].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()).slice(0, cap);
  const requests = oldest(requestsAll); const societyInvites = oldest(societyInvitesAll); const invitations = oldest(invitationsAll);
  const n = (rows: { total: string | number }[]) => Number(rows[0]?.total ?? 0);
  const counts: Record<WaitingItem["kind"], number> = { request: requestsAll.length, society_invite: societyInvitesAll.length, invitation: invitationsAll.length, hand_on: n(handOns), counter_offer: n(counters), delivery: n(deliveries), application: n(applications), call: n(calls) };
  const vouches = await vouchDetails(requests.filter((r) => r.kind === "vouch").map((r) => r.subject_id));
  const jobIds = requests.filter((r) => r.subject_type === "job").map((r) => r.subject_id);
  const jobs = jobIds.length ? await db().selectFrom("jobs").select(["id", "code", "title"]).where("id", "in", jobIds).execute() : [];
  const fromIds = [...new Set(requests.map((r) => r.from_handle))];
  const fromRows = fromIds.length ? await db().selectFrom("companies").select(["id", "handle"]).where("handle", "in", fromIds).execute() : [];
  const idOf = new Map(fromRows.map((r) => [r.handle, r.id]));

  const items: WaitingItem[] = [
    ...requests.map((r): WaitingItem => ({ kind: "request", id: r.id, at: new Date(r.created_at), from: { id: idOf.get(r.from_handle) ?? "", name: r.from_name, handle: r.from_handle, face: r.from_face }, requestKind: r.kind, subjectType: r.subject_type, body: r.body, subjectId: r.subject_id, via: r.via_name && r.via_handle ? { name: r.via_name, handle: r.via_handle, face: r.via_face } : null, vouch: r.kind === "vouch" ? vouches.get(r.subject_id) ?? null : null, job: jobs.find((j) => j.id === r.subject_id) ?? null })),
    ...societyInvites.map((i): WaitingItem => ({ kind: "society_invite", id: i.id, at: new Date(i.created_at), from: null, society: { name: i.name, slug: i.slug, purpose: i.purpose }, invitedBy: i.invited_by })),
    ...invitations.map((i): WaitingItem => ({ kind: "invitation", id: i.id, at: new Date(i.created_at), from: { id: i.company_id, name: i.from_name, handle: i.from_handle, face: i.from_face }, job: { id: i.job_id, code: i.code, title: i.title, price: i.price, currency: i.currency, company_id: i.company_id, field_id: i.field_id, requires_licence_kind: i.requires_licence_kind } })),
    ...handOns.map((h): WaitingItem => ({ kind: "hand_on", id: h.id, at: new Date(h.created_at), from: { id: h.from_id, name: h.from_name, handle: h.from_handle, face: h.from_face }, to: { id: h.to_id, name: h.to_name, handle: h.to_handle, face: h.to_face }, reason: h.reason, job: { id: h.job_id, code: h.code, title: h.title }, receiver: h.to_company_id === companyId })),
    ...counters.map((o): WaitingItem => ({ kind: "counter_offer", id: o.id, at: new Date(o.created_at), from: { id: o.from_id, name: o.from_name, handle: o.from_handle, face: o.from_face }, price: o.price, currency: o.currency, deadline: o.deadline ? new Date(o.deadline) : null, note: o.note, job: { id: o.job_id, code: o.code, title: o.title, price: o.job_price, currency: o.job_currency } })),
    ...deliveries.map((d): WaitingItem => { const poster = d.company_id === companyId; return { kind: "delivery", id: d.id, at: new Date(d.delivered_at ?? d.updated_at), poster, from: poster ? { id: d.holder_id, name: d.holder_name, handle: d.holder_handle, face: d.holder_face } : { id: d.poster_id, name: d.poster_name, handle: d.poster_handle, face: d.poster_face }, job: { id: d.id, code: d.code, title: d.title, price: d.price, currency: d.currency } }; }),
    ...applications.map((a): WaitingItem => ({ kind: "application", id: a.id, at: new Date(a.created_at), from: { id: a.from_id, name: a.from_name, handle: a.from_handle, face: a.from_face }, reason: a.reason, society: { name: a.society_name, slug: a.slug } })),
    ...calls.map((c): WaitingItem => ({ kind: "call", id: c.id, at: new Date(c.created_at), from: { id: c.from_id, name: c.from_name, handle: c.from_handle, face: c.from_face }, startsAt: new Date(c.starts_at), note: c.note, link: c.link })),
  ];
  items.sort((a, b) => a.at.getTime() - b.at.getTime());
  const shown: Partial<Record<WaitingItem["kind"], number>> = {};
  for (const it of items) shown[it.kind] = (shown[it.kind] ?? 0) + 1;
  const more = Object.fromEntries(Object.entries(counts).map(([k, v]) => [k, v - (shown[k as WaitingItem["kind"]] ?? 0)]).filter(([, v]) => (v as number) > 0));
  return Object.assign(items, { total: Object.values(counts).reduce((t, v) => t + v, 0), more });
}

/** Jobs open between this company and each of the others (held, delivered or disputed), keyed by the other's id. */
export async function openBetween(companyId: string, others: string[]): Promise<Map<string, number>> {
  const ids = [...new Set(others.filter((o) => o && o !== companyId))];
  if (!ids.length) return new Map();
  const rows = await db().selectFrom("jobs").select([sql<string>`case when company_id = ${companyId} then holder_company_id else company_id end`.as("other"), db().fn.countAll<number>().as("n")])
    .where("state", "in", ["accepted", "delivered", "disputed"])
    .where((eb) => eb.or([eb.and([eb("company_id", "=", companyId), eb("holder_company_id", "in", ids)]), eb.and([eb("holder_company_id", "=", companyId), eb("company_id", "in", ids)])]))
    .groupBy(sql`1`).execute();
  return new Map(rows.map((r) => [r.other, Number(r.n)]));
}

/** Who this company's contact rule lets write to it: the strictest rule among its owners, as `mayWrite` applies it, and how many companies that is. */
export async function reachOf(companyId: string): Promise<{ rule: "anyone" | "worked_with" | "nobody"; reachable: number; held: number }> {
  const owners = await db().selectFrom("memberships").innerJoin("persons", "persons.id", "memberships.person_id").select("persons.contact_rule")
    .where("memberships.company_id", "=", companyId).where("memberships.removed_at", "is", null).where("memberships.role", "=", "owner").execute();
  const order = { anyone: 0, worked_with: 1, nobody: 2 } as const;
  const rule = owners.map((o) => o.contact_rule as keyof typeof order).filter((r) => r in order).sort((a, b) => order[b] - order[a])[0] ?? "anyone";
  const held = await heldForMe(companyId);
  if (rule === "nobody") return { rule, reachable: 0, held };
  if (rule === "anyone") {
    const r = await db().selectFrom("companies").select(db().fn.countAll<number>().as("n")).where("state", "=", "active").where("id", "<>", companyId).executeTakeFirst();
    return { rule, reachable: Number(r?.n ?? 0), held };
  }
  const r = await db().selectFrom("jobs").select(sql<number>`count(distinct case when company_id = ${companyId} then holder_company_id else company_id end)`.as("n"))
    .where("state", "in", ["confirmed", "paid"]).where((eb) => eb.or([eb("company_id", "=", companyId), eb("holder_company_id", "=", companyId)])).executeTakeFirst();
  return { rule, reachable: Number(r?.n ?? 0), held };
}

/** The delivered and read marks on a thread: when each message was delivered, and the moment every other member had read up to. */
export async function threadMarks(conversationId: string, companyId: string): Promise<{ deliveredAt: Map<string, Date | null>; othersReadTo: Date | null }> {
  const [msgs, others] = await Promise.all([
    db().selectFrom("messages").select(["id", "delivered_at"]).where("conversation_id", "=", conversationId).where("company_id", "=", companyId).where("deleted_at", "is", null).execute(),
    db().selectFrom("conversation_members").select("last_read_at").where("conversation_id", "=", conversationId).where("company_id", "<>", companyId).where("left_at", "is", null).execute(),
  ]);
  const reads = others.map((o) => (o.last_read_at ? new Date(o.last_read_at) : null));
  const othersReadTo = !reads.length || reads.some((r) => r === null) ? null : new Date(Math.min(...reads.map((r) => r!.getTime())));
  return { deliveredAt: new Map(msgs.map((m) => [m.id, m.delivered_at ? new Date(m.delivered_at) : null])), othersReadTo };
}

/** Each company's standing (0 to 100) as its record shows it to this viewer, null where its audience hides it: the badge beside a
 *  name in a thread follows the same rule as the record and the Wire (SPEC §How a record looks · 5). */
export async function standingsFor(viewer: Pick<Actor, "personId" | "companyId" | "operator">, companyIds: string[]): Promise<Map<string, number | null>> {
  const ids = [...new Set(companyIds)];
  if (!ids.length) return new Map();
  const rows = await db().selectFrom("companies").select(["id", "score"]).where("id", "in", ids).execute();
  const seen = await redactForViewer(db(), viewer, rows.map((r) => ({ id: r.id, score: r.score as number | null })));
  return new Map(seen.map((r) => [r.id, r.score]));
}
