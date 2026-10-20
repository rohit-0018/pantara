// Round 26 notices review, account side: password change, the old address's way back, a recovery-code sign-in, the terms announced,
// account mails on the notifications page (design/26-gaps/notices.md N-3, N-4, N-5, N-7, N-17, N-25).
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { TOTP } from "otpauth";
import { db, tx } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { render, deliverQueued, queueMail, setMailerForTests, type Mailer } from "@/core/ports/mailer";
import { looksEncrypted } from "@/core/secret";
import { runOnce, enqueue } from "@/core/jobs";
import { actorForToken, type Actor } from "@/core/session";
import { join } from "../acts/join";
import { signIn, signInWithRecovery } from "../acts/sign-in";
import { verifyEmail } from "../acts/verify";
import { requestReset } from "../acts/reset";
import { changePassword, changeEmail, confirmEmailChange, undoEmailChange, enable2fa, confirm2fa } from "../acts/credentials";
import { requestDeletion } from "../acts/data";
import "../jobs";
import { lastCodeFor, makePerson, outbox } from "../../../../tests/setup/helpers";

const device = { ua: "Mozilla/5.0 (X11; Linux) Chrome/130", ip: null, country: "GB" };
const PW = "a-long-enough-password-1";
const kinds = async (personId: string) => (await db().selectFrom("notifications").select("kind").where("person_id", "=", personId).execute()).map((n) => n.kind);

async function verified() {
  const handle = `n${uuidv7().slice(-7)}`;
  const email = `${handle}@example.test`;
  const out = await join({ acceptTerms: true, email, password: PW, handle, companyName: `Test Co ${handle}`, personName: "Test Person", device: { ...device, ip: `10.9.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}` } }, { actor: null });
  if (!out.ok || !out.shows || !("sessionToken" in out.shows)) throw new Error(`join failed: ${JSON.stringify(out)}`);
  const token = out.shows.sessionToken;
  const personId = out.shows.personId;
  await verifyEmail({ code: (await lastCodeFor(personId, "verify"))! }, { actor: (await actorForToken(token))! });
  return { email, token, personId, actor: (await actorForToken(token))! };
}

describe("security notices (26 N-3, N-5)", () => {
  it("a password changed while signed in is told, by mail", async () => {
    const a = await verified();
    expect((await changePassword({ current: PW, next: "another-long-password-3" }, { actor: a.actor })).ok).toBe(true);
    expect(await kinds(a.personId)).toContain("security.password_changed");
    expect((await outbox(a.email)).map((m) => (m.data as { title?: string }).title)).toContain("Your Pantara password was changed");
  });

  it("a sign-in with a recovery code is told, with how many are left", async () => {
    const a = await verified();
    const setup = await enable2fa({}, { actor: a.actor });
    if (!setup.ok) throw new Error(setup.says);
    const totp = new TOTP({ secret: (setup.shows as { secret: string }).secret, digits: 6, period: 30 });
    const conf = await confirm2fa({ code: totp.generate(), password: PW }, { actor: a.actor });
    if (!conf.ok) throw new Error(conf.says);
    const codes = (conf.shows as { recoveryCodes: string[] }).recoveryCodes;
    const first = await signIn({ email: a.email, password: PW, device }, { actor: null });
    const ticket = (first.ok && first.shows && "ticket" in first.shows && first.shows.ticket)!;
    expect((await signInWithRecovery({ ticket, recoveryCode: codes[0]!, device }, { actor: null })).ok).toBe(true);
    const n = await db().selectFrom("notifications").select(["title", "category", "href"]).where("person_id", "=", a.personId).where("kind", "=", "security.recovery_used").executeTakeFirstOrThrow();
    expect(n).toEqual({ title: "A recovery code was used to sign in to Pantara (9 left)", category: "security", href: "/settings#security" });
  });
});

describe("the old address's way back (26 N-4; 28 K-1, K-5)", () => {
  // the token never rests readable in the outbox (28 K-5), so the tests read it from the mail as sent
  const caught: { to: string; template: string; text: string }[] = [];
  const capture: Mailer = { name: "capture", async send(mail, r) { caught.push({ to: mail.to, template: mail.template, text: r.text }); return { providerId: null }; } };
  beforeEach(() => { setMailerForTests(capture); });
  afterEach(() => { setMailerForTests(null); caught.length = 0; });
  async function sentTo(to: string, template: string) {
    for (let i = 0; i < 100; i++) { await deliverQueued(); const m = caught.find((c) => c.to === to && c.template === template); if (m) return m; await new Promise((r) => setTimeout(r, 20)); }
    throw new Error(`no ${template} mail to ${to}`);
  }
  async function changed() {
    const a = await verified();
    const moved = `moved-${a.personId.slice(-8)}@example.test`;
    expect((await changeEmail({ email: moved, password: PW }, { actor: a.actor })).ok).toBe(true);
    expect((await confirmEmailChange({ code: (await lastCodeFor(a.personId, "change_email"))! }, { actor: a.actor })).ok).toBe(true);
    const mail = await sentTo(a.email, "email-change-notice");
    return { ...a, moved, mail, token: /\/undo-email\/([A-Za-z0-9_-]+)/.exec(mail.text)![1]!, sessionToken: a.token };
  }
  const person = (id: string) => db().selectFrom("persons").select(["email", "totp_enabled_at"]).where("id", "=", id).executeTakeFirstOrThrow();
  async function secondFactor(actor: Actor, password: string) {
    const setup = await enable2fa({}, { actor });
    if (!setup.ok) throw new Error(setup.says);
    const conf = await confirm2fa({ code: new TOTP({ secret: (setup.shows as { secret: string }).secret, digits: 6, period: 30 }).generate(), password }, { actor });
    if (!conf.ok) throw new Error(conf.says);
  }

  it("the mail to the old address carries a one-time link, never /forgot; with the password it puts the address back, signs out, stops the password and tells the new address", async () => {
    const a = await changed();
    expect(a.mail.text).toContain(`/undo-email/${a.token}`);
    expect(a.mail.text).toContain("within 7 days");
    expect(a.mail.text).not.toContain("/forgot");
    expect(a.mail.text).toMatch(/reference EC-[0-9A-F]{6}/);
    expect(await db().selectFrom("email_reverts").select("token_hash").where("person_id", "=", a.personId).executeTakeFirstOrThrow()).not.toMatchObject({ token_hash: a.token }); // kept hashed
    expect(await undoEmailChange({ token: a.token }, { actor: null })).toMatchObject({ ok: false, code: "input" }); // the link alone is not enough
    const out = await undoEmailChange({ token: a.token, password: PW }, { actor: null });
    expect(out).toMatchObject({ ok: true, href: "/forgot" });
    expect((await person(a.personId)).email).toBe(a.email);
    expect(await actorForToken(a.sessionToken)).toBeNull(); // every session ended
    expect((await signIn({ email: a.email, password: PW, device }, { actor: null })).ok).toBe(false); // the password stopped
    expect(await kinds(a.personId)).toContain("security.email_restored");
    expect((await sentTo(a.moved, "email-change-undone")).text).toMatch(/put back to .*reference EC-[0-9A-F]{6}/s); // the other side can go to support
    expect(await undoEmailChange({ token: a.token, password: PW }, { actor: null })).toMatchObject({ ok: false, code: "gone" }); // once
  });

  it("an intruder who moves the account, then changes the password and adds a second factor: the owner's own old password takes it back, and the intruder is out", async () => {
    const a = await verified(); // the intruder holds this session and knows the password
    const moved = `intruder-${a.personId.slice(-8)}@example.test`;
    expect((await changeEmail({ email: moved, password: PW }, { actor: a.actor })).ok).toBe(true);
    expect((await confirmEmailChange({ code: (await lastCodeFor(a.personId, "change_email"))! }, { actor: a.actor })).ok).toBe(true);
    const token = /\/undo-email\/([A-Za-z0-9_-]+)/.exec((await sentTo(a.email, "email-change-notice")).text)![1]!;
    const THEIRS = "the-intruders-own-password-7";
    expect((await changePassword({ current: PW, next: THEIRS }, { actor: a.actor })).ok).toBe(true);
    await secondFactor(a.actor, THEIRS);
    // the owner, reading the old mailbox, knows only the password from before
    const out = await undoEmailChange({ token, password: PW }, { actor: null });
    expect(out).toMatchObject({ ok: true, href: "/forgot", says: expect.stringContaining("The second factor stays on; if it is not yours, reach support") });
    expect((await person(a.personId)).email).toBe(a.email);
    expect(await actorForToken(a.token)).toBeNull(); // the intruder's session is gone
    expect((await signIn({ email: a.email, password: THEIRS, device }, { actor: null })).ok).toBe(false); // and their password stopped
    expect((await signIn({ email: moved, password: THEIRS, device }, { actor: null })).ok).toBe(false);
    expect((await requestReset({ email: a.email }, { actor: null })).ok).toBe(true);
    expect(await lastCodeFor(a.personId, "reset")).toBeTruthy(); // the reset goes to the owner's mailbox
    expect((await outbox(moved)).filter((m) => /reset/.test(m.template))).toEqual([]);
  });

  it("an owner who moved off an address on purpose: whoever reads the old mailbox cannot use the link without a password, and five wrong ones spend it", async () => {
    const a = await changed();
    await secondFactor(a.actor, PW); // turned on after the change, by the owner
    for (let i = 1; i <= 5; i++) {
      const out = await undoEmailChange({ token: a.token, password: `a-guess-${i}-that-is-wrong` }, { actor: null });
      expect(out).toMatchObject({ ok: false, code: "wrong-password" });
      if (i === 5 && !out.ok) expect(out.says).toContain("this link is now spent");
    }
    expect(await undoEmailChange({ token: a.token, password: PW }, { actor: null })).toMatchObject({ ok: false, code: "gone" }); // spent, even with the right one
    const p = await person(a.personId);
    expect(p.email).toBe(a.moved); // nothing changed: the address,
    expect(p.totp_enabled_at).not.toBeNull(); // the owner's second factor,
    expect(await actorForToken(a.sessionToken)).not.toBeNull(); // the owner's session,
    const signin = await signIn({ email: a.moved, password: PW, device }, { actor: null });
    expect(signin.ok && signin.shows && "ticket" in signin.shows).toBeTruthy(); // and the password, which still asks for the owner's code
    expect(await kinds(a.personId)).not.toContain("security.email_restored");
  });

  it("with the right password the second factor is never removed, whenever it was turned on", async () => {
    const a = await changed();
    await secondFactor(a.actor, PW);
    expect((await undoEmailChange({ token: a.token, password: PW }, { actor: null })).ok).toBe(true);
    expect((await person(a.personId)).totp_enabled_at).not.toBeNull();
    expect(await db().selectFrom("recovery_codes").select("person_id").where("person_id", "=", a.personId).execute()).toHaveLength(10);
  });

  it("an expired link or an address taken since names the reference for support", async () => {
    const a = await changed();
    await db().updateTable("email_reverts").set({ expires_at: new Date(Date.now() - 1000) }).where("person_id", "=", a.personId).execute();
    expect(await undoEmailChange({ token: a.token, password: PW }, { actor: null })).toMatchObject({ ok: false, code: "expired", says: expect.stringMatching(/quote EC-/) });
    const b = await changed();
    await makePerson({ email: b.email }); // somebody joined with the freed address
    expect(await undoEmailChange({ token: b.token, password: PW }, { actor: null })).toMatchObject({ ok: false, code: "taken" });
  });

  it("the link's token is encrypted in the outbox and gone from it once sent (28 K-5)", async () => {
    const raw = `raw-undo-token-${uuidv7()}`;
    const to = `k5-${uuidv7().slice(-8)}@example.test`;
    setMailerForTests({ name: "held", async send() { throw new Error("resend 503: down"); } }); // not sent yet: the row as it rests
    await tx((t) => queueMail(t, { to, template: "email-change-notice", data: { newEmail: "x@example.test", token: raw, days: 7, ref: "EC-ABCDEF" } }));
    const resting = (await outbox(to))[0]!;
    expect(JSON.stringify(resting.data)).not.toContain(raw);
    expect(looksEncrypted((resting.data as { token: string }).token)).toBe(true);
    expect(render({ to, template: "email-change-notice", data: resting.data as Record<string, unknown> }).text).toContain(`/undo-email/${raw}`);
    setMailerForTests(capture);
    await db().updateTable("mail_outbox").set({ next_attempt_at: new Date(Date.now() - 1000) }).where("id", "=", resting.id).execute();
    expect((await sentTo(to, "email-change-notice")).text).toContain(`/undo-email/${raw}`);
    const sent = (await outbox(to))[0]!;
    expect(sent.state).toBe("sent");
    expect(sent.data).not.toHaveProperty("token");
    expect(sent.data).toMatchObject({ newEmail: "x@example.test", ref: "EC-ABCDEF" });
  });
});

describe("account mails on the notifications page (26 N-17, N-25)", () => {
  it("a scheduled close is a notice too, dated in the person's own format", async () => {
    const a = await verified();
    await db().updateTable("persons").set({ date_format: "yyyy-MM-dd", timezone: "Pacific/Auckland" }).where("id", "=", a.personId).execute();
    const actor = (await actorForToken(a.token))!;
    expect((await requestDeletion({ password: PW, confirm: "delete my account" }, { actor })).ok).toBe(true);
    const n = await db().selectFrom("notifications").select(["title", "in_product"]).where("person_id", "=", a.personId).where("kind", "=", "account.deletion_scheduled").executeTakeFirstOrThrow();
    expect(n.in_product).toBe(true);
    expect(n.title).toMatch(/^Your Pantara account closes on \d{4}-\d{2}-\d{2}$/);
    const mail = (await outbox(a.email)).find((m) => m.template === "deletion-scheduled")!;
    expect((mail.data as { when: string }).when).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe("terms announced once (26 N-7)", () => {
  it("a newly published material version is told to every active person once; a wording change is not", async () => {
    const a = await verified();
    const v = uuidv7();
    await db().insertInto("terms_versions").values({ id: v, kind: "terms", version: `9.${v.slice(-4)}`, body_md: "# Material", material: true }).execute();
    await db().insertInto("terms_versions").values({ id: uuidv7(), kind: "data_policy", version: `9.${v.slice(-5)}`, body_md: "Typo", material: false }).execute();
    await enqueue("terms.announce");
    await runOnce(10_000, "test");
    const told = await db().selectFrom("notifications").select(["title", "href", "category"]).where("person_id", "=", a.personId).where("kind", "=", "terms.changed").execute();
    expect(told).toHaveLength(1);
    expect(told[0]).toMatchObject({ href: "/promises", category: "security", title: expect.stringContaining("the terms (version 9.") });
    expect(told[0]!.title).not.toContain("data policy");
    await enqueue("terms.announce");
    await runOnce(10_000, "test");
    expect(await db().selectFrom("notifications").select("id").where("person_id", "=", a.personId).where("kind", "=", "terms.changed").execute()).toHaveLength(1);
  });
});
