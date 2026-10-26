// Backups and the restore drill (SPEC §Platform · 5, 14; design/10 §Backups).
// pg_dump -Fc, encrypted with a key derived from APP_KEY, kept 30 days, in a folder per database; beside each dump a manifest of what it
// holds (migrations, row counts read from the very snapshot pg_dump used). The drill restores the newest dump into a scratch database and
// compares it with that manifest, never with live, which has moved on since (24 §1, L-10). Both stream: the dump never sits in memory
// and the decrypted dump never touches disk (L-12, L-13). Where they are kept follows STORAGE_ADAPTER: on the disk beside the files, or in
// Postgres (0056: backup_chunks, 4 MB a row, and backup_dumps, the manifest; a dump leaves both tables' data out). In Postgres a backup is
// a guard against a bad migration or a wrong delete; the host's own backups, per its plan, stay the guard against losing the server.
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
const CHUNK = 4 * 1024 * 1024;
const inDb = () => env().STORAGE_ADAPTER === "db";
const DB_REF = "db:"; // latestBackup's answer for a dump kept in Postgres: db:<name>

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

/** An encrypted dump wherever it is kept: its size, a few bytes at a place, and its bytes from start to end (inclusive) as a stream. */
type Source = { size: number; read(at: number, n: number): Promise<Buffer>; stream(start: number, end: number): Readable };

function fileSource(path: string): Promise<Source> {
  return stat(path).then((st) => ({
    size: st.size,
    async read(at, n) { const fh = await open(path, "r"); try { const b = Buffer.alloc(n); await fh.read(b, 0, n, at); return b; } finally { await fh.close(); } },
    stream: (start, end) => createReadStream(path, { start, end }),
  }));
}

/** A dump in backup_chunks, read one chunk at a time. */
async function chunkSource(name: string): Promise<Source> {
  const parts = await db().selectFrom("backup_chunks").select(["n", sql<number>`length(body)`.as("len")]).where("db", "=", dbName()).where("name", "=", name).orderBy("n").execute();
  const spans = parts.reduce<{ n: number; from: number; len: number }[]>((a, p) => [...a, { n: p.n, from: (a.at(-1)?.from ?? 0) + (a.at(-1)?.len ?? 0), len: Number(p.len) }], []);
  const body = async (n: number) => Buffer.from((await db().selectFrom("backup_chunks").select("body").where("db", "=", dbName()).where("name", "=", name).where("n", "=", n).executeTakeFirstOrThrow()).body);
  const slice = async function* (start: number, end: number) {
    for (const s of spans) if (s.from + s.len > start && s.from <= end) { const b = await body(s.n); yield b.subarray(Math.max(0, start - s.from), Math.min(s.len, end - s.from + 1)); }
  };
  return {
    size: spans.reduce((t, s) => t + s.len, 0),
    async read(at, n) { const out: Buffer[] = []; for await (const b of slice(at, at + n - 1)) out.push(b); return Buffer.concat(out); },
    stream: (start, end) => Readable.from(slice(start, end)),
  };
}

/** The plaintext of an encrypted dump as a stream: a file's path, or db:<name> for one in Postgres. The tag is checked at the end: a
 *  tampered dump errors after its bytes have flowed, so a reader must treat the stream's error as the verdict (the drill does). */
export async function decryptStream(ref: string): Promise<Readable> {
  const src = ref.startsWith(DB_REF) ? await chunkSource(ref.slice(DB_REF.length)) : await fileSource(ref);
  const iv = await src.read(0, 12), tag = await src.read(src.size - 16, 16);
  const d = createDecipheriv("aes-256-gcm", key(), iv);
  d.setAuthTag(tag);
  const body = src.size > 28 ? src.stream(12, src.size - 17) : Readable.from([]);
  return body.on("error", (e: Error) => d.destroy(e)).pipe(d);
}

/** Bytes written into backup_chunks, CHUNK at a time; `bytes()` once finished. */
function chunkWriter(name: string) {
  let held: Buffer[] = [], len = 0, n = 0, total = 0;
  const flush = async () => { if (!len) return; const body = Buffer.concat(held); held = []; len = 0; await db().insertInto("backup_chunks").values({ db: dbName(), name, n: n++, body }).execute(); };
  const out = new Writable({
    write(c: Buffer, _e, cb) { held.push(c); len += c.length; total += c.length; (len >= CHUNK ? flush() : Promise.resolve()).then(() => cb(), cb); },
    final(cb) { flush().then(() => cb(), cb); },
  });
  return { out, bytes: () => total };
}

/** The dumps kept in Postgres past KEEP_DAYS go, and chunks a failed backup left a day ago. */
async function pruneDb() {
  const old = new Date(Date.now() - KEEP_DAYS * 86400_000);
  await db().deleteFrom("backup_dumps").where("db", "=", dbName()).where("created_at", "<", old).execute();
  await sql`delete from backup_chunks c where c.db = ${dbName()} and c.created_at < now() - interval '1 day'
    and not exists (select 1 from backup_dumps d where d.db = c.db and d.name = c.name)`.execute(db());
}

/** A dump and its manifest on the disk, before the move to Postgres, copied into it under the same name; the disk is left as it is.
 *  Only those within KEEP_DAYS, and none Postgres holds already. */
export async function copyBackupsFromDisk(): Promise<number> {
  if (!inDb()) return 0;
  const dir = join(env().DISK_DIR, "..", "backups", dbName());
  const held = new Set((await db().selectFrom("backup_dumps").select("name").where("db", "=", dbName()).execute()).map((r) => r.name));
  let copied = 0;
  for (const f of (await readdir(dir).catch(() => [] as string[])).filter((f) => f.endsWith(".dump.enc") && !held.has(f))) {
    const path = join(dir, f); const st = await stat(path);
    if (Date.now() - st.mtimeMs > KEEP_DAYS * 86400_000) continue;
    const manifest = await readFile(manifestOf(path), "utf8").then((s) => JSON.parse(s) as Manifest, () => null);
    if (!manifest) continue; // a dump from before manifests: the drill could only compare it with live; not worth carrying
    await db().deleteFrom("backup_chunks").where("db", "=", dbName()).where("name", "=", f).execute();
    const w = chunkWriter(f);
    await pipeline(createReadStream(path), w.out);
    await db().insertInto("backup_dumps").values({ db: dbName(), name: f, bytes: w.bytes(), manifest: JSON.stringify(manifest), created_at: st.mtime }).execute();
    copied += 1;
  }
  if (copied) log.info({ copied }, "backups copied from the disk");
  return copied;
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
  const chunks = inDb() ? chunkWriter(name) : null;
  try {
    if (!chunks) await mkdir(dir, { recursive: true });
    // one repeatable-read snapshot, exported to pg_dump: the manifest's counts are exactly what the dump holds
    const manifest = await src.transaction().setIsolationLevel("repeatable read").execute(async (t) => {
      const snap = (await sql<{ id: string }>`select pg_export_snapshot() as id`.execute(t)).rows[0]!.id;
      const state = await readState(t);
      // the backups themselves stay out of the dump, or each would carry every one before it
      const r = await runTool("pg_dump", ["-Fc", "--no-owner", "--no-acl", `--snapshot=${snap}`, "--exclude-table-data=backup_chunks", "--exclude-table-data=backup_dumps", "-d", sourceUrl()],
        { out: (stdout) => encryptStream(stdout, chunks ? chunks.out : createWriteStream(partial)) });
      if (r.code !== 0) throw new Error(`pg_dump exited ${r.code}: ${r.stderr.slice(0, 400)}`);
      return { db: dbName(), at: at.toISOString(), ...state } satisfies Manifest;
    });
    if (chunks) {
      await db().insertInto("backup_dumps").values({ db: dbName(), name, bytes: chunks.bytes(), manifest: JSON.stringify(manifest), created_at: at }).execute();
      await pruneDb();
      const result: BackupResult = { at: at.toISOString(), ok: true, bytes: chunks.bytes(), where: `${DB_REF}${name}` };
      await record("last_backup", result);
      log.info(result, "backup");
      return result;
    }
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
    if (chunks) await db().deleteFrom("backup_chunks").where("db", "=", dbName()).where("name", "=", name).execute().catch(() => {});
    else await unlink(partial).catch(() => {});
    const result: BackupResult = { at: at.toISOString(), ok: false, bytes: 0, where: chunks ? "postgres" : dir, note: redactSecrets(String(e)).slice(0, 500) };
    await record("last_backup", result).catch(() => {});
    log.error(result, "backup failed");
    throw e;
  } finally { await src.destroy(); }
}

export async function latestBackup(): Promise<string | null> {
  if (inDb()) {
    const row = await db().selectFrom("backup_dumps").select("name").where("db", "=", dbName()).orderBy("created_at", "desc").executeTakeFirst();
    return row ? `${DB_REF}${row.name}` : null;
  }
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
    if (!path) return await finish(false, inDb() ? "no backup in Postgres to restore" : `no backup file to restore in ${backupDir()}`);
    const kept = path.startsWith(DB_REF)
      ? await db().selectFrom("backup_dumps").select(["created_at", "manifest"]).where("db", "=", dbName()).where("name", "=", path.slice(DB_REF.length)).executeTakeFirst()
      : null;
    if (!file) {
      const hours = (Date.now() - (kept ? kept.created_at.getTime() : (await stat(path)).mtimeMs)) / 3600_000;
      if (hours > MAX_AGE_H) return await finish(false, `the newest backup is ${Math.floor(hours)} h old; last night's backup did not happen`);
    }
    const manifest = kept ? (typeof kept.manifest === "string" ? JSON.parse(kept.manifest) : kept.manifest) as Manifest
      : await readFile(manifestOf(path), "utf8").then((s) => JSON.parse(s) as Manifest, () => null);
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
