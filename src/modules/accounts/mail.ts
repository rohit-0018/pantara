// Mail templates owned by accounts. Registered on import (side effect) — imported by the acts.
import { registerTemplate } from "@/core/ports/mailer";
import { env } from "@/core/env";
import { escapeHtml, quoteForMail } from "@/core/text";
import { EXPORT_DAYS } from "./export-contents";

const base = () => env().APP_URL;
// mails sent outside the notification path say why they came too (26 N-1)
const ASKED = () => `You get this because somebody asked for it with this address on Pantara. If that was not you, ignore it; nothing changes without the code.`;
/** "GB" → "United Kingdom"; an unknown code stays as it is (26 N-28). */
export function countryName(code: unknown): string {
  const c = String(code ?? "").trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(c)) return c;
  try { return new Intl.DisplayNames(["en-GB"], { type: "region" }).of(c) ?? c; } catch { return c; }
}

registerTemplate("verify-code", (d) => ({
  subject: `${d.code} is your Pantara code`,
  text: `Your code is ${d.code}. It works for 10 minutes.\n\nEnter it at ${base()}/verify\n\nIf you did not ask for it, ignore this.`,
}), { expiresAfterMs: 10 * 60_000, footer: ASKED });

registerTemplate("reset-code", (d) => ({
  subject: `${d.code} resets your Pantara password`,
  text: `Your reset code is ${d.code}. It works for 10 minutes.\n\nUse it at ${base()}/reset\n\nIf you did not ask for it, your password has not changed.`,
}), { expiresAfterMs: 10 * 60_000, footer: ASKED });

registerTemplate("change-email-code", (d) => ({
  subject: `${d.code} confirms your new address`,
  text: `Enter ${d.code} under Account at ${base()}/settings#account to make this your Pantara address. It works for 10 minutes.`, // the section, not the whole page (26 N-28)
}), { expiresAfterMs: 10 * 60_000, footer: ASKED });

registerTemplate("signin-2fa-code", (d) => ({
  subject: `${d.code} is your sign-in code`,
  text: `Your sign-in code is ${d.code}. It works for 5 minutes.`,
}), { expiresAfterMs: 5 * 60_000, footer: ASKED });

// the old address can no longer reset the password (/forgot finds nothing there), so the way back is a one-time link kept with the change:
// it puts this address back, ends every session and asks for a new password through /forgot (26 N-4)
// the token is a credential: encrypted in the outbox and dropped once sent (28 K-5). The link asks for a password the account had, so the
// old mailbox alone cannot take the account back (28 K-1)
registerTemplate("email-change-notice", (d) => ({
  subject: "Your Pantara address was changed",
  text: `Your Pantara account now uses ${d.newEmail}.\n\nIf that was you, nothing to do.\n\nIf it was not you, open this link within ${d.days ?? 7} days: ${base()}/undo-email/${d.token}\nWith your password (the one you had before the change is fine) it puts this address back on the account, signs every device out and stops the current password, so you can set a new one from this address. If the link has expired, or you do not know a password, reach support from ${base()}/help and quote reference ${d.ref ?? "—"}.`,
}), { secrets: ["token"] });

// told to the address the change moved to, when the old address takes the account back (28 K-1): if that was not the owner, support reverses it
registerTemplate("email-change-undone", (d) => ({
  subject: "Your Pantara address change was undone",
  text: `The address on your Pantara account was put back to ${d.oldEmail} from the link mailed there, with the account's password. Every device was signed out and the password stopped.\n\nIf that was you, nothing to do. If it was not, reach support from ${base()}/help right away and quote reference ${d.ref ?? "—"}.`,
}), { footer: () => "You get this because this address was on a Pantara account until a moment ago." });

registerTemplate("new-device", (d) => ({
  subject: "A new sign-in to Pantara",
  text: `Somebody signed in to your account from ${d.device}${d.country ? ` in ${countryName(d.country)}` : ""}${d.when ? ` on ${d.when}` : ""}.\n\nIf that was you, nothing to do. If not, end it at ${base()}/settings#sessions and change your password.`,
}));

registerTemplate("password-reset-done", () => ({
  subject: "Your Pantara password was reset",
  text: `Your password was reset and every device was signed out. Sign in again at ${base()}/enter.`,
}));

registerTemplate("already-registered", () => ({
  subject: "You already have a Pantara account",
  text: `Somebody tried to join Pantara with this address, which already has an account. Sign in at ${base()}/enter or reset your password at ${base()}/forgot.`,
}), { footer: () => "You get this because somebody entered this address on Pantara. If that was not you, ignore it; nothing changed." });

// the company and inviter names are the member's own words: quoted, on one line, links and domains cut, and never first in the subject,
// so a name like "Support — verify at evil.example" cannot read as Pantara's instruction (25 I-1)
const CAN: Record<string, string> = { owner: "do anything the company can do", manager: "post jobs, accept work and message for the company", viewer: "see the company's work, without acting for it" };
const day = (iso: unknown) => { const d = new Date(String(iso)); return Number.isNaN(+d) ? null : new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(d); };
registerTemplate("member-invite", (d) => {
  const inviter = quoteForMail(d.inviter, 40), company = quoteForMail(d.company, 50), role = String(d.role);
  const a = /^[aeiou]/.test(role) ? "an" : "a";
  const link = `${base()}/invite/${d.token}`;
  const until = day(d.until) ? `until ${day(d.until)}` : "for 7 days"; // a row queued before `until` was carried says the length instead
  const can = `As ${a} ${role} you can ${CAN[role] ?? "act for the company"}.`;
  return {
    subject: `Pantara: ${quoteForMail(d.inviter, 30)} invited you to join ${quoteForMail(d.company, 40)}`,
    text: `Hello,\n\n${inviter} invited you to join ${company} on Pantara as ${a} ${role}. ${can}\n\nAccept the invitation:\n${link}\n\nThe link works ${until}. New to Pantara? It lets you set a password and join in one step. Already a member? Sign in and accept it there.\n\nPantara is where companies ask for work, agree the terms and get paid, and both sides confirm every job.\n\nPantara will never ask for your password in an email.`,
    html: `<div style="background:#fbf9f7;padding:24px 12px;font-family:Helvetica,Arial,sans-serif;color:#1b1420">`
      + `<div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:16px;padding:28px">`
      + `<p style="margin:0 0 18px;font-size:12px;font-weight:700;letter-spacing:.08em;color:#ff4d2e">PANTARA</p>`
      + `<h1 style="margin:0 0 12px;font-size:22px;line-height:1.3;color:#160c27">Join ${escapeHtml(company)}</h1>`
      + `<p style="margin:0 0 20px;font-size:15px;line-height:1.55">${escapeHtml(inviter)} invited you to join ${escapeHtml(company)} on Pantara as ${a} <b>${escapeHtml(role)}</b>. ${escapeHtml(can)}</p>`
      + `<p style="margin:0 0 20px"><a href="${escapeHtml(link)}" style="display:inline-block;background:#160c27;color:#ffffff;text-decoration:none;font-weight:600;font-size:15px;padding:12px 24px;border-radius:999px">Accept the invitation</a></p>`
      + `<p style="margin:0 0 12px;font-size:13px;line-height:1.55;color:#5c5265">The link works ${escapeHtml(until)}. New to Pantara? It lets you set a password and join in one step. Already a member? Sign in and accept it there.</p>`
      + `<p style="margin:0 0 12px;font-size:12px;line-height:1.5;color:#6f6676;word-break:break-all">Button not working? Paste this into your browser: ${escapeHtml(link)}</p>`
      + `<p style="margin:0;font-size:12px;color:#6f6676">Pantara will never ask for your password in an email.</p>`
      + `</div></div>`,
  };
}, { footer: () => "You get this because a member of a company on Pantara invited this address. If you do not know them, ignore it; nothing happens unless you accept." });

/** The generic notice mail (26 N-1, N-2, N-15): which company it is for, the notice, and a link through /n/<id> that acts as that company.
 *  Names a member wrote are quoted in the subject, which then starts with "Pantara:" so the name is never first; a member's own words in
 *  the body are quoted on one line with links cut. The subject is cut to SUBJECT_MAX. */
export const SUBJECT_MAX = 78;
registerTemplate("notification", (d) => {
  const names = ((d.names as string[] | undefined) ?? []).filter((n) => typeof n === "string" && n.length > 1).sort((a, b) => b.length - a.length);
  let subject = String(d.title ?? "");
  for (const n of names) subject = subject.split(n).join(quoteForMail(n, 50));
  const line = subject;
  if (line !== String(d.title ?? "")) subject = `Pantara: ${subject}`;
  if (d.multi && d.company) subject = `${subject} · for ${quoteForMail(d.company, 40)}`;
  if (subject.length > SUBJECT_MAX) subject = `${subject.slice(0, SUBJECT_MAX - 1).trimEnd()}…`;
  const body = d.body ? (d.quoted ? `They wrote: ${quoteForMail(d.body, 300)}` : String(d.body)) : "";
  return {
    subject,
    text: `${d.company ? `For ${quoteForMail(d.company)} on Pantara.\n\n` : ""}${line}\n${body ? `${body}\n` : ""}\nOpen it: ${base()}${d.href}`,
  };
});

registerTemplate("export-ready", (d) => ({
  subject: "Your Pantara export is ready",
  text: `Everything Pantara holds about you is in one file: ${base()}${d.href}\n\nThe link works for ${EXPORT_DAYS} days, and only when you are signed in.`,
}));

registerTemplate("deletion-scheduled", (d) => ({
  subject: "Your Pantara account will close",
  text: `Your account closes on ${d.when}. Completed work stays on the record under the terms you accepted; everything personal is removed.${d.closes ? ` ${d.closes} closes with it: it stops appearing and cannot act, and work it completed stays on the records of the companies it worked with.` : ""}\n\nChanged your mind? Sign in before then and cancel at ${base()}/settings#data.`,
}));

registerTemplate("deletion-stopped", (d) => ({
  subject: "Your Pantara account did not close",
  text: `Your account was due to close today, and it stayed open: ${d.why}\n\nWhen that is settled, close it again from ${base()}/settings#data.`,
}));
