// Migration library: pairs(), migrate(), verify() (design/10-platform.md §Migrations). CLI is migrate.ts.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { execSync } from "node:child_process";
import postgres from "postgres";
const DIR = join(process.cwd(), "db/migrations");

type Pair = { version: string; up: string; down: string };

export function pairs(dir = DIR): Pair[] {
  const files = readdirSync(dir);
  const ups = files.filter((f) => f.endsWith(".up.sql")).sort();
  return ups.map((up) => {
    const version = up.replace(/\.up\.sql$/, "");
    const down = `${version}.down.sql`;
    if (!files.includes(down)) throw new Error(`migration ${version} has no .down.sql`);
    return { version, up: readFileSync(join(dir, up), "utf8"), down: readFileSync(join(dir, down), "utf8") };
  });
}

export async function migrate(sql: postgres.Sql, cmd: string, n = Infinity, dir = DIR) {
  await sql`create table if not exists schema_migrations (version text primary key, applied_at timestamptz not null default now())`;
  const applied = new Set((await sql`select version from schema_migrations order by version`).map((r) => r.version as string));
  const all = pairs(dir);
  if (cmd === "status") {
    for (const p of all) console.log(`${applied.has(p.version) ? "applied " : "pending "} ${p.version}`);
    return;
  }
  if (cmd === "up") {
    let done = 0;
    for (const p of all) {
      if (applied.has(p.version) || done >= n) continue;
      await sql.begin(async (tx) => {
        await tx.unsafe(p.up);
        await tx`insert into schema_migrations (version) values (${p.version})`;
      });
      console.log(`up   ${p.version}`);
      done++;
    }
    if (!done) console.log("nothing to apply");
    return;
  }
  if (cmd === "down") {
    const undoable = all.filter((p) => applied.has(p.version)).reverse();
    const toUndo = Number.isFinite(n) ? undoable.slice(0, n) : undoable;
    for (const p of toUndo) {
      await sql.begin(async (tx) => {
        await tx.unsafe(p.down);
        await tx`delete from schema_migrations where version = ${p.version}`;
      });
      console.log(`down ${p.version}`);
    }
    if (!toUndo.length) console.log("nothing to undo");
    return;
  }
  throw new Error(`unknown command ${cmd}`);
}

// verify: on a scratch database next to the given one, up all → dump → down all → up all → dump; dumps must match.
// The given database is never touched.
export async function verify(adminSql: postgres.Sql, url: string) {
  const src = new URL(url);
  const name = `${src.pathname.slice(1)}_verify`;
  await adminSql.unsafe(`drop database if exists "${name}" with (force)`);
  await adminSql.unsafe(`create database "${name}"`);
  const scratch = new URL(url); scratch.pathname = `/${name}`;
  const sql = postgres(scratch.toString(), { max: 1, onnotice: () => {} });
  try { await verifyOn(sql, scratch.toString()); }
  finally { await sql.end(); await adminSql.unsafe(`drop database if exists "${name}" with (force)`); }
}

async function verifyOn(sql: postgres.Sql, url: string) {
  // Postgres 16.16+ stamps each column with a pg_attver that changes on every re-create (CI 2026-11-17)
  const dump = () => execSync(`pg_dump --schema-only --no-owner --no-privileges "${url}"`, { encoding: "utf8" })
    .split("\n").filter((l) => !l.startsWith("--") && !l.startsWith("\\restrict") && !l.startsWith("\\unrestrict") && l.trim() !== "" && !/ SET \(pg_attver=\d+\);$/.test(l)).join("\n");
  await migrate(sql, "up");
  const first = dump();
  await migrate(sql, "down", Infinity);
  const left = await sql`select count(*)::int as n from pg_tables where schemaname = 'public' and tablename <> 'schema_migrations'`;
  if (left[0]?.n !== 0) throw new Error(`down left ${left[0]?.n} tables behind`);
  await migrate(sql, "up");
  const second = dump();
  if (first !== second) {
    const { writeFileSync } = await import("node:fs");
    writeFileSync("/tmp/pantara-verify-first.sql", first);
    writeFileSync("/tmp/pantara-verify-second.sql", second);
    console.error("schema after up→down→up differs from after up (dumps in /tmp/pantara-verify-*.sql)");
    process.exit(1);
  }
  console.log("verify ok: up → down → up reproduces the schema");
}

