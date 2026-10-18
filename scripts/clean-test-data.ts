// clean-test-data — removes the testers' rows from a LOCAL dev database (26 C-1): jobs, projects, Wire posts, tickets, companies,
// societies and conversations whose title/name/body starts with a test prefix (R24…, R25X…, R26…, VCD…, VEEF…), and every row that
// points at them. Refuses unless APP_ENV is explicitly local/test, the database host is localhost and the database is a local one (28 K-10). Without --yes it only counts.
//   npx tsx scripts/clean-test-data.ts         # dry run: what would go
//   npx tsx scripts/clean-test-data.ts --yes   # delete
import postgres from "postgres";
import { loadEnvFiles } from "../src/core/env-files";

loadEnvFiles();
// APP_ENV must be set, and to local or test: an unset one no longer counts as local, so a shell with a tunnel to a remote DB on localhost
// (ssh -L, a cloud SQL proxy) and no env file is refused (28 K-10)
const appEnv = process.env.APP_ENV;
if (appEnv !== "local" && appEnv !== "test") { console.error(`clean-test-data runs only with APP_ENV set to local or test${appEnv ? `, not ${appEnv}` : " (it is unset)"}`); process.exit(1); }
const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
if (!url) { console.error("DATABASE_URL is not set"); process.exit(1); }
const host = new URL(url).hostname;
if (!["localhost", "127.0.0.1", "::1", "[::1]"].includes(host)) { console.error(`clean-test-data runs only against a localhost database, not ${host}`); process.exit(1); }
const apply = process.argv.includes("--yes");

/** A test row's text starts with one of the testers' prefixes and a word break. */
const PREFIX = "^(R2[0-9][A-Z]?|VCD|VEEF)([^A-Za-z0-9]|$)";
const ROOTS: { table: string; column: string }[] = [
  { table: "jobs", column: "title" }, { table: "projects", column: "title" }, { table: "posts", column: "body" },
  { table: "support_tickets", column: "subject" }, { table: "companies", column: "name" }, { table: "societies", column: "name" },
  { table: "conversations", column: "title" },
];

const sql = postgres(url, { max: 1, onnotice: () => {} });
// and the database itself must be named as a local one (pantara_dev, pantara_test…): a tunnel's far end is a host the name check cannot see
const dbName = (await sql<{ name: string }[]>`select current_database() as name`)[0]?.name ?? "";
if (!/(^|_)(dev|test|local)(_|$)/.test(dbName)) { console.error(`clean-test-data runs only against a local database (…_dev, …_test, …_local), not "${dbName}"`); await sql.end(); process.exit(1); }
type Fk = { child: string; column: string; parent: string; parentColumn: string; nullable: boolean };
const fks: Fk[] = (await sql<{ child: string; column: string; parent: string; parent_column: string; nullable: boolean }[]>`
  select c.conrelid::regclass::text as child, a.attname as column, c.confrelid::regclass::text as parent, pa.attname as parent_column, not a.attnotnull as nullable
  from pg_constraint c
  join pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
  join pg_attribute pa on pa.attrelid = c.confrelid and pa.attnum = c.confkey[1]
  where c.contype = 'f' and array_length(c.conkey, 1) = 1 and c.connamespace = 'public'::regnamespace`).map((r) => ({ child: r.child, column: r.column, parent: r.parent, parentColumn: r.parent_column, nullable: r.nullable }));

const counts = new Map<string, number>();
const seen = new Set<string>();
const q = (id: string) => `"${id.replace(/"/g, '""')}"`;

/** Deletes rows of `table` whose `column` is in `values`, children first; nullable references are cleared instead of deleted. */
async function remove(tx: postgres.TransactionSql, table: string, column: string, values: unknown[]): Promise<void> {
  if (!values.length) return;
  for (const fk of fks.filter((f) => f.parent === table)) {
    const parentValues = (await tx.unsafe(`select ${q(fk.parentColumn)} as v from ${q(table)} where ${q(column)} = any($1)`, [values as never])).map((r) => r.v);
    if (!parentValues.length) continue;
    if (fk.nullable && fk.child !== table) {
      const n = (await tx.unsafe(`update ${q(fk.child)} set ${q(fk.column)} = null where ${q(fk.column)} = any($1)`, [parentValues as never])).count;
      if (n) counts.set(`${fk.child}.${fk.column} cleared`, (counts.get(`${fk.child}.${fk.column} cleared`) ?? 0) + n);
    } else {
      const key = `${fk.child}:${fk.column}:${JSON.stringify(parentValues)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      await remove(tx, fk.child, fk.column, parentValues);
    }
  }
  const n = (await tx.unsafe(`delete from ${q(table)} where ${q(column)} = any($1)`, [values as never])).count;
  if (n) counts.set(table, (counts.get(table) ?? 0) + n);
}

try {
  await sql.begin(async (tx) => {
    // the feature seed's old placeholder line on Dev Co's jobs, shown on the public market (26 C-24): replaced by the seed's finished copy
    const reworded = (await tx`update jobs set description = replace(description, 'Sample job on this local build, to try the feature with.', 'Done means the checks below are met and both sides tick it.') where description like '%Sample job on this local build%'`).count;
    if (reworded) counts.set("jobs reworded (placeholder line)", reworded);
    await tx`set local session_replication_role = replica`; // local only: lets the append-only ledger/audit triggers step aside for test rows
    for (const root of ROOTS) {
      const rows = await tx.unsafe(`select id, ${q(root.column)} as label from ${q(root.table)} where ${q(root.column)} ~ $1`, [PREFIX]);
      for (const r of rows) console.log(`- ${root.table}: ${String(r.label).slice(0, 80)}`);
      await remove(tx, root.table, "id", rows.map((r) => r.id));
    }
    for (const [k, n] of counts) console.log(`  ${k}: ${n}`);
    if (!apply) throw new Error("dry-run");
  });
  console.log("clean-test-data ok — test rows removed");
} catch (e) {
  if (e instanceof Error && e.message === "dry-run") console.log("dry run: nothing deleted (pass --yes to delete)");
  else throw e;
} finally {
  await sql.end();
}
