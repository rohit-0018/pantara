// Round 26 notices review, account side: password change, the old address's way back, a recovery-code sign-in, the terms announced,
// account mails on the notifications page (design/26-gaps/notices.md N-3, N-4, N-5, N-7, N-17, N-25).
import { describe, it, expect } from "vitest";
import { TOTP } from "otpauth";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { render } from "@/core/ports/mailer";
import { runOnce, enqueue } from "@/core/jobs";
import { actorForToken } from "@/core/session";
import { join } from "../acts/join";
import { signIn, signInWithRecovery } from "../acts/sign-in";
import { verifyEmail } from "../acts/verify";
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
  const out = await join({ email, password: PW, handle, companyName: `Test Co ${handle}`, personName: "Test Person", device: { ...device, ip: `10.9.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}` } }, { actor: null });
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

describe("the old address's way back (26 N-4)", () => {
  async function changed() {
    const a = await verified();
    expect((await changeEmail({ email: `moved-${a.personId.slice(-8)}@example.test`, password: PW }, { actor: a.actor })).ok).toBe(true);
    expect((await confirmEmailChange({ code: (await lastCodeFor(a.personId, "change_email"))! }, { actor: a.actor })).ok).toBe(true);
    const mail = (await outbox(a.email)).find((m) => m.template === "email-change-notice")!;
    return { ...a, mail, token: (mail.data as { token: string }).token, sessionToken: a.token };
  }

  it("the mail to the old address carries a one-time link, never /forgot; the link puts the address back, signs out and stops the password", async () => {
    const a = await changed();
    const text = render({ to: a.email, template: "email-change-notice", data: a.mail.data as Record<string, unknown> }).text;
    expect(text).toContain(`/undo-email/${a.token}`);
    expect(text).toContain("within 7 days");
    expect(text).not.toContain("/forgot");
    expect(text).toMatch(/reference EC-[0-9A-F]{6}/);
    expect(await db().selectFrom("email_reverts").select("token_hash").where("person_id", "=", a.personId).executeTakeFirstOrThrow()).not.toMatchObject({ token_hash: a.token }); // kept hashed
    const out = await undoEmailChange({ token: a.token }, { actor: null });
    expect(out).toMatchObject({ ok: true, href: "/forgot" });
    expect((await db().selectFrom("persons").select("email").where("id", "=", a.personId).executeTakeFirstOrThrow()).email).toBe(a.email);
    expect(await actorForToken(a.sessionToken)).toBeNull(); // every session ended
    expect((await signIn({ email: a.email, password: PW, device }, { actor: null })).ok).toBe(false); // the password stopped
    expect(await kinds(a.personId)).toContain("security.email_restored");
    expect(await undoEmailChange({ token: a.token }, { actor: null })).toMatchObject({ ok: false, code: "gone" }); // once
  });

  it("an expired link or an address taken since names the reference for support", async () => {
    const a = await changed();
    await db().updateTable("email_reverts").set({ expires_at: new Date(Date.now() - 1000) }).where("person_id", "=", a.personId).execute();
    expect(await undoEmailChange({ token: a.token }, { actor: null })).toMatchObject({ ok: false, code: "expired", says: expect.stringMatching(/quote EC-/) });
    const b = await changed();
    await makePerson({ email: b.email }); // somebody joined with the freed address
    expect(await undoEmailChange({ token: b.token }, { actor: null })).toMatchObject({ ok: false, code: "taken" });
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
