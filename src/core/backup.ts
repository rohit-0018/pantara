// Backups and the restore drill (SPEC §Platform · 5, 14; design/10 §Backups).
// pg_dump -Fc, encrypted with a key derived from APP_KEY, kept 30 days, in a folder per database; beside each dump a manifest of what it
// holds (migrations, row counts read from the very snapshot pg_dump used). The drill restores the newest dump into a scratch database and
// compares it with that manifest, never with live, which has moved on since (24 §1, L-10). Both stream: the dump never sits in memory
// and the decrypted dump never touches disk (L-12, L-13).
import { spawn } from "node:child_process";
import { createHash, createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, open, readdir, readFile, rename, stat, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { Readable, Writable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { sql } from "kysely";
import { db, connect, type Db } from "./db/client";
import { env } from "./env";
import { log } from "./log";

const COUNTED = ["persons", "companies", "memberships", "sessions", "events", "identity_checks", "notifications", "mail_outbox", "jobs_queue", "faults"] as const;
const KEEP_DAYS = 30;
const MAX_AGE_H = 26; // a nightly backup older than this means last night's did not happen

function key(): Buffer { return createHash("sha256").update(`${env().APP_KEY}:backup`).digest(); }
function sourceUrl(): string { return env().DATABASE_URL_UNPOOLED ?? env().DATABASE_URL; }
function dbName(): string { return new URL(sourceUrl()).pathname.slice(1) || "pantara"; }
/** A folder per database: a test or journey server beside dev on one disk never restores another database's dump (24 §1). */
export function backupDir(): string { return join(env().DISK_DIR, "..", "backups", dbName()); }
const manifestOf = (dump: string) => dump.replace(/\.dump\.enc$/, ".manifest.json");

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

/** Same layout as encrypt() (iv | body | tag), a chunk at a time. */
export async function encryptStream(src: Readable, out: Writable): Promise<void> {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key(), iv);
  await pipeline(src, c, async function* (body: AsyncIterable<Buffer>) { yield iv; for await (const chunk of body) yield chunk; yield c.getAuthTag(); }, out);
}

/** The plaintext of an encrypted file as a stream. The tag is checked at the end: a tampered file errors after its bytes have flowed,
 *  so a reader must treat the stream's error as the verdict (the drill does: pipeline rejects, the drill fails). */
export async function decryptStream(path: string): Promise<Readable> {
  const size = (await stat(path)).size;
  const fh = await open(path, "r");
  const iv = Buffer.alloc(12), tag = Buffer.alloc(16);
  try { await fh.read(iv, 0, 12, 0); await fh.read(tag, 0, 16, size - 16); } finally { await fh.close(); }
  const d = createDecipheriv("aes-256-gcm", key(), iv);
  d.setAuthTag(tag);
  const body = size > 28 ? createReadStream(path, { start: 12, end: size - 17 }) : Readable.from([]);
  return body.on("error", (e: Error) => d.destroy(e)).pipe(d);
}

/** Run a command; its stdout goes to `out` (or is dropped), its stdin comes from `input`. Resolves with stderr on exit 0. */
function runTool(cmd: string, args: string[], io: { input?: Readable; out?: (stdout: Readable) => Promise<void> } = {}): Promise<{ code: number; stderr: string }> {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { stdio: [io.input ? "pipe" : "ignore", "pipe", "pipe"] });
    let stderr = "";
    child.stderr!.on("data", (b: Buffer) => { if (stderr.length < 64 * 1024) stderr += b.toString(); });
    const work: Promise<unknown>[] = [io.out ? io.out(child.stdout!) : (child.stdout!.resume(), Promise.resolve())];
    if (io.input && child.stdin) work.push(pipeline(io.input, child.stdin).catch((e: NodeJS.ErrnoException) => { if (e.code !== "EPIPE") throw e; }));
    const exited = new Promise<number>((r) => child.on("close", (c) => r(c ?? 1)));
    child.on("error", reject);
    Promise.all([...work, exited]).then(async () => resolve({ code: await exited, stderr }), (e) => { child.kill(); reject(e); });
  });
}

async function record(keyName: "last_backup" | "last_restore_drill", value: Record<string, unknown>) {
  await db().insertInto("settings_kv").values({ scope: "ops", key: keyName, value: JSON.stringify(value) })
    .onConflict((oc) => oc.columns(["scope", "key"]).doUpdateSet({ value: JSON.stringify(value), updated_at: new Date() })).execute();
}

export type Manifest = { db: string; at: string; migrations: string[]; counts: Record<string, number> };
export type BackupResult = { at: string; ok: boolean; bytes: number; where: string; note?: string };

async function readState(q: Db): Promise<Omit<Manifest, "db" | "at">> {
  const mig = await sql<{ version: string }>`select version from schema_migrations order by version`.execute(q);
  const counts: Record<string, number> = {};
  for (const t of COUNTED) counts[t] = Number((await sql<{ n: string }>`select count(*)::text as n from ${sql.table(t)}`.execute(q)).rows[0]?.n ?? 0);
  return { migrations: mig.rows.map((r) => r.version), counts };
}

export async function runBackup(): Promise<BackupResult> {
  const at = new Date();
  const dir = backupDir();
  const name = `pantara-${at.toISOString().replace(/[:.]/g, "-")}.dump.enc`;
  const partial = join(dir, `${name}.partial`);
  const src = connect(sourceUrl());
  try {
    await mkdir(dir, { recursive: true });
    // one repeatable-read snapshot, exported to pg_dump: the manifest's counts are exactly what the dump holds
    const manifest = await src.transaction().setIsolationLevel("repeatable read").execute(async (t) => {
      const snap = (await sql<{ id: string }>`select pg_export_snapshot() as id`.execute(t)).rows[0]!.id;
      const state = await readState(t);
      const r = await runTool("pg_dump", ["-Fc", "--no-owner", "--no-acl", `--snapshot=${snap}`, "-d", sourceUrl()], { out: (stdout) => encryptStream(stdout, createWriteStream(partial)) });
      if (r.code !== 0) throw new Error(`pg_dump exited ${r.code}: ${r.stderr.slice(0, 400)}`);
      return { db: dbName(), at: at.toISOString(), ...state } satisfies Manifest;
    });
    await writeFile(join(dir, manifestOf(name)), JSON.stringify(manifest));
    await rename(partial, join(dir, name));
    const bytes = (await stat(join(dir, name))).size;
    // kept 30 days, here and in the shared folder older releases wrote to
    for (const d of [dir, join(dir, "..")]) {
      for (const f of await readdir(d).catch(() => [] as string[])) {
        if (!/\.(dump\.enc|manifest\.json|partial)$/.test(f)) continue;
        const s = await stat(join(d, f)).catch(() => null);
        if (s?.isFile() && Date.now() - s.mtimeMs > KEEP_DAYS * 86400_000) await unlink(join(d, f)).catch(() => {});
      }
    }
    const result: BackupResult = { at: at.toISOString(), ok: true, bytes, where: join(dir, name) };
    await record("last_backup", result);
    log.info(result, "backup");
    return result;
  } catch (e) {
    await unlink(partial).catch(() => {});
    const result: BackupResult = { at: at.toISOString(), ok: false, bytes: 0, where: dir, note: redactSecrets(String(e)).slice(0, 500) };
    await record("last_backup", result).catch(() => {});
    log.error(result, "backup failed");
    throw e;
  } finally { await src.destroy(); }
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

export type DrillResult = { at: string; ok: boolean; seconds: number; tables: Record<string, [number, number]>; note?: string; file?: string };

/** What a restored database must show against the manifest written with its dump: the same migrations (as a set) and the same counts.
 *  Without a manifest (a dump from before manifests), live stands in: live may have grown since, so restored must not exceed it. */
export function compareRestore(restored: Omit<Manifest, "db" | "at">, expected: Omit<Manifest, "db" | "at">, exact: boolean): { ok: boolean; note?: string; tables: Record<string, [number, number]> } {
  const tables: Record<string, [number, number]> = {};
  for (const t of COUNTED) tables[t] = [expected.counts[t] ?? 0, restored.counts[t] ?? 0];
  const a = new Set(restored.migrations), b = new Set(expected.migrations);
  const missing = [...b].filter((v) => !a.has(v)), extra = [...a].filter((v) => !b.has(v));
  // against its manifest the sets match exactly; against live (an old dump with no manifest) live may have gained migrations since, but the restore may not hold one live lacks
  if (exact ? missing.length || extra.length : extra.length) return { ok: false, tables, note: `migrations differ: restored lacks ${missing.join(", ") || "none"}, has extra ${extra.join(", ") || "none"}` };
  const bad = Object.entries(tables).find(([, [want, got]]) => (exact ? got !== want : got > want));
  return bad ? { ok: false, tables, note: exact ? `${bad[0]}: ${bad[1][1]} rows restored, the dump held ${bad[1][0]}` : `${bad[0]} has more rows restored than live` } : { ok: true, tables };
}

/** Restore a backup into a scratch database on the same server and compare it with its manifest (never touches the source).
 *  With no file named, the newest backup of this database is used, and one older than MAX_AGE_H fails the drill outright. */
export async function runRestoreDrill(file?: string | null): Promise<DrillResult> {
  const at = new Date();
  const t0 = Date.now();
  const src = new URL(sourceUrl());
  const drillName = `${src.pathname.slice(1)}_drill`;
  const admin = new URL(src.toString()); admin.pathname = "/postgres";
  const target = new URL(src.toString()); target.pathname = `/${drillName}`;
  let tables: Record<string, [number, number]> = {};
  let path: string | null = null;
  const finish = async (ok: boolean, note?: string): Promise<DrillResult> => {
    const result: DrillResult = { at: at.toISOString(), ok, seconds: Math.round((Date.now() - t0) / 100) / 10, tables, ...(note ? { note: redactSecrets(note) } : {}), ...(path ? { file: path.split("/").pop() } : {}) };
    await record("last_restore_drill", result).catch(() => {});
    (ok ? log.info : log.error).call(log, result, "restore drill");
    return result;
  };
  let created = false;
  try {
    path = file ?? (await latestBackup());
    if (!path) return await finish(false, `no backup file to restore in ${backupDir()}`);
    if (!file) {
      const hours = (Date.now() - (await stat(path)).mtimeMs) / 3600_000;
      if (hours > MAX_AGE_H) return await finish(false, `the newest backup is ${Math.floor(hours)} h old; last night's backup did not happen`);
    }
    const manifest = await readFile(manifestOf(path), "utf8").then((s) => JSON.parse(s) as Manifest, () => null);
    const adminDb = connect(admin.toString());
    try {
      await sql.raw(`drop database if exists "${drillName}" with (force)`).execute(adminDb);
      await sql.raw(`create database "${drillName}"`).execute(adminDb);
      created = true;
    } finally { await adminDb.destroy(); }
    // the decrypted dump streams straight into pg_restore: no plaintext file, no whole dump in memory
    const r = await runTool("pg_restore", ["--no-owner", "--no-acl", "-d", target.toString()], { input: await decryptStream(path) });
    if (r.code !== 0 && !harmlessRestoreErrors(r.stderr)) throw new Error(`pg_restore exited ${r.code}: ${r.stderr.slice(0, 400)}`); // a newer client's SET on an older server is skipped; the comparison below still decides
    const drill = connect(target.toString());
    let restored: Omit<Manifest, "db" | "at">;
    try { restored = await readState(drill); } finally { await drill.destroy(); }
    const verdict = compareRestore(restored, manifest ?? (await readState(db())), !!manifest);
    tables = verdict.tables;
    return await finish(verdict.ok, verdict.note ?? (manifest ? undefined : "no manifest beside this dump; compared with live"));
  } catch (e) {
    return await finish(false, String(e).slice(0, 500));
  } finally {
    if (created) {
      const adminDb = connect(admin.toString());
      try { await sql.raw(`drop database if exists "${drillName}" with (force)`).execute(adminDb); } catch (e) { log.error({ err: redactSecrets(String(e)) }, "drill database could not be dropped"); } finally { await adminDb.destroy(); }
    }
  }
}
