// Mail templates owned by accounts. Registered on import (side effect) — imported by the acts.
import { registerTemplate } from "@/core/ports/mailer";
import { env } from "@/core/env";

const base = () => env().APP_URL;

registerTemplate("verify-code", (d) => ({
  subject: `${d.code} is your Pantara code`,
  text: `Your code is ${d.code}. It works for 10 minutes.\n\nEnter it at ${base()}/verify\n\nIf you did not ask for it, ignore this.`,
}), { expiresAfterMs: 10 * 60_000 });

registerTemplate("reset-code", (d) => ({
  subject: `${d.code} resets your Pantara password`,
  text: `Your reset code is ${d.code}. It works for 10 minutes.\n\nUse it at ${base()}/reset\n\nIf you did not ask for it, your password has not changed.`,
}), { expiresAfterMs: 10 * 60_000 });

registerTemplate("change-email-code", (d) => ({
  subject: `${d.code} confirms your new address`,
  text: `Enter ${d.code} at ${base()}/settings to make this your Pantara address. It works for 10 minutes.`,
}), { expiresAfterMs: 10 * 60_000 });

registerTemplate("signin-2fa-code", (d) => ({
  subject: `${d.code} is your sign-in code`,
  text: `Your sign-in code is ${d.code}. It works for 5 minutes.`,
}), { expiresAfterMs: 5 * 60_000 });

registerTemplate("email-change-notice", (d) => ({
  subject: "Your Pantara address was changed",
  text: `Your Pantara account now uses ${d.newEmail}. If that was not you, reset your password at ${base()}/forgot right away.`,
}));

registerTemplate("new-device", (d) => ({
  subject: "A new sign-in to Pantara",
  text: `Somebody signed in to your account from ${d.device}${d.country ? ` (${d.country})` : ""}.\n\nIf that was you, nothing to do. If not, end it at ${base()}/settings#sessions and change your password.`,
}));

registerTemplate("password-reset-done", () => ({
  subject: "Your Pantara password was reset",
  text: `Your password was reset and every device was signed out. Sign in again at ${base()}/enter.`,
}));

registerTemplate("already-registered", () => ({
  subject: "You already have a Pantara account",
  text: `Somebody tried to join Pantara with this address, which already has an account. Sign in at ${base()}/enter or reset your password at ${base()}/forgot.`,
}));

registerTemplate("member-invite", (d) => ({
  subject: `${d.inviter} invited you to ${d.company} on Pantara`,
  text: `${d.inviter} added you to ${d.company} as ${d.role}.\n\nAccept at ${base()}/invite/${d.token}\n\nThe link works for 7 days.`,
}));

registerTemplate("notification", (d) => ({
  subject: String(d.title),
  text: `${d.body ? `${d.body}\n\n` : ""}${base()}${d.href}`,
}));

registerTemplate("export-ready", (d) => ({
  subject: "Your Pantara export is ready",
  text: `Everything Pantara holds about you is in one file: ${base()}${d.href}\n\nThe link works for 7 days.`,
}));

registerTemplate("deletion-scheduled", (d) => ({
  subject: "Your Pantara account will close",
  text: `Your account closes on ${d.when}. Completed work stays on the record under the terms you accepted; everything personal is removed.${d.closes ? ` ${d.closes} closes with it: it stops appearing and cannot act, and work it completed stays on the records of the companies it worked with.` : ""}\n\nChanged your mind? Sign in before then and cancel at ${base()}/settings#data.`,
}));

registerTemplate("deletion-stopped", (d) => ({
  subject: "Your Pantara account did not close",
  text: `Your account was due to close today, and it stayed open: ${d.why}\n\nWhen that is settled, close it again from ${base()}/settings#data.`,
}));
