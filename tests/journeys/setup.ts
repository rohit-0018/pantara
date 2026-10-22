// Fresh journey database: drop, create, migrate, seed system rows, add one operator. Run by the Playwright webServer command.
import postgres from "postgres";
import { execFileSync } from "node:child_process";
import { loadEnvFiles } from "../../src/core/env-files";
import { migrate } from "../../scripts/migrate-lib";
import { hashPassword } from "../../src/core/secret";
import { JOURNEY_DB, JOURNEY_URL } from "../../playwright.config";
import { OPERATOR } from "./fixtures";

async function setup() {
  loadEnvFiles();
  const admin = process.env.TEST_DATABASE_URL ?? "postgres://pantara:pantara@localhost:5433/postgres";
  const sql = postgres(admin, { max: 1, onnotice: () => {} });
  await sql.unsafe(`drop database if exists ${JOURNEY_DB} with (force)`);
  await sql.unsafe(`create database ${JOURNEY_DB}`);
  await sql.end();
  const j = postgres(JOURNEY_URL, { max: 1, onnotice: () => {} });
  await migrate(j, "up");
  const hash = await hashPassword(OPERATOR.password);
  await j.unsafe(`insert into persons (id, email, password_hash, verified_at, is_operator, name) values ('01900000-0000-7000-8000-000000000001', '${OPERATOR.email}', '${hash}', now(), true, 'Journey Operator')`);
  await j.end();
  const isWin = process.platform === "win32";
  execFileSync(isWin ? "npx.cmd" : "npx", ["tsx", "scripts/seed-system.ts"], { ...(isWin ? { shell: true } : {}), env: { ...process.env, DATABASE_URL: JOURNEY_URL, DATABASE_URL_UNPOOLED: JOURNEY_URL }, stdio: "inherit" });
}

await setup();
