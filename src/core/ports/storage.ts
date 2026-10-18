// File storage port. Disk is the only adapter, on the host too (Render persistent disk); keys never reveal owners (design/07 §Files).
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

// An S3-compatible adapter is not built: STORAGE_ADAPTER accepts only "disk" until one is (26 Q-7).
export function storage(): Storage {
  return diskStorage;
}

