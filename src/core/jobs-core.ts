// Core job handlers: outbox retry, nightly sweeps. Registered on import.
import { sql } from "kysely";
import { registerJob } from "./jobs";
import { deliverQueued } from "./ports/mailer";
import { db } from "./db/client";
import { sweepAttempts } from "./rate";
import { runBackup, runRestoreDrill } from "./backup";

registerJob("core.mail", async () => { await deliverQueued(50); });

registerJob("core.sweep", async () => {
  await sweepAttempts();
  await sql`delete from sessions where expires_at < now() - interval '7 days' or (revoked_at is not null and revoked_at < now() - interval '30 days')`.execute(db());
  await sql`delete from email_codes where expires_at < now() - interval '1 day'`.execute(db());
  await sql`delete from mail_outbox where state = 'sent' and sent_at < now() - interval '90 days'`.execute(db());
});

registerJob("core.backup", async () => { await runBackup(); });

registerJob("core.restore_drill", async () => {
  const r = await runRestoreDrill();
  if (!r.ok) throw new Error(`restore drill failed: ${r.note ?? "row counts differ"}`);
});
