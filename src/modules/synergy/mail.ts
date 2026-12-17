// Mail owned by Synergy: someone a member met and added by email, invited to join (Checklist 93.1). Registered on import (registry/jobs.ts).
import { registerTemplate } from "@/core/ports/mailer";
import { env } from "@/core/env";
import { escapeHtml as e, quoteForMail } from "@/core/text";
import { mailButton, mailShell } from "@/core/mail-html";

const base = () => env().APP_URL.replace(/\/$/, "");

registerTemplate("synergy-invite", (d) => {
  const inviter = quoteForMail(d.inviter, 40), company = quoteForMail(d.company, 50);
  const link = `${base()}/enter`;
  const lead = `${inviter}${company ? ` at ${company}` : ""} added you on Pantara${d.metAt ? ` after meeting you (${quoteForMail(d.metAt, 80)})` : ""} and would like to stay in touch.`;
  const why = "Pantara is where businesses post work, take it and build a record of what they delivered. Join with this email address and you will see what you and they could do together.";
  return {
    subject: `Pantara: ${quoteForMail(d.inviter, 40)} added you`,
    text: `Hello${d.name ? ` ${String(d.name).slice(0, 60)}` : ""},\n\n${lead}\n\n${why}\n\nJoin here:\n${link}\n\nPantara will never ask for your password in an email.`,
    html: mailShell({ title: `${inviter} added you`, preheader: lead.slice(0, 120), body: `<p style="margin:0 0 14px;font:15px/1.55 Helvetica,Arial,sans-serif">${e(lead)}</p><p style="margin:0 0 18px;font:14px/1.55 Helvetica,Arial,sans-serif;color:#5c5265">${e(why)}</p>${mailButton("Join Pantara", link)}` }),
  };
}, { footer: () => "You get this because someone on Pantara added this address after meeting you. If you do not know them, ignore it; nothing happens unless you join." });
