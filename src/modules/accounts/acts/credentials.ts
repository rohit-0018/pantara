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
import { uuidv7, token as mintToken, shortRef } from "@/core/ids";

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
    const ev = await emit({ name: "password.changed", subjectType: "person", subjectId: actor.personId });
    // a security notice, always mailed: someone holding a session could otherwise change the password without the owner hearing (26 N-3)
    await notify(tx, { personId: actor.personId, category: "security", kind: "security.password_changed", title: "Your Pantara password was changed", body: "Every other device was signed out. If that was not you, reset it at /forgot and reach support from Help right away.", href: "/settings#security", eventId: ev.id });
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
    // the old address can no longer reset the password, so its mail carries a one-time way back, kept hashed for UNDO_DAYS (26 N-4)
    const raw = mintToken(24);
    const revertId = uuidv7();
    await tx.insertInto("email_reverts").values({ id: revertId, person_id: actor.personId, old_email: p.email, new_email: next, token_hash: sha256(raw), event_id: ev.id, expires_at: new Date(Date.now() + UNDO_DAYS * 86400_000) }).execute();
    const ref = shortRef("EC", revertId);
    // the notice stands on the notifications page; its mail still goes to the old address, which is the one that must hear (gap P4-7)
    await notify(tx, { personId: actor.personId, category: "security", kind: "security.email_changed", title: "Your Pantara address was changed", body: `The account now uses ${next}. If that was not you, use the link in the mail sent to ${p.email}, or reach support from Help quoting ${ref}.`, href: "/settings#account", eventId: ev.id,
      mail: { to: p.email, template: "email-change-notice", data: { newEmail: next, token: raw, days: UNDO_DAYS, ref } } });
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

/** How long the old address's "this wasn't me" link works (26 N-4). */
export const UNDO_DAYS = 7;

/** "This wasn't me": the one-time link mailed to the old address. It puts that address back, ends every session, stops the password (it is
 *  set again through /forgot, which now reaches the owner), and turns off a second factor turned on in the days around the change, which
 *  would otherwise lock the owner out of their own reset (26 N-4). Open to anybody holding the link: the link is the proof. */
export const undoEmailChange = defineAct({
  name: "accounts.undoEmailChange",
  input: z.object({ token: z.string().min(16).max(200) }),
  requires: "none",
  async run({ input, tx, emit }) {
    const r = await tx.selectFrom("email_reverts").selectAll().where("token_hash", "=", sha256(input.token)).forUpdate().executeTakeFirst();
    if (!r || r.used_at) throw new Refused("That link was already used or is not right. Reach support from Help if your account is still not yours.", "gone");
    const ref = shortRef("EC", r.id);
    if (new Date(r.expires_at) < new Date()) throw new Refused(`That link has expired. Reach support from Help and quote ${ref}.`, "expired");
    const other = await tx.selectFrom("persons").select("id").where("email", "=", r.old_email).where("id", "<>", r.person_id).executeTakeFirst();
    if (other) throw new Refused(`That address is on another account now, so it cannot be put back here. Reach support from Help and quote ${ref}.`, "taken");
    const p = await tx.selectFrom("persons").select(["totp_enabled_at"]).where("id", "=", r.person_id).executeTakeFirstOrThrow();
    const lockedBy2fa = !!p.totp_enabled_at && new Date(p.totp_enabled_at).getTime() >= new Date(r.created_at).getTime() - UNDO_DAYS * 86400_000;
    await tx.updateTable("persons").set({ email: r.old_email, email_pending: null, password_hash: `stopped$${r.id}`, ...(lockedBy2fa ? { totp_secret_enc: null, totp_enabled_at: null } : {}) }).where("id", "=", r.person_id).execute();
    if (lockedBy2fa) await tx.deleteFrom("recovery_codes").where("person_id", "=", r.person_id).execute();
    await tx.updateTable("email_reverts").set({ used_at: new Date() }).where("person_id", "=", r.person_id).where("used_at", "is", null).execute(); // every open link for it ends
    await tx.updateTable("email_codes").set({ used_at: new Date() }).where("person_id", "=", r.person_id).where("used_at", "is", null).execute();
    await revokeAllSessions(tx, r.person_id, "address change undone from the old address");
    const ev = await emit({ name: "email.change_undone", subjectType: "person", subjectId: r.person_id, data: { revertId: r.id, secondFactorOff: lockedBy2fa } });
    await notify(tx, { personId: r.person_id, category: "security", kind: "security.email_restored", title: "Your Pantara address was put back", body: `The account uses ${r.old_email} again. Every device was signed out and the password stopped; set a new one from /forgot.${lockedBy2fa ? " The second factor turned on near the change is off." : ""}`, href: "/settings#security", eventId: ev.id });
    return did(`Done. The account uses ${r.old_email} again and every device is signed out. Set a new password now: a reset code goes to that address.`, { href: "/forgot" });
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
    // every other device signs in again, now with a code: a session already taken over must not outlive the owner securing the account (27 P-5)
    const others = await tx.selectFrom("sessions").select((eb) => eb.fn.countAll<number>().as("n")).where("person_id", "=", actor.personId).where("revoked_at", "is", null).where("expires_at", ">", new Date()).where("id", "<>", actor.sessionId).executeTakeFirst();
    const ended = Number(others?.n ?? 0);
    await revokeAllSessions(tx, actor.personId, "second factor turned on", actor.sessionId);
    const ev = await emit({ name: "2fa.enabled", subjectType: "person", subjectId: actor.personId, data: { endedOthers: ended } });
    // a security notice, always mailed, so an owner whose session was taken hears of it (24 A-6)
    await notify(tx, { personId: actor.personId, category: "security", kind: "security.2fa_enabled", title: "A second factor was turned on for your Pantara account", body: `Signing in now needs a code from an authenticator.${ended ? " Every other device was signed out." : ""} If that was not you, reset your password and reach support right away.`, href: "/settings#security", eventId: ev.id });
    const gone = ended ? ` ${ended === 1 ? "Your other device was" : `Your ${ended} other devices were`} signed out; signing in there now asks for a code.` : "";
    return did(`Second factor on.${gone} Keep these ten recovery codes somewhere safe; they are shown once.`, { shows: { recoveryCodes: codes } });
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
