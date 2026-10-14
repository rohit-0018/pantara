// npm run restore-drill [file] — restores the latest backup into <db>_drill, compares, drops it, records the result.
import { loadEnvFiles } from "../src/core/env-files";
loadEnvFiles();
const { runRestoreDrill } = await import("../src/core/backup");
const { db } = await import("../src/core/db/client");
const r = await runRestoreDrill(process.argv[2]);
console.log(`restore drill ${r.ok ? "ok" : "FAILED"} in ${r.seconds} s`, r.tables, r.note ?? "");
await db().destroy();
process.exit(r.ok ? 0 : 1);
