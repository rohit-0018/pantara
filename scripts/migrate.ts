// migrate up | down [n|all] | status | verify — runs against DATABASE_URL_UNPOOLED.
// `down` with no number undoes one migration; `down all` undoes every one. `verify` uses a scratch database.
import postgres from "postgres";
import { loadEnvFiles } from "../src/core/env-files";
import { migrate, verify } from "./migrate-lib";

loadEnvFiles();
const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL_UNPOOLED (or DATABASE_URL) is not set");
const [cmd = "status", arg] = process.argv.slice(2);
if (cmd === "verify") {
  const admin = new URL(url); admin.pathname = "/postgres";
  const adminSql = postgres(admin.toString(), { max: 1, onnotice: () => {} });
  try { await verify(adminSql, url); } finally { await adminSql.end(); }
} else {
  const sql = postgres(url, { max: 1, onnotice: () => {} });
  const n = cmd === "down" ? (arg === "all" ? Infinity : arg ? Number(arg) : 1) : (arg ? Number(arg) : Infinity);
  try { await migrate(sql, cmd, n); } finally { await sql.end(); }
}
