// vitest globalSetup: build a migrated template database once per run (ADR-008).
import postgres from "postgres";
import { loadEnvFiles } from "../../src/core/env-files";
import { migrate } from "../../scripts/migrate-lib";

// PANTARA_TEST_TEMPLATE names a run's own template, so two runs on one database server (two worktrees) do not drop each other's
export const TEMPLATE = process.env.PANTARA_TEST_TEMPLATE ?? "pantara_test_template";

export default async function setup() {
  loadEnvFiles();
  const admin = process.env.TEST_DATABASE_URL ?? "postgres://pantara:pantara@localhost:5433/postgres";
  const sql = postgres(admin, { max: 1, onnotice: () => {} });
  await sql.unsafe(`select pg_terminate_backend(pid) from pg_stat_activity where datname = '${TEMPLATE}' and pid <> pg_backend_pid()`);
  await sql.unsafe(`drop database if exists ${TEMPLATE}`);
  await sql.unsafe(`create database ${TEMPLATE}`);
  await sql.end();
  const tpl = postgres(admin.replace(/\/[^/]*$/, `/${TEMPLATE}`), { max: 1, onnotice: () => {} });
  await migrate(tpl, "up");
  await tpl.end();
  process.env.PANTARA_TEST_ADMIN_URL = admin;
}
