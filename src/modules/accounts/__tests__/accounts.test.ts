import { describe, it, expect } from "vitest";
import { TOTP } from "otpauth";
import { db } from "@/core/db/client";
import { join } from "../acts/join";
import { signIn, signInSecond, signInWithRecovery } from "../acts/sign-in";
import { verifyEmail, resendCode, correctEmail } from "../acts/verify";
import { requestReset, resetPassword } from "../acts/reset";
import { endSession, endOtherSessions, switchCompany } from "../acts/sessions";
import { updateSettings, acceptTerms, setConsent, addSocialLink, removeSocialLink } from "../acts/settings";
import { socialLinksOf } from "../queries";
import { changePassword, changeEmail, confirmEmailChange, enable2fa, confirm2fa } from "../acts/credentials";
import { requestDeletion, cancelDeletion, requestExport } from "../acts/data";
import { actorForToken } from "@/core/session";
import { runOnce } from "@/core/jobs";
import "../jobs";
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
  const out = await join({ email, password: PW, handle, companyName: "Test Co", personName: "Test Person", device: { ...device, ip: freshIp() } }, { actor: null });
  if (!out.ok || !out.shows || !("sessionToken" in out.shows)) throw new Error(`join failed: ${JSON.stringify(out)}`);
  const actor = (await actorForToken(out.shows.sessionToken))!;
  return { email, handle, actor, token: out.shows.sessionToken, personId: out.shows.personId, companyId: out.shows.companyId };
}

describe("accounts.join", () => {
  it("writes person, company, owner membership, session and a verification code, and signs in immediately", async () => {
    // @spec §Account and access · 1, 2; §People · U1
    const { actor, personId, companyId, email } = await joined();
    expect(actor.personId).toBe(personId);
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
    const a = await join({ email: "x@example.test", password: "password1234", handle: "fine-handle", companyName: "X", personName: "Test Person", device: { ...device, ip: freshIp() } }, { actor: null });
    expect(a.ok).toBe(false); if (!a.ok) expect(a.code).toBe("weak-password");
    const b = await join({ email: "x@example.test", password: PW, handle: "admin", companyName: "X", personName: "Test Person", device: { ...device, ip: freshIp() } }, { actor: null });
    expect(b.ok).toBe(false); if (!b.ok) expect(b.code).toBe("handle-taken");
    const { handle } = await joined();
    const c = await join({ email: "y@example.test", password: PW, handle, companyName: "Y", personName: "Test Person", device: { ...device, ip: freshIp() } }, { actor: null });
    expect(c.ok).toBe(false); if (!c.ok) expect(c.code).toBe("handle-taken");
  });

  it("a company's person gives their own name, so what they confirm names them; an individual's name is the account's", async () => {
    // @spec §A company record · 6 (walkthrough B3)
    const h = `nm${uuidv7().slice(-6)}`;
    expect(await join({ email: `${h}@example.test`, password: PW, handle: h, companyName: "Named Co", device: { ...device, ip: freshIp() } }, { actor: null })).toMatchObject({ ok: false, code: "name" });
    expect(await join({ email: `${h}@example.test`, password: PW, handle: h, companyName: "Named Co", personName: "x".repeat(121), device: { ...device, ip: freshIp() } }, { actor: null })).toMatchObject({ ok: false, code: "input" });
    const ok = shows(await join({ email: `${h}@example.test`, password: PW, handle: h, companyName: "Named Co", personName: "Ada Okafor", device: { ...device, ip: freshIp() } }, { actor: null }));
    expect((await db().selectFrom("persons").select("name").where("id", "=", (ok as { personId: string }).personId).executeTakeFirstOrThrow()).name).toBe("Ada Okafor");
    const i = `in${uuidv7().slice(-6)}`;
    const solo = shows(await join({ email: `${i}@example.test`, password: PW, handle: i, companyName: "Wren Okoro", kind: "individual", device: { ...device, ip: freshIp() } }, { actor: null }));
    expect((await db().selectFrom("persons").select("name").where("id", "=", (solo as { personId: string }).personId).executeTakeFirstOrThrow()).name).toBe("Wren Okoro");
  });

  it("does not reveal an existing email: same success screen, the owner gets a mail", async () => {
    // @spec §Account and access · 4
    const { email } = await joined();
    const again = await join({ email, password: PW, handle: "another-one", companyName: "Z", personName: "Test Person", device: { ...device, ip: freshIp() } }, { actor: null });
    expect(again.ok).toBe(true);
    if (again.ok) expect(again.shows).toEqual({ pending: true });
    expect((await outbox(email)).map((m) => m.template)).toContain("already-registered");
  });

  it("counts an invite link and refuses one that is full", async () => {
    // @spec §Account and access · 9, U3
    const op = await makePerson({ operator: true });
    await db().insertInto("invite_links").values({ id: uuidv7(), code: "LINK1", created_by: op.id, cap: 1 }).execute();
    const ok = await join({ email: "l1@example.test", password: PW, handle: "linked-one", companyName: "L", personName: "Test Person", inviteCode: "LINK1", device: { ...device, ip: freshIp() } }, { actor: null });
    expect(ok.ok).toBe(true);
    const link = await db().selectFrom("invite_links").select(["used"]).where("code", "=", "LINK1").executeTakeFirstOrThrow();
    expect(link.used).toBe(1);
    const full = await join({ email: "l2@example.test", password: PW, handle: "linked-two", companyName: "L", personName: "Test Person", inviteCode: "LINK1", device: { ...device, ip: freshIp() } }, { actor: null });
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
    const { termsStatus } = await import("../queries");
    expect((await termsStatus(a.personId)).mustReaccept).toBe(true);
    const out = await acceptTerms({ termsVersionId: v2 }, { actor: a.actor });
    expect(out.ok).toBe(true);
    expect((await termsStatus(a.personId)).mustReaccept).toBe(false);
    const c = await setConsent({ key: "analytics", allowed: true }, { actor: a.actor });
    expect(c.ok).toBe(true);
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
    expect((await outbox(a.email)).map((m) => m.template)).toContain("email-change-notice");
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
    const totp = new TOTP({ secret, digits: 6, period: 30 });
    const conf = await confirm2fa({ code: totp.generate() }, { actor: verified });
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
  });
});

describe("export and deletion", () => {
  it("queues an export job and a deletion with a grace period; a sole owner is refused; cancel works", async () => {
    // @spec §Account and access · 13, 14, U7
    const a = await joined();
    await verifyEmail({ code: (await lastCodeFor(a.personId, "verify"))! }, { actor: a.actor });
    const verified = (await actorForToken(a.token))!;
    const ex = await requestExport({}, { actor: verified });
    expect(ex.ok).toBe(true);
    const job = await db().selectFrom("jobs_queue").select("kind").where("kind", "=", "accounts.export").executeTakeFirst();
    expect(job).toBeTruthy();
    const sole = await requestDeletion({ password: PW, confirm: "delete my account" }, { actor: verified });
    expect(sole.ok).toBe(false); if (!sole.ok) expect(sole.code).toBe("sole-owner");
    const other = await makePerson();
    await db().insertInto("memberships").values({ id: uuidv7(), person_id: other.id, company_id: a.companyId, role: "owner" }).execute();
    const del = await requestDeletion({ password: PW, confirm: "delete my account" }, { actor: verified });
    expect(del.ok).toBe(true);
    expect((await outbox(a.email)).map((m) => m.template)).toContain("deletion-scheduled");
    const cancel = await cancelDeletion({}, { actor: verified });
    expect(cancel.ok).toBe(true);
    const p = await db().selectFrom("persons").select("state").where("id", "=", a.personId).executeTakeFirstOrThrow();
    expect(p.state).toBe("active");
    // the export job completes: a file row, the mail, and the person's tables inside, hashes stripped
    await runOnce(10_000, "test");
    const ex2 = await db().selectFrom("data_exports").select(["state", "file_id"]).where("person_id", "=", a.personId).orderBy("requested_at", "desc").executeTakeFirstOrThrow();
    expect(ex2.state).toBe("done"); expect(ex2.file_id).not.toBeNull();
    expect((await outbox(a.email)).map((m) => m.template)).toContain("export-ready");
    // the deletion job completes once its grace period is over: sessions gone, the person tombstoned, the company kept
    const del2 = await requestDeletion({ password: PW, confirm: "delete my account" }, { actor: verified });
    expect(del2.ok).toBe(true);
    await db().updateTable("jobs_queue").set({ run_at: new Date(Date.now() - 1000) }).where("kind", "=", "accounts.delete").execute();
    await runOnce(10_000, "test");
    const gone = await db().selectFrom("persons").select(["state", "email", "name"]).where("id", "=", a.personId).executeTakeFirstOrThrow();
    expect(gone.state).toBe("deleted"); expect(gone.email).toMatch(/@deleted\.invalid$/); expect(gone.name).toBeNull();
    expect(await actorForToken(a.token)).toBeNull();
    expect((await db().selectFrom("companies").select("state").where("id", "=", a.companyId).executeTakeFirstOrThrow()).state).toBe("active");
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

});
