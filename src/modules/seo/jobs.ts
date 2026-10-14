// seo.scan job: fetch, extract, check, propose; a failure is stored plainly, never a zero.
import { registerJob } from "@/core/jobs";
import { db, tx } from "@/core/db/client";
import { notify } from "@/core/notify";
import { uuidv7 } from "@/core/ids";
import { log } from "@/core/log";
import { fetchSite, extract, checklist, propose } from "./analyse";

registerJob("seo.scan", async (payload) => {
  const id = String(payload.scanId);
  const s = await db().selectFrom("visibility_scans").selectAll().where("id", "=", id).executeTakeFirst();
  if (!s || s.state === "done" || s.state === "failed") return; // a failed scan stays failed: the member asks again, with fresh credits
  await db().updateTable("visibility_scans").set({ state: "running" }).where("id", "=", id).execute();
  try {
    const r = await fetchSite(s.site!);
    const facts = extract(r.status, r.body);
    const findings = checklist(facts);
    const proposed = propose(findings);
    await db().updateTable("visibility_scans").set({ state: "done", findings: JSON.stringify({ facts, findings, score: Math.round(100 * findings.filter((f) => f.ok).length / findings.length) }), proposed_jobs: JSON.stringify(proposed), done_at: new Date() }).where("id", "=", id).execute();
    await tx((t) => notify(t, { personId: s.requested_by, companyId: s.company_id, category: "system", kind: "seo.done", title: `Visibility scan of ${new URL(s.site!).hostname} is ready`, body: `${findings.filter((f) => !f.ok).length} findings, ${proposed.length} proposed job${proposed.length === 1 ? "" : "s"}.`, href: "/seo" }));
  } catch (e) {
    await db().updateTable("visibility_scans").set({ state: "failed", error: String(e).slice(0, 500), done_at: new Date() }).where("id", "=", id).execute();
    // a scan that fails costs nothing: the credits it took come back once, however often the job retries
    if (s.credits > 0) await tx(async (t) => {
      const reason = `refund:visibility:${id}`;
      if (await t.selectFrom("credit_ledger").select("id").where("reason", "=", reason).executeTakeFirst()) return;
      const last = await t.selectFrom("credit_ledger").select("balance_after").where("company_id", "=", s.company_id).orderBy("at", "desc").limit(1).executeTakeFirst();
      await t.insertInto("credit_ledger").values({ id: uuidv7(), company_id: s.company_id, delta: s.credits, balance_after: (last?.balance_after ?? 0) + s.credits, reason, engine_call_id: null }).execute();
    });
    log.warn({ scan: id, err: String(e).slice(0, 200) }, "seo scan failed; credits returned"); // the row holds the failure; the queue does not retry it
  }
});
