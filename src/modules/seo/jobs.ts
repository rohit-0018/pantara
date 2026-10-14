// seo.scan job: fetch, extract, check, propose; a failure is stored plainly, never a zero.
import { registerJob } from "@/core/jobs";
import { db, tx } from "@/core/db/client";
import { notify } from "@/core/notify";
import { fetchSite, extract, checklist, propose } from "./analyse";

registerJob("seo.scan", async (payload) => {
  const id = String(payload.scanId);
  const s = await db().selectFrom("visibility_scans").selectAll().where("id", "=", id).executeTakeFirst();
  if (!s || s.state === "done") return;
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
    throw e;
  }
});
