// Mail templates owned by jobs: a supplier invited to do one job here (Checklist 55). Registered on import (registry/jobs.ts).
import { registerTemplate } from "@/core/ports/mailer";
import { env } from "@/core/env";
import { escapeHtml as e, quoteForMail } from "@/core/text";
import { mailButton, mailShell } from "@/core/mail-html";

const base = () => env().APP_URL.replace(/\/$/, "");

registerTemplate("supplier-invite", (d) => {
  const inviter = quoteForMail(d.inviter, 40), company = quoteForMail(d.company, 50), title = quoteForMail(d.title, 90);
  const link = `${base()}/supplier/${String(d.token)}`;
  const lead = `${inviter} at ${company} already works with you and wants you to do this job for them on Pantara: ${title}.`;
  const why = "Join with this link and the job is offered to you privately. You are paid through Pantara, the money is held before you start, and every job you finish builds your record, so other businesses can find you too.";
  return {
    subject: `Pantara: ${quoteForMail(d.company, 40)} invited you to do a job`,
    text: `Hello${d.name ? ` ${String(d.name).slice(0, 60)}` : ""},\n\n${lead}\n\n${why}\n\nSee the job and join:\n${link}\n\nThe link works for 14 days.\n\nPantara will never ask for your password in an email.`,
    html: mailShell({ title: `Do a job for ${company}`, preheader: lead.slice(0, 120), body: `<p style="margin:0 0 14px;font:15px/1.55 Helvetica,Arial,sans-serif">${e(lead)}</p><p style="margin:0 0 18px;font:14px/1.55 Helvetica,Arial,sans-serif;color:#5c5265">${e(why)}</p>${mailButton("See the job and join", link)}<p style="margin:16px 0 0;font:12px/1.5 Helvetica,Arial,sans-serif;color:#6f6676;word-break:break-all">The link works for 14 days. Button not working? Paste this into your browser: ${e(link)}</p>` }),
  };
}, { footer: () => "You get this because a business on Pantara named this address as a supplier they use. If you do not know them, ignore it; nothing happens unless you join.", secrets: ["token"] });
