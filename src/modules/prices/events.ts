// A figure moves when real work settles: queue a snapshot after each confirmation (SPEC §Prices · 5, U1).
import { afterEvent } from "@/core/events";
import { enqueue } from "@/core/jobs";

for (const name of ["job.confirmed", "job.paid"]) afterEvent(name, "prices.snapshot", async () => { await enqueue("prices.snapshot"); });
