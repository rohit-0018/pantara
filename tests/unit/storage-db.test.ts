// Files and backups in Postgres (0056), so the host runs without a persistent disk and deploys without a gap (2026-10-26). A file still
// on the old disk is read from it until copied; the copy moves every file and backup once and leaves the disk as it was.
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { mkdtemp, mkdir, writeFile, readFile, rm, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { sql } from "kysely";
import { _resetEnvForTests } from "@/core/env";
import { db } from "@/core/db/client";
import { storage, copyFromDisk } from "@/core/ports/storage";
import { runBackup, runRestoreDrill, latestBackup, copyBackupsFromDisk, encrypt, decryptStream } from "@/core/backup";

let root: string;
beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), "pantara-store-"));
  vi.stubEnv("STORAGE_ADAPTER", "db"); vi.stubEnv("DISK_DIR", join(root, "files")); _resetEnvForTests();
});
afterAll(async () => { vi.unstubAllEnvs(); _resetEnvForTests(); await rm(root, { recursive: true, force: true }); });

describe("STORAGE_ADAPTER=db", () => {
  it("keeps a file's bytes in Postgres, reads one only on the old disk from it, and copies the disk across once", async () => {
    const s = storage(); expect(s.name).toBe("db");
    const tag = `t${Date.now()}`;
    await s.put(`${tag}/a.png`, Buffer.from("in postgres"), "image/png");
    expect((await s.get(`${tag}/a.png`)).toString()).toBe("in postgres");
    expect((await readdir(join(root, "files")).catch(() => [])).length).toBe(0); // nothing written to the disk

    await mkdir(join(root, "files", tag), { recursive: true });
    await writeFile(join(root, "files", tag, "old.pdf"), "from the disk");
    await writeFile(join(root, "files", tag, "half.partial"), "a write cut short");
    expect((await s.get(`${tag}/old.pdf`)).toString()).toBe("from the disk"); // before the copy

    const first = await copyFromDisk();
    expect(first).toEqual({ copied: 1, left: 0 });
    expect(await copyFromDisk()).toEqual({ copied: 0, left: 0 }); // twice running, nothing left: the disk can go
    await rm(join(root, "files", tag, "old.pdf"));
    expect((await s.get(`${tag}/old.pdf`)).toString()).toBe("from the disk"); // now from Postgres

    await s.remove(`${tag}/old.pdf`);
    await expect(s.get(`${tag}/old.pdf`)).rejects.toThrow();
  });

  it("a backup goes into Postgres in chunks, leaves the backup tables out of the dump, and the drill restores it", async () => {
    const b = await runBackup();
    expect(b.ok).toBe(true);
    expect(b.where).toMatch(/^db:pantara-.*\.dump\.enc$/);
    expect(await latestBackup()).toBe(b.where);
    const r = await runRestoreDrill();
    expect(r.note).toBeUndefined();
    expect(r.ok).toBe(true);
    // a second backup does not carry the first: the dump excludes both tables' rows
    const again = await runBackup();
    expect(again.bytes).toBeLessThan(b.bytes * 1.5);
  }, 120_000);

  it("streams a dump spread over several chunks, the tag checked at the end", async () => {
    const name = `chunked-${Date.now()}.dump.enc`;
    const plain = Buffer.alloc(9 * 1024 * 1024 + 7, 3); plain.write("pantara", 5_000_000);
    const blob = encrypt(plain);
    const dbName = new URL(process.env.DATABASE_URL!).pathname.slice(1);
    // the tag straddles the last two chunks: the last holds 5 bytes
    const cuts = [0, 4 * 1024 * 1024, 8 * 1024 * 1024, blob.length - 5, blob.length];
    for (let n = 0; n < cuts.length - 1; n++) await db().insertInto("backup_chunks").values({ db: dbName, name, n, body: blob.subarray(cuts[n], cuts[n + 1]) }).execute();
    const out: Buffer[] = []; for await (const c of await decryptStream(`db:${name}`)) out.push(c as Buffer);
    expect(Buffer.concat(out).equals(plain)).toBe(true);
    await db().deleteFrom("backup_chunks").where("name", "=", name).execute();
  });

  it("copies a backup from the old disk with its manifest, once", async () => {
    const dir = join(root, "backups", new URL(process.env.DATABASE_URL!).pathname.slice(1));
    await mkdir(dir, { recursive: true });
    const name = `pantara-old-${Date.now()}.dump.enc`;
    await writeFile(join(dir, name), encrypt(Buffer.from("an old dump")));
    await writeFile(join(dir, name.replace(/\.dump\.enc$/, ".manifest.json")), JSON.stringify({ db: "x", at: new Date().toISOString(), migrations: [], counts: {} }));
    expect(await copyBackupsFromDisk()).toBe(1);
    expect(await copyBackupsFromDisk()).toBe(0);
    const out: Buffer[] = []; for await (const c of await decryptStream(`db:${name}`)) out.push(c as Buffer);
    expect(Buffer.concat(out).toString()).toBe("an old dump");
    expect(await readFile(join(dir, name))).toBeTruthy(); // the disk is left as it was
    await sql`delete from backup_dumps where name = ${name}`.execute(db());
    await sql`delete from backup_chunks where name = ${name}`.execute(db());
  });
});
