// seo.scan job: fetch, extract, check, propose; a failure is stored plainly, never a zero.
import { registerJob } from "@/core/jobs";
import { reuseSince } from "@/core/fresh";
import { db, tx } from "@/core/db/client";
import { notify } from "@/core/notify";
import { uuidv7 } from "@/core/ids";
import { log } from "@/core/log";
import { sql } from "kysely";
import { recordFault } from "@/core/faults";
import { fetchSite, extract, checklist, propose, scanFailure, SCAN_UNKNOWN, isChallenge, BLOCKED, SLOW_ANSWER_MS, ownerChecks, isOwnSite } from "./analyse";
import { geoFindings } from "./geo";
import { hostOf } from "./report";
import "./mail";
import { afterEvent, emitEvent } from "@/core/events";
import { enqueue } from "@/core/jobs";
import { Refused } from "@/core/errors";
import { engine, metered, priceFor, type Metered, type ObserveResult } from "@/core/ports/engine";
import { findMentions, domainOf } from "./ai-classify";
import { validateAssessment, validateClaims } from "./ai-assess";
import { crawlerAccess, jsonLdTypes } from "./audit-ai";
import { closingRead } from "./ai-queries";
import { alertsOf, findingsAlertsOf } from "./ai-alerts";
import { AI_VIS_CALL, AI_ASSESS_CALL } from "./ai-surfaces";
import { startRun, WEEK_MS } from "./acts/ai";
import { changeOf, changeNotice, WATCH_MS } from "./watch";
import { planFor } from "@/core/plans";
import { switchGate } from "@/core/switch-credits";
import type { Finding } from "./analyse";
import { googleDataPort, GoogleAuthLost, GoogleDataRefused, GSC_MAX_ROWS } from "@/core/ports/google-data";
import { googleDataAccess, markDataReconnect } from "@/core/google-data-access";
import { places } from "@/core/ports/places";
import { googleFindings, ownListing, placesQuery } from "./google-check";
import { syncWindow, gscRows, ga4Rows, AI_SOURCE_FILTER, type FirstPartyRow } from "./first-party";

/** A scan left running this long by a runner that died is claimed again. */
const STALE_MS = 5 * 60_000;
/** The step a scan is on, as the page shows it (report.ts LOAD_STEPS): kept on the row as the work moves (client call 2026-11-24). */
const at = (id: string, step: number) => db().updateTable("visibility_scans").set({ step }).where("id", "=", id).where("state", "=", "running").execute();

registerJob("seo.scan", async (payload) => runScan(String(payload.scanId)));
// a business check reads the Google listing at once, the queued copy the backstop (Checklist 25)
registerJob("seo.googleCheck", async (payload) => googleCheck(String(payload.checkId)));
afterEvent("seo.check_requested", "seo.googleNow", async (e) => {
  const id = String((e.data as { checkId?: unknown } | null)?.checkId ?? "");
  if (id) void googleCheck(id).catch((err) => log.error({ check: id, err: String(err) }, "google check failed to start"));
});

/** The business's Google listing and reviews, read once: claimed by its state, so the event and the queued job never both read it. A
 *  runner that dies after the claim leaves it done with nothing read, which the page says as not read. */
export async function googleCheck(id: string) {
  const c = await db().updateTable("business_checks").set({ google_state: "done", google_at: new Date() }).where("id", "=", id).where("google_state", "=", "queued").returning(["id", "company_id", "site"]).executeTakeFirst();
  if (!c) return;
  const port = places();
  if (!port) { await db().updateTable("business_checks").set({ google_state: "no-key" }).where("id", "=", id).execute(); return; }
  const co = await db().selectFrom("companies").select(["name", "location"]).where("id", "=", c.company_id).executeTakeFirstOrThrow();
  try {
    const listing = ownListing(await port.find(placesQuery(co)), { name: co.name, site: c.site });
    const findings = googleFindings(listing, { name: co.name, site: c.site });
    await db().updateTable("business_checks").set({ google_state: listing ? "done" : "not-found", google: JSON.stringify({ listing, findings }), google_at: new Date() }).where("id", "=", id).execute();
  } catch (err) {
    log.warn({ check: id, err: String(err).slice(0, 300) }, "google listing not read");
    await db().updateTable("business_checks").set({ google_state: "failed", google_at: new Date() }).where("id", "=", id).execute();
  }
}
// started as soon as the scan is asked for, without holding the request: the queued copy is the backstop; a scan waited up to a minute for
// the cron at "4%" (client call 2026-11-24)
afterEvent("seo.scan_requested", "seo.scanNow", async (e) => {
  const id = String((e.data as { scanId?: unknown } | null)?.scanId ?? "");
  if (id) void runScan(id).catch((err) => log.error({ scan: id, err: String(err) }, "seo scan failed to start"));
});

/** One scan, run once: claimed atomically (the queued job and the start at once never both run it), each step kept on the row. */
export async function runScan(id: string) {
  const claimed = await db().updateTable("visibility_scans").set({ state: "running", step: 1, started_at: new Date() }).where("id", "=", id)
    .where((eb) => eb.or([eb("state", "=", "queued"), eb.and([eb("state", "=", "running"), eb("started_at", "<", new Date(Date.now() - STALE_MS))])]))
    .returningAll().executeTakeFirst();
  if (!claimed) return; // done, failed (the member asks again, with fresh credits), or another runner has it
  const s = claimed;
  try {
    const r = await fetchSite(s.site!, { certs: "report" }); // a bad certificate is a finding, not a failed scan (tester 2026-12-12)
    if (isChallenge(r.status, r.body)) throw new Error(BLOCKED);
    // an error page is not the site: its missing title or schema are not findings (GEO spec §4.3, audit 2026-11-27)
    if (r.status >= 400) throw new Error(`site answered ${r.status}`);
    await at(id, 2);
    // one slow answer may be a cold start or the network: a slow page is asked once more and the better time is the one said
    const again = r.reach.ms > SLOW_ANSWER_MS ? await fetchSite(s.site!, { certs: "report" }).catch(() => null) : null;
    const facts = { ...extract(r.status, r.body), reach: { ...r.reach, ms: Math.min(r.reach.ms, again && again.status < 400 ? again.reach.ms : Infinity) } };
    // the company's own website is held to its Pantara profile too: its name and its town (call 2026-12-07, business information)
    const co = await db().selectFrom("companies").select(["name", "location", "website"]).where("id", "=", s.company_id).executeTakeFirst();
    const own = [...checklist(facts), ...(co && isOwnSite(s.site!, co.website) ? ownerChecks(r.body, facts, co) : [])];
    await at(id, 3);
    // the markets the member named are checked too (item 35): until now they were asked for and never read
    const findings = [...own, ...geoFindings(facts, Array.isArray(s.markets) ? (s.markets as string[]) : [])];
    await at(id, 4);
    const proposed = propose(findings);
    const checks = findings.filter((f) => !f.note); // a note (a market that could not be placed) is no check, so no score
    const ai = await aiReadiness(s.site!, r.body);
    await db().updateTable("visibility_scans").set({ state: "done", findings: JSON.stringify({ facts, findings, ai, score: Math.round(100 * checks.filter((f) => f.ok).length / checks.length) }), proposed_jobs: JSON.stringify(proposed), done_at: new Date() }).where("id", "=", id).execute();
    await siteChecked(s.company_id, s.site, checks.filter((f) => !f.ok).length).catch((err) => log.warn({ scan: id, err: String(err) }, "rules not read")); // a project's Rules read it (Checklist 7)
    if (s.weekly) return await tellChange(s, findings); // a weekly check speaks only when something moved; its report is on the page
    // one mail, the branded report, in place of the notice's plain one (audit 2026-11-10: a scan sent both); the member's mail setting holds
    const bad = checks.filter((f) => !f.ok);
    const check = await db().selectFrom("business_checks").select("id").where("scan_id", "=", id).executeTakeFirst();
    const href = check ? `/seo/check/${check.id}` : "/seo/site"; // a business check's scan opens its check, which every plan reads (QA 15 Dec L3)
    await tx(async (t) => { await notify(t, { personId: s.requested_by, companyId: s.company_id, category: "system", kind: "seo.done", title: `Visibility scan of ${new URL(s.site!).hostname} is ready`, body: `${bad.length} findings, ${proposed.length} proposed job${proposed.length === 1 ? "" : "s"}.`, href,
      mail: { template: "seo-report", data: { href, site: new URL(s.site!).hostname, score: Math.round(100 * (checks.length - bad.length) / checks.length), passed: checks.length - bad.length, failed: bad.length, jobs: proposed.length, fixes: bad.slice(0, 8).map((f) => ({ says: f.says, fix: f.fix })) } } });
    });
  } catch (e) {
    // the member reads a sentence and a code to quote; the raw error is in the log and the fault (26 Q-3)
    // a site that is down, private or misspelt is the member's answer, not the platform's fault: only an unexplained failure is recorded
    const says = scanFailure(e);
    const code = says === SCAN_UNKNOWN ? await recordFault({ route: "job:seo.scan", message: `seo scan ${id} failed: ${String(e)}`, stack: e instanceof Error ? e.stack ?? null : null, personId: s.requested_by }) : null;
    await db().updateTable("visibility_scans").set({ state: "failed", error: code ? `${says} Fault ${code}.` : says, done_at: new Date() }).where("id", "=", id).execute();
    // a site that stopped answering is the news a weekly check is for; Pantara's own fault is not the site's
    if (s.weekly && !code) await tx(async (t) => notify(t, { personId: s.requested_by, companyId: s.company_id, category: "system", kind: "seo.site_changed", title: `This week's check of ${hostOf(s.site)} could not read the site`, body: says, href: "/seo/site" }));
    // a site that could not be read judges no Rule (Checklist Part 5 item 55.5); one that blocked the check is not down either
    if (!code) await siteChecked(s.company_id, s.site, null, (e as { message?: string })?.message === BLOCKED).catch((err) => log.warn({ scan: id, err: String(err) }, "rules not read"));
    // a scan that fails costs nothing: the credits it took come back once, however often the job retries
    if (s.credits > 0) await tx(async (t) => {
      const reason = `refund:visibility:${id}`;
      await sql`select pg_advisory_xact_lock(hashtext(${s.company_id}))`.execute(t); // the same lock as metered(): no call interleaves
      if (await t.selectFrom("credit_ledger").select("id").where("reason", "=", reason).executeTakeFirst()) return;
      // the running balance is the sum of the ledger, never the newest row's: two rows can share a timestamp (verify N4, 26 Q-16)
      const sum = await sql<{ bal: number }>`select coalesce(sum(delta), 0)::int as bal from credit_ledger where company_id = ${s.company_id}`.execute(t);
      await t.insertInto("credit_ledger").values({ id: uuidv7(), company_id: s.company_id, delta: s.credits, balance_after: (sum.rows[0]?.bal ?? 0) + s.credits, reason, engine_call_id: null }).execute();
    });
    log.warn({ scan: id, err: String(e).slice(0, 200) }, "seo scan failed; credits returned"); // the row holds the failure; the queue does not retry it
  }
}

/** A finished check, for the Rules on its website (projects/events.ts checkRules): how many checks failed, or null when the site could not be
 *  read; `blocked` when a bot-protection page answered for it (couldn't read, not down). */
async function siteChecked(companyId: string, site: string | null, problems: number | null, blocked = false) {
  if (site) await tx((t) => emitEvent(t, null, { name: "seo.site_checked", subjectType: "company", subjectId: companyId, data: { companyId, host: hostOf(site), problems, ...(blocked && { blocked }) } }));
}

/** A finished weekly check against the site's last finished one before it: told when a check broke or came right, quiet otherwise. */
async function tellChange(s: { id: string; site: string | null; company_id: string; requested_by: string; created_at: Date }, now: Finding[]) {
  const before = await db().selectFrom("visibility_scans").select("findings").where("company_id", "=", s.company_id).where("site", "=", s.site).where("id", "!=", s.id)
    .where("state", "=", "done").where("created_at", "<=", s.created_at).orderBy("created_at", "desc").limit(1).executeTakeFirst();
  const was = (before?.findings as { findings?: Finding[] } | null)?.findings;
  const n = was ? changeNotice(hostOf(s.site), changeOf(was, now)) : null;
  if (n) await tx(async (t) => notify(t, { personId: s.requested_by, companyId: s.company_id, category: "system", kind: "seo.site_changed", ...n, href: "/seo/site" }));
}

// A site checked again every week (seo.watchSite; client call 2026-12-07): each due site gets a scan as its member's, free as any scan on
// House. It ends when that member has left the company, and when the plan no longer has scans (they are told once).
export async function runWatches(now = new Date()) {
  const due = await db().selectFrom("site_watches").select(["company_id", "site"]).where("next_at", "<=", now).orderBy("next_at").limit(50).execute();
  for (const d of due) await tx(async (t) => {
    const w = await t.selectFrom("site_watches").selectAll().where("company_id", "=", d.company_id).where("site", "=", d.site).where("next_at", "<=", now).forUpdate().skipLocked().executeTakeFirst();
    if (!w) return; // another runner has it, or it was moved
    const end = () => t.deleteFrom("site_watches").where("company_id", "=", w.company_id).where("site", "=", w.site).execute();
    const member = await t.selectFrom("memberships").select("id").where("company_id", "=", w.company_id).where("person_id", "=", w.person_id).where("removed_at", "is", null).executeTakeFirst();
    if (!member) { await end(); return; }
    const plan = await planFor(t, w.company_id);
    if (!plan.features.seo_scan) {
      await end();
      await notify(t, { personId: w.person_id, companyId: w.company_id, category: "system", kind: "seo.watch_ended", title: `${hostOf(w.site)} is no longer checked every week`, body: `Weekly site checks are part of House, and your company is on ${plan.name}.`, href: "/premium#plan-house" });
      return;
    }
    await t.updateTable("site_watches").set({ next_at: new Date(now.getTime() + WATCH_MS) }).where("company_id", "=", w.company_id).where("site", "=", w.site).execute();
    // a check of this site that finished within its window is this week's: read again, never run again (Checklist Part 5 item 65)
    const fresh = await t.selectFrom("visibility_scans").select("id").where("company_id", "=", w.company_id).where("site", "=", w.site).where("state", "=", "done").where("done_at", ">=", reuseSince("website", now)).executeTakeFirst();
    if (fresh) { log.info({ company: w.company_id, scan: fresh.id }, "weekly site check reused a fresh one"); return; }
    const id = uuidv7();
    await t.insertInto("visibility_scans").values({ id, company_id: w.company_id, requested_by: w.person_id, markets: JSON.stringify(w.markets), site: w.site, credits: 0, weekly: true }).execute();
    await enqueue("seo.scan", { scanId: id }, { tx: t });
  });
  return due.length;
}
registerJob("seo.watch", async () => { await runWatches(); });

// AI answers (GEO spec §9-13): asked a few at a time, each metered and kept raw; a failure stays a failure, never an absent brand.
const AI_BATCH = 6;
const AI_STALE_MS = 5 * 60_000;
registerJob("seo.aiRun", async (payload) => runAnswersBatch(String(payload.runId)));
afterEvent("seo.ai_run_requested", "seo.aiRunNow", async (e) => {
  const id = String((e.data as { runId?: unknown } | null)?.runId ?? "");
  if (id) void runAnswersBatch(id).catch((err) => log.error({ run: id, err: String(err) }, "ai answers run failed to start"));
});

async function refundAsk(companyId: string, observationId: string, credits: number, callId: string | null) {
  if (credits <= 0) return;
  await tx(async (t) => {
    const reason = `refund:ai_visibility:${observationId}`;
    await sql`select pg_advisory_xact_lock(hashtext(${companyId}))`.execute(t);
    if (await t.selectFrom("credit_ledger").select("id").where("reason", "=", reason).executeTakeFirst()) return;
    const sum = await sql<{ bal: number }>`select coalesce(sum(delta), 0)::int as bal from credit_ledger where company_id = ${companyId}`.execute(t);
    await t.insertInto("credit_ledger").values({ id: uuidv7(), company_id: companyId, delta: credits, balance_after: (sum.rows[0]?.bal ?? 0) + credits, reason, engine_call_id: callId }).execute();
  });
}

/** The classifier's reading of a kept answer (GEO spec §32): validated item by item and stored with its version. It never fails the answer:
 *  when the classifier is off, errors or times out, the answer stays counted by the rules and the recommendation figures leave it out. */
async function assessAnswer(companyId: string, personId: string, observationId: string, prompt: string, answer: string, brands: { id: string; name: string; aliases: string[]; isTarget?: boolean }[], namedByRules: Set<string>, projectId: string, free = false) {
  try {
    const eng = await engine();
    if (!eng.assess || !brands.length) return;
    const facts = (await db().selectFrom("ai_vis_projects").select("facts").where("id", "=", projectId).executeTakeFirst())?.facts ?? null;
    const targetId = brands.find((b) => b.isTarget)?.id ?? null;
    const m = await metered({ companyId, personId }, AI_ASSESS_CALL, { observationId }, (signal) => eng.assess!({ prompt, answer, brands, facts, targetId, signal }), 45_000, free ? 0 : 1);
    const r = m.result;
    if (r.outcome !== "answered") { log.warn({ observation: observationId, reason: r.reason }, "ai answer not assessed"); return; }
    const checked = validateAssessment(answer, r.items, brands.map((b) => b.id), namedByRules);
    await db().insertInto("ai_vis_assessments").values(checked.map((c) => ({ observation_id: observationId, brand_id: c.brandId, classifier: r.version.slice(0, 120), present: c.present,
      recommendation_rank: c.rank !== null && c.rank >= 1 && c.rank <= 50 ? c.rank : null, recommendation_strength: c.strength, brand_tone: c.brandTone, recommendation_tone: c.recTone,
      evidence: c.evidence.slice(0, 400), valid: c.valid, flags: c.flags }))).onConflict((oc) => oc.doNothing()).execute();
    // what the answer says about the business (spec §21), only where it names it, each claim's quote checked against the answer
    const claims = targetId && checked.find((c) => c.brandId === targetId)?.present ? validateClaims(answer, r.claims ?? [], !!facts?.trim()) : [];
    if (claims.length) await db().insertInto("ai_vis_claims").values(claims.map((c) => ({ id: uuidv7(), observation_id: observationId, classifier: r.version.slice(0, 120), topic: c.topic, claim: c.claim.slice(0, 300), evidence: c.evidence.slice(0, 400), accuracy: c.accuracy, valid: c.valid }))).execute();
  } catch (e) { log.warn({ observation: observationId, err: String(e).slice(0, 200) }, "ai answer not assessed"); }
}

/** The AI-readiness part of a scan (GEO spec §19.2-19.5): robots.txt read per crawler, llms.txt and sitemap.xml looked for, the page's
 *  JSON-LD types. A file the scan could not fetch is null, so every check on it reads "not tested", never a fail (§4.3). Not in the score. */
async function aiReadiness(site: string, html: string) {
  const at = (path: string) => new URL(path, site).toString();
  const read = async (path: string): Promise<{ found: boolean; body: string } | null> => {
    try { const r = await fetchSite(at(path), { certs: "report" }); return r.status === 404 || r.status === 410 ? { found: false, body: "" } : r.status < 400 ? { found: true, body: r.body } : null; } catch { return null; }
  };
  const [robots, llms, sitemap] = await Promise.all([read("/robots.txt"), read("/llms.txt"), read("/sitemap.xml")]);
  const robotsText = robots === null ? null : robots.found ? robots.body : "";
  return { crawlers: crawlerAccess(robotsText), robots: robots === null ? "not_tested" : robots.found ? "read" : "none",
    llmsTxt: llms === null ? null : llms.found, sitemap: sitemap === null ? null : sitemap.found || /^\s*sitemap:/im.test(robotsText ?? ""), jsonLd: jsonLdTypes(html) };
}

/** One observation claimed at a time (the queued job and the start at once never both ask it); the run closes when none is left. */
/** A try that hit a rate limit, a server error or a timeout (spec §39): asked again after 30 seconds, then 2 minutes, at most twice; never
 *  for an answer that came back, which is a measurement however it reads. */
export const RETRYABLE = /^(http_(429|5\d\d)|timeout|error)$/;
export const RETRY_AFTER_MS = [30_000, 120_000];
async function askAgain(id: string, attempts: number, why: string): Promise<boolean> {
  if (attempts >= RETRY_AFTER_MS.length) return false;
  await db().updateTable("ai_vis_observations").set({ status: "queued", attempts: attempts + 1, retry_at: new Date(Date.now() + RETRY_AFTER_MS[attempts]!), started_at: null, error_code: why.slice(0, 60) }).where("id", "=", id).execute();
  return true;
}

export async function runAnswersBatch(runId: string) {
  const run = await db().updateTable("ai_vis_runs").set({ state: "running" }).where("id", "=", runId).where("state", "in", ["queued", "running"]).returningAll().executeTakeFirst();
  if (!run) return;
  const eng = await engine();
  // an ask left running by a runner that died may already be charged: it fails as interrupted, never asked (and charged) twice (review 2026-11-27)
  const lost = await db().updateTable("ai_vis_observations").set({ status: "failed", error_code: "interrupted", completed_at: new Date() }).where("run_id", "=", runId).where("status", "=", "running").where("started_at", "<", new Date(Date.now() - AI_STALE_MS)).returning("id").execute();
  // its charge cannot be told apart from the ledger, so its price comes back once: the notice says failed answers cost nothing (review 2026-11-27)
  if (lost.length && !run.free) { const price = await priceFor(db(), run.company_id, AI_VIS_CALL); for (const l of lost) await refundAsk(run.company_id, l.id, price, null); }
  for (let i = 0; i < AI_BATCH; i++) {
    const o = await db().updateTable("ai_vis_observations").set({ status: "running", started_at: new Date() })
      .where("id", "=", (eb) => eb.selectFrom("ai_vis_observations").select("id").where("run_id", "=", runId)
        .where("status", "=", "queued").where((w) => w.or([w("retry_at", "is", null), w("retry_at", "<=", sql<Date>`now()`)]))
        .orderBy("id").limit(1).forUpdate().skipLocked())
      .returningAll().executeTakeFirst();
    if (!o) break;
    const v = await db().selectFrom("ai_vis_prompt_versions").select("text").where("id", "=", o.prompt_version_id).executeTakeFirstOrThrow();
    const started = Date.now();
    let m: Metered<ObserveResult>;
    try {
      if (!eng.observe) throw new Refused("No AI model is connected.", "no-model");
      m = await metered({ companyId: run.company_id, personId: run.requested_by }, AI_VIS_CALL, { model: o.model, prompt: v.text }, (signal) => eng.observe!({ model: o.model, prompt: v.text, signal }), 90_000, run.free ? 0 : 1);
    } catch (e) {
      const code = e instanceof Refused ? e.code : "error";
      if (!(e instanceof Refused) && (await askAgain(o.id, o.attempts, "timeout"))) continue; // a timeout or a dropped call is tried again
      await db().updateTable("ai_vis_observations").set({ status: "failed", error_code: code, completed_at: new Date() }).where("id", "=", o.id).execute();
      if (!(e instanceof Refused)) { log.error({ run: runId, err: String(e).slice(0, 300) }, "ai answer failed"); continue; }
      // out of credits or no model: every answer still waiting fails with that code too, and the run says why (one blip fails one answer)
      await db().updateTable("ai_vis_observations").set({ status: "failed", error_code: code, completed_at: new Date() }).where("run_id", "=", runId).where("status", "=", "queued").execute();
      break;
    }
    const r = m.result;
    if (r.outcome !== "answered") {
      if (RETRYABLE.test(r.reason) && (await askAgain(o.id, o.attempts, r.reason))) continue; // the failed try's credit came back (metered)
      await db().updateTable("ai_vis_observations").set({ status: "failed", error_code: r.reason.slice(0, 60), engine_call_id: m.callId, latency_ms: Date.now() - started, completed_at: new Date() }).where("id", "=", o.id).execute();
      continue;
    }
    const brands = (await db().selectFrom("ai_vis_brands").select(["id", "name", "is_target", "aliases", "domains"]).where("project_id", "=", run.project_id).where("active", "=", true).execute())
      .map((b) => ({ id: b.id, name: b.name, isTarget: b.is_target, aliases: b.aliases, domains: b.domains }));
    const found = findMentions(r.text, brands);
    const cite = (role: "visible_citation" | "retrieved_source", list: { url: string; title: string | null }[]) =>
      list.filter((c, k) => list.findIndex((d) => d.url === c.url) === k).slice(0, 20).map((c, k) => ({ observation_id: o.id, role, position: k + 1, url: c.url.slice(0, 2000), domain: domainOf(c.url) ?? "", title: c.title?.slice(0, 300) ?? null }));
    try { await tx(async (t) => {
      await t.updateTable("ai_vis_observations").set({ status: "completed", answer_text: r.text, raw: JSON.stringify(r.raw ?? null), engine_call_id: m.callId, latency_ms: Date.now() - started, completed_at: new Date() }).where("id", "=", o.id).execute();
      const cites = [...cite("visible_citation", r.citations), ...cite("retrieved_source", r.retrieved)];
      if (cites.length) await t.insertInto("ai_vis_citations").values(cites).onConflict((oc) => oc.doNothing()).execute();
      if (found.length) await t.insertInto("ai_vis_mentions").values(found.map((f) => ({ id: uuidv7(), observation_id: o.id, brand_id: f.brandId, matched_text: f.matched.slice(0, 200), start_offset: f.start, end_offset: f.end, match_type: f.matchType, mention_order: f.order, list_rank: f.listRank, classifier_version: run.classifier_version }))).execute();
    }); await assessAnswer(run.company_id, run.requested_by, o.id, v.text, r.text, brands, new Set(found.map((f) => f.brandId)), run.project_id, run.free); } catch (e) {
      // an answer paid for but not kept is failed, and its credit comes back once: it is never asked (and charged) again (review 2026-11-27)
      log.error({ run: runId, observation: o.id, err: String(e).slice(0, 300) }, "ai answer not kept");
      await db().updateTable("ai_vis_observations").set({ status: "failed", error_code: "not-kept", engine_call_id: m.callId, completed_at: new Date() }).where("id", "=", o.id).execute();
      await refundAsk(run.company_id, o.id, m.credits, m.callId);
    }
  }
  const left = await db().selectFrom("ai_vis_observations").select(["status", sql<number>`count(*)::int`.as("n")]).where("run_id", "=", runId).groupBy("status").execute();
  const n = (s: string) => left.find((x) => x.status === s)?.n ?? 0;
  if (n("queued") + n("running")) {
    // answers held back for a retry: come back when the soonest is due, not in a loop
    const next = await db().selectFrom("ai_vis_observations").select(sql<Date | null>`min(retry_at)`.as("at")).where("run_id", "=", runId).where("status", "=", "queued").executeTakeFirst();
    const ready = await db().selectFrom("ai_vis_observations").select("id").where("run_id", "=", runId).where("status", "in", ["queued", "running"]).where((w) => w.or([w("retry_at", "is", null), w("retry_at", "<=", sql<Date>`now()`)])).executeTakeFirst();
    await enqueue("seo.aiRun", { runId }, ready || !next?.at ? {} : { runAt: new Date(next.at) });
    return;
  }
  const state = !n("completed") ? "failed" : n("failed") ? "partial" : "done";
  // the run's headline figures frozen as it closes (spec §34 report snapshot): trends read these, never a recomputation that a later
  // classifier or brand edit would change
  const read = await closingRead(runId, run.company_id).catch(() => null);
  const figures = read?.figures ?? null;
  const frozen = await db().selectFrom("ai_vis_runs as r").innerJoin("ai_vis_brands as b", (j) => j.onRef("b.project_id", "=", "r.project_id").onRef("b.company_id", "=", "r.company_id"))
    .select(["b.id", "b.name", "b.is_target", "b.domains", "b.active"]).where("r.id", "=", runId).execute();
  const closed = await db().updateTable("ai_vis_runs").set({ state, done_at: new Date(), figures: figures ? JSON.stringify(figures) : null, brands: JSON.stringify(frozen) }).where("id", "=", runId).where("state", "=", "running").returning("id").executeTakeFirst();
  // the share of answers that name the business, for the Rules on its website (Checklist 7); none while the engines failed (spec §42)
  const vis = figures?.visibility, named = vis && (vis.type === "measured" || vis.type === "derived") && vis.value !== null && (read?.completion ?? 1) >= 0.8 ? vis.value : null;
  if (closed && state !== "failed") await tx((t) => emitEvent(t, null, { name: "seo.ai_checked", subjectType: "company", subjectId: run.company_id, data: { companyId: run.company_id, runId, visibility: named,
    domains: frozen.filter((b) => b.is_target && b.active).flatMap((b) => (Array.isArray(b.domains) ? (b.domains as string[]) : [])) } }))
    .catch((err) => log.warn({ run: runId, err: String(err) }, "rules not read")); // a Rule that fails never stops the run being told
  if (closed) await tx(async (t) => notify(t, { personId: run.requested_by, companyId: run.company_id, category: "system", kind: "seo.ai_run_done",
    title: state === "failed" ? "No AI answers came back" : `AI answers are in: ${n("completed")} answered${n("failed") ? `, ${n("failed")} failed` : ""}`,
    body: state === "failed" ? "Nothing was charged for the answers that failed." : "Open them to see where your business is named, and the pages the engines cited.", href: `/seo/ai?run=${runId}` }));
  // what moved since the last run on the same prompts (spec §28): only real moves, never during an outage; one notice listing them
  const alerts = [...(closed && read?.figures && read.previous ? alertsOf(read.previous, read.figures, { volatility: read.volatility, completion: read.completion, names: read.names }) : []),
    ...(closed && read ? findingsAlertsOf({ completion: read.completion, ...read.findings }) : [])];
  if (alerts.length) await tx(async (t) => notify(t, { personId: run.requested_by, companyId: run.company_id, category: "system", kind: "seo.ai_alert",
    title: alerts.some((x) => x.severity === "warning") ? "Your AI answers moved" : "Your AI answers improved", body: `${alerts.map((x) => x.says).join(" ")} Compared with the last run on the same prompts, beyond its normal variation.`, href: `/seo/ai?run=${runId}` }));
}

// AI answers asked again every week (seo.setWeekly; questions-2026-11-27 §15, design/31 G12): each due company's run starts as one its member
// started, through the same checks (startRun); one that cannot run is skipped this week and the member is told why, never charged.
// The member who switched it on and has since left the company ends it.
export async function runWeekly(now = new Date()) {
  const due = await db().selectFrom("ai_vis_schedules").select(["company_id", "project_id", "person_id", "repeats"]).where("next_at", "<=", now).orderBy("next_at").limit(50).execute();
  for (const s of due) {
    const next = new Date(now.getTime() + WEEK_MS);
    // asked before the run starts, never during one (Checklist 43.4): past 80% of the month's credits with no top-up allowed, this week waits
    const gate = await switchGate(s.company_id, "ai_answers", now);
    await tx(async (t) => {
      const row = await t.selectFrom("ai_vis_schedules").select("next_at").where("project_id", "=", s.project_id).where("next_at", "<=", now).forUpdate().skipLocked().executeTakeFirst();
      if (!row) return; // another runner has it, or it was moved
      const member = await t.selectFrom("memberships").select("id").where("company_id", "=", s.company_id).where("person_id", "=", s.person_id).where("removed_at", "is", null).executeTakeFirst();
      if (!member) { await t.deleteFrom("ai_vis_schedules").where("project_id", "=", s.project_id).execute(); return; }
      await t.updateTable("ai_vis_schedules").set({ next_at: next }).where("project_id", "=", s.project_id).execute();
      // answers asked within their window are this week's: no credits are spent on asking again (Checklist Part 5 item 65)
      const fresh = await t.selectFrom("ai_vis_runs").select("id").where("company_id", "=", s.company_id).where("project_id", "=", s.project_id).where("state", "=", "done").where("done_at", ">=", reuseSince("aiAnswers", now)).executeTakeFirst();
      if (fresh) { log.info({ company: s.company_id, run: fresh.id }, "weekly ai answers reused a fresh run"); return; }
      if (!gate.ok) {
        await notify(t, { personId: s.person_id, companyId: s.company_id, category: "system", kind: "seo.weekly_skipped", title: "This week's AI answers did not run", body: `${gate.why} Nothing was charged; it tries again next week.`, href: `/seo/ai?p=${s.project_id}` });
        return;
      }
      try {
        await sql`savepoint weekly`.execute(t);
        const r = await startRun(t, s.company_id, s.person_id, s.repeats, s.project_id);
        await sql`release savepoint weekly`.execute(t);
        log.info({ company: s.company_id, run: r.id }, "weekly ai answers started");
      } catch (e) {
        await sql`rollback to savepoint weekly`.execute(t);
        if (!(e instanceof Refused)) throw e;
        await notify(t, { personId: s.person_id, companyId: s.company_id, category: "system", kind: "seo.weekly_skipped", title: "This week's AI answers did not run",
          body: `${e.message} Nothing was charged; it tries again next week, or ask now from the page.`, href: `/seo/ai?p=${s.project_id}` });
      }
    });
  }
  return due.length;
}
registerJob("seo.weekly", async () => { await runWeekly(); });

// ── First-party outcome data (GEO spec §9.6, §26): the company's Search Console and GA4, read once a day ──────────────────────────────
// A sync reads the whole window and replaces it in one transaction, so a day Google revises is read again and a sync run twice is the
// same. Google's refusal is kept on the link in plain words (the page shows it); a lost token marks the link to reconnect.
const FP_CHUNK = 2000;
const asDay = (d: string) => sql<Date>`${d}::date`;
const fpSays = (e: unknown) => e instanceof GoogleDataRefused
  ? e.status === 403 ? "Google refused (403): the Search Console or Analytics API is not switched on for Pantara's Google project, or this Google account lost access to the site or property."
    : e.status === 404 ? "Google could not find the chosen site or property (404): choose it again." : `Google refused the read (${e.status}). Pantara tries again tomorrow.`
  : "Google did not answer in time. Pantara tries again tomorrow.";

export async function syncFirstParty(companyId: string, now = new Date()): Promise<"synced" | "none" | "reconnect" | "failed"> {
  const link = await db().selectFrom("seo_google_links").select(["gsc_site", "ga4_property", "updated_at"]).where("company_id", "=", companyId).executeTakeFirst();
  if (!link || (!link.gsc_site && !link.ga4_property)) return "none";
  const port = googleDataPort();
  const access = await googleDataAccess(companyId);
  if (!port || !access.ok) return access.ok || access.why !== "reconnect" ? "none" : "reconnect";
  const w = syncWindow(now);
  const asked = new Date();
  let rows: FirstPartyRow[] = [];
  const capped: string[] = [];
  try {
    if (link.gsc_site) {
      const ai = await port.gsc(access.token, link.gsc_site, { start: w.aiStart, end: w.end, dims: ["date", "page", "country", "device"], scope: "generativeAi" });
      const all = await port.gsc(access.token, link.gsc_site, { start: w.start, end: w.end, dims: ["date"], scope: "overall" });
      if (ai.capped) capped.push("Search Console");
      rows = rows.concat(gscRows("google_ai", ai.rows), gscRows("google_all", all.rows));
    }
    if (link.ga4_property) {
      const g = await port.ga4(access.token, link.ga4_property, { start: w.start, end: w.end, sourceRegex: AI_SOURCE_FILTER });
      if (g.capped) capped.push("Analytics");
      rows = rows.concat(ga4Rows(g.rows, g.currency));
    }
  } catch (e) {
    if (e instanceof GoogleAuthLost) { await markDataReconnect(companyId, asked); return "reconnect"; }
    log.warn({ company: companyId, err: String(e) }, "first-party sync failed");
    await db().updateTable("seo_google_links").set({ sync_says: fpSays(e) }).where("company_id", "=", companyId).execute();
    return "failed";
  }
  await tx(async (t) => {
    // the link as it is now: a site or property changed while Google was read is left for the next sync
    const now2 = await t.selectFrom("seo_google_links").select(["gsc_site", "ga4_property"]).where("company_id", "=", companyId).forUpdate().executeTakeFirst();
    if (!now2 || now2.gsc_site !== link.gsc_site || now2.ga4_property !== link.ga4_property) return;
    const sets = [...(link.gsc_site ? ["google_ai", "google_all"] as const : []), ...(link.ga4_property ? ["ai_referral"] as const : [])];
    await t.deleteFrom("seo_first_party").where("company_id", "=", companyId).where("dataset", "in", sets).where("day", ">=", asDay(w.start)).where("day", "<=", asDay(w.end)).execute();
    for (let i = 0; i < rows.length; i += FP_CHUNK)
      await t.insertInto("seo_first_party").values(rows.slice(i, i + FP_CHUNK).map((r) => ({ id: uuidv7(), company_id: companyId, ...r }))).execute();
    await t.updateTable("seo_google_links").set({ synced_at: new Date(), sync_says: capped.length ? `${capped.join(" and ")} had more rows than Pantara keeps a day (${GSC_MAX_ROWS.toLocaleString("en-GB")}); the smallest pages are left out.` : null }).where("company_id", "=", companyId).execute();
  });
  return "synced";
}
registerJob("seo.firstPartySync", async (payload) => { await syncFirstParty(String(payload.companyId)); });

/** Every company with a live link and something chosen, once a day; each in turn, so one slow Google answer delays only its own. */
export async function syncAllFirstParty(): Promise<number> {
  if (!googleDataPort()) return 0;
  const due = await db().selectFrom("seo_google_links").select("company_id").where("state", "=", "live")
    .where((eb) => eb.or([eb("gsc_site", "is not", null), eb("ga4_property", "is not", null)])).execute();
  for (const d of due) await syncFirstParty(d.company_id).catch((e) => log.error({ company: d.company_id, err: String(e) }, "first-party sync crashed"));
  return due.length;
}
registerJob("seo.firstPartyDaily", async () => { await syncAllFirstParty(); });
