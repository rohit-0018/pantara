// seed:system — fields, terms v1, schedules. Idempotent. Never demo data (ADR-007).
import { loadEnvFiles } from "../src/core/env-files";
loadEnvFiles();
const { db } = await import("../src/core/db/client");
const { uuidv7 } = await import("../src/core/ids");
const { JOB_TYPES } = await import("../db/seed/system/fields");
const { TERMS_V1, DATA_POLICY_V1 } = await import("../db/seed/system/terms");
const { CUT_TEMPLATES } = await import("../db/seed/system/cuts");
const { CUT_QUESTIONS } = await import("../db/seed/system/cut-questions");
const { BASE_TEMPLATES } = await import("../db/seed/system/cuts-base");
const { STARTER_TEMPLATES } = await import("../db/seed/system/cuts-starters");
const { seedTaxonomy } = await import("../db/seed/system/taxonomy");
const { TEMPLATE_INDUSTRIES } = await import("../db/seed/system/template-industries");
const { seedSynergy } = await import("../db/seed/system/synergy");

const { sql } = await import("kysely");
const sqlEmpty = sql<string[]>`'{}'::text[]`;
const d = db();
const taxonomy = await seedTaxonomy(d); // field brackets and fields of work, industry brackets and industries (0166)
const synergy = await seedSynergy(d); // the supply map, fields each industry needs, complement pairs and factor weights (0168, design/59)
for (const [i, j] of JOB_TYPES.entries()) {
  await d.insertInto("job_types").values({ code: j.code, field_id: j.field, name: j.name, position: i, active: !j.gap })
    .onConflict((oc) => oc.column("code").doUpdateSet({ field_id: j.field, name: j.name, position: i, active: !j.gap })).execute();
}
// the prototype's five, with their questions, and the base templates beside them (item 34), each carrying its own
for (const c of [...CUT_TEMPLATES.map((t) => ({ ...t, questions: CUT_QUESTIONS[t.label] ?? [] })), ...BASE_TEMPLATES, ...STARTER_TEMPLATES]) { // the Studio's Templates row (client call 2026-11-13)
  const questions = JSON.stringify(c.questions); // what the template asks before it fits (0050)
  const industry_tags = TEMPLATE_INDUSTRIES[c.label] ?? []; // the sub-brackets or brackets it is written for (0166), UK first
  await d.insertInto("cut_templates").values({ label: c.label, title: c.title, field_id: c.field, matches: c.matches, rows: JSON.stringify(c.rows), confidence: c.confidence, questions, industry_tags })
    .onConflict((oc) => oc.column("label").doUpdateSet({ title: c.title, field_id: c.field, matches: c.matches, rows: JSON.stringify(c.rows), confidence: c.confidence, questions, industry_tags }).where("cut_templates.source", "=", "platform").where("cut_templates.edited_at", "is", null)).execute(); // a template an operator changed on /ops/templates is theirs from then on (Checklist 32)
  await d.updateTable("cut_templates").set({ industry_tags }).where("label", "=", c.label).where("source", "=", "platform").where("industry_tags", "=", sqlEmpty).execute(); // an operator's template still learns which industries it is for, once
}
for (const t of [TERMS_V1, DATA_POLICY_V1]) {
  await d.insertInto("terms_versions").values({ id: uuidv7(), kind: t.kind, version: t.version, body_md: t.body_md, material: t.material, announced_at: new Date() /* the first version is accepted at Join, never announced (26 N-7) */ })
    .onConflict((oc) => oc.columns(["kind", "version"]).doUpdateSet({ body_md: t.body_md })).execute();
}
// cron hours are Europe/London wall-clock time (src/core/jobs.ts due(), 24 L-25)
const schedules = [
  { name: "sessions.sweep", cron: "15 3 * * *", kind: "core.sweep" },
  { name: "mail.retry", cron: "*/5 * * * *", kind: "core.mail" },
  { name: "backup.nightly", cron: "30 2 * * *", kind: "core.backup" },
  { name: "storage.copy", cron: "*/5 * * * *", kind: "core.storage_copy" },
  { name: "restore.drill", cron: "0 4 * * 1", kind: "core.restore_drill" },
  { name: "notifications.digest", cron: "0 * * * *", kind: "notifications.digest" },
  { name: "jobs.expire", cron: "5 * * * *", kind: "jobs.expire" },
  { name: "jobs.routeMove", cron: "*/15 * * * *", kind: "jobs.routeMove" }, // a job whose 48 hours at its step are over moves on, or waits on its owner (Checklist 50)
  { name: "searches.evaluate", cron: "*/10 * * * *", kind: "searches.evaluate" },
  { name: "searches.daily", cron: "0 8 * * *", kind: "searches.daily" }, // Free's saved searches, one notice a day (Pantara-Plans.pdf p2)
  { name: "rails.reconcile", cron: "20 * * * *", kind: "rails.reconcile" },
  { name: "money.escrowWatch", cron: "* * * * *", kind: "money.escrowWatch" },
  { name: "money.owedPaused", cron: "10 6 * * *", kind: "money.owedPaused" },
  { name: "capital.monthly", cron: "0 8 1 * *", kind: "capital.monthly" },
  { name: "capital.reminders", cron: "0 8 * * *", kind: "capital.reminders" }, // pipeline reminders come due (0118, Investor Pro) // each checked investor's Capital report (Capital Tab) // an invoice to Pantara past its date: told once that work acts pause (Take-Rate §5.5) // the USDC escrow and Pantara agree (ADR-016); a no-op with the escrow off
  { name: "prices.snapshot", cron: "40 1 * * *", kind: "prices.snapshot" },
  { name: "alerts.evaluate", cron: "50 * * * *", kind: "alerts.evaluate" },
  { name: "premium.expire", cron: "10 3 * * *", kind: "premium.expire" },
  { name: "verification.lapse", cron: "15 3 * * *", kind: "verification.lapse" }, // a UK investor statement lasts 12 months (Capital Tab; 0090)
  { name: "records.reportsAge", cron: "25 3 * * *", kind: "records.reportsAge" }, // an upheld report about a message counts for a year (Capital Tab p4)
  { name: "records.rulesRecount", cron: "35 * * * *", kind: "records.rulesRecount" }, // a score counted under older rules is counted again
  { name: "premium.openAccess", cron: "40 * * * *", kind: "premium.openAccess" }, // while testing is open, every company on House (OPEN_ACCESS)
  { name: "fx.refresh", cron: "15 17 * * *", kind: "fx.refresh" }, // the ECB publishes its reference rates about 16:00 CET
  { name: "terms.announce", cron: "*/15 * * * *", kind: "terms.announce" }, // a newly published material version is told to everyone once (26 N-7)
  { name: "wire.news", cron: "*/10 * * * *", kind: "feed.news" }, // the Wire's breaking news from public feeds (client call 2026-11-26, 35:08)
  { name: "seo.weekly", cron: "45 * * * *", kind: "seo.weekly" }, // AI answers asked again every week, for the companies that switched it on (seo.setWeekly)
  { name: "seo.watch", cron: "50 * * * *", kind: "seo.watch" }, // a site checked again every week, for the companies that switched it on (seo.watchSite)
  { name: "projects.creditWatch", cron: "*/10 * * * *", kind: "projects.creditWatch" }, // 80% of the month's credits: warned once, a top-up asked for or background AI work paused (core/switch-credits)
  { name: "network.watch", cron: "55 * * * *", kind: "network.watch" },
  { name: "projects.ideas", cron: "30 6 * * *", kind: "projects.readIdeas" }, // Ideas from Pantara AI, read again each morning (Checklist 47)
  { name: "projects.repeat", cron: "20 0 * * *", kind: "projects.repeatPlans" }, // repeating plans come round (Checklist 53)
  { name: "whatsapp.sweep", cron: "45 3 * * *", kind: "whatsapp.sweep" }, // WhatsApp messages kept 30 days, then gone (connectors/jobs.ts)
  { name: "seo.firstPartyDaily", cron: "20 5 * * *", kind: "seo.firstPartyDaily" }, // the companies' Search Console and GA4 read again (GEO first-party data, seo/jobs.ts); nothing while the feature is hidden
  { name: "telegram.sweep", cron: "40 3 * * *", kind: "telegram.sweep" }, // Telegram messages kept 30 days, then gone (connectors/jobs.ts) // a network scanned again every week, for the companies that switched it on (network.watchScans)
  { name: "crm.watch", cron: "0 7 * * *", kind: "crm.watch" }, // each live mutuals watch looked at once a day for its 14 days (design/42 C4)
  { name: "projects.weeklyBriefs", cron: "0 7 * * 1", kind: "projects.weeklyBriefs" }, // each project's weekly brief, Monday 07:00 London (Checklist 38.1)
  { name: "projects.dailyBriefs", cron: "30 7 * * *", kind: "projects.dailyBriefs" }, // the daily brief, for the projects that switched it on (Checklist 38.2)
  { name: "projects.alerts", cron: "*/30 * * * *", kind: "projects.alerts" }, // jobs running late, told once per job and deadline (Checklist 38.3)
  { name: "agent.watch", cron: "45 6 * * *", kind: "agent.watch" }, // Pantara AI's daily look at each business, from the queue (Checklist Part 5 items 54-56)
  { name: "outcomes.rollup", cron: "10 2 * * *", kind: "outcomes.rollup" }, // the outcomes library kept, measured again after the work and rebuilt, anonymised (Checklist Part 5 items 60, 72)
  { name: "outcomes.measure", cron: "25 */6 * * *", kind: "outcomes.collect" }, // results measured again after the work, four times a day (Part 5 item 60)
  { name: "jobs.chase", cron: "25 * * * *", kind: "jobs.chase" }, // Pantara AI chases progress once at each point: money not paid in, halfway, a day before (Checklist 59.4)
  { name: "jobs.autoApprove", cron: "35 * * * *", kind: "jobs.autoApprove" }, // delivered work unanswered for 3 days is approved and released (Take-Rate §5.11; Checklist 59.5)
  { name: "studio.buyWork", cron: "*/15 * * * *", kind: "studio.buyWork" }, // Pantara AI approves a shortlisted asker and releases checked work within the owner's limits (Checklist 59.3, 59.5)
  { name: "synergy.nightly", cron: "10 4 * * *", kind: "synergy.nightly" }, // every link worked out again each night; events refresh the companies they touch in between (design/59)
  { name: "synergy.learnSupply", cron: "40 3 * * *", kind: "synergy.learnSupply" }, // receipts move the supply map: who actually pays whom (Checklist 90)
];
for (const s of schedules) {
  // last_run_at starts at now: a new database waits for each schedule's next occurrence instead of firing every weekly job at once (24 L-11)
  await d.insertInto("schedules").values({ name: s.name, cron: s.cron, kind: s.kind, payload: "{}", last_run_at: new Date() }).onConflict((oc) => oc.column("name").doNothing()).execute();
}
// the first rates now, not at the first 17:15: until then no figure says the member's currency
if (!(await d.selectFrom("fx_rates").select("currency").limit(1).executeTakeFirst()) && !(await d.selectFrom("jobs_queue").select("id").where("kind", "=", "fx.refresh").where("done_at", "is", null).where("failed_at", "is", null).limit(1).executeTakeFirst())) {
  const { uuidv7 } = await import("../src/core/ids");
  await d.insertInto("jobs_queue").values({ id: uuidv7(), kind: "fx.refresh", payload: "{}" }).execute();
}
// while testing is open, companies move to House at the release, not at the next twenty to the hour
if (!(await d.selectFrom("jobs_queue").select("id").where("kind", "=", "premium.openAccess").where("done_at", "is", null).where("failed_at", "is", null).limit(1).executeTakeFirst())) {
  const { uuidv7 } = await import("../src/core/ids");
  await d.insertInto("jobs_queue").values({ id: uuidv7(), kind: "premium.openAccess", payload: "{}" }).execute();
}
// scores counted under older rules are counted again at every release, not at the next half past: once a release, unless one waits already
if (!(await d.selectFrom("jobs_queue").select("id").where("kind", "=", "records.rulesRecount").where("done_at", "is", null).where("failed_at", "is", null).limit(1).executeTakeFirst())) {
  const { uuidv7 } = await import("../src/core/ids");
  await d.insertInto("jobs_queue").values({ id: uuidv7(), kind: "records.rulesRecount", payload: "{}" }).execute();
}
// Synergy's first links at the release that brings it, not at the next 04:10: once, while there are none and no full run waits; a refresh waiting covers only the companies it touched (design/59)
if (!(await d.selectFrom("synergy_links").select("id").limit(1).executeTakeFirst()) && !(await d.selectFrom("jobs_queue").select("id").where("kind", "=", "synergy.nightly").where("done_at", "is", null).where("failed_at", "is", null).limit(1).executeTakeFirst())) {
  const { uuidv7 } = await import("../src/core/ids");
  await d.insertInto("jobs_queue").values({ id: uuidv7(), kind: "synergy.nightly", payload: "{}" }).execute();
}
const reserved = ["admin", "ops", "api", "pantara", "support", "help", "root", "system", "operator", "staff"];
for (const r of reserved) await d.insertInto("reserved_handles").values({ handle: r }).onConflict((oc) => oc.doNothing()).execute();
console.log(`seed:system ok — ${taxonomy.fields} fields, ${taxonomy.industries} industries, ${synergy.supply} supply lines and ${synergy.factors} synergy factors, ${JOB_TYPES.length} job types, ${CUT_TEMPLATES.length + BASE_TEMPLATES.length + STARTER_TEMPLATES.length} cut templates, 2 terms versions, ${schedules.length} schedules, ${reserved.length} reserved handles`);
await d.destroy();
