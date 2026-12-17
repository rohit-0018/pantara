// Routing (Checklist 49-51): the route a job is offered along, written when it is posted, moved on after its 48-hour wait (jobs.ts
// jobs.routeMove), released when the step before it finishes (events.ts), and changed by its owner (jobs.reroute). Team work (step 4) is
// taken and finished by a team member here too: no money moves, no fee is charged, and it counts in no score (core/settled notTeamWork).
import { z } from "zod";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { notify, notifyCompany } from "@/core/notify";
import type { Tx } from "@/core/db/client";
import type { EventInput } from "@/core/events";
import type { Actor } from "@/core/session";
import { routeSteps, waitUntil, ROUTE_WORDS, ROUTE_WAIT_HOURS, type JobRoute, type OfferStep } from "../route";
import { teamInField, knownFor, licenceOf, licenceChecked, LINK_WORDS } from "../route-queries";
import { offeredTo } from "./post";
import { STATE_LABEL } from "../schema";

type Emit = (e: EventInput) => Promise<{ id: string }>;
export type RouteChoice = { pick?: OfferStep | null; teamFirst?: boolean; knownFirst?: boolean; movesOn?: boolean };
export type RoutePlan = { steps: JobRoute[]; movesOn: boolean };
const label = (s: string) => ROUTE_WORDS[s as JobRoute]?.label ?? s;
const lower = (s: string) => label(s).replace(/^(Your|The|People|A) /, (m) => m.toLowerCase());

/** The route for a job about to be written: the company's switches (or this job's own), who on the team and whom the owner knows may take
 *  it, and the owner's own pick. Refused in words when the owner picks a step nobody is at. */
export async function planRoute(tx: Tx, companyId: string, job: { fieldId: string; competition?: boolean; hold?: string; chosen: boolean }, choice: RouteChoice = {}): Promise<RoutePlan> {
  const co = await tx.selectFrom("companies").select(["route_team_first", "route_known_first", "route_moves_on"]).where("id", "=", companyId).executeTakeFirstOrThrow();
  const teamFirst = choice.teamFirst ?? co.route_team_first, knownFirst = choice.knownFirst ?? co.route_known_first;
  const movesOn = choice.movesOn ?? co.route_moves_on;
  const capital = job.fieldId === "CP", contest = !!job.competition;
  if (capital || contest) return { steps: routeSteps({ capital, contest, teamFirst, knownFirst, team: false, known: 0, chosen: false }), movesOn };
  const pick = choice.pick ?? null;
  const team = (teamFirst || pick === "team") ? (await teamInField(tx, companyId, job.fieldId)).length > 0 : false;
  const known = (knownFirst || pick === "known") ? (await knownFor(tx, companyId, job.fieldId)).length : 0;
  await refusePick(tx, pick, { team, known, chosen: job.chosen, fieldId: job.fieldId, heldOnPost: job.hold === "on_post" });
  return { steps: routeSteps({ teamFirst, knownFirst, team, known, chosen: job.chosen, pick, heldOnPost: job.hold === "on_post" }), movesOn };
}

async function refusePick(tx: Tx, pick: OfferStep | null, f: { team: boolean; known: number; chosen: boolean; fieldId: string; heldOnPost: boolean }) {
  if (!pick) return;
  const field = (await tx.selectFrom("fields").select("name").where("id", "=", f.fieldId).executeTakeFirst())?.name ?? "this field";
  if (pick === "team" && f.heldOnPost) throw new Refused("Your team is not paid through Pantara, so a job paid in at posting cannot go to your team. Pick another route, or hold the money when you approve someone.", "route-team-held");
  if (pick === "team" && !f.team) throw new Refused(`Nobody on your team works in ${field} yet. Add the field to a teammate under Settings, Who gets your jobs, or pick another route.`, "route-no-team", { href: "/settings#routing" });
  if (pick === "known" && !f.known) throw new Refused(`You don't know anybody in ${field} on Pantara yet who can take it: nobody you have worked with, brought in, added or vouched for. Pick another route.`, "route-no-known");
  if (pick === "chosen" && !f.chosen) throw new Refused("Name the company, or pick the society, it goes to.", "route-no-choice", { field: "companyId" });
}

/** Write the route on a job just written and offer it at its first step. A held job (a project step that waits on the one before it)
 *  is not offered yet and its wait has not started: events.ts releases it when the step before finishes. */
export async function startRoute(tx: Tx, by: { personId: string | null; companyName?: string | null }, emit: Emit, job: { jobId: string; code: string; title: string }, plan: RoutePlan, o: { held?: boolean } = {}) {
  const [first, ...next] = plan.steps as [JobRoute, ...JobRoute[]];
  const held = !!o.held && first !== "market" && first !== "contest" && first !== "capital";
  const until = held ? null : waitUntil(first);
  await tx.updateTable("jobs").set({ route: first, route_next: next, route_moves_on: plan.movesOn, route_until: until, route_held: held, route_waiting_at: null }).where("id", "=", job.jobId).execute();
  const offered = held ? [] : await offerAt(tx, by, emit, job, first);
  // A job that goes straight to the open market, a contest or the Capital tab has no route to tell: posted says it all.
  if (next.length || (first !== "market" && first !== "contest" && first !== "capital")) await emit({ name: "job.routed", subjectType: "job", subjectId: job.jobId, data: { code: job.code, step: first, next, until: until?.toISOString() ?? null, held, offered: offered.length } });
  return { step: first, until, held, offered };
}

/** Offer the job at a step: the team members who work in its field hear it; the companies the owner already knows are invited privately.
 *  The owner's own choice was written by the act that named it; the Market needs nobody told. Returns the names it went to. */
async function offerAt(tx: Tx, by: { personId: string | null; companyName?: string | null }, emit: Emit, job: { jobId: string; code: string; title: string }, step: JobRoute): Promise<string[]> {
  const j = await tx.selectFrom("jobs").innerJoin("companies as c", "c.id", "jobs.company_id").select(["jobs.company_id", "jobs.field_id", "c.name"]).where("jobs.id", "=", job.jobId).executeTakeFirstOrThrow();
  if (step === "team") {
    const team = await teamInField(tx, j.company_id, j.field_id);
    for (const t of team) if (t.personId !== by.personId) await notify(tx, { personId: t.personId, companyId: j.company_id, category: "jobs", kind: "job.routed", title: `${job.code} is offered to your team first · ${job.title.slice(0, 40)}`, body: `It is in a field you work in. Take it within ${ROUTE_WAIT_HOURS} hours, before it is offered further.`, href: `/jobs/${job.code}#route` });
    return team.map((t) => t.name);
  }
  if (step !== "known") return [];
  const already = new Set((await tx.selectFrom("job_invitations").select("company_id").where("job_id", "=", job.jobId).where("state", "in", ["sent", "accepted"]).execute()).map((r) => r.company_id));
  const known = (await knownFor(tx, j.company_id, j.field_id)).filter((k) => !already.has(k.id));
  const inviter = by.personId ?? await posterPerson(tx, job.jobId, j.company_id);
  for (const k of known) {
    await tx.insertInto("job_invitations").values({ id: uuidv7(), job_id: job.jobId, company_id: k.id, invited_by: inviter }).onConflict((oc) => oc.columns(["job_id", "company_id"]).doUpdateSet({ state: "sent", created_at: new Date(), decided_at: null, decided_by: null })).execute();
    const ev = await emit({ name: "job.invited", subjectType: "job", subjectId: job.jobId, data: { code: job.code, companyId: k.id, route: "known" } });
    await notifyCompany(tx, k.id, { names: [j.name], category: "jobs", kind: "job.invited", title: `${j.name} offered you ${job.code} privately`, body: `${job.title.slice(0, 80)} · they ${LINK_WORDS[k.link] === "worked with you" ? "have worked with you before" : "know you on Pantara"}, so you see it before the Market does.`, href: `/jobs/${job.code}`, eventId: ev.id });
  }
  return known.map((k) => k.name);
}

/** The person who posted a job (its first job.posted event), or an owner of the company: who a background offer is sent in the name of. */
async function posterPerson(tx: Tx, jobId: string, companyId: string): Promise<string> {
  const ev = await tx.selectFrom("events").select("actor_person_id").where("subject_id", "=", jobId).where("name", "in", ["job.posted", "job.reposted"]).where("actor_person_id", "is not", null).orderBy("at").limit(1).executeTakeFirst();
  if (ev?.actor_person_id) return ev.actor_person_id;
  const owner = await tx.selectFrom("memberships").select("person_id").where("company_id", "=", companyId).where("role", "=", "owner").where("removed_at", "is", null).orderBy("created_at").limit(1).executeTakeFirstOrThrow();
  return owner.person_id;
}

type Routed = { id: string; code: string; title: string; company_id: string; route: string | null; route_next: string[]; visibility: string; society_id: string | null };

/** Move a job on to a step: by time (its wait is over and the owner allowed it), or by its owner. Whoever it was offered to at the step it
 *  leaves is told it moved on; at the Market they can still take it there. */
export async function moveTo(tx: Tx, by: Pick<Actor, "personId" | "companyId"> | null, emit: Emit, job: Routed, to: OfferStep, next: JobRoute[], o: { movesOn?: boolean; why: "time" | "owner" }) {
  const left = await tx.updateTable("job_invitations").set({ state: "withdrawn", decided_at: new Date() }).where("job_id", "=", job.id).where("state", "=", "sent").returning("company_id").execute();
  const market = to === "market";
  await tx.updateTable("jobs").set({
    route: to, route_next: next, route_until: waitUntil(to), route_waiting_at: null, route_held: false, ...(o.movesOn !== undefined && { route_moves_on: o.movesOn }),
    // offered privately at team and known; at the Market, open to anyone who may see it, taken by request as a posted job is (writeJob)
    direct: !market && to !== "chosen" ? true : to === "chosen" ? job.visibility !== "society" : false, approval: market,
    ...(market && job.visibility === "society" && { visibility: "public", society_id: null }),
  }).where("id", "=", job.id).execute();
  const ev = await emit({ name: "job.route_moved", subjectType: "job", subjectId: job.id, data: { code: job.code, from: job.route, to, why: o.why } });
  for (const r of left) await notifyCompany(tx, r.company_id, { category: "jobs", kind: "job.route_moved", title: market ? `${job.code} is on the Market now · ${job.title.slice(0, 40)}` : `${job.code} is no longer offered to you · ${job.title.slice(0, 40)}`, body: market ? "Its private offer ended; you can still ask to take it on the Market." : "The owner offered it elsewhere.", href: `/jobs/${job.code}`, eventId: ev.id });
  const offered = await offerAt(tx, { personId: by?.personId ?? null }, emit, { jobId: job.id, code: job.code, title: job.title }, to);
  if (o.why === "time") await notifyCompany(tx, job.company_id, { category: "jobs", kind: "job.route_moved", title: `${job.code} moved on to ${lower(to)}`, body: `Nobody took it in ${ROUTE_WAIT_HOURS} hours at ${lower(job.route ?? "market")}, so it moved on by itself, as you allowed.`, href: `/jobs/${job.code}#route`, eventId: ev.id }, { roles: ["owner", "manager"] });
  return offered;
}

/** A wait that is over with nobody taking the job, when the owner did not allow it to move on by itself (or nothing is left to try):
 *  it waits on the owner, on the to-do list, until they move it on or pick someone. */
export async function waitOnOwner(tx: Tx, emit: Emit, job: Routed) {
  await tx.updateTable("jobs").set({ route_waiting_at: new Date(), route_until: null }).where("id", "=", job.id).execute();
  const ev = await emit({ name: "job.route_waiting", subjectType: "job", subjectId: job.id, data: { code: job.code, step: job.route } });
  await notifyCompany(tx, job.company_id, { category: "jobs", kind: "job.route_waiting", title: `Nobody took ${job.code} in ${ROUTE_WAIT_HOURS} hours`, body: `${job.title.slice(0, 60)} · it waits for you: move it on, or offer it to someone else.`, href: `/jobs/${job.code}#route`, eventId: ev.id }, { roles: ["owner", "manager"] });
}

/** A held job (a project step) released: the step before it is done, so it is offered at its step now and its wait starts. */
export async function releaseHeld(tx: Tx, emit: Emit, job: Routed) {
  const step = (job.route ?? "market") as JobRoute;
  const until = waitUntil(step);
  await tx.updateTable("jobs").set({ route_held: false, route_until: until }).where("id", "=", job.id).execute();
  const offered = await offerAt(tx, { personId: null }, emit, { jobId: job.id, code: job.code, title: job.title }, step);
  await emit({ name: "job.routed", subjectType: "job", subjectId: job.id, data: { code: job.code, step, next: job.route_next, until: until?.toISOString() ?? null, held: false, released: true, offered: offered.length } });
}

const ROUTED_COLS = ["id", "code", "title", "company_id", "route", "route_next", "visibility", "society_id", "state", "holder_company_id", "team_person_id", "field_id", "kind", "payment_terms"] as const;

export const RerouteInput = z.object({
  jobId: z.string().uuid(),
  to: z.enum(["team", "known", "chosen", "market"]),
  companyId: z.string().uuid().optional(),
  movesOn: z.boolean().optional(),
});

/** jobs.reroute — the owner changes where a job is offered while nobody has it: to the team, to people they know, to one company they
 *  name, or to the whole Market. A job waiting on them after its 48 hours is answered here too. */
export const reroute = defineAct({
  name: "jobs.reroute",
  input: RerouteInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const job = await tx.selectFrom("jobs").select([...ROUTED_COLS]).where("id", "=", input.jobId).forUpdate().executeTakeFirst();
    if (!job) throw new Refused("No such job.", "not-found");
    may(actor, "job.poster", { companyId: job.company_id });
    if (job.state !== "open" || job.holder_company_id) throw new Refused(job.holder_company_id ? "Somebody already holds this job, so where it is offered no longer changes." : `A ${STATE_LABEL[job.state] ?? job.state} job is not offered to anybody.`, "not-open");
    if (job.team_person_id) throw new Refused("Someone on your team is doing it. They finish it, or you withdraw it.", "team-taken");
    if (job.kind === "competition") throw new Refused("A contest is open to everyone who meets its entry rules; its route does not change.", "contest");
    if (job.field_id === "CP") throw new Refused("A raise is listed only in the Capital tab; its route does not change.", "capital");
    if (input.to === "chosen" && !input.companyId) throw new Refused("Name the company it goes to.", "route-no-choice", { field: "companyId" });
    const plan = await planRoute(tx, actor.companyId!, { fieldId: job.field_id, hold: (job.payment_terms as { hold?: string }).hold, chosen: input.to === "chosen" }, { pick: input.to, teamFirst: true, knownFirst: true, movesOn: input.movesOn });
    let named = "";
    if (input.to === "chosen") {
      const to = await offeredTo(tx, actor, input.companyId!);
      // a field that needs a licence goes only to a company whose licence has been checked (Checklist 51)
      const kind = await licenceOf(tx, job.field_id);
      if (!(await licenceChecked(tx, to.id, kind))) throw new Refused(`${to.name} has no checked ${kind!.length <= 4 ? kind!.toUpperCase() : kind!.replace(/-/g, " ")} licence on Pantara, and this field needs one. Pick a company whose licence has been checked.`, "licence");
      named = to.name;
    }
    const [, ...next] = plan.steps;
    const offered = await moveTo(tx, actor, emit, { ...job, visibility: input.to === "chosen" ? "members" : job.visibility }, input.to, next, { movesOn: input.movesOn, why: "owner" });
    if (input.to === "chosen") {
      await tx.insertInto("job_invitations").values({ id: uuidv7(), job_id: job.id, company_id: input.companyId!, invited_by: actor.personId }).onConflict((oc) => oc.columns(["job_id", "company_id"]).doUpdateSet({ state: "sent", created_at: new Date(), decided_at: null, decided_by: null })).execute();
      if (job.visibility !== "members") await tx.updateTable("jobs").set({ visibility: "members", society_id: null }).where("id", "=", job.id).execute(); // offered to one company: never a guest page
      const ev = await emit({ name: "job.invited", subjectType: "job", subjectId: job.id, data: { code: job.code, companyId: input.companyId, route: "chosen" } });
      await notifyCompany(tx, input.companyId!, { names: [actor.companyName], category: "jobs", kind: "job.invited", title: `${actor.companyName ?? "A company"} offered you ${job.code}`, body: job.title, href: `/jobs/${job.code}`, eventId: ev.id });
    }
    const who = input.to === "chosen" ? named : input.to === "market" ? "everyone on the Market" : offered.length ? offered.join(", ") : lower(input.to);
    return did(input.to === "market" ? `${job.code} is on the Market now.` : `${job.code} is offered to ${who} for ${ROUTE_WAIT_HOURS} hours.`, { href: `/jobs/${job.code}#route`, shows: { step: input.to } });
  },
});

export const SetRoutingInput = z.object({ teamFirst: z.boolean(), knownFirst: z.boolean(), movesOn: z.boolean() });

/** jobs.setRouting — the company's switches: offer to my team first, offer to people I know first, move on by itself after 48 hours. */
export const setRouting = defineAct({
  name: "jobs.setRouting",
  input: SetRoutingInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.edit", null);
    await tx.updateTable("companies").set({ route_team_first: input.teamFirst, route_known_first: input.knownFirst, route_moves_on: input.movesOn }).where("id", "=", actor.companyId!).execute();
    await emit({ name: "company.routing_set", subjectType: "company", subjectId: actor.companyId!, data: { ...input } });
    const on = [input.teamFirst && "your team", input.knownFirst && "people you know"].filter(Boolean).join(", then ");
    return did(`Saved. New jobs go ${on ? `to ${on} first, then ` : "straight "}to the Market${on ? (input.movesOn ? ", each step after 48 hours" : "; after 48 hours they come back to you") : ""}.`, { href: "/settings#routing" });
  },
});

export const SetWorksInInput = z.object({ personId: z.string().uuid(), fields: z.array(z.string().trim().min(2).max(8)).max(12, "Pick at most 12 fields.") });

/** jobs.setWorksIn — the fields a team member works in: a job in one of them is offered to them first (step 4). */
export const setWorksIn = defineAct({
  name: "jobs.setWorksIn",
  input: SetWorksInInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.edit", null);
    const m = await tx.selectFrom("memberships").select(["id"]).where("company_id", "=", actor.companyId!).where("person_id", "=", input.personId).where("removed_at", "is", null).forUpdate().executeTakeFirst();
    if (!m) throw new Refused("That person is not on your team.", "not-member");
    const fields = [...new Set(input.fields)];
    if (fields.length) {
      const known = await tx.selectFrom("fields").select("id").where("id", "in", fields).execute();
      const bad = fields.find((f) => !known.some((k) => k.id === f));
      if (bad) throw new Refused(`"${bad}" is not a field on Pantara. Pick one from the list.`, "bad-field");
    }
    await tx.updateTable("memberships").set({ works_in: fields }).where("id", "=", m.id).execute();
    await emit({ name: "company.works_in_set", subjectType: "company", subjectId: actor.companyId!, data: { personId: input.personId, fields } });
    return did(fields.length ? `Saved. Jobs in ${fields.length === 1 ? "that field" : "those fields"} are offered to them first.` : "Saved. They are not offered jobs first.", { href: "/settings#routing" });
  },
});

export const TeamJobInput = z.object({ jobId: z.string().uuid() });

/** jobs.takeForTeam — a team member takes a job offered to the team. It stays the company's own: no money is held, no fee is charged. */
export const takeForTeam = defineAct({
  name: "jobs.takeForTeam",
  input: TeamJobInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const job = await tx.selectFrom("jobs").select([...ROUTED_COLS]).where("id", "=", input.jobId).forUpdate().executeTakeFirst();
    if (!job || job.company_id !== actor.companyId) throw new Refused("No such job.", "not-found");
    may(actor, "company.act", null);
    if (job.route !== "team") throw new Refused(`It is offered to ${lower(job.route ?? "market")}, not to your team.`, "not-team");
    if (job.state !== "open" || job.holder_company_id || job.team_person_id) throw new Refused("Someone already has it.", "taken");
    const mine = await teamInField(tx, job.company_id, job.field_id);
    if (!mine.some((t) => t.personId === actor.personId)) throw new Refused("It is offered to the people on your team who work in its field. Add the field to yourself under Settings, Who gets your jobs.", "not-in-field", { href: "/settings#routing" });
    await tx.updateTable("jobs").set({ team_person_id: actor.personId, team_taken_at: new Date(), route_until: null, route_waiting_at: null }).where("id", "=", job.id).execute();
    const ev = await emit({ name: "job.team_taken", subjectType: "job", subjectId: job.id, data: { code: job.code, personId: actor.personId } });
    await notifyCompany(tx, job.company_id, { category: "jobs", kind: "job.team_taken", title: `${actor.personName ?? "Someone on your team"} took ${job.code}`, body: `${job.title.slice(0, 60)} · team work: no Pantara fee.`, href: `/jobs/${job.code}#route`, eventId: ev.id }, { except: actor.personId, roles: ["owner"] });
    return did(`${job.code} is yours to do for the team. Mark it done on the job when it is finished.`, { href: `/jobs/${job.code}#route` });
  },
});

/** jobs.teamDone — the team member (or an owner) marks team work done. Nobody outside confirms it, so it closes without a fee and without
 *  counting towards the company's own score; the steps after it in a project go ahead. */
export const teamDone = defineAct({
  name: "jobs.teamDone",
  input: TeamJobInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const job = await tx.selectFrom("jobs").select([...ROUTED_COLS]).where("id", "=", input.jobId).forUpdate().executeTakeFirst();
    if (!job || job.company_id !== actor.companyId) throw new Refused("No such job.", "not-found");
    may(actor, "company.act", null);
    if (!job.team_person_id || job.state !== "open") throw new Refused(job.state !== "open" ? `It is ${STATE_LABEL[job.state] ?? job.state} already.` : "Nobody on your team has taken it yet.", "not-team-taken");
    if (job.team_person_id !== actor.personId && actor.role !== "owner") throw new Refused("The teammate doing it, or an owner, marks it done.", "not-yours");
    await tx.updateTable("jobs").set({ state: "confirmed", confirmed_at: new Date() }).where("id", "=", job.id).execute();
    await emit({ name: "job.team_done", subjectType: "job", subjectId: job.id, data: { code: job.code, personId: job.team_person_id } });
    return did(`${job.code} is done by your team. No fee, and it does not count towards your own score.`, { href: `/jobs/${job.code}` });
  },
});

