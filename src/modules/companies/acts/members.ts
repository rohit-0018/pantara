// companies.inviteMember / withdrawInvite / acceptInvite / changeRole / removeMember / transferOwnership
// SPEC §People inside a company · 1–8, U1–U5
import "../../accounts/mail";
import { z } from "zod";
import { defineAct, did } from "@/core/act";
import { Refused, isDbError } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7, token as mintToken } from "@/core/ids";
import { sha256 } from "@/core/secret";
import { within } from "@/core/rate";
import { queueMail } from "@/core/ports/mailer";
import { revokeCompanySessions, type Role } from "@/core/session";
import { notify, notifyCompany } from "@/core/notify";
import { tellJoined } from "./invite-seats";
import { InviteMemberInput, WithdrawInviteInput, AcceptInviteInput, ChangeRoleInput, RemoveMemberInput, TransferOwnershipInput } from "../schema";

/** The 0001 trigger raises exactly this when a change would leave a company with no owner (26 Q-27). */
const LAST_OWNER = { code: "P0001", message: "last_owner" };

export const inviteMember = defineAct({
  name: "companies.inviteMember",
  input: InviteMemberInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.manage_members", null);
    const v = await within("invites", actor.companyId!);
    if (!v.ok) throw new Refused(v.says, "rate-limited");
    const already = await tx.selectFrom("memberships").innerJoin("persons", "persons.id", "memberships.person_id").select("memberships.id")
      .where("memberships.company_id", "=", actor.companyId!).where("memberships.removed_at", "is", null).where("persons.email", "=", input.email).executeTakeFirst();
    if (already) throw new Refused("That person is already on the account.", "already-member");
    const open = await tx.selectFrom("member_invites").select("id").where("company_id", "=", actor.companyId!).where("email", "=", input.email)
      .where("accepted_at", "is", null).where("withdrawn_at", "is", null).where("expires_at", ">", new Date()).executeTakeFirst();
    if (open) throw new Refused("An invitation to that address is already waiting.", "already-invited");
    const raw = mintToken(24);
    const id = uuidv7();
    const expires = new Date(Date.now() + 7 * 86400_000);
    await tx.insertInto("member_invites").values({
      id, company_id: actor.companyId!, email: input.email, role: input.role, token_hash: sha256(raw),
      invited_by: actor.personId, expires_at: expires,
    }).execute();
    await queueMail(tx, { to: input.email, template: "member-invite", data: { inviter: actor.personName ?? actor.email, company: actor.companyName, role: input.role, token: raw, until: expires.toISOString() } });
    await emit({ name: "member.invited", subjectType: "company", subjectId: actor.companyId!, data: { inviteId: id, role: input.role } });
    return did(`Invitation sent to ${input.email} as ${input.role}. It works for 7 days.`, { shows: { inviteId: id } });
  },
});

export const withdrawInvite = defineAct({
  name: "companies.withdrawInvite",
  input: WithdrawInviteInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.manage_members", null);
    const inv = await tx.selectFrom("member_invites").selectAll().where("id", "=", input.inviteId).where("company_id", "=", actor.companyId!).executeTakeFirst();
    if (!inv || inv.accepted_at || inv.withdrawn_at) throw new Refused("That invitation is no longer open.", "gone");
    await tx.updateTable("member_invites").set({ withdrawn_at: new Date() }).where("id", "=", inv.id).execute();
    await emit({ name: "member.invite_withdrawn", subjectType: "company", subjectId: actor.companyId!, data: { inviteId: inv.id } });
    return did("Invitation withdrawn; the link no longer works.");
  },
});

/** A signed-in person accepts an invitation addressed to their email. */
export const acceptInvite = defineAct({
  name: "companies.acceptInvite",
  input: AcceptInviteInput,
  requires: "verified",
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    const inv = await tx.selectFrom("member_invites").selectAll().where("token_hash", "=", sha256(input.token)).forUpdate().executeTakeFirst();
    if (!inv || inv.accepted_at || inv.withdrawn_at || new Date(inv.expires_at) < new Date()) throw new Refused("That invitation is no longer open.", "gone");
    if (inv.email.toLowerCase() !== actor.email.toLowerCase()) throw new Refused("That invitation was sent to a different address.", "wrong-person");
    const existing = await tx.selectFrom("memberships").select(["id", "removed_at"]).where("person_id", "=", actor.personId).where("company_id", "=", inv.company_id).executeTakeFirst();
    if (existing && !existing.removed_at) throw new Refused("You are already on that account.", "already-member");
    if (existing) await tx.updateTable("memberships").set({ role: inv.role as Role, removed_at: null, created_by: inv.invited_by }).where("id", "=", existing.id).execute();
    else await tx.insertInto("memberships").values({ id: uuidv7(), person_id: actor.personId, company_id: inv.company_id, role: inv.role as Role, created_by: inv.invited_by }).execute();
    await tx.updateTable("member_invites").set({ accepted_at: new Date() }).where("id", "=", inv.id).execute();
    await tx.updateTable("sessions").set({ company_id: inv.company_id, moved_from_company_id: null }).where("id", "=", actor.sessionId).execute();
    const company = await tx.selectFrom("companies").select("name").where("id", "=", inv.company_id).executeTakeFirstOrThrow();
    const ev = await emit({ name: "member.joined", subjectType: "company", subjectId: inv.company_id, data: { personId: actor.personId, role: inv.role } });
    // the owners, and the person who invited them, hear who is on the account now (26 N-6)
    await tellJoined(tx, { companyId: inv.company_id, companyName: company.name, role: inv.role, invitedBy: inv.invited_by }, { personId: actor.personId, name: actor.personName ?? actor.email }, ev.id);
    return did(`You are on ${company.name} as ${inv.role}.`, { href: "/" });
  },
});

export const changeRole = defineAct({
  name: "companies.changeRole",
  input: ChangeRoleInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const m = await tx.selectFrom("memberships").selectAll().where("company_id", "=", actor.companyId!).where("person_id", "=", input.personId).where("removed_at", "is", null).forUpdate().executeTakeFirst();
    if (!m) throw new Refused("That person is not on the account.", "not-member");
    may(actor, "membership.change_role", { personId: m.person_id, role: m.role as Role, to: input.role });
    if (m.role === input.role) return did("Nothing to change.");
    try {
      await tx.updateTable("memberships").set({ role: input.role }).where("id", "=", m.id).execute();
    } catch (e) {
      if (isDbError(e, LAST_OWNER)) throw new Refused("A company must keep at least one owner. Make somebody else an owner first.", "last-owner");
      throw e;
    }
    const ev = await emit({ name: "member.role_changed", subjectType: "company", subjectId: actor.companyId!, data: { personId: m.person_id, from: m.role, to: input.role } });
    // the person whose access changed is told, by mail too (26 N-6)
    if (m.person_id !== actor.personId) await notify(tx, { personId: m.person_id, companyId: actor.companyId, category: "security", kind: "member.role_changed", title: `Your role on ${actor.companyName ?? "a company"} is ${input.role} now`, body: `It was ${m.role}. ${actor.personName ?? "An owner"} changed it.`, href: "/settings#companies", names: [actor.companyName, actor.personName], eventId: ev.id });
    // a clear result, naming who and what the role now lets them do (25 T-27)
    const who = m.person_id === actor.personId ? "You are" : `${(await tx.selectFrom("persons").select(["name", "email"]).where("id", "=", m.person_id).executeTakeFirst().then((p) => p?.name ?? p?.email)) ?? "They"} is`;
    const can = ({ owner: "can do anything on the account", manager: "can post, accept and message, not change who is on the account", viewer: "can read, not post, accept or message" } as Record<string, string>)[input.role] ?? "";
    return did(`Role changed: ${who} ${input.role === "owner" ? "an" : "a"} ${input.role} now, and ${can}.`, { href: "/settings#people" });
  },
});

export const removeMember = defineAct({
  name: "companies.removeMember",
  input: RemoveMemberInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const m = await tx.selectFrom("memberships").selectAll().where("company_id", "=", actor.companyId!).where("person_id", "=", input.personId).where("removed_at", "is", null).forUpdate().executeTakeFirst();
    if (!m) throw new Refused("That person is not on the account.", "not-member");
    may(actor, "membership.remove", { personId: m.person_id, role: m.role as Role });
    try {
      await tx.updateTable("memberships").set({ removed_at: new Date() }).where("id", "=", m.id).execute();
    } catch (e) {
      if (isDbError(e, LAST_OWNER)) throw new Refused("A company must keep at least one owner.", "last-owner");
      throw e;
    }
    await revokeCompanySessions(tx, m.person_id, actor.companyId!, "removed from the company");
    const ev = await emit({ name: "member.removed", subjectType: "company", subjectId: actor.companyId!, data: { personId: m.person_id } });
    // their access just ended, so the notice is personal (no company): a removed member's company notices are hidden (24 E-2) (26 N-6)
    if (m.person_id !== actor.personId) await notify(tx, { personId: m.person_id, companyId: null, category: "security", kind: "member.removed", title: `You were removed from ${actor.companyName ?? "a company"} on Pantara`, body: "You can no longer act as it or read its pages. Your account and your other companies are untouched.", href: "/settings#companies", names: [actor.companyName], eventId: ev.id });
    return did("Removed. Their access to this company ended now; their other companies are untouched.", { href: "/settings#people" });
  },
});

export const transferOwnership = defineAct({
  name: "companies.transferOwnership",
  input: TransferOwnershipInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.transfer", null);
    if (input.personId === actor.personId) throw new Refused("You already own it.", "self");
    const target = await tx.selectFrom("memberships").selectAll().where("company_id", "=", actor.companyId!).where("person_id", "=", input.personId).where("removed_at", "is", null).forUpdate().executeTakeFirst();
    if (!target) throw new Refused("That person is not on the account.", "not-member");
    await tx.updateTable("memberships").set({ role: "owner" }).where("id", "=", target.id).execute();
    await tx.updateTable("memberships").set({ role: "manager" }).where("company_id", "=", actor.companyId!).where("person_id", "=", actor.personId).execute();
    const ev = await emit({ name: "ownership.transferred", subjectType: "company", subjectId: actor.companyId!, data: { from: actor.personId, to: input.personId } });
    // both sides of a handover hear it by mail: the old owner too, since a taken session could hand a company away (26 N-6)
    const co = actor.companyName ?? "the company";
    await notify(tx, { personId: input.personId, companyId: actor.companyId, category: "security", kind: "ownership.received", title: `You own ${co} now`, body: `${actor.personName ?? "The owner"} handed it to you and is a manager now.`, href: "/settings#people", names: [actor.companyName, actor.personName], eventId: ev.id });
    await notify(tx, { personId: actor.personId, companyId: actor.companyId, category: "security", kind: "ownership.handed", title: `You handed ${co} to another owner`, body: "You are a manager now. If that was not you, reach support from Help right away.", href: "/settings#people", names: [actor.companyName], eventId: ev.id });
    return did("Ownership handed over. You are a manager now.");
  },
});

/** Leave the company this device acts as, by choice (27 P-3): any role, except the last owner, who hands over first. The person's devices
 *  on it move to their next company, or to none (still signed in); the owners hear who left. */
export const leaveCompany = defineAct({
  name: "companies.leave",
  input: z.object({}),
  requires: "company",
  async run({ actor, tx, emit }) {
    may(actor, "membership.leave", null);
    const co = actor.companyName ?? "the company", companyId = actor.companyId!;
    const m = await tx.selectFrom("memberships").select(["id", "role"]).where("company_id", "=", companyId).where("person_id", "=", actor.personId).where("removed_at", "is", null).forUpdate().executeTakeFirst();
    if (!m) throw new Refused(`You are not on ${co} any more.`, "not-member");
    try {
      await tx.updateTable("memberships").set({ removed_at: new Date() }).where("id", "=", m.id).execute();
    } catch (e) {
      if (isDbError(e, LAST_OWNER)) throw new Refused(`You are the last owner of ${co}. Make somebody else an owner, or hand ownership over, before you leave.`, "last-owner");
      throw e;
    }
    await revokeCompanySessions(tx, actor.personId, companyId, "left the company", { keep: true });
    await tx.updateTable("sessions").set({ moved_from_company_id: null }).where("id", "=", actor.sessionId).execute(); // this device was told just now
    const now = await tx.selectFrom("sessions as s").innerJoin("companies as c", "c.id", "s.company_id").select("c.name").where("s.id", "=", actor.sessionId).executeTakeFirst();
    const ev = await emit({ name: "member.left", subjectType: "company", subjectId: companyId, data: { personId: actor.personId, role: m.role } });
    await notifyCompany(tx, companyId, { category: "security", kind: "member.left", title: `${actor.personName ?? actor.email} left ${co}`, body: `They were ${m.role === "owner" ? "an" : "a"} ${m.role}. Their access to the company ended when they left.`, href: "/settings#people", names: [actor.personName, actor.companyName], eventId: ev.id }, { roles: ["owner"], except: actor.personId });
    return did(`You left ${co}. ${now ? `This device acts as ${now.name} now.` : "You are on no company now; your account stays."}`, { href: now ? "/" : "/settings#companies" });
  },
});
