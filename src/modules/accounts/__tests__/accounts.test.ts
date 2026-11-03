import { describe, it, expect } from "vitest";
import { TOTP } from "otpauth";
import { Kysely, PostgresDialect, sql } from "kysely";
import { Pool } from "pg";
import { db, setDb, tx } from "@/core/db/client";
import type { DB } from "@/core/db/types";
import { env } from "@/core/env";
import { join } from "../acts/join";
import { signIn, signInSecond, signInWithRecovery } from "../acts/sign-in";
import { verifyEmail, resendCode, correctEmail } from "../acts/verify";
import { requestReset, resetPassword } from "../acts/reset";
import { endSession, endOtherSessions, switchCompany, signOut } from "../acts/sessions";
import { updateSettings, acceptTerms, setConsent, addSocialLink, removeSocialLink } from "../acts/settings";
import { socialLinksOf, recoveryCodesLeft } from "../queries";
import { changePassword, changeEmail, confirmEmailChange, resendEmailChange, cancelEmailChange, enable2fa, confirm2fa, disable2fa, regenerateRecoveryCodes } from "../acts/credentials";
import { inviteMember, withdrawInvite } from "@/modules/companies/acts/members";
import { DEAD_INVITE } from "@/modules/companies/invites";
import { requestDeletion, cancelDeletion, requestExport } from "../acts/data";
import { accept } from "@/modules/jobs/acts/accept";
import { say } from "@/modules/agent/acts/say";
import { actorForToken, secondCookieOptions, SECOND_COOKIE } from "@/core/session";
import { readFileSync } from "node:fs";
import { join as joinPath } from "node:path";
import { runOnce } from "@/core/jobs";
import "../jobs";
import "@/modules/records/events";
import { recomputeScore } from "@/modules/records/acts/score";
import { actorFor, makePerson, makeCompany, outbox, lastCodeFor, shows } from "../../../../tests/setup/helpers";
import { uuidv7 } from "@/core/ids";

const device = { ua: "Mozilla/5.0 (X11; Linux) Chrome/130", ip: "10.0.0.1", country: "GB" };
let ipN = 0;
const freshIp = () => `10.1.${Math.floor(ipN / 250)}.${(ipN++ % 250) + 1}`;
const PW = "a-long-enough-password-1";

async function verifiedJoined() {
  const a = await joined();
  await verifyEmail({ code: (await lastCodeFor(a.personId, "verify"))! }, { actor: a.actor });
  return { ...a, actor: (await actorForToken(a.token))! };
}
async function joined(handle = `co${uuidv7().slice(-6)}`) {
  const email = `${handle}@example.test`;
  const out = await join({ acceptTerms: true, email, password: PW, handle, personName: "Test Person", device: { ...device, ip: freshIp() } }, { actor: null });
  if (!out.ok || !out.shows || !("sessionToken" in out.shows)) throw new Error(`join failed: ${JSON.stringify(out)}`);
  // the company now comes from /start?step=who (companies.create); here it is set up directly so these tests keep an owner
  const { id: companyId } = await makeCompany(out.shows.personId, { handle, name: `Test Co ${handle}` });
  await db().updateTable("sessions").set({ company_id: companyId }).where("person_id", "=", out.shows.personId).execute();
  const actor = (await actorForToken(out.shows.sessionToken))!;
  return { email, handle, actor, token: out.shows.sessionToken, personId: out.shows.personId, companyId };
}

describe("accounts.join", () => {
  it("writes the person only, with their @tag, unticked usage data, a session and a verification code (Kirill 2026-10-21, stage 1)", async () => {
    const h = `pp${uuidv7().slice(-6)}`;
    const out = shows(await join({ acceptTerms: true, email: `${h}@example.test`, password: PW, handle: h, personName: "Ada Okafor", device: { ...device, ip: freshIp() } }, { actor: null })) as { personId: string; companyId: string | null };
    expect(out.companyId).toBeNull();
    expect((await db().selectFrom("persons").select("handle").where("id", "=", out.personId).executeTakeFirstOrThrow()).handle).toBe(h);
    expect(await db().selectFrom("memberships").select("id").where("person_id", "=", out.personId).execute()).toEqual([]);
    expect((await db().selectFrom("consents").select("allowed").where("person_id", "=", out.personId).where("key", "=", "analytics").executeTakeFirstOrThrow()).allowed).toBe(false);
    expect(await db().selectFrom("companies").select("id").where("handle", "=", h).execute()).toEqual([]);
  });

  it("writes person, session and a verification code, and signs in immediately", async () => {
    // @spec §Account and access · 1, 2; §People · U1
    const { actor, personId, companyId, email } = await joined();
    expect(actor.personId).toBe(personId);
    // where it began, coarse (SPEC §Settings · 3): the network's first two octets and the CDN's country, never the address
    const sess = await db().selectFrom("sessions").select(["network", "country", "device_label", "ip_hash"]).where("id", "=", actor.sessionId).executeTakeFirstOrThrow();
    expect(sess.network).toMatch(/^10\.1\.x\.x$/); expect(sess.country).toBe("GB"); expect(sess.device_label).toBe("Chrome on Linux");
    expect(actor.companyId).toBe(companyId);
    expect(actor.role).toBe("owner");
    expect(actor.verified).toBe(false);
    const mails = await outbox(email);
    expect(mails.map((m) => m.template)).toContain("verify-code");
    const ev = await db().selectFrom("events").select("name").where("subject_id", "=", personId).execute();
    expect(ev.map((e) => e.name)).toContain("person.joined");
  });

  it("refuses a weak password, a reserved handle and a taken handle with reasons", async () => {
    // @spec §Security · U5
    const a = await join({ acceptTerms: true, email: "x@example.test", password: "password1234", handle: "fine-handle", personName: "Test Person", device: { ...device, ip: freshIp() } }, { actor: null });
    expect(a.ok).toBe(false); if (!a.ok) expect(a.code).toBe("weak-password");
    const b = await join({ acceptTerms: true, email: "x@example.test", password: PW, handle: "admin", personName: "Test Person", device: { ...device, ip: freshIp() } }, { actor: null });
    expect(b.ok).toBe(false); if (!b.ok) expect(b.code).toBe("handle-taken");
    const { handle } = await joined();
    const c = await join({ acceptTerms: true, email: "y@example.test", password: PW, handle, personName: "Test Person", device: { ...device, ip: freshIp() } }, { actor: null });
    expect(c.ok).toBe(false); if (!c.ok) expect(c.code).toBe("handle-taken");
  });

  it("a person gives their own name, so what they confirm names them", async () => {
    // @spec §A company record · 6 (walkthrough B3)
    const h = `nm${uuidv7().slice(-6)}`;
    expect(await join({ acceptTerms: true, email: `${h}@example.test`, password: PW, handle: h, device: { ...device, ip: freshIp() } }, { actor: null })).toMatchObject({ ok: false, code: "name" });
    expect(await join({ acceptTerms: true, email: `${h}@example.test`, password: PW, handle: h, personName: "x".repeat(121), device: { ...device, ip: freshIp() } }, { actor: null })).toMatchObject({ ok: false, code: "input" });
    const ok = shows(await join({ acceptTerms: true, email: `${h}@example.test`, password: PW, handle: h, personName: "Ada Okafor", device: { ...device, ip: freshIp() } }, { actor: null }));
    expect((await db().selectFrom("persons").select("name").where("id", "=", (ok as { personId: string }).personId).executeTakeFirstOrThrow()).name).toBe("Ada Okafor");
  });

  it("does not reveal an existing email: same success screen, the owner gets a mail", async () => {
    // @spec §Account and access · 4
    const { email } = await joined();
    const again = await join({ acceptTerms: true, email, password: PW, handle: "another-one", personName: "Test Person", device: { ...device, ip: freshIp() } }, { actor: null });
    expect(again.ok).toBe(true);
    if (again.ok) expect(again.shows).toEqual({ pending: true });
    expect((await outbox(email)).map((m) => m.template)).toContain("already-registered");
  });

  it("counts an invite link and refuses one that is full", async () => {
    // @spec §Account and access · 9, U3
    const op = await makePerson({ operator: true });
    await db().insertInto("invite_links").values({ id: uuidv7(), code: "LINK1", created_by: op.id, cap: 1 }).execute();
    const ok = await join({ acceptTerms: true, email: "l1@example.test", password: PW, handle: "linked-one", personName: "Test Person", inviteCode: "LINK1", device: { ...device, ip: freshIp() } }, { actor: null });
    expect(ok.ok).toBe(true);
    const link = await db().selectFrom("invite_links").select(["used"]).where("code", "=", "LINK1").executeTakeFirstOrThrow();
    expect(link.used).toBe(1);
    const full = await join({ acceptTerms: true, email: "l2@example.test", password: PW, handle: "linked-two", personName: "Test Person", inviteCode: "LINK1", device: { ...device, ip: freshIp() } }, { actor: null });
    expect(full.ok).toBe(false); if (!full.ok) expect(full.code).toBe("invite-full");
  });
});

describe("accounts.signIn", () => {
  it("refuses unknown email and wrong password with the same sentence", async () => {
    // @spec §Account and access · 4
    const { email } = await joined();
    const a = await signIn({ email: "nobody@example.test", password: PW, device }, { actor: null });
    const b = await signIn({ email, password: "wrong-password-xx", device }, { actor: null });
    expect(a.ok).toBe(false); expect(b.ok).toBe(false);
    if (!a.ok && !b.ok) expect(a.says).toBe(b.says);
  });

  it("opens a session on success and mails about a new device", async () => {
    const { email } = await joined();
    const out = await signIn({ email, password: PW, device: { ...device, ua: "Mozilla/5.0 (iPhone) Safari/17" } }, { actor: null });
    expect(out.ok).toBe(true);
    if (out.ok && out.shows && "sessionToken" in out.shows) expect(await actorForToken(out.shows.sessionToken)).not.toBeNull();
    expect((await outbox(email)).map((m) => m.template)).toContain("new-device");
    // it also stands on the notifications page, through the one path, and the mail is not doubled (gap P4-7)
    const pid = (await db().selectFrom("persons").select("id").where("email", "=", email).executeTakeFirstOrThrow()).id;
    expect(await db().selectFrom("notifications").select(["kind", "category", "href", "in_product"]).where("person_id", "=", pid).where("kind", "=", "security.new_device").execute()).toEqual([{ kind: "security.new_device", category: "security", href: "/settings#sessions", in_product: true }]);
    expect((await outbox(email)).filter((m) => m.template === "new-device" || m.template === "notification").length).toBe(1);
  });

  it("a sign-in never acts as a suspended company: the session holds none, so the frame says why (verify G-D3)", async () => {
    const { email, companyId } = await joined();
    await db().updateTable("companies").set({ state: "suspended" }).where("id", "=", companyId).execute();
    const out = await signIn({ email, password: PW, device }, { actor: null });
    expect(out.ok).toBe(true);
    if (out.ok && out.shows && "sessionToken" in out.shows) expect((await actorForToken(out.shows.sessionToken))!.companyId).toBeNull();
  });

  it("rate-limits after ten failures and says when to try again", async () => {
    // @spec §Account and access · 5, §Security · U4
    const email = `rl${uuidv7().slice(-6)}@example.test`;
    let last: Awaited<ReturnType<typeof signIn>> | null = null;
    for (let i = 0; i < 11; i++) last = await signIn({ email, password: "wrong-password-xx" }, { actor: null });
    expect(last && !last.ok && last.code).toBe("rate-limited");
    if (last && !last.ok) expect(last.says).toMatch(/Try again in/);
  });
});

describe("accounts.verifyEmail", () => {
  it("unlocks acting with the right code and limits wrong tries to five", async () => {
    // @spec §Account and access · 2; §Security · 1
    const { actor, personId } = await joined();
    const code = (await lastCodeFor(personId, "verify"))!;
    for (let i = 0; i < 5; i++) {
      const bad = await verifyEmail({ code: "000000" }, { actor });
      expect(bad.ok, `try ${i}: ${JSON.stringify(bad)}`).toBe(false);
    }
    const spent = await verifyEmail({ code }, { actor });
    expect(spent.ok, `spent: ${JSON.stringify(spent)}`).toBe(false); if (!spent.ok) expect(spent.code).toBe("too-many");
    const resent = await resendCode({}, { actor });
    expect(resent.ok).toBe(true);
    const fresh = (await lastCodeFor(personId, "verify"))!;
    const ok = await verifyEmail({ code: fresh }, { actor });
    expect(ok.ok).toBe(true);
    const p = await db().selectFrom("persons").select("verified_at").where("id", "=", personId).executeTakeFirstOrThrow();
    expect(p.verified_at).not.toBeNull();
  });

  it("a right code submitted twice at once is spent once; a wrong code with one pooled connection neither hangs nor loses the miss (26 Q-1, Q-15)", async () => {
    // @spec §Security · 1; design/26-gaps/quality Q-1, Q-15
    const { actor, personId } = await joined();
    const normal = db();
    const one = new Kysely<DB>({ dialect: new PostgresDialect({ pool: new Pool({ connectionString: env().DATABASE_URL, max: 1 }) }) });
    setDb(one, env().DATABASE_URL);
    const inTime = <T,>(p: Promise<T>) => Promise.race([p, new Promise<never>((_, rej) => setTimeout(() => rej(new Error("waited on itself")), 5000))]);
    try { expect(await inTime(verifyEmail({ code: "000000" }, { actor }))).toMatchObject({ ok: false, code: "wrong-code" }); }
    finally { setDb(normal, env().DATABASE_URL); await one.destroy(); }
    const row = await db().selectFrom("email_codes").select(["id", "attempts"]).where("person_id", "=", personId).where("purpose", "=", "verify").where("used_at", "is", null).executeTakeFirstOrThrow();
    expect(Number(row.attempts)).toBe(1); // counted after the rollback
    const code = (await lastCodeFor(personId, "verify"))!;
    const both = await Promise.all([verifyEmail({ code }, { actor }), verifyEmail({ code }, { actor })]);
    expect(both.filter((o) => o.ok)).toHaveLength(1);
    expect(both.find((o) => !o.ok)).toMatchObject({ ok: false, code: "no-code" });
  });

  it("refuses a verified-only act before the code is entered, naming the way forward", async () => {
    const { actor } = await joined();
    const out = await requestExport({}, { actor });
    expect(out.ok).toBe(false);
    if (!out.ok) { expect(out.code).toBe("unverified"); expect(out.href).toBe("/verify"); }
  });

  it("lets the address be corrected before it is confirmed", async () => {
    // @spec §Account and access · 3
    const { actor, personId } = await joined();
    const out = await correctEmail({ email: "fixed@example.test" }, { actor });
    expect(out.ok).toBe(true);
    const p = await db().selectFrom("persons").select("email").where("id", "=", personId).executeTakeFirstOrThrow();
    expect(p.email).toBe("fixed@example.test");
    expect((await outbox("fixed@example.test")).length).toBeGreaterThan(0);
  });

  it("answers a correction to an address that has an account exactly as any other, and tells that account's owner instead (design/22 A2)", async () => {
    // @spec §Account and access · 3, 4
    const owner = await joined();
    const { actor, personId, email } = await joined();
    const free = await correctEmail({ email: "free-one@example.test" }, { actor });
    const taken = await correctEmail({ email: owner.email }, { actor });
    expect(free.ok && taken.ok).toBe(true);
    if (free.ok && taken.ok) expect(taken.says.replace(owner.email, "X")).toBe(free.says.replace("free-one@example.test", "X"));
    // nothing moved: this person keeps their own address, no code reached the owner's inbox, and the owner was told by mail
    expect((await db().selectFrom("persons").select("email").where("id", "=", personId).executeTakeFirstOrThrow()).email).toBe("free-one@example.test");
    const owners = await outbox(owner.email);
    expect(owners.filter((m) => m.template === "verify-code" && (m.data as { personId?: string }).personId === personId)).toEqual([]);
    expect(owners.map((m) => m.template)).toContain("already-registered");
    // sending again names the address the person last gave, as the page does, and still mails no code there
    const resent = await resendCode({}, { actor });
    expect(resent).toMatchObject({ ok: true, says: `A new code is on its way to ${owner.email}.` });
    expect((await outbox(email)).length).toBeGreaterThan(0); // the first code went to the address they joined with
  });
});

describe("joining from a colleague's invitation (design/22 A9)", () => {
  async function invited(role: "manager" | "viewer" = "manager") {
    const owner = await makePerson();
    const co = await makeCompany(owner.id, { name: "Inviting Co" });
    const ownerActor = await actorFor(owner.id, co.id, "owner");
    const email = `inv-${uuidv7().slice(-8)}@example.test`;
    const inv = shows(await inviteMember({ email, role }, { actor: ownerActor })) as { inviteId: string };
    const mail = (await outbox(email)).find((m) => m.template === "member-invite")!;
    return { co, ownerActor, email, inviteId: inv.inviteId, token: (mail.data as { token: string }).token };
  }

  it("makes no company of their own, and takes the seat only when the address is confirmed, acting as the inviting company", async () => {
    // @spec §People · 1, 2, 3; §Account and access · 12
    const { co, email, token } = await invited("manager");
    const out = await join({ acceptTerms: true, email, password: PW, personName: "Invited Person", memberInviteToken: token, device: { ...device, ip: freshIp() } }, { actor: null });
    expect(out).toMatchObject({ ok: true, says: `A six-digit code is on its way to ${email}; enter it and you are on Inviting Co as manager.` });
    if (!out.ok || !out.shows || !("sessionToken" in out.shows)) throw new Error("join failed");
    expect(out.shows.companyId).toBeNull();
    const personId = out.shows.personId;
    expect(await db().selectFrom("memberships").select("company_id").where("person_id", "=", personId).execute()).toEqual([]); // not before the code
    const before = (await actorForToken(out.shows.sessionToken))!;
    const ok = await verifyEmail({ code: (await lastCodeFor(personId, "verify"))! }, { actor: before });
    expect(ok).toMatchObject({ ok: true, says: "Confirmed. You are on Inviting Co as manager.", href: "/" });
    const after = (await actorForToken(out.shows.sessionToken))!;
    expect(after.companyId).toBe(co.id); expect(after.role).toBe("manager");
    expect(await db().selectFrom("memberships").select("company_id").where("person_id", "=", personId).execute()).toEqual([{ company_id: co.id }]);
  });

  it("says why a withdrawn, mistyped or someone else's invitation cannot be used, and makes nothing", async () => {
    // @spec §People · 2 (withdraw before it is used)
    const a = await invited();
    const other = await join({ acceptTerms: true, email: "someone-else@example.test", password: PW, personName: "Invited Person", memberInviteToken: a.token, device: { ...device, ip: freshIp() } }, { actor: null });
    expect(other).toMatchObject({ ok: false, code: "member-invite" });
    if (!other.ok) expect(other.says).toContain("was sent to a different address");
    if (!other.ok) expect(other.says).toContain("ask Inviting Co to invite this one"); // an inviter with no name is spoken of as the company, never by address (24 E-13)
    if (!other.ok) expect(other.says).not.toContain(a.ownerActor.email);
    expect(await withdrawInvite({ inviteId: a.inviteId }, { actor: a.ownerActor })).toMatchObject({ ok: true });
    const gone = await join({ acceptTerms: true, email: a.email, password: PW, personName: "Invited Person", memberInviteToken: a.token, device: { ...device, ip: freshIp() } }, { actor: null });
    expect(gone).toMatchObject({ ok: false, code: "member-invite" });
    if (!gone.ok) expect(gone.says).toBe(DEAD_INVITE); // one message for every dead link: no company, person or standing (24 E-13)
    const bogus = await join({ acceptTerms: true, email: a.email, password: PW, personName: "Invited Person", memberInviteToken: "not-a-real-token-at-all", device: { ...device, ip: freshIp() } }, { actor: null });
    expect(bogus).toMatchObject({ ok: false, code: "member-invite" });
    expect(await db().selectFrom("persons").select("id").where("email", "in", [a.email, "someone-else@example.test"]).execute()).toEqual([]);
  });

  it("an invitation withdrawn between joining and confirming gives no seat, and says so", async () => {
    const a = await invited();
    const out = await join({ acceptTerms: true, email: a.email, password: PW, personName: "Invited Person", memberInviteToken: a.token, device: { ...device, ip: freshIp() } }, { actor: null });
    if (!out.ok || !out.shows || !("sessionToken" in out.shows)) throw new Error("join failed");
    await withdrawInvite({ inviteId: a.inviteId }, { actor: a.ownerActor });
    const actor = (await actorForToken(out.shows.sessionToken))!;
    const ok = await verifyEmail({ code: (await lastCodeFor(out.shows.personId, "verify"))! }, { actor });
    expect(ok).toMatchObject({ ok: true, says: "Confirmed. The invitation to Inviting Co no longer works; ask for a new one." });
    expect((await actorForToken(out.shows.sessionToken))!.companyId).toBeNull();
  });
});

describe("accounts reset", () => {
  it("answers the same for unknown and known addresses, and a reset signs every device out", async () => {
    // @spec §Account and access · 6, U6
    const { email, token, personId } = await joined();
    const unknown = await requestReset({ email: "ghost@example.test" }, { actor: null });
    const known = await requestReset({ email }, { actor: null });
    expect(unknown.ok && known.ok && unknown.says === known.says).toBe(true);
    const code = (await lastCodeFor(personId, "reset"))!;
    const out = await resetPassword({ email, code, password: "a-brand-new-password-2" }, { actor: null });
    expect(out.ok).toBe(true);
    expect(await actorForToken(token)).toBeNull();
    expect((await outbox(email)).map((m) => m.template)).toContain("password-reset-done");
    expect((await db().selectFrom("notifications").select("kind").where("person_id", "=", personId).execute()).map((n) => n.kind)).toContain("security.password_reset"); // gap P4-7
    const again = await signIn({ email, password: "a-brand-new-password-2" }, { actor: null });
    expect(again.ok).toBe(true);
  });
});

describe("sessions", () => {
  it("lists only your own; ending another person's is refused; ending others keeps the current", async () => {
    // @spec §Account and access · 7, U1
    const a = await joined();
    const b = await joined();
    const refused = await endSession({ sessionId: b.actor.sessionId }, { actor: a.actor });
    expect(refused.ok).toBe(false);
    const second = await signIn({ email: a.email, password: PW, device }, { actor: null });
    expect(second.ok).toBe(true);
    const out = await endOtherSessions({}, { actor: a.actor });
    expect(out.ok).toBe(true);
    expect(await actorForToken(a.token)).not.toBeNull();
    if (second.ok && second.shows && "sessionToken" in second.shows) expect(await actorForToken(second.shows.sessionToken)).toBeNull();
  });

  it("switches between companies without signing out", async () => {
    // @spec §People · 7
    const a = await joined();
    const other = await makeCompany(a.personId);
    const out = await switchCompany({ companyId: other.id }, { actor: a.actor });
    expect(out.ok).toBe(true);
    expect((await actorForToken(a.token))!.companyId).toBe(other.id);
  });

  it("never switches back onto a suspended, removed or closed company, as sign-in would not (24 A-1)", async () => {
    // @spec §People · 7; §Security · U1
    const a = await joined();
    for (const state of ["suspended", "removed", "closed"] as const) {
      const other = await makeCompany(a.personId, { name: `Gone ${state}` });
      await db().updateTable("companies").set({ state, state_reason: "Fake invoices" }).where("id", "=", other.id).execute();
      const out = await switchCompany({ companyId: other.id }, { actor: a.actor });
      expect(out).toMatchObject({ ok: false, code: `company-${state}` });
      expect((await actorForToken(a.token))!.companyId).toBe(a.companyId);
    }
    const restricted = await makeCompany(a.personId);
    await db().updateTable("companies").set({ state: "restricted", state_reason: "Late twice" }).where("id", "=", restricted.id).execute();
    expect((await switchCompany({ companyId: restricted.id }, { actor: a.actor })).ok).toBe(true); // restricted still acts, with posting off
  });
});

describe("settings, terms, consent", () => {
  it("saves timezone/currency/date format and refuses an unknown timezone", async () => {
    // @spec §Settings · 5, U3
    const a = await verifiedJoined(); // settings and terms are acts of a confirmed address (SPEC §Security · 1)
    const bad = await updateSettings({ timezone: "Mars/Olympus" }, { actor: a.actor });
    expect(bad.ok).toBe(false);
    const ok = await updateSettings({ timezone: "Asia/Kolkata", currency: "EUR", dateFormat: "yyyy-MM-dd" }, { actor: a.actor });
    expect(ok.ok).toBe(true);
    const fresh = (await actorForToken(a.token))!;
    expect(fresh.settings).toEqual({ timezone: "Asia/Kolkata", currency: "EUR", dateFormat: "yyyy-MM-dd" });
  });

  it("records terms acceptance with version and time; a material version requires re-acceptance", async () => {
    // @spec §Terms · 1, 2, U1, U2
    const a = await verifiedJoined(); // settings and terms are acts of a confirmed address (SPEC §Security · 1)
    const v2 = uuidv7();
    await db().insertInto("terms_versions").values({ id: v2, kind: "terms", version: "2.0", body_md: "# v2", material: true }).execute();
    (await import("@/core/act")).forgetTermsCache(); // termsStatus reads the act gate's own 30 s read of the material version (25 F-12)
    const { termsStatus } = await import("../queries");
    expect((await termsStatus(a.personId)).mustReaccept).toBe(true);
    const out = await acceptTerms({ termsVersionId: v2 }, { actor: a.actor });
    expect(out.ok).toBe(true);
    expect((await termsStatus(a.personId)).mustReaccept).toBe(false);
    const c = await setConsent({ key: "analytics", allowed: true }, { actor: (await actorForToken(a.token))! }); // the session as it reads after accepting
    expect(c.ok).toBe(true);
    // later tests' members accepted the version they joined under: this material version must not outlive the test, in the table or the 30 s cache
    await db().updateTable("terms_versions").set({ material: false }).where("id", "=", v2).execute();
    (await import("@/core/act")).forgetTermsCache();
  });
});

describe("accounts.signOut (26 Q-24)", () => {
  it("ends this session only, records why, and the token opens nothing afterwards; nobody signed in is told to sign in", async () => {
    // @spec §Settings · 3; GUIDELINES §66
    const a = await joined();
    const second = await signIn({ email: a.email, password: PW, device: { ...device, ip: freshIp() } }, { actor: null });
    const otherToken = (second.ok && second.shows && "sessionToken" in second.shows && second.shows.sessionToken) as string;
    expect(await signOut({}, { actor: null })).toMatchObject({ ok: false, code: "nobody" });
    expect(await signOut({}, { actor: a.actor })).toMatchObject({ ok: true, says: "Signed out.", href: "/welcome" });
    const row = await db().selectFrom("sessions").select(["revoked_at", "revoked_reason"]).where("id", "=", a.actor.sessionId).executeTakeFirstOrThrow();
    expect(row.revoked_at).not.toBeNull(); expect(row.revoked_reason).toBe("signed out");
    expect(await actorForToken(a.token)).toBeNull();
    expect(await actorForToken(otherToken)).not.toBeNull(); // the other device stays signed in
    expect(await db().selectFrom("events").select("name").where("subject_id", "=", a.actor.sessionId).where("name", "=", "session.ended").execute()).toHaveLength(1);
  });
});

describe("one terms cache (26 Q-14)", () => {
  it("the gate and the page read the same cached versions; under tests the cache is off, so a new version shows at once", async () => {
    // @spec §Terms · 3, U2; design/26-gaps/quality Q-14
    const { ttlCacheForTests } = await import("@/core/ttl-cache");
    const { currentMaterialTerms } = await import("@/core/act");
    const { termsCurrent } = await import("../queries");
    const v = uuidv7();
    try {
      await db().insertInto("terms_versions").values({ id: v, kind: "terms", version: "8.0-q14", body_md: "# v", material: true, published_at: new Date(Date.now() + 2000) }).execute();
      expect((await currentMaterialTerms())?.id).toBe(v); // no forgetTermsCache needed: off in tests
      expect((await termsCurrent("terms"))?.id).toBe(v);
      ttlCacheForTests(true);
      expect((await currentMaterialTerms())?.id).toBe(v);
      await db().updateTable("terms_versions").set({ material: false }).where("id", "=", v).execute();
      expect((await currentMaterialTerms())?.id).toBe(v); // cached: both reads come from the one entry...
      expect((await termsCurrent("terms"))?.id).toBe(v);
      const a = await verifiedJoined();
      await db().updateTable("terms_versions").set({ material: true }).where("id", "=", v).execute();
      expect((await acceptTerms({ termsVersionId: v }, { actor: a.actor })).ok).toBe(true); // ...and accepting clears it
      await db().updateTable("terms_versions").set({ material: false }).where("id", "=", v).execute();
      expect((await currentMaterialTerms())?.id).not.toBe(v);
    } finally {
      ttlCacheForTests(null);
      await db().deleteFrom("terms_acceptances").where("terms_version_id", "=", v).execute();
      await db().deleteFrom("terms_versions").where("id", "=", v).execute(); // later tests' members join under the version they always did
    }
  });
});

describe("credentials", () => {
  it("changes the password with the current one and signs other devices out", async () => {
    // @spec §Settings · 2
    const a = await joined();
    const bad = await changePassword({ current: "nope-nope-nope", next: "another-long-password-3" }, { actor: a.actor });
    expect(bad.ok).toBe(false);
    const ok = await changePassword({ current: PW, next: "another-long-password-3" }, { actor: a.actor });
    expect(ok.ok).toBe(true);
    expect(await actorForToken(a.token)).not.toBeNull();
  });

  it("changes the email only after the new address is verified", async () => {
    // @spec §Account and access · 8
    const a = await joined();
    const code = (await lastCodeFor(a.personId, "verify"))!;
    await verifyEmail({ code }, { actor: a.actor });
    const verified = (await actorForToken(a.token))!;
    const req = await changeEmail({ email: "new@example.test", password: PW }, { actor: verified });
    expect(req.ok).toBe(true);
    expect((await actorForToken(a.token))!.email).toBe(a.email);
    const c2 = (await lastCodeFor(a.personId, "change_email"))!;
    const done = await confirmEmailChange({ code: c2 }, { actor: verified });
    expect(done.ok).toBe(true);
    expect((await actorForToken(a.token))!.email).toBe("new@example.test");
    expect((await outbox(a.email)).map((m) => m.template)).toContain("email-change-notice"); // to the old address
    expect((await db().selectFrom("notifications").select("href").where("person_id", "=", a.personId).where("kind", "=", "security.email_changed").executeTakeFirstOrThrow()).href).toBe("/settings#account"); // gap P4-7
    expect((await outbox("new@example.test")).map((m) => m.template)).not.toContain("notification");
  });

  it("a pending change can be sent again or cancelled, and a cancelled code no longer works (design/22 A6)", async () => {
    // @spec §Account and access · 8
    const a = await verifiedJoined();
    expect(await cancelEmailChange({}, { actor: a.actor })).toMatchObject({ ok: false, code: "nothing-pending" });
    expect((await changeEmail({ email: "typo@exmaple.test", password: PW }, { actor: a.actor })).ok).toBe(true);
    const first = (await lastCodeFor(a.personId, "change_email"))!;
    const again = await resendEmailChange({}, { actor: a.actor });
    expect(again).toMatchObject({ ok: true, says: "A new code is on its way to typo@exmaple.test." });
    const second = (await lastCodeFor(a.personId, "change_email"))!;
    const out = await cancelEmailChange({}, { actor: a.actor });
    expect(out).toMatchObject({ ok: true, says: `Change cancelled. Your address stays ${a.email}.` });
    expect((await db().selectFrom("persons").select("email_pending").where("id", "=", a.personId).executeTakeFirstOrThrow()).email_pending).toBeNull();
    expect((await confirmEmailChange({ code: second }, { actor: a.actor })).ok).toBe(false);
    expect((await confirmEmailChange({ code: first }, { actor: a.actor })).ok).toBe(false);
    expect((await actorForToken(a.token))!.email).toBe(a.email);
  });

  it("turns on a second factor, requires it at sign-in, and recovery codes work once", async () => {
    // @spec §Settings · 2, U2
    const a = await joined();
    await verifyEmail({ code: (await lastCodeFor(a.personId, "verify"))! }, { actor: a.actor });
    const verified = (await actorForToken(a.token))!;
    const setup = await enable2fa({}, { actor: verified });
    expect(setup.ok).toBe(true);
    if (!setup.ok) throw new Error("setup failed");
    const secret = (setup.shows as { secret: string }).secret;
    // a code to scan, drawn on the server, and the key kept as the fallback; the raw otpauth address is not handed out (design/22 A14)
    const qr = (setup.shows as { qr: string }).qr;
    expect(qr).toMatch(/^<svg [^>]*viewBox="0 0 \d+ \d+"/); expect(qr).not.toContain(secret); expect(setup.shows).not.toHaveProperty("uri");
    const totp = new TOTP({ secret, digits: 6, period: 30 });
    const conf = await confirm2fa({ code: totp.generate(), password: PW }, { actor: verified });
    expect(conf.ok).toBe(true);
    if (!conf.ok) throw new Error("confirm failed");
    const codes = (conf.shows as { recoveryCodes: string[] }).recoveryCodes;
    expect(codes).toHaveLength(10);
    const first = await signIn({ email: a.email, password: PW, device }, { actor: null });
    expect(first.ok && first.shows && "needs" in first.shows && first.shows.needs).toBe("2fa");
    const ticket = (first.ok && first.shows && "ticket" in first.shows && first.shows.ticket)!;
    const wrong = await signInSecond({ ticket, code: "000000", device }, { actor: null });
    expect(wrong.ok).toBe(false);
    expect(Number((await db().selectFrom("email_codes").select("attempts").where("id", "=", String(ticket).split(".")[0]!).executeTakeFirstOrThrow()).attempts)).toBe(1); // the miss counts although the act rolled back (security review H2)
    const right = await signInSecond({ ticket, code: totp.generate(), device }, { actor: null });
    expect(right.ok).toBe(true);
    const locked = await signIn({ email: a.email, password: PW, device }, { actor: null });
    const ticketL = (locked.ok && locked.shows && "ticket" in locked.shows && locked.shows.ticket)!;
    for (let i = 0; i < 5; i++) await signInSecond({ ticket: ticketL, code: "111111", device }, { actor: null });
    const sixth = await signInSecond({ ticket: ticketL, code: totp.generate(), device }, { actor: null });
    expect(sixth.ok).toBe(false); if (!sixth.ok) expect(sixth.code).toBe("too-many"); // five misses spend the ticket, even with the right code after
    const again = await signIn({ email: a.email, password: PW, device }, { actor: null });
    const ticket2 = (again.ok && again.shows && "ticket" in again.shows && again.shows.ticket)!;
    const rec = await signInWithRecovery({ ticket: ticket2, recoveryCode: codes[0]!, device }, { actor: null });
    expect(rec.ok).toBe(true);
    const again3 = await signIn({ email: a.email, password: PW, device }, { actor: null });
    const ticket3 = (again3.ok && again3.shows && "ticket" in again3.shows && again3.shows.ticket)!;
    const reused = await signInWithRecovery({ ticket: ticket3, recoveryCode: codes[0]!, device }, { actor: null });
    expect(reused.ok).toBe(false);
    // how many codes are left, and ten new ones behind the password; the old ones stop working (25 T-29)
    expect(await recoveryCodesLeft(a.personId)).toBe(9);
    expect(await regenerateRecoveryCodes({ password: "not-the-password-at-all" }, { actor: verified })).toMatchObject({ ok: false, code: "wrong-password" });
    const renewed = await regenerateRecoveryCodes({ password: PW }, { actor: verified });
    expect(renewed.ok).toBe(true);
    const fresh = (renewed.ok ? (renewed.shows as { recoveryCodes: string[] }).recoveryCodes : []);
    expect(fresh).toHaveLength(10); expect(fresh.some((c) => codes.includes(c))).toBe(false);
    expect(await recoveryCodesLeft(a.personId)).toBe(10);
    const again4 = await signIn({ email: a.email, password: PW, device }, { actor: null });
    const ticket4 = (again4.ok && again4.shows && "ticket" in again4.shows && again4.shows.ticket)!;
    expect((await signInWithRecovery({ ticket: ticket4, recoveryCode: codes[1]!, device }, { actor: null })).ok).toBe(false); // an old, unused code is dead
    expect((await signInWithRecovery({ ticket: ticket4, recoveryCode: fresh[0]!, device }, { actor: null })).ok).toBe(true);
    expect(await db().selectFrom("notifications").select("id").where("person_id", "=", a.personId).where("kind", "=", "security.recovery_renewed").execute()).toHaveLength(1);
  });

  it("the sign-in ticket between the password and the second factor rides in a short httpOnly cookie for /enter, never the address (25 T-28)", () => {
    // @spec §Security L555
    expect(SECOND_COOKIE).toBe("pantara.second");
    expect(secondCookieOptions()).toMatchObject({ httpOnly: true, path: "/enter", maxAge: 300, sameSite: "lax" });
    const root = process.cwd();
    const action = readFileSync(joinPath(root, "src/app/_actions/auth.ts"), "utf8");
    expect(action).not.toMatch(/[?&]ticket=/);
    expect(action).toContain("setSecondTicket(s.ticket)");
    const page = readFileSync(joinPath(root, "src/app/(public)/enter/second/page.tsx"), "utf8");
    expect(page).not.toMatch(/name="ticket"|sp\.ticket/);
  });

  it("a wrong second-factor or recovery code with one pooled connection neither hangs the site nor loses the miss (24 L-1)", async () => {
    // @spec §Settings · 2; design/24-gaps/reliability L-1
    const a = await verifiedJoined();
    const setup = await enable2fa({}, { actor: a.actor });
    if (!setup.ok) throw new Error("setup failed");
    const totp = new TOTP({ secret: (setup.shows as { secret: string }).secret, digits: 6, period: 30 });
    expect((await confirm2fa({ code: totp.generate(), password: PW }, { actor: a.actor })).ok).toBe(true);
    const first = await signIn({ email: a.email, password: PW, device: { ...device, ip: freshIp() } }, { actor: null });
    const ticket = String((first.ok && first.shows && "ticket" in first.shows && first.shows.ticket) || "");
    expect(ticket).toContain(".");
    const normal = db();
    const one = new Kysely<DB>({ dialect: new PostgresDialect({ pool: new Pool({ connectionString: env().DATABASE_URL, max: 1 }) }) });
    setDb(one, env().DATABASE_URL);
    const inTime = <T,>(p: Promise<T>) => Promise.race([p, new Promise<never>((_, rej) => setTimeout(() => rej(new Error("waited on itself")), 5000))]);
    try {
      expect(await inTime(signInSecond({ ticket, code: "000000", device }, { actor: null }))).toMatchObject({ ok: false, code: "wrong-code" });
      expect(await inTime(signInWithRecovery({ ticket, recoveryCode: "aaaa-bbbb-cccc", device }, { actor: null }))).toMatchObject({ ok: false, code: "wrong-code" });
    } finally { setDb(normal, env().DATABASE_URL); await one.destroy(); }
    expect(Number((await db().selectFrom("email_codes").select("attempts").where("id", "=", ticket.split(".")[0]!).executeTakeFirstOrThrow()).attempts)).toBe(2); // both misses count, after the rollback
  });

  it("turning the second factor on asks for the password, and turning it on or off is a security notice by email (24 A-6)", async () => {
    // @spec §Settings · 2, U2; §Notifications · U2
    const a = await verifiedJoined();
    const setup = await enable2fa({}, { actor: a.actor });
    if (!setup.ok) throw new Error("setup failed");
    const totp = new TOTP({ secret: (setup.shows as { secret: string }).secret, digits: 6, period: 30 });
    // a stolen session without the password cannot lock the owner out
    expect(await confirm2fa({ code: totp.generate(), password: "not-the-password-at-all" }, { actor: a.actor })).toMatchObject({ ok: false, code: "wrong-password" });
    expect(await confirm2fa({ code: totp.generate(), password: "" }, { actor: a.actor })).toMatchObject({ ok: false, code: "input" });
    expect((await db().selectFrom("persons").select("totp_enabled_at").where("id", "=", a.personId).executeTakeFirstOrThrow()).totp_enabled_at).toBeNull();
    expect((await confirm2fa({ code: totp.generate(), password: PW }, { actor: a.actor })).ok).toBe(true);
    const on = await db().selectFrom("notifications").select(["href", "category"]).where("person_id", "=", a.personId).where("kind", "=", "security.2fa_enabled").executeTakeFirstOrThrow();
    expect(on).toEqual({ href: "/settings#security", category: "security" });
    expect((await outbox(a.email)).filter((m) => m.template === "notification").map((m) => (m.data as { title: string }).title)).toContain("A second factor was turned on for your Pantara account");
    expect((await disable2fa({ password: PW }, { actor: a.actor })).ok).toBe(true);
    expect(await db().selectFrom("notifications").select("id").where("person_id", "=", a.personId).where("kind", "=", "security.2fa_disabled").execute()).toHaveLength(1);
    expect((await outbox(a.email)).filter((m) => m.template === "notification").map((m) => (m.data as { title: string }).title)).toContain("The second factor was turned off for your Pantara account");
  });
});

describe("export and deletion", () => {
  it("queues an export job and a deletion with a grace period; cancel works; the job closes a company the person alone was on", async () => {
    // @spec §Account and access · 13, 14, U7; §Settings · 8
    const a = await joined();
    await verifyEmail({ code: (await lastCodeFor(a.personId, "verify"))! }, { actor: a.actor });
    const verified = (await actorForToken(a.token))!;
    const ex = await requestExport({}, { actor: verified });
    expect(ex.ok).toBe(true);
    const job = await db().selectFrom("jobs_queue").select("kind").where("kind", "=", "accounts.export").executeTakeFirst();
    expect(job).toBeTruthy();
    // a wrong phrase is refused in words, never zod's (design/22 A17)
    const phrase = await requestDeletion({ password: PW, confirm: "Delete my account" }, { actor: verified });
    expect(phrase).toMatchObject({ ok: false, code: "input" });
    if (!phrase.ok) { expect(phrase.says).toBe('Type "delete my account" exactly, in small letters, to close the account.'); expect(phrase.says).not.toMatch(/literal|expected/i); }
    // the only person on their own company can close: the company closes with them (it used to refuse every member who joined)
    const del = await requestDeletion({ password: PW, confirm: "delete my account" }, { actor: verified });
    expect(del.ok).toBe(true);
    if (del.ok) expect(del.says).toContain(`Test Co ${a.handle} closes with it`);
    expect((await outbox(a.email)).map((m) => m.template)).toContain("deletion-scheduled");
    const cancel = await cancelDeletion({}, { actor: verified });
    expect(cancel.ok).toBe(true);
    const p = await db().selectFrom("persons").select("state").where("id", "=", a.personId).executeTakeFirstOrThrow();
    expect(p.state).toBe("active");
    // the export job completes: a file row, the mail, and the person's tables inside, hashes stripped
    await runOnce(10_000, "test");
    const ex2 = await db().selectFrom("data_exports").select(["state", "file_id"]).where("person_id", "=", a.personId).orderBy("requested_at", "desc").executeTakeFirstOrThrow();
    expect(ex2.state).toBe("done"); expect(ex2.file_id).not.toBeNull();
    // the file carries what the person did on the company's work too (26 C-28)
    const { storage } = await import("@/core/ports/storage");
    const f = await db().selectFrom("files").select(["storage_key", "sealed"]).where("id", "=", ex2.file_id!).executeTakeFirstOrThrow();
    expect(f.sealed).toBe(true);
    expect((await storage().get(f.storage_key)).includes(Buffer.from(a.email))).toBe(false); // stored sealed: the email is not readable at rest
    const { readStored } = await import("@/core/files");
    const file = JSON.parse((await readStored(f)).toString()) as { tables: Record<string, unknown[]>; readme: { parts: Record<string, string> } };
    expect(Object.keys(file.readme.parts).sort()).toEqual(Object.keys(file.tables).sort()); // the file says what each of its parts is
    expect(Object.keys(file.tables)).toEqual(expect.arrayContaining(["counter_offers", "confirmations", "job_questions", "vouches", "jobs_acted_on"]));
    expect((await outbox(a.email)).map((m) => m.template)).toContain("export-ready");
    // the cancelled deletion did nothing; a new one runs once its grace period is over
    expect((await db().selectFrom("companies").select("state").where("id", "=", a.companyId).executeTakeFirstOrThrow()).state).toBe("active");
    const asked = await say({ message: "what is waiting on me?" }, { actor: verified });
    const brief = (asked as { shows: { threadId: string } }).shows;
    const del2 = await requestDeletion({ password: PW, confirm: "delete my account" }, { actor: verified });
    expect(del2.ok).toBe(true);
    await db().updateTable("jobs_queue").set({ run_at: new Date(Date.now() - 1000) }).where("kind", "=", "accounts.delete").execute();
    await runOnce(10_000, "test");
    const gone = await db().selectFrom("persons").select(["state", "email", "name"]).where("id", "=", a.personId).executeTakeFirstOrThrow();
    expect(gone.state).toBe("deleted"); expect(gone.email).toMatch(/@deleted\.invalid$/); expect(gone.name).toBeNull();
    expect(await actorForToken(a.token)).toBeNull();
    expect(await db().selectFrom("assistant_threads").select("id").where("id", "=", brief.threadId).execute()).toHaveLength(0); // Studio conversations go too
    // the company is kept as a row (completed work stays on counterparties' records) but closed: not listed, cannot act
    const co = await db().selectFrom("companies").select(["state", "in_directory"]).where("id", "=", a.companyId).executeTakeFirstOrThrow();
    expect(co).toEqual({ state: "closed", in_directory: false });
    const req = await db().selectFrom("deletion_requests").select(["state", "report"]).where("person_id", "=", a.personId).where("state", "=", "done").executeTakeFirstOrThrow();
    expect((req.report as { closed: string[] }).closed).toEqual([a.companyId]);
  });

  it("refuses while other people are on a company the person alone owns, naming who could take it; a co-owner lets them leave", async () => {
    // @spec §Account and access · 14; §People · 8 (never left with no owner)
    const a = await verifiedJoined();
    const colleague = await makePerson();
    await db().updateTable("persons").set({ name: "Rae Colleague" }).where("id", "=", colleague.id).execute();
    await db().insertInto("memberships").values({ id: uuidv7(), person_id: colleague.id, company_id: a.companyId, role: "viewer" }).execute();
    const sole = await requestDeletion({ password: PW, confirm: "delete my account" }, { actor: a.actor });
    expect(sole).toMatchObject({ ok: false, code: "sole-owner" });
    if (!sole.ok) expect(sole.says).toContain("Hand it over to Rae Colleague");
    await db().updateTable("memberships").set({ role: "owner" }).where("person_id", "=", colleague.id).where("company_id", "=", a.companyId).execute();
    const del = await requestDeletion({ password: PW, confirm: "delete my account" }, { actor: a.actor });
    expect(del.ok).toBe(true);
    if (del.ok) expect(del.says).not.toContain("closes with it");
    await db().updateTable("jobs_queue").set({ run_at: new Date(Date.now() - 1000) }).where("kind", "=", "accounts.delete").execute();
    await runOnce(10_000, "test");
    expect((await db().selectFrom("companies").select("state").where("id", "=", a.companyId).executeTakeFirstOrThrow()).state).toBe("active");
    const seat = await db().selectFrom("memberships").select("removed_at").where("person_id", "=", a.personId).where("company_id", "=", a.companyId).executeTakeFirstOrThrow();
    expect(seat.removed_at).not.toBeNull();
  });

  async function leavingCoOwner() {
    const a = await verifiedJoined();
    const colleague = await makePerson();
    await db().insertInto("memberships").values({ id: uuidv7(), person_id: colleague.id, company_id: a.companyId, role: "owner" }).execute();
    expect((await requestDeletion({ password: PW, confirm: "delete my account" }, { actor: a.actor })).ok).toBe(true);
    await db().insertInto("identity_checks").values({ id: uuidv7(), person_id: a.personId, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
    await tx((t) => recomputeScore(t, a.companyId, null));
    await db().updateTable("jobs_queue").set({ run_at: new Date(Date.now() - 1000) }).where("kind", "=", "accounts.delete").execute();
    return a;
  }
  const scoreOf = async (id: string) => (await db().selectFrom("companies").select("score").where("id", "=", id).executeTakeFirstOrThrow()).score;
  const historyOf = async (id: string) => (await db().selectFrom("score_history").select("id").where("company_id", "=", id).execute()).length;

  it("a company the deleted person leaves recounts its score without them, once (QA W3-5)", async () => {
    // @spec §Account and access · 14; §A company record · U6
    const a = await leavingCoOwner();
    const [s0, h0] = [await scoreOf(a.companyId), await historyOf(a.companyId)];
    await runOnce(10_000, "test");
    expect((await db().selectFrom("persons").select("state").where("id", "=", a.personId).executeTakeFirstOrThrow()).state).toBe("deleted");
    expect(await scoreOf(a.companyId)).toBeLessThan(s0!); expect(await historyOf(a.companyId)).toBe(h0 + 1);
  });

  it("a recount that fails after the erasure is a fault; the person is still erased (QA W3-5)", async () => {
    // @spec §Account and access · 14; §A company record · U6
    const a = await leavingCoOwner();
    const s0 = await scoreOf(a.companyId);
    await sql`create function fail_recount() returns trigger language plpgsql as $$ begin raise exception 'recount blocked'; end $$`.execute(db());
    await sql.raw(`create trigger fail_recount before update on companies for each row when (old.id = '${a.companyId}') execute function fail_recount()`).execute(db());
    try {
      await runOnce(10_000, "test");
    } finally {
      await sql`drop function fail_recount() cascade`.execute(db());
    }
    const gone = await db().selectFrom("persons").select(["state", "email"]).where("id", "=", a.personId).executeTakeFirstOrThrow();
    expect(gone.state).toBe("deleted"); expect(gone.email).toMatch(/@deleted\.invalid$/);
    expect((await db().selectFrom("deletion_requests").select("state").where("person_id", "=", a.personId).executeTakeFirstOrThrow()).state).toBe("done");
    expect(await scoreOf(a.companyId)).toBe(s0);
    expect(await db().selectFrom("faults").select("id").where("route", "=", "event:member.left").where("message", "like", "%recount blocked%").execute()).toHaveLength(1);
  });

  it("an open job or money still in the balance blocks a close; a closed poster's job cannot be taken (review 2026-10-17 M3)", async () => {
    await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
    const a = await verifiedJoined();
    const jobId = uuidv7();
    const code = `J-OP${jobId.slice(-4).toUpperCase().replace(/[^A-Z0-9]/g, "X")}`;
    await db().insertInto("jobs").values({ id: jobId, code, company_id: a.companyId, title: "Open brief", field_id: "PR", price: 1000, currency: "GBP", state: "open", posted_at: new Date() }).execute();
    const open = await requestDeletion({ password: PW, confirm: "delete my account" }, { actor: a.actor });
    expect(open).toMatchObject({ ok: false });
    if (!open.ok) expect(open.says).toContain("(open: withdraw it)");
    await db().updateTable("jobs").set({ state: "withdrawn" }).where("id", "=", jobId).execute();
    await db().insertInto("ledger_entries").values([{ id: uuidv7(), at: new Date(), account: `company:${a.companyId}`, company_id: a.companyId, amount: 95000, currency: "GBP", kind: "release", ref: `t:${jobId}` }, { id: uuidv7(), at: new Date(), account: "custody:manual", company_id: null, amount: -95000, currency: "GBP", kind: "release", ref: `t:${jobId}` }]).execute();
    const money = await requestDeletion({ password: PW, confirm: "delete my account" }, { actor: a.actor });
    expect(money).toMatchObject({ ok: false });
    if (!money.ok) expect(money.says).toContain("ask for a payout first");
    // a poster that can no longer act: its job is refused to a would-be holder
    const b = await verifiedJoined();
    await db().insertInto("identity_checks").values({ id: uuidv7(), person_id: b.personId, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
    const j2 = uuidv7();
    await db().insertInto("jobs").values({ id: j2, code: `J-CC${j2.slice(-4).toUpperCase().replace(/[^A-Z0-9]/g, "X")}`, company_id: a.companyId, title: "Left behind", field_id: "PR", price: 1000, currency: "GBP", state: "open", visibility: "public", posted_at: new Date() }).execute();
    await db().updateTable("companies").set({ state: "closed" }).where("id", "=", a.companyId).execute();
    expect(await accept({ jobId: j2 }, { actor: (await actorForToken(b.token))! })).toMatchObject({ ok: false, code: "poster-inactive" });
  });

  it("refuses while work is live or money is held on the company that would close, listing the jobs; the job re-checks a week on", async () => {
    // @spec §Account and access · 14 (open obligations)
    await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
    const a = await verifiedJoined();
    const other = await makePerson();
    const payee = await makeCompany(other.id);
    const jobId = uuidv7();
    const code = `J-CL${jobId.slice(-4).toUpperCase().replace(/[^A-Z0-9]/g, "X")}`;
    await db().insertInto("jobs").values({ id: jobId, code, company_id: a.companyId, holder_company_id: payee.id, title: "Audit the vault", field_id: "PR", price: 1000, currency: "GBP", state: "confirmed", posted_at: new Date() }).execute();
    const holdId = uuidv7();
    await db().insertInto("holds").values({ id: holdId, job_id: jobId, payer_company_id: a.companyId, payee_company_id: payee.id, amount: 1000, currency: "GBP", rail: "manual", state: "held" }).execute();
    const live = await requestDeletion({ password: PW, confirm: "delete my account" }, { actor: a.actor });
    expect(live).toMatchObject({ ok: false, code: "live-work" });
    if (!live.ok) expect(live.says).toContain(`${code} "Audit the vault" (money held)`);
    // released: the account may close; money held again before the week is out stops the job, which says why
    await db().updateTable("holds").set({ state: "released" }).where("id", "=", holdId).execute();
    expect((await requestDeletion({ password: PW, confirm: "delete my account" }, { actor: a.actor })).ok).toBe(true);
    await db().updateTable("holds").set({ state: "held" }).where("id", "=", holdId).execute();
    await db().updateTable("jobs_queue").set({ run_at: new Date(Date.now() - 1000) }).where("kind", "=", "accounts.delete").execute();
    await runOnce(10_000, "test");
    const p = await db().selectFrom("persons").select("state").where("id", "=", a.personId).executeTakeFirstOrThrow();
    expect(p.state).toBe("active");
    expect((await db().selectFrom("companies").select("state").where("id", "=", a.companyId).executeTakeFirstOrThrow()).state).toBe("active");
    expect((await outbox(a.email)).map((m) => m.template)).toContain("deletion-stopped");
  });
});

describe("last owner", () => {
  it("the database refuses removing or demoting the last owner", async () => {
    // @spec §People · 8, U5
    const p = await makePerson();
    const c = await makeCompany(p.id);
    await expect(db().updateTable("memberships").set({ role: "viewer" }).where("company_id", "=", c.id).execute()).rejects.toThrow(/last_owner/);
    await expect(db().deleteFrom("memberships").where("company_id", "=", c.id).execute()).rejects.toThrow(/last_owner/);
    const other = await makePerson();
    await db().insertInto("memberships").values({ id: uuidv7(), person_id: other.id, company_id: c.id, role: "owner" }).execute();
    await expect(db().updateTable("memberships").set({ role: "viewer" }).where("company_id", "=", c.id).where("person_id", "=", p.id).execute()).resolves.toBeTruthy();
    const a = await actorFor(other.id, c.id);
    expect(a.role).toBe("owner");
  });
  it("social links: added to the company or the person, listed for settings, removed only by their owner", async () => {
    // @spec §Account · 13 (social links on the record)
    const owner = await makePerson(); const co = await makeCompany(owner.id, { name: "Linked" }); const me = await actorFor(owner.id, co.id, "owner");
    const stranger = await makePerson(); const sco = await makeCompany(stranger.id, { name: "Else" }); const other = await actorFor(stranger.id, sco.id, "owner");
    expect(await addSocialLink({ kind: "website", url: "ftp://nope", onCompany: true }, { actor: me })).toMatchObject({ ok: false, code: "bad-url" });
    const a = shows(await addSocialLink({ kind: "website", url: "https://linked.example", onCompany: true }, { actor: me })) as { id: string };
    const b = shows(await addSocialLink({ kind: "github", url: "https://github.com/owner", onCompany: false }, { actor: me })) as { id: string };
    expect((await socialLinksOf(co.id, owner.id)).map((l) => [l.kind, !!l.company_id])).toEqual([["website", true], ["github", false]]);
    expect(await removeSocialLink({ id: a.id }, { actor: other })).toMatchObject({ ok: false, code: "not-yours" });
    expect((await removeSocialLink({ id: a.id }, { actor: me })).ok).toBe(true);
    expect((await removeSocialLink({ id: b.id }, { actor: me })).ok).toBe(true);
    expect(await socialLinksOf(co.id, owner.id)).toEqual([]);
  });

  it("a suspended company's links are neither added nor removed; the person's own still are (24 A-1)", async () => {
    // @spec §Account · 13; §Security · U1
    const owner = await makePerson(); const co = await makeCompany(owner.id, { name: "Paused" });
    const live = shows(await addSocialLink({ kind: "website", url: "https://paused.example", onCompany: true }, { actor: await actorFor(owner.id, co.id, "owner") })) as { id: string };
    await db().updateTable("companies").set({ state: "suspended", state_reason: "Fake invoices" }).where("id", "=", co.id).execute();
    const me = await actorFor(owner.id, co.id, "owner");
    expect(await addSocialLink({ kind: "website", url: "https://scam.example", onCompany: true }, { actor: me })).toMatchObject({ ok: false, code: "not-allowed" });
    expect(await removeSocialLink({ id: live.id }, { actor: me })).toMatchObject({ ok: false, code: "not-allowed" });
    expect((await addSocialLink({ kind: "github", url: "https://github.com/me", onCompany: false }, { actor: me })).ok).toBe(true);
    expect((await socialLinksOf(co.id, owner.id)).map((l) => l.url).sort()).toEqual(["https://github.com/me", "https://paused.example"]);
  });

});

describe("names at the door (25 I-1, I-3, I-11)", () => {
  const joinAs = (over: Record<string, unknown>) => {
    const h = `nm-${uuidv7().slice(-8).replace(/[^a-z0-9]/g, "a")}`;
    return join({ acceptTerms: true, email: `${h}@example.test`, password: PW, handle: h, personName: "Ada Okafor", device: { ...device, ip: freshIp() }, ...over }, { actor: null });
  };

  it("nobody joins as Pantara, as a look-alike of a company already here, or at a look-alike of its address", async () => {
    const owner = await makePerson();
    await makeCompany(owner.id, { handle: "harbor-mint", name: "Harbor Mint Labs" });
    expect(await joinAs({ personName: "Pantara Staff" })).toMatchObject({ ok: false, code: "name", says: expect.stringContaining("Pantara") });
    expect(await joinAs({ handle: "pantara-ops" })).toMatchObject({ ok: false, code: "handle-taken" });
    expect(await joinAs({ handle: "harbor-mlnt" })).toMatchObject({ ok: false, code: "handle-taken", says: expect.stringContaining("@harbor-mint") });
    // people may share a name; a company's name is checked when the company is made (companies.create)
    expect((await joinAs({ personName: "Wren Okoro" })).ok).toBe(true);
    expect((await joinAs({ personName: "Wren Okoro" })).ok).toBe(true);
  });

  it("a person's name cannot read as Pantara unless they are staff; a password is taken byte for byte, never cleaned", async () => {
    const { updateProfile } = await import("../acts/settings");
    const p = await makePerson();
    expect(await updateProfile({ name: "Pаntara Support" }, { actor: await actorFor(p.id) })).toMatchObject({ ok: false, code: "name" });
    expect((await updateProfile({ name: "Ada ‮Okafor" }, { actor: await actorFor(p.id) })).ok).toBe(true);
    expect((await db().selectFrom("persons").select("name").where("id", "=", p.id).executeTakeFirstOrThrow()).name).toBe("Ada Okafor");
    const op = await makePerson({ operator: true });
    expect((await updateProfile({ name: "Pantara Support" }, { actor: await actorFor(op.id) })).ok).toBe(true);
    const odd = "zero​width-pass‮-word";
    const j = shows(await joinAs({ password: odd }));
    const email = (await db().selectFrom("persons").select("email").where("id", "=", (j as { personId: string }).personId).executeTakeFirstOrThrow()).email;
    expect((await signIn({ email, password: odd, device }, { actor: null })).ok).toBe(true);
  });
});
