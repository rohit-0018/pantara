// npm run worker — the same loop as the cron route, running continuously (design/10 §Jobs).
import { loadEnvFiles } from "../src/core/env-files";
loadEnvFiles();
const { runOnce, tickSchedules } = await import("../src/core/jobs");
const { log } = await import("../src/core/log");
await import("../src/registry/jobs");

let stopping = false;
for (const sig of ["SIGINT", "SIGTERM"] as const) process.on(sig, () => { stopping = true; log.info({ sig }, "worker stopping after this step"); });

log.info({ pid: process.pid }, "worker started");
while (!stopping) {
  try {
    const scheduled = await tickSchedules();
    const ran = await runOnce(25_000, `worker-${process.pid}`);
    if (scheduled || ran) log.info({ scheduled, ran }, "worker tick");
  } catch (e) {
    log.error({ err: String(e) }, "worker tick failed");
  }
  if (!stopping) await new Promise((r) => setTimeout(r, 5_000));
}
process.exit(0);
