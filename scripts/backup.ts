// npm run backup — one encrypted pg_dump now; the nightly schedule does the same through the worker.
import { loadEnvFiles } from "../src/core/env-files";
loadEnvFiles();
const { runBackup } = await import("../src/core/backup");
const { db } = await import("../src/core/db/client");
const r = await runBackup();
console.log(`backup ok — ${(r.bytes / 1e6).toFixed(2)} MB at ${r.where}`);
await db().destroy();
