// File storage port: disk for local, S3-compatible for cloud. Keys never reveal owners (design/07 §Files).
import { mkdir, readFile, writeFile, unlink } from "node:fs/promises";
import { dirname, join } from "node:path";
import { createHmac } from "node:crypto";
import { env } from "../env";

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

// S3-compatible (R2) adapter is added with the records module; until then the env check makes the gap loud.
export function storage(): Storage {
  if (env().STORAGE_ADAPTER === "s3") throw new Error("S3 storage adapter is not wired yet; set STORAGE_ADAPTER=disk");
  return diskStorage;
}

/** Signed, expiring token for /f/[id] (viewer-bound). */
export function fileToken(fileId: string, personId: string, ttlSec = 600): string {
  const exp = Math.floor(Date.now() / 1000) + ttlSec;
  const sig = createHmac("sha256", env().APP_KEY).update(`${fileId}:${personId}:${exp}`).digest("base64url");
  return `${exp}.${sig}`;
}

export function checkFileToken(fileId: string, personId: string, token: string): boolean {
  const [expS, sig] = token.split(".");
  const exp = Number(expS);
  if (!exp || !sig || exp < Math.floor(Date.now() / 1000)) return false;
  const expect = createHmac("sha256", env().APP_KEY).update(`${fileId}:${personId}:${exp}`).digest("base64url");
  return sig === expect;
}
