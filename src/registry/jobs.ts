// Composition root: every module's jobs.ts (background handlers) and events.ts (in-transaction listeners), registered once.
// Imported by src/instrumentation.ts at server start, by the cron route and by the worker. A contract test checks nothing is missing.
import "@/core/jobs-core";
// mail templates: the worker renders queued mail with no act loaded, so every module's mail.ts registers here too
import "@/modules/accounts/mail";
import "@/modules/notifications/mail";
import "@/modules/seo/mail";
import "@/modules/support/mail";
import "@/modules/projects/mail";
import "@/modules/accounts/jobs";
import "@/modules/notifications/jobs";
import "@/modules/jobs/jobs";
import "@/modules/jobs/events";
import "@/modules/money/jobs";
import "@/modules/projects/events";
import "@/modules/projects/jobs";
import "@/modules/records/events";
import "@/modules/records/jobs";
import "@/modules/vouches/events";
import "@/modules/messages/events";
import "@/modules/societies/events";
import "@/modules/prices/jobs";
import "@/modules/prices/events";
import "@/modules/seo/jobs";
import "@/modules/premium/jobs";
import "@/modules/fx/jobs";
import "@/modules/studio/jobs";
import "@/modules/studio/events";
import "@/modules/feed/jobs";
import "@/modules/verification/jobs";
import "@/modules/verification/events";
import "@/modules/crm/jobs";
import "@/modules/network/jobs";
import "@/modules/connectors/jobs";
import "@/modules/crm/events";
import "@/modules/outcomes/jobs";
import "@/modules/outcomes/events";
import "@/modules/api/events";
