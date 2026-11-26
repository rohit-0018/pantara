// One Kysely instance per process over the pooled URL (design/03 §Stack, 13 B1).
import { AsyncLocalStorage } from "node:async_hooks";
import { Kysely, PostgresDialect, type Transaction } from "kysely";
import { Pool } from "pg";
import { env } from "../env";
import { log } from "../log";
import type { DB } from "./types";

export type Db = Kysely<DB>;
export type Tx = Transaction<DB>;

declare global {
  var __pantara_db: Db | undefined;
  var __pantara_db_url: string | undefined;
  var __pantara_side: Db | null | undefined;
}

function make(url: string, max = env().APP_ENV === "production" ? env().DB_POOL_MAX : 5): Db {
  const pool = new Pool({ connectionString: url, max, connectionTimeoutMillis: 30_000 });
  // an idle connection the server ends (a restart, a failover, a dropped test database) is emitted here; with no listener Node treats it
  // as uncaught and the process dies. The pool has already let that client go and opens a fresh one on the next query.
  pool.on("error", (e) => log.warn({ err: String(e), code: (e as { code?: string }).code }, "idle database connection ended"));
  return new Kysely<DB>({ dialect: new PostgresDialect({ pool }) });
}

/** The application database. Tests swap it with setDb(). */
export function db(): Db {
  const url = env().DATABASE_URL;
  if (!globalThis.__pantara_db || globalThis.__pantara_db_url !== url) {
    globalThis.__pantara_db = make(url);
    globalThis.__pantara_db_url = url;
    void globalThis.__pantara_side?.destroy();
    globalThis.__pantara_side = undefined;
  }
  if (sideStore.getStore() && globalThis.__pantara_side !== null) return (globalThis.__pantara_side ??= make(url, 3));
  return globalThis.__pantara_db;
}

export function setDb(instance: Db, url = "override") {
  globalThis.__pantara_db = instance;
  globalThis.__pantara_db_url = url;
  globalThis.__pantara_side = null;
}

const sideStore = new AsyncLocalStorage<true>();
/** Runs `fn` on a small pool of its own, for the metering a model call does from inside an act that holds a main-pool connection (4 parallel makes froze :3000, 2026-11-26). */
export function beside<T>(fn: () => Promise<T>): Promise<T> { return sideStore.run(true, fn); }

export function connect(url: string): Db {
  return make(url);
}

const hooks = new WeakMap<Tx, (() => Promise<void>)[]>();
/** Runs `fn` once the transaction `t` belongs to has committed; nothing runs if it rolls back. */
export function afterCommit(t: Tx, fn: () => Promise<void>) { hooks.set(t, [...(hooks.get(t) ?? []), fn]); }

/** Run `fn` in a transaction. Nested calls reuse the outer transaction. */
export async function tx<T>(fn: (t: Tx) => Promise<T>, existing?: Tx): Promise<T> {
  if (existing) return fn(existing);
  const box: { t?: Tx } = {};
  const out = await db().transaction().execute(async (t) => { box.t = t; return fn(t); });
  for (const h of (box.t && hooks.get(box.t)) || []) await h();
  return out;
}
