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
import { queueMail } from "@/core/ports/mailer";
import "./mail";

registerJob("seo.scan", async (payload) => {
  const id = String(payload.scanId);
  const s = await db().selectFrom("visibility_scans").selectAll().where("id", "=", id).executeTakeFirst();
  if (!s || s.state === "done" || s.state === "failed") return; // a failed scan stays failed: the member asks again, with fresh credits
  await db().updateTable("visibility_scans").set({ state: "running" }).where("id", "=", id).execute();
  try {
    const r = await fetchSite(s.site!);
    const facts = extract(r.status, r.body);
    // the markets the member named are checked too (item 35): until now they were asked for and never read
    const findings = [...checklist(facts), ...geoFindings(facts, Array.isArray(s.markets) ? (s.markets as string[]) : [])];
    const proposed = propose(findings);
    const checks = findings.filter((f) => !f.note); // a note (a market that could not be placed) is no check, so no score
    await db().updateTable("visibility_scans").set({ state: "done", findings: JSON.stringify({ facts, findings, score: Math.round(100 * checks.filter((f) => f.ok).length / checks.length) }), proposed_jobs: JSON.stringify(proposed), done_at: new Date() }).where("id", "=", id).execute();
    await tx(async (t) => { await notify(t, { personId: s.requested_by, companyId: s.company_id, category: "system", kind: "seo.done", title: `Visibility scan of ${new URL(s.site!).hostname} is ready`, body: `${checks.filter((f) => !f.ok).length} findings, ${proposed.length} proposed job${proposed.length === 1 ? "" : "s"}.`, href: "/seo" });
      const pref = await t.selectFrom("notification_prefs").select("email").where("person_id", "=", s.requested_by).where("category", "=", "system").executeTakeFirst();
      const person = (pref?.email ?? "each") === "each" ? await t.selectFrom("persons").select("email").where("id", "=", s.requested_by).executeTakeFirst() : undefined;
      const bad = checks.filter((f) => !f.ok);
      if (person) await queueMail(t, { to: person.email, template: "seo-report", data: { site: new URL(s.site!).hostname, score: Math.round(100 * (checks.length - bad.length) / checks.length), passed: checks.length - bad.length, failed: bad.length, jobs: proposed.length, fixes: bad.slice(0, 8).map((f) => ({ says: f.says, fix: f.fix })) } });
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
});
