// Composition root: every module's jobs.ts (background handlers) and events.ts (in-transaction listeners), registered once.
// Imported by src/instrumentation.ts at server start, by the cron route and by the worker. A contract test checks nothing is missing.
import "@/core/jobs-core";
import "@/modules/accounts/jobs";
import "@/modules/notifications/jobs";
import "@/modules/jobs/jobs";
import "@/modules/money/jobs";
import "@/modules/projects/events";
import "@/modules/records/events";
import "@/modules/vouches/events";
import "@/modules/messages/events";
import "@/modules/prices/jobs";
import "@/modules/prices/events";
import "@/modules/seo/jobs";
