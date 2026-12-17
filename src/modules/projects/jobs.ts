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
import { checkAllowance, companiesToCheck } from "@/core/switch-credits";
import { READ_KIND } from "./acts/documents";
import { OWN_KEY_FAILED, OWN_KEY_CHECK } from "@/core/engine/keys";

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

// Switches, not paywalls (Checklist 43): every few minutes the companies that spent credits this month and were not yet warned are checked
// against 80% of their allowance: warned once a month, and the top-up asked for when the owner allowed it (core/switch-credits).
export async function creditWatch(now = new Date()): Promise<number> {
  const due = await companiesToCheck(now);
  for (const co of due) await checkAllowance(co, now).catch((err) => log.warn({ company: co, err: String(err) }, "credit allowance not checked"));
  return due.length;
}
registerJob("projects.creditWatch", async () => { await creditWatch(); });
