import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { actorForToken, openSession } from "@/core/session";
import { tx } from "@/core/db/client";
import { inviteMember, withdrawInvite, acceptInvite, changeRole, removeMember, transferOwnership } from "../acts/members";
import { updateCompany, setFields, changeHandle } from "../acts/company";
import { membersOf, companyByHandle, whoDid } from "../queries";
import { actorFor, makeCompany, makePerson, outbox } from "../../../../tests/setup/helpers";

const device = { ua: "test", ip: null, country: null };

async function setup() {
  const owner = await makePerson();
  const co = await makeCompany(owner.id);
  const ownerActor = await actorFor(owner.id, co.id, "owner");
  await db().insertInto("fields").values([
    { id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 },
    { id: "FE", name: "Front End", hue_solid: "#8b47e0", hue_room: "#eee5fc", hue_deep: "#542a8a", position: 2 },
  ]).onConflict((oc) => oc.doNothing()).execute();
  return { owner, co, ownerActor };
}

async function tokenFor(invId: string) {
  // tests read the token from the queued mail
  const rows = await db().selectFrom("mail_outbox").select("data").where("template", "=", "member-invite").orderBy("created_at", "desc").execute();
  for (const r of rows) { const d = r.data as { token?: string }; if (d.token) return d.token; }
  throw new Error(`no invite mail for ${invId}`);
}

describe("people inside a company", () => {
  it("invites by email, the invitee joins with their own login and role, the invite can be withdrawn", async () => {
    // @spec §People · 1, 2, 3, U1
    const { ownerActor } = await setup();
    const colleague = await makePerson();
    const inv = await inviteMember({ email: colleague.email, role: "manager" }, { actor: ownerActor });
    expect(inv.ok).toBe(true);
    expect((await outbox(colleague.email)).map((m) => m.template)).toContain("member-invite");
    if (!inv.ok) throw new Error("invite failed");
    const token = await tokenFor((inv.shows as { inviteId: string }).inviteId);
    const stranger = await makePerson();
    const wrong = await acceptInvite({ token }, { actor: await actorFor(stranger.id) });
    expect(wrong.ok).toBe(false); if (!wrong.ok) expect(wrong.code).toBe("wrong-person");
    const ok = await acceptInvite({ token }, { actor: await actorFor(colleague.id) });
    expect(ok.ok).toBe(true);
    const members = await membersOf(ownerActor.companyId!);
    expect(members.find((m) => m.person_id === colleague.id)?.role).toBe("manager");
    const second = await inviteMember({ email: "third@example.test", role: "viewer" }, { actor: ownerActor });
    if (!second.ok) throw new Error("second invite failed");
    const w = await withdrawInvite({ inviteId: (second.shows as { inviteId: string }).inviteId }, { actor: ownerActor });
    expect(w.ok).toBe(true);
    const spent = await acceptInvite({ token: await tokenFor("x") }, { actor: await actorFor(colleague.id) });
    expect(spent.ok).toBe(false);
  });

  it("only an owner manages members; a manager is refused with the reason", async () => {
    // @spec §People · U2
    const { ownerActor, co } = await setup();
    const mgr = await makePerson();
    await db().insertInto("memberships").values({ id: (await import("@/core/ids")).uuidv7(), person_id: mgr.id, company_id: co.id, role: "manager" }).execute();
    const out = await inviteMember({ email: "x@example.test", role: "viewer" }, { actor: await actorFor(mgr.id, co.id, "manager") });
    expect(out.ok).toBe(false); if (!out.ok) expect(out.says).toMatch(/owner/);
    expect(ownerActor.role).toBe("owner");
  });

  it("changes a role, refuses demoting the last owner, removes a person and ends only that company's sessions", async () => {
    // @spec §People · 4, 8, U4, U5
    const { owner, ownerActor, co } = await setup();
    const colleague = await makePerson();
    const { uuidv7 } = await import("@/core/ids");
    await db().insertInto("memberships").values({ id: uuidv7(), person_id: colleague.id, company_id: co.id, role: "viewer" }).execute();
    const other = await makeCompany(colleague.id);
    const sessHere = await tx((t) => openSession(t, colleague.id, co.id, device));
    const sessThere = await tx((t) => openSession(t, colleague.id, other.id, device));
    const demoteSelf = await changeRole({ personId: owner.id, role: "manager" }, { actor: ownerActor });
    expect(demoteSelf.ok).toBe(false);
    const up = await changeRole({ personId: colleague.id, role: "manager" }, { actor: ownerActor });
    expect(up.ok).toBe(true);
    expect(up.says).toMatch(/^Role changed: .+ is a manager now, and can post, accept and message/); // names who and what it lets them do (25 T-27)
    const rm = await removeMember({ personId: colleague.id }, { actor: ownerActor });
    expect(rm.ok).toBe(true);
    // that company only (SPEC §People · U4): the device acting as it moves to their other company instead of being signed out
    expect((await actorForToken(sessHere.token))?.companyId).toBe(other.id);
    expect((await actorForToken(sessThere.token))?.companyId).toBe(other.id);
    // somebody with nothing else to act as is signed out
    const loner = await makePerson();
    await db().insertInto("memberships").values({ id: uuidv7(), person_id: loner.id, company_id: co.id, role: "viewer" }).execute();
    const lonely = await tx((t) => openSession(t, loner.id, co.id, device));
    expect((await removeMember({ personId: loner.id }, { actor: ownerActor })).ok).toBe(true);
    expect(await actorForToken(lonely.token)).toBeNull();
    const log = await whoDid(co.id);
    expect(log.map((e) => e.name)).toEqual(expect.arrayContaining(["member.role_changed", "member.removed"]));
    expect(log.every((e) => e.actor_email === owner.email)).toBe(true);
  });

  it("transfers ownership and the old owner becomes a manager", async () => {
    // @spec §People · 6
    const { owner, ownerActor, co } = await setup();
    const next = await makePerson();
    const { uuidv7 } = await import("@/core/ids");
    await db().insertInto("memberships").values({ id: uuidv7(), person_id: next.id, company_id: co.id, role: "viewer" }).execute();
    const out = await transferOwnership({ personId: next.id }, { actor: ownerActor });
    expect(out.ok).toBe(true);
    const members = await membersOf(co.id);
    expect(members.find((m) => m.person_id === next.id)?.role).toBe("owner");
    expect(members.find((m) => m.person_id === owner.id)?.role).toBe("manager");
  });
});

describe("company record basics", () => {
  it("updates company fields, sets worked/wanted fields, and a handle change leaves a redirect", async () => {
    // @spec §Company record · 4; §How a record looks · 4, U4
    const { ownerActor, co } = await setup();
    const u = await updateCompany({ name: "Kestrel Ltd", trade: "Audits", location: "London", size: "2-10", description: "We audit." }, { actor: ownerActor });
    expect(u.ok).toBe(true);
    const f = await setFields({ worked: ["PR"], wanted: ["PR", "FE"] }, { actor: ownerActor });
    expect(f.ok).toBe(true);
    const bad = await setFields({ worked: ["ZZ"], wanted: [] }, { actor: ownerActor });
    expect(bad.ok).toBe(false);
    const h = await changeHandle({ handle: "kestrel-ltd" }, { actor: ownerActor });
    expect(h.ok).toBe(true);
    const viaOld = await companyByHandle(co.handle);
    expect(viaOld?.redirectedFrom).toBe(co.handle);
    expect(viaOld?.company.handle).toBe("kestrel-ltd");
    const reserved = await changeHandle({ handle: "admin" }, { actor: ownerActor });
    expect(reserved.ok).toBe(false);
  });
});
