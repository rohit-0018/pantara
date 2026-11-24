// seo.scan job: fetch, extract, check, propose; a failure is stored plainly, never a zero.
import { registerJob } from "@/core/jobs";
import { db, tx } from "@/core/db/client";
import { notify } from "@/core/notify";
import { uuidv7 } from "@/core/ids";
import { log } from "@/core/log";
import { sql } from "kysely";
import { recordFault } from "@/core/faults";
import { fetchSite, extract, checklist, propose, scanFailure, SCAN_UNKNOWN } from "./analyse";
import { geoFindings } from "./geo";
import "./mail";
import { afterEvent } from "@/core/events";

/** A scan left running this long by a runner that died is claimed again. */
const STALE_MS = 5 * 60_000;
/** The step a scan is on, as the page shows it (report.ts LOAD_STEPS): kept on the row as the work moves (client call 2026-11-24). */
const at = (id: string, step: number) => db().updateTable("visibility_scans").set({ step }).where("id", "=", id).where("state", "=", "running").execute();

registerJob("seo.scan", async (payload) => runScan(String(payload.scanId)));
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
    const r = await fetchSite(s.site!);
    await at(id, 2);
    const facts = extract(r.status, r.body);
    const own = checklist(facts);
    await at(id, 3);
    // the markets the member named are checked too (item 35): until now they were asked for and never read
    const findings = [...own, ...geoFindings(facts, Array.isArray(s.markets) ? (s.markets as string[]) : [])];
    await at(id, 4);
    const proposed = propose(findings);
    const checks = findings.filter((f) => !f.note); // a note (a market that could not be placed) is no check, so no score
    await db().updateTable("visibility_scans").set({ state: "done", findings: JSON.stringify({ facts, findings, score: Math.round(100 * checks.filter((f) => f.ok).length / checks.length) }), proposed_jobs: JSON.stringify(proposed), done_at: new Date() }).where("id", "=", id).execute();
    // one mail, the branded report, in place of the notice's plain one (audit 2026-11-10: a scan sent both); the member's mail setting holds
    const bad = checks.filter((f) => !f.ok);
    await tx(async (t) => { await notify(t, { personId: s.requested_by, companyId: s.company_id, category: "system", kind: "seo.done", title: `Visibility scan of ${new URL(s.site!).hostname} is ready`, body: `${bad.length} findings, ${proposed.length} proposed job${proposed.length === 1 ? "" : "s"}.`, href: "/seo/site",
      mail: { template: "seo-report", data: { site: new URL(s.site!).hostname, score: Math.round(100 * (checks.length - bad.length) / checks.length), passed: checks.length - bad.length, failed: bad.length, jobs: proposed.length, fixes: bad.slice(0, 8).map((f) => ({ says: f.says, fix: f.fix })) } } });
    });
  } catch (e) {
    // the member reads a sentence and a code to quote; the raw error is in the log and the fault (26 Q-3)
    // a site that is down, private or misspelt is the member's answer, not the platform's fault: only an unexplained failure is recorded
    const says = scanFailure(e);
    const code = says === SCAN_UNKNOWN ? await recordFault({ route: "job:seo.scan", message: `seo scan ${id} failed: ${String(e)}`, stack: e instanceof Error ? e.stack ?? null : null, personId: s.requested_by }) : null;
    await db().updateTable("visibility_scans").set({ state: "failed", error: code ? `${says} Fault ${code}.` : says, done_at: new Date() }).where("id", "=", id).execute();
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
