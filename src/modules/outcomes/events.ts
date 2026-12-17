// Finished work goes into the outcomes library soon after it is confirmed, not only at the nightly rollup (Checklist Part 5 item 60).
import { afterEvent } from "@/core/events";
import { enqueue } from "@/core/jobs";

for (const name of ["job.confirmed", "job.paid"]) afterEvent(name, "outcomes.collect", async () => { await enqueue("outcomes.collect"); });
