// accounts.changePassword / changeEmail / confirmEmailChange / enable2fa / confirm2fa / disable2fa / regenerateRecoveryCodes
// SPEC §Account · 8 (change email, re-verify), §Settings · 2 (password, second factor), U2 (recovery codes)
import "../mail";
import { z } from "zod";
import { sql } from "kysely";
import { Secret, TOTP } from "otpauth";
import { randomBytes } from "node:crypto";
import { defineAct, did } from "@/core/act";
import { db } from "@/core/db/client";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { within } from "@/core/rate";
import { hashPassword, verifyPassword, hasPassword, isWeakPassword, encrypt, decrypt, sha256 } from "@/core/secret";
import { NO_PASSWORD_YET } from "../login-words";
import { revokeAllSessions } from "@/core/session";
import { queueMail } from "@/core/ports/mailer";
import { notify } from "@/core/notify";
import { ChangePasswordInput, ChangeEmailInput, ConfirmEmailChangeInput, TotpEnableInput } from "../schema";
import { issueCode, spendCode } from "@/core/codes";
import { qrSvg } from "@/core/qr";
import { uuidv7, token as mintToken, shortRef } from "@/core/ids";

async function checkPassword(tx: Parameters<Parameters<typeof defineAct>[0]["run"]>[0]["tx"], personId: string, password: string) {
  const p = await tx.selectFrom("persons").select(["password_hash", "email"]).where("id", "=", personId).executeTakeFirstOrThrow();
  if (!hasPassword(p.password_hash)) throw new Refused(NO_PASSWORD_YET, "no-password");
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
    await rememberPassword(tx, actor.personId); // the undo window still accepts it (28 K-1)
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
    // every other device signed in under the old address is signed out, as a password change does: this one stays (client call 2026-10-19, item 27)
    await revokeAllSessions(tx, actor.personId, "email changed", actor.sessionId);
    const ev = await emit({ name: "email.changed", subjectType: "person", subjectId: actor.personId, data: { from: p.email, to: next } });
    // the old address can no longer reset the password, so its mail carries a one-time way back, kept hashed for UNDO_DAYS (26 N-4)
    const raw = mintToken(24);
    const revertId = uuidv7();
    await tx.insertInto("email_reverts").values({ id: revertId, person_id: actor.personId, old_email: p.email, new_email: next, token_hash: sha256(raw), event_id: ev.id, expires_at: new Date(Date.now() + UNDO_DAYS * 86400_000) }).execute();
    const ref = shortRef("EC", revertId);
    // the notice stands on the notifications page; its mail still goes to the old address, which is the one that must hear (gap P4-7)
    await notify(tx, { personId: actor.personId, category: "security", kind: "security.email_changed", title: "Your Pantara address was changed", body: `The account now uses ${next}. If that was not you, use the link in the mail sent to ${p.email}, or reach support from Help quoting ${ref}.`, href: "/settings#account", eventId: ev.id,
      mail: { to: p.email, template: "email-change-notice", data: { newEmail: next, token: raw, days: UNDO_DAYS, ref } } });
    return did(`Your address is now ${next}. Any other device is signed out; sign in there with the new address.`, { href: "/settings#account" });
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
/** Wrong passwords one "this wasn't me" link takes before it is spent and only support can help (28 K-1). */
export const UNDO_MISSES = 5;

/** A password about to be replaced is kept, hashed, for the undo window: "this wasn't me" accepts any password the account had from
 *  UNDO_DAYS before the change onward, so an owner whose password an intruder changed still has one that works (28 K-1). */
export async function rememberPassword(tx: Parameters<Parameters<typeof defineAct>[0]["run"]>[0]["tx"], personId: string) {
  await tx.insertInto("password_history").columns(["id", "person_id", "password_hash"]).expression(
    tx.selectFrom("persons").select([sql<string>`${uuidv7()}::uuid`.as("id"), "id as person_id", "password_hash"]).where("id", "=", personId).where("password_hash", "like", "scrypt$%")).execute();
}

/** "This wasn't me": the one-time link mailed to the old address after an address change (26 N-4), hardened in 28 K-1.
 *
 *  Threat model. Two people can hold that link, and the act cannot tell which:
 *  (a) the owner, after an intruder who had the password (changeEmail asks for it) moved the account to the intruder's address, perhaps
 *      also changing the password and turning on a second factor of the intruder's own;
 *  (b) an intruder who reads the OLD mailbox (a lost job address, a shared inbox, a re-registered domain), after the owner moved away from
 *      it on purpose.
 *  Before K-1 the link alone was enough: in (b) it put the address back, stopped the owner's password, removed a second factor turned on
 *  after the change, and /forgot then mailed the reset code to the intruder: a takeover in two clicks.
 *
 *  So the link now also asks for a password the account had at any time from UNDO_DAYS before the change up to now (the current one, or
 *  one a change or reset replaced since: password_history). In (a) the owner knows one: the intruder needed the owner's password to change
 *  the address, and a password the intruder set later does not hide the earlier one. In (b) the mailbox reader knows none. Wrong guesses
 *  are rate-limited and the fifth spends the link. With the proof, the act puts the old address back, ends every session, stops the
 *  password (in (a) the intruder knows it) so a new one is set from /forgot, and tells the address it moved from, which can ask support
 *  to reverse it. It NEVER touches the second factor: in (a) a factor the intruder added keeps the intruder out as well (the password is
 *  stopped and /forgot reaches the owner), and support removes it after checking; in (b), even against someone holding the old mailbox
 *  AND an old password, the owner's factor still stands between them and the account. Residual risk, accepted: the old mailbox plus a
 *  password the account had in the window, with no second factor on, is treated as the owner; the new address is mailed at once. */
export const undoEmailChange = defineAct({
  name: "accounts.undoEmailChange",
  input: z.object({ token: z.string().min(16).max(200), password: z.string().min(1, "Enter your password: the one you have now, or the one you had before the change.").max(200) }),
  requires: "none",
  rate: { gate: "undo.email", subject: (i) => sha256(i.token) },
  async run({ input, tx, emit }) {
    const r = await tx.selectFrom("email_reverts").selectAll().where("token_hash", "=", sha256(input.token)).forUpdate().executeTakeFirst();
    if (!r || r.used_at) throw new Refused("That link was already used or is not right. Reach support from Help if your account is still not yours.", "gone");
    const ref = shortRef("EC", r.id);
    if (new Date(r.expires_at) < new Date()) throw new Refused(`That link has expired. Reach support from Help and quote ${ref}.`, "expired");
    const other = await tx.selectFrom("persons").select("id").where("email", "=", r.old_email).where("id", "<>", r.person_id).executeTakeFirst();
    if (other) throw new Refused(`That address is on another account now, so it cannot be put back here. Reach support from Help and quote ${ref}.`, "taken");
    const p = await tx.selectFrom("persons").select(["password_hash", "totp_enabled_at"]).where("id", "=", r.person_id).executeTakeFirstOrThrow();
    const since = new Date(new Date(r.created_at).getTime() - UNDO_DAYS * 86400_000);
    const had = await tx.selectFrom("password_history").select("password_hash").where("person_id", "=", r.person_id).where("replaced_at", ">=", since).orderBy("replaced_at", "desc").limit(20).execute();
    let proven = false;
    for (const h of [p.password_hash, ...had.map((x) => x.password_hash)]) if (await verifyPassword(input.password, h)) { proven = true; break; }
    if (!proven) {
      const left = UNDO_MISSES - r.misses - 1;
      throw new Refused(left > 0 ? `That is not a password this account had. Use the one you have now, or the one you had before the change (${left} ${left === 1 ? "try" : "tries"} left).` : `That is not a password this account had, and this link is now spent. Reach support from Help and quote ${ref}.`, "wrong-password", { afterRollback: () => countUndoMiss(r.id) });
    }
    await rememberPassword(tx, r.person_id);
    await tx.updateTable("persons").set({ email: r.old_email, email_pending: null, password_hash: `stopped$${r.id}` }).where("id", "=", r.person_id).execute();
    await tx.updateTable("email_reverts").set({ used_at: new Date() }).where("person_id", "=", r.person_id).where("used_at", "is", null).execute(); // every open link for it ends
    await tx.updateTable("email_codes").set({ used_at: new Date() }).where("person_id", "=", r.person_id).where("used_at", "is", null).execute();
    await revokeAllSessions(tx, r.person_id, "address change undone from the old address");
    const factor = !!p.totp_enabled_at;
    const ev = await emit({ name: "email.change_undone", subjectType: "person", subjectId: r.person_id, data: { revertId: r.id, from: r.new_email, to: r.old_email, secondFactorKept: factor } });
    const kept = factor ? ` The second factor stays on; if it is not yours, reach support from Help and quote ${ref}.` : "";
    await notify(tx, { personId: r.person_id, category: "security", kind: "security.email_restored", title: "Your Pantara address was put back", body: `The account uses ${r.old_email} again. Every device was signed out and the password stopped; set a new one from /forgot.${kept}`, href: "/settings#security", eventId: ev.id });
    await queueMail(tx, { to: r.new_email, template: "email-change-undone", data: { oldEmail: r.old_email, ref } }); // the other side hears, and can go to support
    return did(`Done. The account uses ${r.old_email} again and every device is signed out. Set a new password now: a reset code goes to that address.${kept}`, { href: "/forgot" });
  },
});

/** A wrong password on a "this wasn't me" link, counted after the refusal rolls back; the UNDO_MISSES-th spends the link (28 K-1). */
async function countUndoMiss(revertId: string) {
  await db().updateTable("email_reverts").set({ misses: sql`misses + 1`, used_at: sql`case when misses + 1 >= ${UNDO_MISSES} then now() else used_at end` }).where("id", "=", revertId).execute();
}

export const enable2fa = defineAct({
  name: "accounts.enable2fa",
  input: z.object({}),
  requires: "verified",
  async run({ actor, tx, emit }) {
    may(actor, "person.self", null);
    const p = await tx.selectFrom("persons").select(["totp_enabled_at", "password_hash"]).where("id", "=", actor.personId).executeTakeFirstOrThrow();
    if (p.totp_enabled_at) throw new Refused("A second factor is already on.", "already-on");
    if (!hasPassword(p.password_hash)) throw new Refused(NO_PASSWORD_YET, "no-password"); // said before the code is scanned, not after: turning it on asks for the password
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
