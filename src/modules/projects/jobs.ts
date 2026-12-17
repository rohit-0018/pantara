// projects.readDocument: a project's document read once, in the background. A text file is kept as it is (up to DIGEST_CHARS); a PDF is
// read by the model for 5 credits and its facts kept, never invented. No model, no credits, or an unreadable file: the document stays,
// marked unread with the reason, and costs nothing (metered refunds anything not answered).
import { registerJob } from "@/core/jobs";
import { uuidv7 } from "@/core/ids";
import { db, tx, type Tx } from "@/core/db/client";
import { readStored } from "@/core/files";
import { engine, metered, creditPrice } from "@/core/ports/engine";
import { Refused } from "@/core/errors";
import { notify } from "@/core/notify";
import { log } from "@/core/log";
import { READ_KIND } from "./acts/documents";
import { OWN_KEY_FAILED, OWN_KEY_CHECK } from "@/core/engine/keys";
import { ideasFromScan } from "./ideas";
import { nextPeriod, repeatRows, type RepeatRow } from "./repeat";

export const DIGEST_CHARS = 6000;
export const READ_SYSTEM = "You read one document a company attached to its project on Pantara, a work marketplace. Write down the facts someone planning the project's work needs: what the business or project is, its figures (money, dates, sizes, locations), its constraints and anything already decided. Plain sentences or short lines, at most 300 words, no headings, no advice. Use only what the document says; if it cannot be read, answer exactly UNREADABLE.";

registerJob("projects.readDocument", async (payload) => {
  const id = String(payload.documentId);
  const d = await db().selectFrom("project_documents as d").innerJoin("files as f", "f.id", "d.file_id").innerJoin("projects as p", "p.id", "d.project_id")
    .select(["d.id", "d.name", "d.kind", "d.state", "d.added_by_person_id", "d.credits", "p.company_id", "p.code", "p.title", "f.storage_key", "f.sealed"]).where("d.id", "=", id).executeTakeFirst();
  if (!d || d.state !== "reading") return;
  const done = async (state: "read" | "unread", set: { digest?: string | null; says?: string | null; credits?: number }) => {
    await tx(async (t) => {
      await t.updateTable("project_documents").set({ state, digest: set.digest ?? null, says: set.says ?? null, credits: set.credits ?? 0 }).where("id", "=", id).execute();
      if (d.added_by_person_id && d.kind === "pdf") await notify(t, { personId: d.added_by_person_id, companyId: d.company_id, category: "system", kind: "project.document_read", title: state === "read" ? `${d.name} is read` : `${d.name} could not be read`, body: state === "read" ? `The Studio uses it in ${d.title}'s conversations.` : set.says ?? "", href: `/projects/${d.code}#documents` });
    });
  };
  const body = await readStored(d);
  if (d.kind === "text") return done("read", { digest: body.toString("utf8").replace(/^﻿/, "").trim().slice(0, DIGEST_CHARS) || null });
  const eng = await engine();
  if (!eng.converse || !d.added_by_person_id) return done("unread", { says: "Pantara AI is not connected here, so the PDF was kept but not read. A text file is read without it." });
  const keyFrom = d.credits > 0 ? "pantara" : (await creditPrice(db(), READ_KIND)) > 0 ? "own" : undefined; // as studio.aiWork (review 2026-11-17)
  try {
    const m = await metered({ companyId: d.company_id, personId: d.added_by_person_id }, READ_KIND, { projectDocument: id, bytes: body.length }, (signal) =>
      eng.converse!({ system: READ_SYSTEM, history: [], message: `Read ${d.name}.`, tools: [], call: async () => "", onText: () => {}, signal, maxRounds: 1, documents: [{ name: d.name, kind: "pdf", data: body.toString("base64"), bytes: body.length }] })
        .then((r) => (r.outcome === "answered" && /^UNREADABLE\b/.test(r.text.trim()) ? { ...r, owed: 0 } : r)), 90_000, 1, keyFrom); // unreadable owes nothing
    const text = m.result.outcome === "answered" ? m.result.text.trim() : "";
    if (m.own && m.result.outcome === "error" && m.result.reason === "no-model") return done("unread", { says: `${OWN_KEY_FAILED} So the PDF was kept but not read; nothing was charged. ${OWN_KEY_CHECK}` });
    if (!text || /^UNREADABLE\b/.test(text)) return done("unread", { says: "Pantara AI could not read this PDF (a scan with no text, or a locked file). Nothing was charged." });
    return done("read", { digest: text.slice(0, DIGEST_CHARS), credits: m.credits });
  } catch (e) {
    if (e instanceof Refused && e.code === "own-key-gone") return done("unread", { says: "This PDF was to be read for no credits on your company's own model key, and that key was removed or can no longer be read, so it was kept but not read; nothing was charged. Remove it and add it again to see its price now." });
    if (e instanceof Refused) return done("unread", { says: e.message });
    log.error({ err: String(e), documentId: id }, "project document read failed");
    return done("unread", { says: "Reading this PDF failed. Nothing was charged; remove it and add it again to retry." });
  }
});

/** A brand Pantara AI finished for a project's plan proposes its name for the project's venture brief (design/39): proposed, never written,
 *  so the owner's own words stay until they accept it. Called inside the piece's own transaction; nothing when the plan has no project. */
export async function proposeBrandName(t: Tx, w: { planId: string; companyId: string; workId: string; personId: string; name: string }) {
  const plan = await t.selectFrom("studio_plans").select("project_id").where("id", "=", w.planId).where("company_id", "=", w.companyId).executeTakeFirst();
  if (!plan?.project_id) return;
  const name = w.name.trim().slice(0, 120);
  const now = await t.selectFrom("venture_briefs").select("brand_name").where("project_id", "=", plan.project_id).executeTakeFirst();
  if (!name || now?.brand_name === name) return;
  await t.insertInto("venture_brief_proposals").values({ id: uuidv7(), project_id: plan.project_id, company_id: w.companyId, section: "brand_name", body: name, why: "The brand Pantara AI made for this project uses this name.", source: "ai_work", source_id: w.workId, proposed_by: w.personId })
    .onConflict((oc) => oc.doNothing()).execute();
}

// ── Ideas from Pantara AI (Checklist 47) ─────────────────────────────────────────────────────────────────────────────────────────────
// Once a day, each project's ideas are read again from what Pantara checked itself: the company's newest finished website check of the
// project's site. An idea already kept (any state) is never written again under the same key; an open one whose finding is gone is left
// for the owner, who sees its evidence date. Idempotent: run twice, it writes nothing new.
registerJob("projects.readIdeas", async (payload) => {
  const only = typeof payload.projectId === "string" ? payload.projectId : null;
  const projects = await db().selectFrom("projects").select(["id", "company_id"]).$if(!!only, (q) => q.where("id", "=", only!)).execute();
  for (const p of projects) {
    const scan = await db().selectFrom("visibility_scans").select(["site", "done_at", "findings", "proposed_jobs"]).where("company_id", "=", p.company_id).where("state", "=", "done").where("site", "is not", null).orderBy("done_at", "desc").limit(1).executeTakeFirst();
    if (!scan) continue;
    const f = (scan.findings ?? {}) as { facts?: { status?: number }; findings?: { key: string; ok: boolean; says: string; fix: string | null; field: string | null; note?: boolean }[]; score?: number };
    const typicalRows = await db().selectFrom("price_stats_daily").select(["field_id", "p50", "currency", "n", "day"]).where("n", ">=", 3).orderBy("day", "desc").limit(400).execute();
    const typical = (fieldId: string) => { const r = typicalRows.find((x) => x.field_id === fieldId && x.p50 != null); return r ? { minor: BigInt(r.p50!), currency: r.currency } : null; };
    const drafts = ideasFromScan({ site: scan.site!, at: new Date(scan.done_at as unknown as string), status: f.facts?.status ?? null, findings: f.findings ?? [], proposed: (scan.proposed_jobs ?? []) as never, score: f.score ?? null }, typical);
    if (!drafts.length) continue;
    const fields = new Set((await db().selectFrom("fields").select("id").where("open", "=", true).execute()).map((x) => x.id));
    await tx(async (t) => {
      for (const d of drafts) {
        if (!fields.has(d.fieldId)) continue;
        await t.insertInto("project_ideas").values({ id: uuidv7(), project_id: p.id, key: d.key, noticed: d.noticed, evidence: d.evidence, evidence_href: d.evidenceHref, sure: d.sure, move: d.move, row_title: d.rowTitle, field_id: d.fieldId, cost_minor: d.costMinor?.toString() ?? null, cost_credits: d.costCredits, currency: d.currency, expected: d.expected, who: d.who, who_why: d.whoWhy })
          .onConflict((oc) => oc.columns(["project_id", "key"]).doNothing()).execute();
      }
    });
  }
});

// ── Repeating plans (Checklist 53) ───────────────────────────────────────────────────────────────────────────────────────────────────
// A plan set to repeat weekly or monthly comes round again: when its period has passed, every job of the last period that is finished
// (its job confirmed or paid, Pantara AI's piece made, the owner's own job marked done) is added again as a fresh row for the new period,
// unposted, at the same price and checks. Work not finished carries on as it is. Idempotent per plan and period (period_start moves once).
registerJob("projects.repeatPlans", async () => {
  const plans = await db().selectFrom("studio_plans").select(["id", "cadence", "period_start", "rows"]).where("cadence", "in", ["weekly", "monthly"]).where("project_id", "is not", null).execute();
  for (const p of plans) {
    const start = p.period_start ? new Date(p.period_start as unknown as string) : null;
    const next = start ? nextPeriod(start, p.cadence as "weekly" | "monthly") : null;
    if (!start || !next || next.getTime() > Date.now()) continue;
    await tx(async (t) => {
      const held = await t.selectFrom("studio_plans").select(["rows", "period_start"]).where("id", "=", p.id).forUpdate().executeTakeFirst();
      if (!held || String(held.period_start) !== String(p.period_start)) return; // another run moved it already
      const rows = (Array.isArray(held.rows) ? held.rows : []) as RepeatRow[];
      const doneJobs = new Set((rows.some((r) => r.postedJobId) ? await t.selectFrom("jobs").select("id").where("id", "in", rows.flatMap((r) => (r.postedJobId ? [r.postedJobId] : []))).where("state", "in", ["confirmed", "paid"]).execute() : []).map((j) => j.id));
      const made = new Set((await t.selectFrom("studio_ai_works").select("seq").where("plan_id", "=", p.id).where("state", "=", "done").execute()).map((w) => w.seq));
      const again = repeatRows(rows, (r) => (r.postedJobId ? doneJobs.has(r.postedJobId) : made.has(r.seq) || !!r.doneAt));
      await t.updateTable("studio_plans").set({ rows: JSON.stringify([...rows, ...again]), period_start: next.toISOString().slice(0, 10), ...(again.length ? { state: "draft" } : {}) }).where("id", "=", p.id).execute();
    });
  }
});
