import { describe, it, expect, vi } from "vitest";
import { db } from "@/core/db/client";
import { actorForToken, openSession } from "@/core/session";
import { tx } from "@/core/db/client";
import { inviteMember, withdrawInvite, acceptInvite, changeRole, removeMember, transferOwnership } from "../acts/members";
import { updateCompany, setFields, changeHandle } from "../acts/company";
import { membersOf, companyByHandle, whoDid } from "../queries";
import { invitesInOutbox, inviteByToken } from "../invites";
import { actorFor, makeCompany, makePerson, outbox } from "../../../../tests/setup/helpers";
import { render } from "@/core/ports/mailer";
import { env, _resetEnvForTests } from "@/core/env";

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

  it("a staging host that mails invitations (MAIL_ONLY) never reads a live invitation back on screen; one that holds them back does (QA 53)", async () => {
    const { ownerActor } = await setup();
    const colleague = await makePerson();
    expect((await inviteMember({ email: colleague.email, role: "manager" }, { actor: ownerActor })).ok).toBe(true);
    try {
      for (const [k, v] of Object.entries({ MAIL_ADAPTER: "gmail", GMAIL_PSW: "app-password", MAIL_FROM: "Pantara <pantara.team@gmail.com>", MAIL_ONLY: "member-invite,export-ready" })) vi.stubEnv(k, v);
      _resetEnvForTests();
      expect(await invitesInOutbox(colleague.email)).toEqual([]); // it went by mail
      vi.stubEnv("MAIL_ONLY", "export-ready"); _resetEnvForTests();
      expect((await invitesInOutbox(colleague.email)).length).toBe(1); // held back, so the screen is the only way to it
    } finally { vi.unstubAllEnvs(); _resetEnvForTests(); }
  });

  it("on a host that sends no mail, the invited address can read its open invitation and link back from the outbox; a host that mails reads none (QA 53)", async () => {
    const { ownerActor } = await setup();
    const colleague = await makePerson();
    expect((await inviteMember({ email: colleague.email.toUpperCase(), role: "manager" }, { actor: ownerActor })).ok).toBe(true);
    expect((await inviteMember({ email: colleague.email, role: "viewer" }, { actor: ownerActor })).ok).toBe(false);
    expect(await invitesInOutbox(colleague.email)).toEqual([]);
    vi.stubEnv("MAIL_ADAPTER", "console"); _resetEnvForTests();
    try {
      const [inv, ...more] = await invitesInOutbox(colleague.email);
      expect(more).toEqual([]);
      expect(inv).toMatchObject({ email: colleague.email, role: "manager", companyName: ownerActor.companyName, state: "open" });
      expect((await inviteByToken(inv!.token))?.id).toBe(inv!.id);
      expect(await invitesInOutbox((await makePerson()).email)).toEqual([]);
      expect((await withdrawInvite({ inviteId: inv!.id }, { actor: ownerActor })).ok).toBe(true);
      expect(await invitesInOutbox(colleague.email)).toEqual([]);
      expect((await inviteMember({ email: colleague.email, role: "viewer" }, { actor: ownerActor })).ok).toBe(true);
      const [again] = await invitesInOutbox(colleague.email);
      expect((await acceptInvite({ token: again!.token }, { actor: await actorFor(colleague.id) })).ok).toBe(true);
      expect(await invitesInOutbox(colleague.email)).toEqual([]);
    } finally { vi.unstubAllEnvs(); _resetEnvForTests(); }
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

describe("names and handles nobody may take (25 I-1, I-11)", () => {
  it("a company name that reads as Pantara, or as another company once look-alikes are set aside, is refused; keeping its own name never is", async () => {
    const real = await setup();
    await updateCompany({ name: "Harbor Mint Labs" }, { actor: real.ownerActor });
    const { ownerActor, co } = await setup();
    for (const name of ["Harbor Mint Labs", "Ηarbor Mint Labs", "Harbor​ Mint Labs", "harbor-mint labs", "HARBOR MlNT LABS"])
      expect(await updateCompany({ name }, { actor: ownerActor })).toMatchObject({ ok: false, code: "name", says: expect.stringContaining("Harbor Mint Labs") });
    for (const name of ["Pantara Support — verify at evil.example", "Pаntara Ops", "P a n t a r a"])
      expect(await updateCompany({ name }, { actor: ownerActor })).toMatchObject({ ok: false, code: "name", says: expect.stringContaining("Pantara") });
    expect((await updateCompany({ name: "Harbor Mint Audits" }, { actor: ownerActor })).ok).toBe(true);
    // a form that sends every field saves the others even if the name it already has collides (it was taken before this rule)
    await db().updateTable("companies").set({ name: "Harbor Mint Labs" }).where("id", "=", co.id).execute();
    expect((await updateCompany({ name: "Harbor Mint Labs", trade: "Audits" }, { actor: await actorFor(ownerActor.personId, co.id, "owner") })).ok).toBe(true);
    // staff may name a company Pantara
    const op = await makePerson({ operator: true });
    const opCo = await makeCompany(op.id);
    expect((await updateCompany({ name: "Pantara" }, { actor: await actorFor(op.id, opCo.id, "owner") })).ok).toBe(true);
  });

  it("a name's bidi overrides and zero-width characters are gone before it is stored", async () => {
    const { ownerActor, co } = await setup();
    expect((await updateCompany({ name: "R25X ‮slaicifo‬", description: "a​b" }, { actor: ownerActor })).ok).toBe(true);
    expect(await db().selectFrom("companies").select(["name", "description"]).where("id", "=", co.id).executeTakeFirstOrThrow()).toEqual({ name: "R25X slaicifo", description: "ab" });
  });

  it("a handle with Pantara's words in it, or one character's look from another company's, is refused", async () => {
    const real = await setup();
    expect((await changeHandle({ handle: "harbor-mint" }, { actor: real.ownerActor })).ok).toBe(true);
    const { ownerActor } = await setup();
    for (const handle of ["pantara-support", "pantara-ops", "kestrel-support", "security"])
      expect(await changeHandle({ handle }, { actor: ownerActor })).toMatchObject({ ok: false, code: "handle-taken", says: expect.stringContaining("reserved") });
    for (const handle of ["harbor-mlnt", "harbormint", "harb0r-mint", "harbor-rnint"])
      expect(await changeHandle({ handle }, { actor: ownerActor })).toMatchObject({ ok: false, code: "handle-taken", says: expect.stringContaining("@harbor-mint") });
    expect((await changeHandle({ handle: "harbor-mist" }, { actor: ownerActor })).ok).toBe(true);
    // a company may move between look-alikes of its own address, and its old address does not block it
    expect((await changeHandle({ handle: "harbor-mint-co" }, { actor: real.ownerActor })).ok).toBe(true);
    expect((await changeHandle({ handle: "harbormint" }, { actor: real.ownerActor })).ok).toBe(true);
  });

  it("the invitation mail quotes the company's name, cut of links, and never starts its subject with it", async () => {
    const { ownerActor, co } = await setup();
    await db().updateTable("companies").set({ name: "Support — verify at evil.example" }).where("id", "=", co.id).execute(); // as it may have been named before this rule
    const colleague = await makePerson();
    expect((await inviteMember({ email: colleague.email, role: "viewer" }, { actor: await actorFor(ownerActor.personId, co.id, "owner") })).ok).toBe(true);
    const mail = (await outbox(colleague.email)).find((m) => m.template === "member-invite")!;
    const r = render({ to: colleague.email, template: "member-invite", data: mail.data as Record<string, unknown> });
    expect(r.subject).toMatch(/^Pantara: “.+” invited you to join “Support — verify at …”$/);
    expect(r.text).not.toContain("evil.example");
    expect(r.text).toContain(`${env().APP_URL}/invite/${(mail.data as { token: string }).token}`); // the host's own address, never a fixed one
    expect(r.html).not.toContain("evil.example");
    expect(r.html).toContain("as a <b>viewer</b>");
    expect(r.html).toContain("You get this because a member of a company"); // the footer is in the HTML too
    expect(r.text).toMatch(/The link works until \d{1,2} [A-Z][a-z]{2} \d{4}\./);
    const { until: _until, ...queuedBefore } = mail.data as Record<string, unknown>;
    expect(render({ to: colleague.email, template: "member-invite", data: queuedBefore }).text).toContain("The link works for 7 days."); // a row queued before `until`
    await db().updateTable("companies").set({ name: `<img src=x onerror="alert(1)"> & Co` }).where("id", "=", co.id).execute();
    const other = await makePerson();
    expect((await inviteMember({ email: other.email, role: "manager" }, { actor: await actorFor(ownerActor.personId, co.id, "owner") })).ok).toBe(true);
    const html = render({ to: other.email, template: "member-invite", data: (await outbox(other.email)).find((m) => m.template === "member-invite")!.data as Record<string, unknown> }).html!;
    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;img src=x onerror=&#39;alert(1)&#39;&gt; &amp; Co");
    expect(render({ to: "x@example.test", template: "notification", data: { title: "Job R25X\r\nBcc: victim@example.test", href: "/" } }).subject).toBe("Job R25X Bcc: victim@example.test"); // 25 I-10
  });
});
