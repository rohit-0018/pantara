// Backups and the restore drill (SPEC §Platform · 5, 14; design/10 §Backups).
// pg_dump -Fc, encrypted with a key derived from APP_KEY, kept 30 days; the drill restores
// last night's file into a scratch database and counts rows against the source.
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { createHash, createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { mkdir, readdir, readFile, stat, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { sql } from "kysely";
import { db, connect } from "./db/client";
import { env } from "./env";
import { log } from "./log";

const run = promisify(execFile);
const COUNTED = ["persons", "companies", "memberships", "sessions", "events", "identity_checks", "notifications", "mail_outbox", "jobs_queue", "faults"] as const;
const KEEP_DAYS = 30;

function key(): Buffer { return createHash("sha256").update(`${env().APP_KEY}:backup`).digest(); }
function backupDir(): string { return join(env().DISK_DIR, "..", "backups"); }
function sourceUrl(): string { return env().DATABASE_URL_UNPOOLED ?? env().DATABASE_URL; }

export function encrypt(plain: Buffer): Buffer {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key(), iv);
  const body = Buffer.concat([c.update(plain), c.final()]);
  return Buffer.concat([iv, body, c.getAuthTag()]);
}

export function decrypt(blob: Buffer): Buffer {
  const iv = blob.subarray(0, 12), tag = blob.subarray(blob.length - 16), body = blob.subarray(12, blob.length - 16);
  const d = createDecipheriv("aes-256-gcm", key(), iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(body), d.final()]);
}

async function record(keyName: "last_backup" | "last_restore_drill", value: Record<string, unknown>) {
  await db().insertInto("settings_kv").values({ scope: "ops", key: keyName, value: JSON.stringify(value) })
    .onConflict((oc) => oc.columns(["scope", "key"]).doUpdateSet({ value: JSON.stringify(value), updated_at: new Date() })).execute();
}

export type BackupResult = { at: string; ok: boolean; bytes: number; where: string; note?: string };

export async function runBackup(): Promise<BackupResult> {
  const at = new Date();
  const dir = backupDir();
  const name = `pantara-${at.toISOString().replace(/[:.]/g, "-")}.dump.enc`;
  try {
    await mkdir(dir, { recursive: true });
    const { stdout } = await run("pg_dump", ["-Fc", "--no-owner", "--no-acl", "-d", sourceUrl()], { encoding: "buffer", maxBuffer: 2 * 1024 ** 3 });
    const blob = encrypt(stdout);
    await writeFile(join(dir, name), blob);
    for (const f of await readdir(dir)) {
      if (!f.endsWith(".dump.enc")) continue;
      const s = await stat(join(dir, f));
      if (Date.now() - s.mtimeMs > KEEP_DAYS * 86400_000) await unlink(join(dir, f));
    }
    const result: BackupResult = { at: at.toISOString(), ok: true, bytes: blob.length, where: join(dir, name) };
    await record("last_backup", result);
    log.info(result, "backup");
    return result;
  } catch (e) {
    const result: BackupResult = { at: at.toISOString(), ok: false, bytes: 0, where: dir, note: redactSecrets(String(e)).slice(0, 500) };
    await record("last_backup", result).catch(() => {});
    log.error(result, "backup failed");
    throw e;
  }
}

export async function latestBackup(): Promise<string | null> {
  const dir = backupDir();
  const files = (await readdir(dir).catch(() => [] as string[])).filter((f) => f.endsWith(".dump.enc")).sort();
  const last = files.at(-1);
  return last ? join(dir, last) : null;
}

/** A note that may carry a connection string loses its password before it is stored or shown (QA 2026-10-16, row 21). */
export function redactSecrets(s: string): string {
  return s.replace(/(\b[a-z][a-z0-9+.-]*:\/\/[^:\/\s]+:)[^@\s]+@/gi, "$1***@").replace(/(password|passwd|pwd)=([^\s&]+)/gi, "$1=***");
}

/** pg_restore exits 1 for any ignored error. A newer client's session SET that an older server does not know
 *  (transaction_timeout: pg_dump 17 against Postgres 16, as on the host on 2026-10-15) changes no data; any other error does. */
export function harmlessRestoreErrors(stderr: string): boolean {
  const errors = stderr.split("\n").filter((l) => l.startsWith("pg_restore: error:"));
  return errors.length > 0 && errors.every((l) => /unrecognized configuration parameter "transaction_timeout"/.test(l));
}

export type DrillResult = { at: string; ok: boolean; seconds: number; tables: Record<string, [number, number]>; note?: string };

/** Restore a backup into a scratch database on the same server and compare row counts (never touches the source). */
export async function runRestoreDrill(file?: string | null): Promise<DrillResult> {
  const at = new Date();
  const t0 = Date.now();
  const src = new URL(sourceUrl());
  const drillName = `${src.pathname.slice(1)}_drill`;
  const admin = new URL(src.toString()); admin.pathname = "/postgres";
  const target = new URL(src.toString()); target.pathname = `/${drillName}`;
  const tables: Record<string, [number, number]> = {};
  const finish = async (ok: boolean, note?: string): Promise<DrillResult> => {
    const result: DrillResult = { at: at.toISOString(), ok, seconds: Math.round((Date.now() - t0) / 100) / 10, tables, ...(note ? { note: redactSecrets(note) } : {}) };
    await record("last_restore_drill", result).catch(() => {});
    (ok ? log.info : log.error).call(log, result, "restore drill");
    return result;
  };
  try {
    const path = file ?? (await latestBackup());
    if (!path) return finish(false, "no backup file to restore");
    const plain = decrypt(await readFile(path));
    const tmp = join(backupDir(), "drill.dump");
    await writeFile(tmp, plain);
    const adminDb = connect(admin.toString());
    try {
      await sql.raw(`drop database if exists "${drillName}" with (force)`).execute(adminDb);
      await sql.raw(`create database "${drillName}"`).execute(adminDb);
    } finally { await adminDb.destroy(); }
    await run("pg_restore", ["--no-owner", "--no-acl", "-d", target.toString(), tmp], { maxBuffer: 64 * 1024 ** 2 }).catch((e: { stderr?: string }) => {
      if (!harmlessRestoreErrors(String(e.stderr ?? ""))) throw e; // a newer client's SET on an older server is skipped and the rest restores; the row counts below still decide
    });
    await unlink(tmp).catch(() => {});
    const drill = connect(target.toString());
    try {
      const mig = await sql<{ n: string }>`select count(*)::text as n from schema_migrations`.execute(drill);
      const migSrc = await sql<{ n: string }>`select count(*)::text as n from schema_migrations`.execute(db());
      if (mig.rows[0]?.n !== migSrc.rows[0]?.n) return finish(false, `migrations differ: ${mig.rows[0]?.n} restored vs ${migSrc.rows[0]?.n} live`);
      for (const t of COUNTED) {
        const a = await sql<{ n: string }>`select count(*)::text as n from ${sql.table(t)}`.execute(db());
        const b = await sql<{ n: string }>`select count(*)::text as n from ${sql.table(t)}`.execute(drill);
        tables[t] = [Number(a.rows[0]?.n ?? 0), Number(b.rows[0]?.n ?? 0)];
      }
    } finally { await drill.destroy(); }
    const adminDb2 = connect(admin.toString());
    try { await sql.raw(`drop database if exists "${drillName}" with (force)`).execute(adminDb2); } finally { await adminDb2.destroy(); }
    // live counts may have grown since the dump; the restored side must never exceed the live side
    const bad = Object.entries(tables).find(([, [live, restored]]) => restored > live);
    return finish(!bad, bad ? `${bad[0]} has more rows restored than live` : undefined);
  } catch (e) {
    return finish(false, String(e).slice(0, 500));
  }
}
