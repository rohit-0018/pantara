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

