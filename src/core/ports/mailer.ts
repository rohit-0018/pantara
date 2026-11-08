// Mail port. Every send is an outbox row; failures are rows an operator can see (SPEC §Account · U2).
import { sql } from "kysely";
import { db, type Tx } from "../db/client";
import { env, gmailUser } from "../env";
import { uuidv7 } from "../ids";
import { log } from "../log";
import { escapeHtml, oneLine } from "../text";
import { encrypt, openSecret } from "../secret";
import nodemailer, { type Transporter } from "nodemailer";

export type Mail = { to: string; template: string; data: Record<string, unknown> };
export type Rendered = { subject: string; text: string; html?: string };

export interface Mailer {
  name: string;
  send(mail: Mail, rendered: Rendered): Promise<{ providerId: string | null }>;
}

const templates: Record<string, (data: Record<string, unknown>) => Rendered> = {};
const lifetimes: Record<string, number> = {};
const footers: Record<string, (data: Record<string, unknown>) => string> = {};
const secrets: Record<string, string[]> = {};
/** `opts.expiresAfterMs`: a mail that carries a short-lived code is dropped, not sent late, once the code it carries has expired (24 L-6).
 *  `opts.footer`: why this mail came, for a mail sent outside the notification path (a code, an invitation, an export).
 *  `opts.secrets`: data keys that are credentials (a one-time link's token): kept encrypted in the outbox, opened only to render the mail,
 *  and dropped from the row once it is sent, so neither the database nor a backup holds a usable link (28 K-5). */
export function registerTemplate(name: string, render: (data: Record<string, unknown>) => Rendered, opts: { expiresAfterMs?: number; footer?: (data: Record<string, unknown>) => string; secrets?: string[] } = {}) {
  templates[name] = render;
  if (opts.expiresAfterMs) lifetimes[name] = opts.expiresAfterMs;
  if (opts.footer) footers[name] = opts.footer;
  if (opts.secrets?.length) secrets[name] = opts.secrets;
}
const sealed = (template: string, data: Record<string, unknown>, how: (v: string) => string | null) =>
  secrets[template] ? Object.fromEntries(Object.entries(data).map(([k, v]) => [k, secrets[template]!.includes(k) && typeof v === "string" ? how(v) : v])) : data;
const withoutSecrets = (template: string, data: Record<string, unknown>) => secrets[template] ? Object.fromEntries(Object.entries(data).filter(([k]) => !secrets[template]!.includes(k))) : data;

/** Every mail ends with why it came and where to change it (26 N-1): the footer the notification path wrote into the mail, else the
 *  template's own, else the account one. */
export const ACCOUNT_FOOTER = () => `You get this because it is about your Pantara account. Security mails can't be turned off; your other mail settings are at ${env().APP_URL}/settings#notifications`;
function footerOf(mail: Mail): string {
  const own = mail.data.footer;
  return typeof own === "string" && own ? own : (footers[mail.template] ?? ACCOUNT_FOOTER)(mail.data);
}

export function render(mail: Mail): Rendered {
  const t = templates[mail.template];
  if (!t) throw new Error(`no mail template ${mail.template}`);
  const r = t(sealed(mail.template, mail.data, openSecret));
  // user text in any subject (a ticket's, a job title, a company name) never starts a header line (25 I-10)
  const footer = footerOf(mail);
  const linked = escapeHtml(footer).replace(/https?:\/\/[^\s<]+/g, (u) => `<a href="${u}" style="color:#6f6676;text-decoration:underline">${u}</a>`);
  const html = r.html && `${r.html}<p style="max-width:520px;margin:16px auto 0;padding:0 16px;font:12px/1.5 Helvetica,Arial,sans-serif;color:#6f6676">${linked}</p>`;
  return { ...r, subject: oneLine(r.subject), text: `${r.text}\n\n-- \n${footer}\nPantara`, ...(html ? { html } : {}) };
}

export const consoleMailer: Mailer = {
  name: "console",
  async send(mail, r) {
    log.info({ to: mail.to, template: mail.template, subject: r.subject }, "mail (console)");
    console.log(`\n[mail → ${mail.to}] ${r.subject}\n${r.text}\n`);
    return { providerId: null };
  },
};

export const outboxOnlyMailer: Mailer = { name: "outbox", async send() { return { providerId: null }; } };

export const resendMailer: Mailer = {
  name: "resend",
  async send(mail, r) {
    const key = env().RESEND_API_KEY;
    if (!key) throw new Error("RESEND_API_KEY is not set");
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({ from: env().MAIL_FROM, to: [mail.to], subject: r.subject, text: r.text, html: r.html }),
    });
    if (!res.ok) throw new Error(`resend ${res.status}: ${(await res.text()).slice(0, 300)}`);
    const body = (await res.json()) as { id?: string };
    return { providerId: body.id ?? null };
  },
};

type SmtpLogin = { host: string; port: number; user: string; pass: string };
/** One SMTP sender; errors read "smtp <code>: …" so permanentMailError can tell a refused address from a fault that mends. */
function smtpSender(name: string, login: () => SmtpLogin): Mailer {
  let transport: Transporter | null = null;
  return {
    name,
    async send(mail, r) {
      const l = login();
      transport ??= nodemailer.createTransport({ host: l.host, port: l.port, secure: l.port === 465, auth: { user: l.user, pass: l.pass }, connectionTimeout: 15_000, socketTimeout: 30_000 });
      try {
        const info = await transport.sendMail({ from: env().MAIL_FROM, to: mail.to, subject: r.subject, text: r.text, html: r.html });
        return { providerId: info.messageId ?? null };
      } catch (err) {
        const { responseCode, code } = err as { responseCode?: number; code?: string };
        throw new Error(`smtp ${code === "EAUTH" ? "auth" : responseCode ?? "error"}: ${String(err instanceof Error ? err.message : err).slice(0, 300)}`);
      }
    },
  };
}
/** Any SMTP server, from SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS. */
export const smtpMailer = smtpSender("smtp", () => { const e = env(); return { host: e.SMTP_HOST, port: e.SMTP_PORT, user: e.SMTP_USER!, pass: e.SMTP_PASS! }; });
/** A Gmail account with an app password (GMAIL_PSW); it signs in as GMAIL_USER, else as the address in MAIL_FROM, which Gmail sends from. */
export const gmailMailer = smtpSender("gmail", () => { const e = env(); return { host: "smtp.gmail.com", port: 465, user: gmailUser(e)!, pass: e.GMAIL_PSW! }; });

let override: Mailer | null = null;
export function setMailerForTests(m: Mailer | null) { override = m; }

/** Whether a mail of this kind is only printed to the log on this host: console, or a kind MAIL_ONLY holds back. Then a code or a link it
 *  carries may be shown on screen (staging only), as nobody else will see it; a kind that goes by mail never is (QA 53). */
export function mailIsLogged(template: string): boolean {
  const e = env();
  return e.MAIL_ADAPTER === "console" || (e.MAIL_ONLY.length > 0 && !e.MAIL_ONLY.includes(template));
}

/** The adapter MAIL_ADAPTER names; a kind held back by MAIL_ONLY is logged, as console does. Switching provider is MAIL_ADAPTER alone. */
export function mailer(template?: string): Mailer {
  if (override) return override;
  if (template && env().MAIL_ONLY.length && !env().MAIL_ONLY.includes(template)) return consoleMailer;
  switch (env().MAIL_ADAPTER) {
    case "resend": return resendMailer;
    case "smtp": return smtpMailer;
    case "gmail": return gmailMailer;
    case "outbox": return outboxOnlyMailer;
    default: return consoleMailer;
  }
}

/** Queue a mail inside a transaction; it is sent after commit by deliverQueued(). */
export async function queueMail(t: Tx, mail: Mail): Promise<string> {
  const id = uuidv7();
  await t.insertInto("mail_outbox").values({ id, to_email: mail.to, template: mail.template, data: JSON.stringify(sealed(mail.template, mail.data, encrypt)) }).execute();
  return id;
}

const BACKOFF_MS = [60_000, 5 * 60_000, 30 * 60_000, 2 * 3600_000, 12 * 3600_000]; // after attempt 1..5 (24 L-6)
const MAX_ATTEMPTS = 5;
const LEASE_MS = 10 * 60_000;

/** A failure that a retry cannot mend: no template, or the provider refusing the mail itself (a 4xx other than 429). */
export function permanentMailError(e: unknown): boolean {
  const m = String(e instanceof Error ? e.message : e);
  if (/no mail template/.test(m)) return true;
  const status = /^resend (\d{3})/.exec(m);
  if (status) return status[1]!.startsWith("4") && status[1] !== "429";
  return /^smtp 55[0-4]/.test(m) && !/5\.4\.5|quota/i.test(m); // a refused address or message; a bad login or a day's quota mends, so it retries
}

/** Deliver due rows (called after commit and by the jobs runner). Rows are claimed first with FOR UPDATE SKIP LOCKED, so calls running at
 *  the same time never send one row twice; a claim left by a sender that died goes back in the queue after LEASE_MS (24 L-5). */
export async function deliverQueued(limit = 20): Promise<number> {
  const claimed = await sql<{ id: string; to_email: string; template: string; data: unknown; attempts: number; created_at: Date }>`
    update mail_outbox set state = 'sending', locked_at = now()
    where id in (
      select id from mail_outbox
      where (state = 'queued' and next_attempt_at <= now()) or (state = 'sending' and locked_at < now() - make_interval(secs => ${LEASE_MS / 1000}))
      order by created_at limit ${limit}
      for update skip locked)
    returning id, to_email, template, data, attempts, created_at`.execute(db());
  const rows = [...claimed.rows].sort((a, b) => +new Date(a.created_at) - +new Date(b.created_at));
  let sent = 0;
  for (const row of rows) {
    const mail: Mail = { to: row.to_email, template: row.template, data: (row.data as Record<string, unknown>) ?? {} };
    const life = lifetimes[row.template];
    if (life && Date.now() - new Date(row.created_at).getTime() > life) {
      await db().updateTable("mail_outbox").set({ state: "failed", error: "the code it carries expired before it could be sent", locked_at: null }).where("id", "=", row.id).execute();
      continue;
    }
    try {
      const r = render(mail);
      const { providerId } = await mailer(row.template).send(mail, r);
      await db().updateTable("mail_outbox").set({ state: "sent", provider_id: providerId, sent_at: new Date(), attempts: row.attempts + 1, locked_at: null, ...(secrets[row.template] ? { data: JSON.stringify(withoutSecrets(row.template, mail.data)) } : {}) }).where("id", "=", row.id).execute();
      sent++;
    } catch (e) {
      const attempts = row.attempts + 1;
      const failed = attempts >= MAX_ATTEMPTS || permanentMailError(e);
      const wait = BACKOFF_MS[Math.min(attempts, BACKOFF_MS.length) - 1]!;
      await db().updateTable("mail_outbox").set({ state: failed ? "failed" : "queued", error: String(e).slice(0, 500), attempts, locked_at: null, next_attempt_at: new Date(Date.now() + wait), ...(failed && secrets[row.template] ? { data: JSON.stringify(withoutSecrets(row.template, mail.data)) } : {}) }).where("id", "=", row.id).execute();
      log.error({ outbox: row.id, attempts, failed, err: String(e) }, "mail delivery failed");
    }
  }
  return sent;
}
