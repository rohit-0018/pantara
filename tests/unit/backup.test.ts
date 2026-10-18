import { describe, it, expect, afterAll } from "vitest";
import { rm, utimes, readFile } from "node:fs/promises";
import { Readable, Writable } from "node:stream";
import { harmlessRestoreErrors, redactSecrets, compareRestore, runBackup, runRestoreDrill, backupDir, encryptStream, decrypt, type Manifest } from "@/core/backup";
import { sql } from "kysely";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";

describe("restore drill", () => {
  it("passes a restore whose only error is a newer client's session SET, and nothing else", () => {
    const v17on16 = 'pg_restore: error: could not execute query: ERROR:  unrecognized configuration parameter "transaction_timeout"\nCommand was: SET transaction_timeout = 0;\npg_restore: warning: errors ignored on restore: 1\n';
    expect(harmlessRestoreErrors(v17on16)).toBe(true);
    expect(harmlessRestoreErrors(v17on16 + 'pg_restore: error: could not execute query: ERROR:  relation "jobs" already exists\n')).toBe(false);
    expect(harmlessRestoreErrors("pg_restore: error: connection to server failed\n")).toBe(false);
    expect(harmlessRestoreErrors("")).toBe(false);
  });

  it("a connection string loses its password before it is stored", () => {
    expect(redactSecrets("pg_restore -d postgresql://pantara:hunter2@host/db")).toBe("pg_restore -d postgresql://pantara:***@host/db");
  });

  it("compares a restore with the dump's manifest: migrations as a set, counts exactly; without a manifest, restored must not exceed live", () => {
    const want: Omit<Manifest, "db" | "at"> = { migrations: ["0001_core", "0002_work"], counts: { persons: 3, sessions: 5 } };
    expect(compareRestore({ migrations: ["0002_work", "0001_core"], counts: { persons: 3, sessions: 5 } }, want, true).ok).toBe(true);
    expect(compareRestore({ migrations: ["0001_core"], counts: { persons: 3, sessions: 5 } }, want, true)).toMatchObject({ ok: false, note: expect.stringContaining("lacks 0002_work") });
    expect(compareRestore({ migrations: ["0001_core", "0002_work"], counts: { persons: 3, sessions: 4 } }, want, true)).toMatchObject({ ok: false, note: expect.stringContaining("sessions: 4 rows restored, the dump held 5") });
    // live has swept a session and gained a person since the dump: fine against live, as long as nothing restored exceeds it
    expect(compareRestore({ migrations: ["0001_core"], counts: { persons: 2, sessions: 5 } }, want, false).ok).toBe(true);
    expect(compareRestore({ migrations: ["0001_core", "0002_work"], counts: { persons: 4, sessions: 5 } }, want, false).ok).toBe(false);
  });

  it("a streamed encryption reads back with the whole-buffer decrypt", async () => {
    const plain = Buffer.alloc(300_000, 7); plain.write("pantara", 1000);
    const parts: Buffer[] = [];
    await encryptStream(Readable.from([plain.subarray(0, 100_000), plain.subarray(100_000)]), new Writable({ write(c, _e, cb) { parts.push(c as Buffer); cb(); } }));
    expect(decrypt(Buffer.concat(parts)).equals(plain)).toBe(true);
  });
});

describe("backup and restore drill against a real database (24 §1, L-10, L-12, L-13)", () => {
  afterAll(async () => { await rm(backupDir(), { recursive: true, force: true }); });

  it("a backup carries a manifest; rows written after it do not fail the drill; the scratch database is dropped; a stale backup fails loudly", async () => {
    const b = await runBackup();
    expect(b.ok).toBe(true);
    expect(b.where.startsWith(backupDir())).toBe(true); // a folder per database: another server's dumps are never picked up
    const manifest = JSON.parse(await readFile(b.where.replace(/\.dump\.enc$/, ".manifest.json"), "utf8")) as Manifest;
    expect(manifest.migrations.length).toBeGreaterThan(20);
    expect(manifest.counts).toHaveProperty("faults");
    // the 03:15 sweep and new activity land between the 02:30 backup and the 04:00 drill: the drill compares with the dump, not with live
    await db().insertInto("faults").values({ id: uuidv7(), code: "PT-L1L1L1", route: "test", message: "after the backup" }).execute();
    const r = await runRestoreDrill();
    expect(r.note).toBeUndefined();
    expect(r.ok).toBe(true);
    expect(r.tables.faults![0]).toBe(manifest.counts.faults);
    const drillName = `${new URL(process.env.DATABASE_URL!).pathname.slice(1)}_drill`;
    const left = await sql<{ datname: string }>`select datname from pg_database where datname = ${drillName}`.execute(db());
    expect(left.rows).toHaveLength(0);
    const old = new Date(Date.now() - 27 * 3600_000);
    await utimes(b.where, old, old);
    const stale = await runRestoreDrill();
    expect(stale.ok).toBe(false);
    expect(stale.note).toMatch(/newest backup is 27 h old/);
  }, 120_000);
});
