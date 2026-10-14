// migrate up | down [n] | status | verify — runs against DATABASE_URL_UNPOOLED.
import postgres from "postgres";
import { loadEnvFiles } from "../src/core/env-files";
import { migrate, verify } from "./migrate-lib";

loadEnvFiles();
const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL_UNPOOLED (or DATABASE_URL) is not set");
const [cmd = "status", arg] = process.argv.slice(2);
const sql = postgres(url, { max: 1, onnotice: () => {} });
try {
  if (cmd === "verify") await verify(sql, url);
  else await migrate(sql, cmd, arg ? Number(arg) : Infinity);
} finally {
  await sql.end();
}
