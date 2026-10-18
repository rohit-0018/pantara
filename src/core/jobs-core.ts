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
  // the outbox keeps an address 90 days, sent or failed (design/13 B10); done queue rows 30 days (failed ones stay for the operator);
  // a notice already read 180 days; rate attempts 31 days (sweepAttempts). Nothing else grew without end (24 L-22)
  await sql`delete from mail_outbox where state in ('sent', 'failed') and coalesce(sent_at, created_at) < now() - interval '90 days'`.execute(db());
  await sql`delete from jobs_queue where done_at is not null and done_at < now() - interval '30 days'`.execute(db());
  await sql`delete from notifications where read_at is not null and read_at < now() - interval '180 days'`.execute(db());
});

registerJob("core.backup", async () => { await runBackup(); });

registerJob("core.restore_drill", async () => {
  const r = await runRestoreDrill();
  if (!r.ok) throw new Error(`restore drill failed: ${r.note ?? "row counts differ"}`);
});
