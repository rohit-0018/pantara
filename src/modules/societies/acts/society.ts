// societies.create / setDoor / apply / decideApplication / vote / removeMember / readmit / transferRunning / setRole / leave / inviteCompany / declineInvite / post — SPEC §Societies · 2–14, U1–U7
import { sql } from "kysely";
import { defineAct, did, type ActContext } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { notifyCompany } from "@/core/notify";
import type { Tx } from "@/core/db/client";
import type { Actor } from "@/core/session";
import { evaluateDoor, doorParams, votes, seatsFull, seatsSay, seatsSayOf, DOORS, AFTER_REFUSAL } from "../doors";
import { fmtDate } from "@/core/when";
import { CreateInput, SetDoorInput, SocietyIdInput, DecideInput, VoteInput, MemberInput, RemoveInput, PostInput, InviteIdInput, RoleInput } from "../schema";
import { isRunner, RUNNER_ROLES } from "../roles";
import { LIVE_STATES } from "../events";

const lastOwner = (e: unknown) => (e as { constraint?: string }).constraint === "society_last_owner" || String((e as { message?: string }).message ?? e).includes("at least one owner");

async function runs(tx: Tx, actor: Actor, societyId: string) {
  const s = await tx.selectFrom("societies").selectAll().where("id", "=", societyId).forUpdate().executeTakeFirst();
  if (!s) throw new Refused("No such room.", "not-found");
  const m = await tx.selectFrom("society_members").select("role").where("society_id", "=", s.id).where("company_id", "=", actor.companyId!).where("left_at", "is", null).executeTakeFirst();
  if (!m || !isRunner(m.role)) throw new Refused("Only the people running this room can do that.", "not-runner");
  may(actor, "company.edit", null);
  return { s, role: m.role };
}

/** `self`: the person whose own act let them in (an open door); they saw it on screen and are not told again (26 N-23). */
async function admit(tx: Tx, s: { id: string; slug: string; name: string; conversation_id: string | null }, companyId: string, byPersonId: string | null, applicationId: string | null, self: string | null = null) {
  // every way in (a door, a runner, a vote, an invitation) stops at the plan's seats (Plans p3 "Societies you belong to, joined or created")
  const full = await seatsFull(tx, companyId, true);
  if (full) throw new Refused(self ? seatsSay(full) : seatsSayOf((await tx.selectFrom("companies").select("name").where("id", "=", companyId).executeTakeFirstOrThrow()).name, full), "cap");
  await tx.insertInto("society_members").values({ society_id: s.id, company_id: companyId }).onConflict((oc) => oc.columns(["society_id", "company_id"]).doUpdateSet({ left_at: null, joined_at: new Date(), role: "member", removed_at: null, removed_by: null, removed_reason: null })).execute(); // back in: a removal is lifted
  if (applicationId) await tx.updateTable("society_applications").set({ state: "admitted", decided_by: byPersonId, decided_at: new Date() }).where("id", "=", applicationId).execute();
  if (s.conversation_id) await tx.insertInto("conversation_members").values({ conversation_id: s.conversation_id, company_id: companyId }).onConflict((oc) => oc.columns(["conversation_id", "company_id"]).doUpdateSet({ archived: false, left_at: null })).execute();
  await tx.updateTable("societies").set((eb) => ({ member_count: eb.selectFrom("society_members").select((x) => x.fn.countAll<number>().as("n")).where("society_id", "=", s.id).where("left_at", "is", null) })).where("id", "=", s.id).execute();
  await tx.updateTable("society_invites").set({ state: "used" }).where("society_id", "=", s.id).where("company_id", "=", companyId).where("state", "=", "sent").execute();
  await notifyCompany(tx, companyId, { category: "societies", kind: "society.admitted", title: `You are in ${s.name}`, href: `/societies/${s.slug}`, names: [s.name] }, { except: self });
}

/** Refuses a waiting application: the reason, who decided, the spent invitation, and the applicant told what would change it
 *  (SPEC §Societies L311). A runner's refusal and a vote that can no longer admit both come through here. */
async function refuse(tx: Tx, emit: ActContext<unknown>["emit"], s: { id: string; slug: string; name: string }, a: { id: string; company_id: string }, byPersonId: string, reason: string | null) {
  await tx.updateTable("society_applications").set({ state: "refused", reason, decided_by: byPersonId, decided_at: new Date() }).where("id", "=", a.id).execute();
  // the invitation that let them into the queue is spent by the refusal: applying again takes a fresh one, as the notice says
  await tx.updateTable("society_invites").set({ state: "withdrawn", decided_by: byPersonId, decided_at: new Date() }).where("society_id", "=", s.id).where("company_id", "=", a.company_id).where("state", "=", "sent").execute();
  await emit({ name: "society.refused", subjectType: "society", subjectId: s.id, data: { companyId: a.company_id, reason } });
  // the door holds them to the same sentence until it is true (SPEC L313)
  await notifyCompany(tx, a.company_id, { category: "societies", kind: "society.refused", title: `${s.name} did not admit you`, body: `${reason ? `${reason.trim().replace(/[.!?]+$/, "")}. ` : ""}You can apply again when ${AFTER_REFUSAL}.` /* a sentence of its own (25 T-7) */, href: `/societies/${s.slug}`, names: [s.name] });
}

export const create = defineAct({
  name: "societies.create",
  input: CreateInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.edit", null);
    const taken = await tx.selectFrom("societies").select("id").where("slug", "=", input.slug).executeTakeFirst();
    if (taken) throw new Refused("That address is taken.", "slug-taken");
    const full = await seatsFull(tx, actor.companyId!, true); // a room you open is a society you belong to (Plans p3)
    if (full) throw new Refused(seatsSay(full), "cap");
    const params = await doorParams(tx, input.door);
    const id = uuidv7(); const conv = uuidv7();
    await tx.insertInto("conversations").values({ id: conv, kind: "society", society_id: null, title: input.name }).execute();
    await tx.insertInto("societies").values({ id, slug: input.slug, name: input.name, purpose: input.purpose, owner_company_id: actor.companyId!, door_kind: input.door.kind, door_params: JSON.stringify(params), member_count: 1, conversation_id: conv }).execute();
    await tx.updateTable("conversations").set({ society_id: id }).where("id", "=", conv).execute();
    await tx.insertInto("society_members").values({ society_id: id, company_id: actor.companyId!, role: "owner" }).execute();
    await tx.insertInto("conversation_members").values({ conversation_id: conv, company_id: actor.companyId! }).execute();
    await emit({ name: "society.created", subjectType: "society", subjectId: id, data: { slug: input.slug, door: input.door.kind } });
    return did(`${input.name} is open at /societies/${input.slug}.`, { href: `/societies/${input.slug}`, shows: { societyId: id } });
  },
});

export const setDoor = defineAct({
  name: "societies.setDoor",
  input: SetDoorInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const { s } = await runs(tx, actor, input.societyId);
    const params = await doorParams(tx, input.door);
    // the same door saved again changes nothing: no event, so a refusal that stands until the door changes is not lifted by a re-save (review W3-close)
    const canon = (v: unknown) => JSON.stringify(v ?? {}, (_, x) => x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => a.localeCompare(b))) : x); // jsonb keeps its own key order
    const same = s.door_kind === input.door.kind && canon(s.door_params) === canon(params);
    if (same) return did(`The door is already ${DOORS[input.door.kind]!.setTo}.`, { href: `/societies/${s.slug}` });
    await tx.updateTable("societies").set({ door_kind: input.door.kind, door_params: JSON.stringify(params) }).where("id", "=", s.id).execute();
    await emit({ name: "society.door_changed", subjectType: "society", subjectId: s.id, data: { door: input.door.kind, params } });
    return did(`The door is now ${DOORS[input.door.kind]!.setTo}.`, { href: `/societies/${s.slug}` });
  },
});

export const apply = defineAct({
  name: "societies.apply",
  input: SocietyIdInput,
  requires: "company",
  rate: { gate: "messages.send.hour", subject: (_, a) => a.personId }, // each application notifies every runner (gap P4-6)
  async run({ input, actor, tx, emit }) {
    may(actor, "company.act", null);
    const s = await tx.selectFrom("societies").selectAll().where("id", "=", input.societyId).forUpdate().executeTakeFirst();
    if (!s) throw new Refused("No such room.", "not-found");
    const member = await tx.selectFrom("society_members").select("role").where("society_id", "=", s.id).where("company_id", "=", actor.companyId!).where("left_at", "is", null).executeTakeFirst();
    if (member) throw new Refused("You are already in this room.", "already-member");
    const waiting = await tx.selectFrom("society_applications").select("id").where("society_id", "=", s.id).where("company_id", "=", actor.companyId!).where("state", "=", "waiting").executeTakeFirst();
    if (waiting) throw new Refused("Your application is in the queue.", "already-waiting");
    const full = await seatsFull(tx, actor.companyId!, true);
    if (full) throw new Refused(seatsSay(full), "cap");
    // a runner's re-admit is the room's yes already: accepting it puts the company straight in, whatever the door (28 K-7)
    const back = await tx.selectFrom("society_invites").select("id").where("society_id", "=", s.id).where("company_id", "=", actor.companyId!).where("state", "=", "sent").where("readmit", "=", true).executeTakeFirst();
    if (back) {
      await admit(tx, s, actor.companyId!, null, null, actor.personId);
      await emit({ name: "society.admitted", subjectType: "society", subjectId: s.id, data: { companyId: actor.companyId, readmitted: true } });
      return did(`You are back in ${s.name}.`, { href: `/societies/${s.slug}` });
    }
    const verdict = await evaluateDoor(tx, s.door_kind, actor.companyId!, s.id, s.door_params as Record<string, unknown>);
    if (!verdict.clears) throw new Refused(`${verdict.says} ${verdict.wouldPass}`.trim(), "door");
    const id = uuidv7();
    await tx.insertInto("society_applications").values({ id, society_id: s.id, company_id: actor.companyId! }).execute();
    await emit({ name: "society.applied", subjectType: "society", subjectId: s.id, data: { applicationId: id, companyId: actor.companyId } });
    if (verdict.auto) {
      await admit(tx, s, actor.companyId!, null, id, actor.personId);
      await emit({ name: "society.admitted", subjectType: "society", subjectId: s.id, data: { companyId: actor.companyId, auto: true } });
      return did(`${verdict.says} You are in.`, { href: `/societies/${s.slug}` });
    }
    // the runners decide; behind a vote door every member company decides, so each is asked for its vote (26 N-14)
    const vote = votes(s.door_kind);
    const deciders = await tx.selectFrom("society_members").select("company_id").where("society_id", "=", s.id).$if(!vote, (q) => q.where("role", "in", [...RUNNER_ROLES])).where("left_at", "is", null).execute();
    for (const r of deciders) {
      await notifyCompany(tx, r.company_id, { category: "societies", kind: "society.applied", title: vote ? `${actor.companyName ?? "A company"} asks to join ${s.name}: your vote` : `${actor.companyName ?? "A company"} applied to ${s.name}`, body: vote ? "The room's door is a members' vote. Vote for or against it from the room's queue." : null, href: `/societies/${s.slug}`, names: [actor.companyName, s.name], eventId: null });
    }
    return did(`${verdict.says} You are in the queue.`, { href: `/societies/${s.slug}`, shows: { applicationId: id } });
  },
});

export const decideApplication = defineAct({
  name: "societies.decideApplication",
  input: DecideInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const a = await tx.selectFrom("society_applications").selectAll().where("id", "=", input.applicationId).forUpdate().executeTakeFirst();
    if (!a) throw new Refused("No such application.", "not-found");
    const { s } = await runs(tx, actor, a.society_id);
    if (a.state !== "waiting") throw new Refused(`Already ${a.state}.`, "already-decided");
    if (input.decision === "admit") { await admit(tx, s, a.company_id, actor.personId, a.id); await emit({ name: "society.admitted", subjectType: "society", subjectId: s.id, data: { companyId: a.company_id, by: actor.personId } }); return did("Admitted.", { href: `/societies/${s.slug}` }); }
    await refuse(tx, emit, s, a, actor.personId, input.reason ?? null);
    return did("Refused; they are told the reason.", { href: `/societies/${s.slug}` });
  },
});

export const vote = defineAct({
  name: "societies.vote",
  input: VoteInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.act", null);
    const a = await tx.selectFrom("society_applications").selectAll().where("id", "=", input.applicationId).forUpdate().executeTakeFirst();
    if (!a || a.state !== "waiting") throw new Refused("No open application.", "not-found");
    const s = await tx.selectFrom("societies").selectAll().where("id", "=", a.society_id).executeTakeFirstOrThrow();
    if (!votes(s.door_kind)) throw new Refused("This room's door is not a vote.", "no-vote");
    const member = await tx.selectFrom("society_members").select("role").where("society_id", "=", s.id).where("company_id", "=", actor.companyId!).where("left_at", "is", null).executeTakeFirst();
    if (!member) throw new Refused("Only members vote.", "not-member");
    await tx.insertInto("society_votes").values({ application_id: a.id, company_id: actor.companyId!, vote: input.vote }).onConflict((oc) => oc.columns(["application_id", "company_id"]).doUpdateSet({ vote: input.vote, at: new Date() })).execute();
    // only companies still in the room count: a vote cast before leaving or being removed no longer speaks for the room (gap P3-6)
    const t = await tx.selectFrom("society_members as m").leftJoin("society_votes as v", (j) => j.onRef("v.company_id", "=", "m.company_id").on("v.application_id", "=", a.id))
      .select((eb) => [eb.fn.countAll<number>().as("members"), sql<number>`count(*) filter (where v.vote)`.as("yes"), sql<number>`count(*) filter (where v.vote = false)`.as("no")])
      .where("m.society_id", "=", s.id).where("m.left_at", "is", null).executeTakeFirstOrThrow();
    const [members, yes, no] = [Number(t.members), Number(t.yes), Number(t.no)];
    const needs = Number((s.door_params as { threshold?: number }).threshold ?? 1);
    if (yes >= needs) {
      // a full applicant waits with its vote kept; the next vote or a runner's Admit lets it in once it frees a seat (Plans p3)
      const full = await seatsFull(tx, a.company_id, true);
      if (full) return did(`Vote recorded: ${yes} of ${needs}. ${seatsSayOf((await tx.selectFrom("companies").select("name").where("id", "=", a.company_id).executeTakeFirstOrThrow()).name, full)}`, { href: `/societies/${s.slug}` });
      await admit(tx, s, a.company_id, actor.personId, a.id);
      await emit({ name: "society.admitted", subjectType: "society", subjectId: s.id, data: { companyId: a.company_id, votes: yes } });
      return did(`${yes} of ${needs} ${needs === 1 ? "vote" : "votes"}: admitted.`, { href: `/societies/${s.slug}` });
    }
    // a members' vote decides both ways (SPEC §Societies L309, L311): once the votes against leave too few members to reach the
    // threshold, or a majority of the room has voted against, the application is refused with the reason, not left waiting for a runner.
    // Only a vote against ever refuses, and only when the room could have reached the threshold: with fewer members than votes needed
    // the vote cannot decide, so the application waits for a runner, and the queue says so (review 23 R-4)
    const impossible = members >= needs && yes + (members - yes - no) < needs;
    if (!input.vote && no > 0 && (impossible || no * 2 > members)) {
      await refuse(tx, emit, s, a, actor.personId, `The members voted ${no} against and ${yes} for; ${needs} ${needs === 1 ? "vote" : "votes"} in favour ${needs === 1 ? "was" : "were"} needed.`);
      return did(`Vote recorded: ${no} against with ${members} in the room, so the application is refused and they are told why.`, { href: `/societies/${s.slug}` });
    }
    if (members < needs) return did(`Vote recorded: ${yes} of ${needs}. The room has ${members} ${members === 1 ? "member" : "members"}, fewer than the votes needed, so a runner decides this application.`, { href: `/societies/${s.slug}` });
    return did(`Vote recorded: ${yes} of ${needs}.`, { href: `/societies/${s.slug}` });
  },
});

export const removeMember = defineAct({
  name: "societies.removeMember",
  input: RemoveInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const { s } = await runs(tx, actor, input.societyId);
    if (input.companyId === actor.companyId) throw new Refused("Leave the room instead of removing yourself.", "self");
    // the removal is kept on the seat (who, when, why): the door refuses them until a runner invites or re-admits them (25 T-1)
    let gone;
    try {
      gone = await tx.updateTable("society_members").set({ left_at: new Date(), removed_at: new Date(), removed_by: actor.personId, removed_reason: input.reason }).where("society_id", "=", s.id).where("company_id", "=", input.companyId).where("left_at", "is", null).executeTakeFirst();
    } catch (e) { if (lastOwner(e)) throw new Refused("That is the last owner; hand the running of the room over first.", "last-owner"); throw e; }
    if (!Number(gone.numUpdatedRows)) throw new Refused("That company is not in the room.", "not-member");
    if (s.conversation_id) await tx.updateTable("conversation_members").set({ left_at: new Date() }).where("conversation_id", "=", s.conversation_id).where("company_id", "=", input.companyId).execute();
    await tx.updateTable("society_invites").set({ state: "withdrawn", decided_by: actor.personId, decided_at: new Date() }).where("society_id", "=", s.id).where("company_id", "=", input.companyId).where("state", "=", "sent").execute(); // an old invitation is not a way back
    await tx.updateTable("societies").set((eb) => ({ member_count: eb.selectFrom("society_members").select((x) => x.fn.countAll<number>().as("n")).where("society_id", "=", s.id).where("left_at", "is", null) })).where("id", "=", s.id).execute();
    await emit({ name: "society.left", subjectType: "society", subjectId: s.id, data: { companyId: input.companyId, removed: true, reason: input.reason } });
    await notifyCompany(tx, input.companyId, { category: "societies", kind: "society.removed", title: `You were removed from ${s.name}`, body: `The reason given: ${input.reason.replace(/[.!?]+$/, "")}. You stay out until a runner invites you back.`, href: `/societies/${s.slug}` });
    return did("Removed; they are told the reason, and they stay out until a runner lets them back in.", { href: `/societies/${s.slug}` });
  },
});

/** A runner lets a removed company back in (25 T-1). It is an invitation the company accepts from the room's page, which puts it straight in
 *  whatever the door: a company is never made a member of a room, or put back in its conversation, without saying yes; and only a live
 *  company can be asked, as for any invitation (28 K-7). */
export const readmit = defineAct({
  name: "societies.readmit",
  input: MemberInput,
  requires: "company",
  rate: { gate: "invites", subject: (_, a) => a.companyId! },
  async run({ input, actor, tx, emit }) {
    const { s } = await runs(tx, actor, input.societyId);
    const seat = await tx.selectFrom("society_members").select(["removed_at"]).where("society_id", "=", s.id).where("company_id", "=", input.companyId).executeTakeFirst();
    if (!seat?.removed_at) throw new Refused("That company was not removed from this room; it can apply at the door.", "not-removed");
    const target = await tx.selectFrom("companies").select(["name", "state"]).where("id", "=", input.companyId).executeTakeFirstOrThrow();
    if (!(LIVE_STATES as readonly string[]).includes(target.state)) throw new Refused(`${target.name} is ${target.state}; it cannot be let back in now.`, "not-active");
    await tx.insertInto("society_invites").values({ id: uuidv7(), society_id: s.id, company_id: input.companyId, invited_by: actor.personId, readmit: true }).onConflict((oc) => oc.columns(["society_id", "company_id"]).doUpdateSet({ state: "sent", invited_by: actor.personId, readmit: true, decided_by: null, decided_at: null })).execute();
    await emit({ name: "society.invited", subjectType: "society", subjectId: s.id, data: { companyId: input.companyId, readmit: true } });
    await notifyCompany(tx, input.companyId, { category: "societies", kind: "society.invited", title: `${s.name} lets you back in`, body: "A runner lifted your removal. Join from the room's page and you are in; or decline the invitation.", href: `/societies/${s.slug}`, names: [s.name] });
    return did(`Invited back; removed on ${fmtDate(seat.removed_at, actor.settings)}. They are a member again once they accept.`, { href: `/societies/${s.slug}` });
  },
});

export const transferRunning = defineAct({
  name: "societies.transferRunning",
  input: MemberInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const { s, role } = await runs(tx, actor, input.societyId);
    if (role !== "owner") throw new Refused("Only the owner hands the running over.", "not-owner");
    if (input.companyId === actor.companyId) throw new Refused("You run it already; hand it to another member.", "self"); // else the room is left with no owner (QA W3-7)
    const target = await tx.selectFrom("society_members as m").innerJoin("companies as c", "c.id", "m.company_id").select(["c.name", "c.state"]).where("m.society_id", "=", s.id).where("m.company_id", "=", input.companyId).where("m.left_at", "is", null).executeTakeFirst();
    if (!target) throw new Refused("They must be a member first.", "not-member");
    if (!(LIVE_STATES as readonly string[]).includes(target.state)) throw new Refused(`${target.name} is ${target.state}; it cannot run the room now.`, "not-active"); // as for readmit and succession (QA W3-7)
    await tx.updateTable("society_members").set({ role: "owner" }).where("society_id", "=", s.id).where("company_id", "=", input.companyId).execute();
    await tx.updateTable("society_members").set({ role: "admin" }).where("society_id", "=", s.id).where("company_id", "=", actor.companyId!).execute();
    await tx.updateTable("societies").set({ owner_company_id: input.companyId }).where("id", "=", s.id).execute();
    await emit({ name: "society.transferred", subjectType: "society", subjectId: s.id, data: { from: actor.companyId, to: input.companyId } });
    await notifyCompany(tx, input.companyId, { names: [actor.companyName], category: "societies", kind: "society.owner", title: `You run ${s.name} now`, body: `${actor.companyName ?? "The owner"} handed the running of the room to you and stays on as an admin.`, href: `/societies/${s.slug}` });
    return did("Handed over. You stay on as an admin.", { href: `/societies/${s.slug}` });
  },
});

export const setRole = defineAct({
  name: "societies.setRole",
  input: RoleInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const { s, role } = await runs(tx, actor, input.societyId);
    if (role !== "owner") throw new Refused("Only the owner names the admins.", "not-owner");
    if (input.companyId === actor.companyId) throw new Refused("You own the room; name another member.", "self");
    const target = await tx.selectFrom("society_members as m").innerJoin("companies as c", "c.id", "m.company_id").select(["m.role", "c.name", "c.state"]).where("m.society_id", "=", s.id).where("m.company_id", "=", input.companyId).where("m.left_at", "is", null).executeTakeFirst();
    if (!target) throw new Refused("They must be a member first.", "not-member");
    if (target.role === "owner") throw new Refused(`${target.name} owns the room too; an owner is not made an admin.`, "owner");
    if (input.admin === (target.role === "admin")) throw new Refused(`${target.name} is ${input.admin ? "an admin" : "not an admin"} already.`, "unchanged");
    if (input.admin && !(LIVE_STATES as readonly string[]).includes(target.state)) throw new Refused(`${target.name} is ${target.state}; it cannot help run the room now.`, "not-active");
    await tx.updateTable("society_members").set({ role: input.admin ? "admin" : "member" }).where("society_id", "=", s.id).where("company_id", "=", input.companyId).execute();
    await emit({ name: "society.role_changed", subjectType: "society", subjectId: s.id, data: { companyId: input.companyId, role: input.admin ? "admin" : "member" } });
    await notifyCompany(tx, input.companyId, { names: [s.name], category: "societies", kind: "society.role", title: input.admin ? `You help run ${s.name} now` : `You no longer help run ${s.name}`, body: input.admin ? "As an admin you admit, refuse and remove, set the door and invite; and if the owner stops acting, the running passes to its longest-standing admin." : "You stay a member.", href: `/societies/${s.slug}` });
    return did(input.admin ? `${target.name} is an admin: it admits, refuses and removes beside you, and can take the running over if yours stops acting.` : `${target.name} is a member again.`, { href: `/societies/${s.slug}` });
  },
});

export const leave = defineAct({
  name: "societies.leave",
  input: SocietyIdInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.edit", null);
    const s = await tx.selectFrom("societies").selectAll().where("id", "=", input.societyId).forUpdate().executeTakeFirst();
    if (!s) throw new Refused("No such room.", "not-found");
    try {
      const r = await tx.updateTable("society_members").set({ left_at: new Date() }).where("society_id", "=", s.id).where("company_id", "=", actor.companyId!).where("left_at", "is", null).executeTakeFirst();
      if (!Number(r.numUpdatedRows)) throw new Refused("You are not in this room.", "not-member");
    } catch (e) { if (lastOwner(e)) throw new Refused("You are the last owner: hand the running over before leaving, so the room is never ownerless.", "last-owner"); throw e; }
    if (s.conversation_id) await tx.updateTable("conversation_members").set({ left_at: new Date() }).where("conversation_id", "=", s.conversation_id).where("company_id", "=", actor.companyId!).execute();
    await tx.updateTable("societies").set((eb) => ({ member_count: eb.selectFrom("society_members").select((x) => x.fn.countAll<number>().as("n")).where("society_id", "=", s.id).where("left_at", "is", null) })).where("id", "=", s.id).execute();
    await emit({ name: "society.left", subjectType: "society", subjectId: s.id, data: { companyId: actor.companyId } });
    return did(`You left ${s.name}.`, { href: "/societies" });
  },
});

export const inviteCompany = defineAct({
  name: "societies.inviteCompany",
  input: MemberInput,
  requires: "company",
  rate: { gate: "invites", subject: (_, a) => a.companyId! },
  async run({ input, actor, tx, emit }) {
    const { s } = await runs(tx, actor, input.societyId);
    if (input.companyId === actor.companyId) throw new Refused("That is your own company.", "self");
    const target = await tx.selectFrom("companies").select(["name", "state"]).where("id", "=", input.companyId).executeTakeFirst();
    if (!target) throw new Refused("No such company.", "not-found");
    if (!(LIVE_STATES as readonly string[]).includes(target.state)) throw new Refused(`${target.name} is ${target.state}; it cannot be invited now.`, "not-active"); // the one rule readmit uses (Q15)
    await tx.insertInto("society_invites").values({ id: uuidv7(), society_id: s.id, company_id: input.companyId, invited_by: actor.personId }).onConflict((oc) => oc.columns(["society_id", "company_id"]).doUpdateSet({ readmit: sql<boolean>`society_invites.state = 'sent' and society_invites.readmit`, state: "sent", invited_by: actor.personId })).execute(); // a re-admit still open stays one (28 K-7)
    await emit({ name: "society.invited", subjectType: "society", subjectId: s.id, data: { companyId: input.companyId } });
    await notifyCompany(tx, input.companyId, { category: "societies", kind: "society.invited", title: `${s.name} invites you`, body: s.purpose.slice(0, 160), href: `/societies/${s.slug}` });
    return did("Invited; they can apply and the door lets them through to the queue.", { href: `/societies/${s.slug}` });
  },
});

export const declineInvite = defineAct({
  name: "societies.declineInvite",
  input: InviteIdInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.act", null);
    const i = await tx.selectFrom("society_invites as i").innerJoin("societies as s", "s.id", "i.society_id").select(["i.id", "i.state", "i.company_id", "i.society_id", "s.name"]).where("i.id", "=", input.inviteId).forUpdate("i").executeTakeFirst();
    if (!i || i.company_id !== actor.companyId) throw new Refused("No such invitation for your company.", "not-found");
    if (i.state !== "sent") throw new Refused(`That invitation was already ${i.state === "used" ? "used" : i.state}.`, "already-decided");
    await tx.updateTable("society_invites").set({ state: "declined", decided_by: actor.personId, decided_at: new Date() }).where("id", "=", i.id).execute();
    await emit({ name: "society.invite_declined", subjectType: "society", subjectId: i.society_id, data: { companyId: actor.companyId } });
    return did(`Declined. ${i.name} is not told why, and a runner can invite you again.`, { href: "/inbox/requests" });
  },
});

export const post = defineAct({
  name: "societies.post",
  input: PostInput,
  requires: "company",
  rate: { gate: "messages.send.minute", subject: (_, a) => a.personId },
  async run({ input, actor, tx, emit }) {
    may(actor, "company.act", null);
    const s = await tx.selectFrom("societies").selectAll().where("id", "=", input.societyId).executeTakeFirst();
    if (!s?.conversation_id) throw new Refused("No such room.", "not-found");
    const member = await tx.selectFrom("society_members").select("role").where("society_id", "=", s.id).where("company_id", "=", actor.companyId!).where("left_at", "is", null).executeTakeFirst();
    if (!member) throw new Refused("Only members post inside the room.", "not-member");
    // a reply answers a live post in this same room; a reply to a reply goes under the post it answers, one level deep (25 T-3)
    let replyTo: string | null = null;
    if (input.replyTo) {
      const parent = await tx.selectFrom("messages").select(["id", "reply_to", "deleted_at"]).where("id", "=", input.replyTo).where("conversation_id", "=", s.conversation_id).executeTakeFirst();
      if (!parent || parent.deleted_at) throw new Refused("That post is not in the room any more.", "no-parent");
      replyTo = parent.reply_to ?? parent.id;
    }
    const id = uuidv7();
    await tx.insertInto("messages").values({ id, conversation_id: s.conversation_id, company_id: actor.companyId!, person_id: actor.personId, body: input.body, reply_to: replyTo }).execute();
    await tx.updateTable("conversations").set({ last_message_at: new Date() }).where("id", "=", s.conversation_id).execute();
    await tx.updateTable("conversation_members").set({ archived: false }).where("conversation_id", "=", s.conversation_id).where("company_id", "<>", actor.companyId!).where("archived", "=", true).where("left_at", "is", null).execute(); // out of the archive, as any new message
    await emit({ name: "society.posted", subjectType: "society", subjectId: s.id, data: { messageId: id, replyTo } });
    return did(replyTo ? "Replied in the room." : "Posted to the room.", { href: `/societies/${s.slug}#room`, shows: { messageId: id } });
  },
});
