// Core job handlers: outbox retry, nightly sweeps. Registered on import.
import { sql } from "kysely";
import { registerJob } from "./jobs";
import { deliverQueued } from "./ports/mailer";
import { db } from "./db/client";
import { sweepAttempts } from "./rate";
import { sweepViews } from "./views";
import { pruneActivity } from "./activity";
import { runBackup, runRestoreDrill, copyBackupsFromDisk } from "./backup";
import { copyFromDisk } from "./ports/storage";

registerJob("core.mail", async () => { await deliverQueued(50); });

registerJob("core.sweep", async () => {
  await sweepAttempts();
  await sweepViews();
  await sql`delete from sessions where expires_at < now() - interval '7 days' or (revoked_at is not null and revoked_at < now() - interval '30 days')`.execute(db());
  await sql`delete from email_codes where expires_at < now() - interval '1 day'`.execute(db());
  // a replaced password's hash is kept only for the "this wasn't me" window (UNDO_DAYS, twice over for a link sent late in it; 28 K-1)
  await sql`delete from password_history where replaced_at < now() - interval '31 days'`.execute(db());
  // the outbox keeps an address 90 days, sent or failed (design/13 B10); done queue rows 30 days (failed ones stay for the operator);
  // a notice already read 180 days; rate attempts 31 days (sweepAttempts). Nothing else grew without end (24 L-22)
  await sql`delete from mail_outbox where state in ('sent', 'failed') and coalesce(sent_at, created_at) < now() - interval '90 days'`.execute(db());
  // what a mail said (codes, links, names) is not kept past a week once it is sent or given up on; the row stays for the operator (28 K-5)
  await sql`update mail_outbox set data = '{}'::jsonb where state in ('sent', 'failed') and coalesce(sent_at, created_at) < now() - interval '7 days' and data <> '{}'::jsonb`.execute(db());
  await sql`delete from jobs_queue where done_at is not null and done_at < now() - interval '30 days'`.execute(db());
  await sql`delete from notifications where read_at is not null and read_at < now() - interval '180 days'`.execute(db());
  await sql`delete from record_views where at < now() - interval '365 days'`.execute(db()); // views are kept a year (Pantara-Plans.pdf, Browsing privately)
  await pruneActivity(); // what members did, kept 180 days (design/41)
});

registerJob("core.backup", async () => { await runBackup(); });

// STORAGE_ADAPTER=db with the old disk still mounted: its files and backups into Postgres, a batch a run; nothing to do once moved
registerJob("core.storage_copy", async () => { await copyFromDisk(); await copyBackupsFromDisk(); });

registerJob("core.restore_drill", async () => {
  const r = await runRestoreDrill();
  if (!r.ok) throw new Error(`restore drill failed: ${r.note ?? "row counts differ"}`);
});
