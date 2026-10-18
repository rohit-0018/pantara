// accounts.changePassword / changeEmail / confirmEmailChange / enable2fa / confirm2fa / disable2fa / regenerateRecoveryCodes
// SPEC §Account · 8 (change email, re-verify), §Settings · 2 (password, second factor), U2 (recovery codes)
import "../mail";
import { z } from "zod";
import { Secret, TOTP } from "otpauth";
import { randomBytes } from "node:crypto";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { within } from "@/core/rate";
import { hashPassword, verifyPassword, isWeakPassword, encrypt, decrypt, sha256 } from "@/core/secret";
import { revokeAllSessions } from "@/core/session";
import { queueMail } from "@/core/ports/mailer";
import { notify } from "@/core/notify";
import { ChangePasswordInput, ChangeEmailInput, ConfirmEmailChangeInput, TotpEnableInput } from "../schema";
import { issueCode, spendCode } from "@/core/codes";
import { qrSvg } from "@/core/qr";

async function checkPassword(tx: Parameters<Parameters<typeof defineAct>[0]["run"]>[0]["tx"], personId: string, password: string) {
  const p = await tx.selectFrom("persons").select(["password_hash", "email"]).where("id", "=", personId).executeTakeFirstOrThrow();
  if (!(await verifyPassword(password, p.password_hash))) throw new Refused("Your current password is not right.", "wrong-password");
  return p;
}

export const changePassword = defineAct({
  name: "accounts.changePassword",
  input: ChangePasswordInput,
  requires: "session",
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    await checkPassword(tx, actor.personId, input.current);
    if (isWeakPassword(input.next)) throw new Refused("That password is on the common list. Pick a longer, rarer one.", "weak-password");
    await tx.updateTable("persons").set({ password_hash: await hashPassword(input.next) }).where("id", "=", actor.personId).execute();
    await revokeAllSessions(tx, actor.personId, "password changed", actor.sessionId);
    await emit({ name: "password.changed", subjectType: "person", subjectId: actor.personId });
    return did("Password changed. Every other device was signed out.", { href: "/settings#security" });
  },
});

export const changeEmail = defineAct({
  name: "accounts.changeEmail",
  input: ChangeEmailInput,
  requires: "verified",
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    await checkPassword(tx, actor.personId, input.password);
    if (input.email === actor.email) throw new Refused("That is already your address.", "same");
    const taken = await tx.selectFrom("persons").select("id").where("email", "=", input.email).executeTakeFirst();
    const v = await within("code.person", actor.personId);
    if (!v.ok) throw new Refused(v.says, "rate-limited");
    await tx.updateTable("persons").set({ email_pending: input.email }).where("id", "=", actor.personId).execute();
    // an address that already has an account gets the same answer as any other, so this screen cannot test who is a member; its owner is
    // told by mail instead and no code is sent to it (the same rule as Join and the verify-step correction; design/22 A10)
    if (taken) await queueMail(tx, { to: input.email, template: "already-registered", data: {} });
    await issueCode(tx, actor.personId, "change_email", input.email, "change-email-code", { withhold: !!taken });
    await emit({ name: "email.change_requested", subjectType: "person", subjectId: actor.personId });
    return did(`A code is on its way to ${input.email}. Your address changes when you enter it.`, { href: "/settings#account" });
  },
});

export const confirmEmailChange = defineAct({
  name: "accounts.confirmEmailChange",
  input: ConfirmEmailChangeInput,
  requires: "verified",
  rate: { gate: "code.person", subject: (_, a) => a.personId },
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    const { targetEmail } = await spendCode(tx, actor.personId, "change_email", input.code);
    const p = await tx.selectFrom("persons").select(["email", "email_pending"]).where("id", "=", actor.personId).executeTakeFirstOrThrow();
    const next = targetEmail ?? p.email_pending;
    if (!next) throw new Refused("There is no address change waiting.", "nothing-pending");
    const owner = await tx.selectFrom("persons").select("id").where("email", "=", next).where("id", "<>", actor.personId).executeTakeFirst();
    if (owner) throw new Refused("That address cannot be used for this account. Pick another.", "taken"); // taken since the code went out
    await tx.updateTable("persons").set({ email: next, email_pending: null }).where("id", "=", actor.personId).execute();
    const ev = await emit({ name: "email.changed", subjectType: "person", subjectId: actor.personId, data: { from: p.email, to: next } });
    // the notice stands on the notifications page; its mail still goes to the old address, which is the one that must hear (gap P4-7)
    await notify(tx, { personId: actor.personId, category: "security", kind: "security.email_changed", title: "Your Pantara address was changed", body: `The account now uses ${next}. If that was not you, reset your password right away.`, href: "/settings#account", eventId: ev.id,
      mail: { to: p.email, template: "email-change-notice", data: { newEmail: next } } });
    return did(`Your address is now ${next}.`, { href: "/settings#account" });
  },
});

/** A pending change can be sent again or dropped, so a mistyped new address is never a dead end (design/22 A6). */
export const resendEmailChange = defineAct({
  name: "accounts.resendEmailChange",
  input: z.object({}),
  requires: "verified",
  async run({ actor, tx, emit }) {
    may(actor, "person.self", null);
    const p = await tx.selectFrom("persons").select("email_pending").where("id", "=", actor.personId).executeTakeFirstOrThrow();
    if (!p.email_pending) throw new Refused("There is no address change waiting.", "nothing-pending");
    const v = await within("code.person", actor.personId);
    if (!v.ok) throw new Refused(v.says, "rate-limited");
    await issueCode(tx, actor.personId, "change_email", p.email_pending, "change-email-code");
    await emit({ name: "email.change_resent", subjectType: "person", subjectId: actor.personId });
    return did(`A new code is on its way to ${p.email_pending}.`, { href: "/settings#account" });
  },
});

export const cancelEmailChange = defineAct({
  name: "accounts.cancelEmailChange",
  input: z.object({}),
  requires: "verified",
  async run({ actor, tx, emit }) {
    may(actor, "person.self", null);
    const p = await tx.selectFrom("persons").select(["email", "email_pending"]).where("id", "=", actor.personId).executeTakeFirstOrThrow();
    if (!p.email_pending) throw new Refused("There is no address change waiting.", "nothing-pending");
    await tx.updateTable("persons").set({ email_pending: null }).where("id", "=", actor.personId).execute();
    // the code already sent stops working too, so the abandoned address cannot finish the change later
    await tx.updateTable("email_codes").set({ used_at: new Date() }).where("person_id", "=", actor.personId).where("purpose", "=", "change_email").where("used_at", "is", null).execute();
    await emit({ name: "email.change_cancelled", subjectType: "person", subjectId: actor.personId });
    return did(`Change cancelled. Your address stays ${p.email}.`, { href: "/settings#account" });
  },
});

export const enable2fa = defineAct({
  name: "accounts.enable2fa",
  input: z.object({}),
  requires: "verified",
  async run({ actor, tx, emit }) {
    may(actor, "person.self", null);
    const p = await tx.selectFrom("persons").select(["totp_enabled_at"]).where("id", "=", actor.personId).executeTakeFirstOrThrow();
    if (p.totp_enabled_at) throw new Refused("A second factor is already on.", "already-on");
    const secret = new Secret({ size: 20 });
    await tx.updateTable("persons").set({ totp_secret_enc: encrypt(secret.base32) }).where("id", "=", actor.personId).execute();
    const uri = new TOTP({ issuer: "Pantara", label: actor.email, secret, digits: 6, period: 30 }).toString();
    await emit({ name: "2fa.setup_started", subjectType: "person", subjectId: actor.personId });
    return did("Scan the code in your authenticator, then enter the six digits it shows.", { shows: { qr: qrSvg(uri), secret: secret.base32 } });
  },
});

export const confirm2fa = defineAct({
  name: "accounts.confirm2fa",
  input: TotpEnableInput,
  requires: "verified",
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    await checkPassword(tx, actor.personId, input.password); // re-auth: a session cookie alone cannot turn it on (24 A-6)
    const p = await tx.selectFrom("persons").select(["totp_secret_enc", "totp_enabled_at"]).where("id", "=", actor.personId).executeTakeFirstOrThrow();
    if (p.totp_enabled_at) throw new Refused("A second factor is already on.", "already-on");
    if (!p.totp_secret_enc) throw new Refused("Press \"Turn on a second factor\" first, then enter the six digits.", "no-setup");
    const totp = new TOTP({ secret: decrypt(p.totp_secret_enc), digits: 6, period: 30 });
    if (totp.validate({ token: input.code, window: 1 }) === null) throw new Refused("That code is not right. Check the time on your device.", "wrong-code");
    const codes = await freshCodes(tx, actor.personId);
    await tx.updateTable("persons").set({ totp_enabled_at: new Date() }).where("id", "=", actor.personId).execute();
    const ev = await emit({ name: "2fa.enabled", subjectType: "person", subjectId: actor.personId });
    // a security notice, always mailed, so an owner whose session was taken hears of it (24 A-6)
    await notify(tx, { personId: actor.personId, category: "security", kind: "security.2fa_enabled", title: "A second factor was turned on for your Pantara account", body: "Signing in now needs a code from an authenticator. If that was not you, reset your password and reach support right away.", href: "/settings#security", eventId: ev.id });
    return did("Second factor on. Keep these ten recovery codes somewhere safe; they are shown once.", { shows: { recoveryCodes: codes } });
  },
});

/** Ten new recovery codes; every earlier one, used or not, stops working. Shown once, stored hashed. */
async function freshCodes(tx: Parameters<Parameters<typeof defineAct>[0]["run"]>[0]["tx"], personId: string): Promise<string[]> {
  const codes = Array.from({ length: 10 }, () => randomBytes(5).toString("hex"));
  await tx.deleteFrom("recovery_codes").where("person_id", "=", personId).execute();
  await tx.insertInto("recovery_codes").values(codes.map((c) => ({ person_id: personId, code_hash: sha256(c) }))).execute();
  return codes.map((c) => `${c.slice(0, 5)}-${c.slice(5)}`);
}

/** New recovery codes without turning the second factor off and on (25 T-29; SPEC L604): the password first, as for turning it on or off. */
export const regenerateRecoveryCodes = defineAct({
  name: "accounts.regenerateRecoveryCodes",
  input: z.object({ password: z.string().min(1, "Enter your current password.").max(200) }),
  requires: "verified",
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    await checkPassword(tx, actor.personId, input.password);
    const p = await tx.selectFrom("persons").select("totp_enabled_at").where("id", "=", actor.personId).executeTakeFirstOrThrow();
    if (!p.totp_enabled_at) throw new Refused("The second factor is off, so there are no recovery codes to renew.", "off");
    const codes = await freshCodes(tx, actor.personId);
    const ev = await emit({ name: "recovery_codes.renewed", subjectType: "person", subjectId: actor.personId });
    await notify(tx, { personId: actor.personId, category: "security", kind: "security.recovery_renewed", title: "New recovery codes were made for your Pantara account", body: "The earlier codes no longer work. If that was not you, reset your password and reach support right away.", href: "/settings#security", eventId: ev.id });
    return did("Ten new recovery codes. The earlier ones no longer work; these are shown once.", { shows: { recoveryCodes: codes } });
  },
});

export const disable2fa = defineAct({
  name: "accounts.disable2fa",
  input: z.object({ password: z.string().min(1).max(200) }),
  requires: "verified",
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    await checkPassword(tx, actor.personId, input.password);
    await tx.updateTable("persons").set({ totp_secret_enc: null, totp_enabled_at: null }).where("id", "=", actor.personId).execute();
    await tx.deleteFrom("recovery_codes").where("person_id", "=", actor.personId).execute();
    const ev = await emit({ name: "2fa.disabled", subjectType: "person", subjectId: actor.personId });
    await notify(tx, { personId: actor.personId, category: "security", kind: "security.2fa_disabled", title: "The second factor was turned off for your Pantara account", body: "Signing in needs only your password now. If that was not you, reset your password right away.", href: "/settings#security", eventId: ev.id }); // 24 A-6
    return did("Second factor off.", { href: "/settings#security" });
  },
});
