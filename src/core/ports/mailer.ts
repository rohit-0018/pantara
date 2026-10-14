// Mail port. Every send is an outbox row; failures are rows an operator can see (SPEC §Account · U2).
import { db, type Tx } from "../db/client";
import { env } from "../env";
import { uuidv7 } from "../ids";
import { log } from "../log";

export type Mail = { to: string; template: string; data: Record<string, unknown> };
export type Rendered = { subject: string; text: string; html?: string };

export interface Mailer {
  name: string;
  send(mail: Mail, rendered: Rendered): Promise<{ providerId: string | null }>;
}

const templates: Record<string, (data: Record<string, unknown>) => Rendered> = {};
export function registerTemplate(name: string, render: (data: Record<string, unknown>) => Rendered) {
  templates[name] = render;
}

export function render(mail: Mail): Rendered {
  const t = templates[mail.template];
  if (!t) throw new Error(`no mail template ${mail.template}`);
  return t(mail.data);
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

let override: Mailer | null = null;
export function setMailerForTests(m: Mailer | null) { override = m; }

export function mailer(): Mailer {
  if (override) return override;
  switch (env().MAIL_ADAPTER) {
    case "resend": return resendMailer;
    case "outbox": return outboxOnlyMailer;
    default: return consoleMailer;
  }
}

/** Queue a mail inside a transaction; it is sent after commit by deliverQueued(). */
export async function queueMail(t: Tx, mail: Mail): Promise<string> {
  const id = uuidv7();
  await t.insertInto("mail_outbox").values({ id, to_email: mail.to, template: mail.template, data: JSON.stringify(mail.data) }).execute();
  return id;
}

/** Deliver queued rows (called after commit and by the jobs runner). */
export async function deliverQueued(limit = 20): Promise<number> {
  const rows = await db().selectFrom("mail_outbox").selectAll().where("state", "=", "queued").orderBy("created_at").limit(limit).execute();
  let sent = 0;
  for (const row of rows) {
    const mail: Mail = { to: row.to_email, template: row.template, data: (row.data as Record<string, unknown>) ?? {} };
    try {
      const r = render(mail);
      const { providerId } = await mailer().send(mail, r);
      await db().updateTable("mail_outbox").set({ state: "sent", provider_id: providerId, sent_at: new Date(), attempts: row.attempts + 1 }).where("id", "=", row.id).execute();
      sent++;
    } catch (e) {
      const attempts = row.attempts + 1;
      await db().updateTable("mail_outbox").set({ state: attempts >= 5 ? "failed" : "queued", error: String(e).slice(0, 500), attempts }).where("id", "=", row.id).execute();
      log.error({ outbox: row.id, attempts, err: String(e) }, "mail delivery failed");
    }
  }
  return sent;
}
