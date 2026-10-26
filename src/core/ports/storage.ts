// File storage port; keys never reveal owners (design/07 §Files). Two adapters: disk (local, and the Render disk until the move), and db,
// the bytes in Postgres (0056), so the host needs no persistent disk and its deploys swap instances without a gap (2026-10-26: a disk
// turned every deploy into ~45 s of 502s). While the disk is still mounted, db reads a key it does not hold yet from it, and copyFromDisk
// (the storage.copy schedule) moves every file across; once it reports nothing left, the disk can come off.
import { mkdir, readFile, writeFile, unlink, readdir } from "node:fs/promises";
import { dirname, join, relative } from "node:path";
import { db } from "../db/client";
import { env } from "../env";
import { log } from "../log";

export interface Storage {
  name: string;
  put(key: string, body: Buffer, mime: string): Promise<void>;
  get(key: string): Promise<Buffer>;
  remove(key: string): Promise<void>;
}

export const diskStorage: Storage = {
  name: "disk",
  async put(key, body) { const p = join(env().DISK_DIR, key); await mkdir(dirname(p), { recursive: true }); await writeFile(p, body); },
  async get(key) { return readFile(join(env().DISK_DIR, key)); },
  async remove(key) { await unlink(join(env().DISK_DIR, key)).catch(() => {}); },
};

export const dbStorage: Storage = {
  name: "db",
  async put(key, body, mime) {
    await db().insertInto("stored_blobs").values({ key, body, mime, bytes: body.length })
      .onConflict((oc) => oc.column("key").doUpdateSet({ body, mime, bytes: body.length })).execute();
  },
  async get(key) {
    const row = await db().selectFrom("stored_blobs").select("body").where("key", "=", key).executeTakeFirst();
    return row ? Buffer.from(row.body) : diskStorage.get(key); // a file from before the move, while the disk is still there
  },
  async remove(key) { await db().deleteFrom("stored_blobs").where("key", "=", key).execute(); await diskStorage.remove(key); },
};

export function storage(): Storage {
  return env().STORAGE_ADAPTER === "db" ? dbStorage : diskStorage;
}

async function walk(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
  return (await Promise.all(entries.map((e) => (e.isDirectory() ? walk(join(dir, e.name)) : e.isFile() ? [join(dir, e.name)] : [])))).flat();
}

/** Every file on the disk that Postgres does not hold yet, copied across under the same key; nothing on the disk is changed. Under the disk
 *  adapter, or with no disk, it does nothing. `left` is what is still only on the disk: 0 twice running means the disk can go. */
export async function copyFromDisk(batch = 200): Promise<{ copied: number; left: number }> {
  if (env().STORAGE_ADAPTER !== "db") return { copied: 0, left: 0 };
  const root = env().DISK_DIR;
  const keys = (await walk(root)).map((p) => relative(root, p)).filter((k) => !k.endsWith(".partial"));
  const held = new Set<string>();
  for (let i = 0; i < keys.length; i += 1000) {
    const some = keys.slice(i, i + 1000);
    for (const r of await db().selectFrom("stored_blobs").select("key").where("key", "in", some).execute()) held.add(r.key);
  }
  const missing = keys.filter((k) => !held.has(k));
  let copied = 0;
  for (const key of missing.slice(0, batch)) {
    const body = await readFile(join(root, key));
    // the bytes as stored (sealed ones stay sealed); the type is the files row's when it has one
    const mime = (await db().selectFrom("files").select("mime").where("storage_key", "=", key).executeTakeFirst())?.mime ?? "application/octet-stream";
    await db().insertInto("stored_blobs").values({ key, body, mime, bytes: body.length }).onConflict((oc) => oc.column("key").doNothing()).execute();
    copied += 1;
  }
  const result = { copied, left: missing.length - copied };
  if (keys.length) log.info({ ...result, onDisk: keys.length }, "storage copy");
  return result;
}
