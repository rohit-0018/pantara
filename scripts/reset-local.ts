// reset:local — a clean slate on this machine: drop and recreate the local database, migrate, then every seed
// (system, local accounts, demo companies, every feature). Refuses to run anywhere but APP_ENV=local.
import postgres from "postgres";
import { execFileSync } from "node:child_process";
import { loadEnvFiles } from "../src/core/env-files";
import { migrate } from "./migrate-lib";

loadEnvFiles();
if (process.env.APP_ENV !== "local") { console.error("reset:local runs only with APP_ENV=local"); process.exit(1); }
const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
if (!url) { console.error("DATABASE_URL is not set"); process.exit(1); }
const u = new URL(url);
const dbName = u.pathname.slice(1);
if (!/^[a-z0-9_]+$/.test(dbName) || dbName === "postgres") { console.error(`refusing to reset database "${dbName}"`); process.exit(1); }
const adminUrl = new URL(url); adminUrl.pathname = "/postgres";

const admin = postgres(adminUrl.toString(), { max: 1, onnotice: () => {} });
await admin.unsafe(`drop database if exists ${dbName} with (force)`);
await admin.unsafe(`create database ${dbName}`);
await admin.end();
const fresh = postgres(url, { max: 1, onnotice: () => {} });
await migrate(fresh, "up");
await fresh.end();
for (const script of ["seed-system", "seed-local", "seed-demo", "seed-features"]) {
  execFileSync("npx", ["tsx", `scripts/${script}.ts`], { env: process.env, stdio: ["ignore", "pipe", "inherit"], maxBuffer: 64 * 1024 * 1024 }).toString().split("\n").filter((l) => l.startsWith("seed:") || l.startsWith("- ")).forEach((l) => console.log(l));
}
console.log(`reset:local ok — ${dbName} rebuilt; sign in again (sessions were part of the old database)`);
