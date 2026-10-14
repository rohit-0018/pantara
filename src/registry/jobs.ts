// Composition root for background handlers: every module's jobs.ts, registered once.
// Imported by the cron route and the worker; nothing else needs it.
import "@/core/jobs-core";
import "@/modules/accounts/jobs";
import "@/modules/notifications/jobs";
import "@/modules/jobs/jobs";
import "@/modules/money/jobs";
import "@/modules/projects/events";
