// projects.readDocument: a project's document read once, in the background. A text file is kept as it is (up to DIGEST_CHARS); a PDF is
// read by the model for 5 credits and its facts kept, never invented. No model, no credits, or an unreadable file: the document stays,
// marked unread with the reason, and costs nothing (metered refunds anything not answered).
import { registerJob, enqueue } from "@/core/jobs";
import { uuidv7 } from "@/core/ids";
import { db, tx, type Tx } from "@/core/db/client";
import { readStored } from "@/core/files";
import { engine, metered, creditPrice } from "@/core/ports/engine";
import { Refused } from "@/core/errors";
import { notify, notifyCompany } from "@/core/notify";
import { log } from "@/core/log";
import { checkAllowance, companiesToCheck, switchGate } from "@/core/switch-credits";
import { READ_KIND } from "./acts/documents";
import { OWN_KEY_FAILED, OWN_KEY_CHECK } from "@/core/engine/keys";
import { ideasFromScan, ideasFromSynergy } from "./ideas";
import { knownHelpers } from "@/core/synergy";
import { nextPeriod, repeatRows, type RepeatRow } from "./repeat";
import { sql } from "kysely";
import { env } from "@/core/env";
import { modelFor } from "@/core/engine/routing";
import { telegramPort, TelegramRefused } from "@/core/ports/telegram";
import { briefLines } from "./brief-queries";
import { briefText, linesOf, periodFor, SECTION_WORDS, type BriefKind } from "./briefs";
import { raiseAlert, tellTelegram } from "./events";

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
      eng.converse!({ system: READ_SYSTEM, model: modelFor("read"), history: [], message: `Read ${d.name}.`, tools: [], call: async () => "", onText: () => {}, signal, maxRounds: 1, documents: [{ name: d.name, kind: "pdf", data: body.toString("base64"), bytes: body.length }] })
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
/** The fields a project already has a piece in: its plans' rows and its jobs. */
async function projectFields(projectId: string): Promise<Set<string>> {
  const [plans, jobs] = await Promise.all([
    db().selectFrom("studio_plans").select("rows").where("project_id", "=", projectId).execute(),
    db().selectFrom("jobs").select("field_id").where("project_id", "=", projectId).execute(),
  ]);
  return new Set([...plans.flatMap((pl) => ((Array.isArray(pl.rows) ? pl.rows : []) as { fieldId?: string }[]).map((r) => r?.fieldId).filter((x): x is string => !!x)), ...jobs.map((j) => j.field_id)]);
}

registerJob("projects.readIdeas", async (payload) => {
  const only = typeof payload.projectId === "string" ? payload.projectId : null;
  const projects = await db().selectFrom("projects").select(["id", "company_id"]).where("closed_at", "is", null).$if(!!only, (q) => q.where("id", "=", only!)).execute();
  for (const p of projects) {
    const scan = await db().selectFrom("visibility_scans").select(["site", "done_at", "findings", "proposed_jobs"]).where("company_id", "=", p.company_id).where("state", "=", "done").where("site", "is not", null).orderBy("done_at", "desc").limit(1).executeTakeFirst();
    // people the owner knows who could do work the project has no piece for yet (Synergy, Checklist 93.3)
    const helpers = await knownHelpers(db(), p.company_id, null, 30);
    if (!scan && !helpers.length) continue;
    const f = (scan?.findings ?? {}) as { facts?: { status?: number }; findings?: { key: string; ok: boolean; says: string; fix: string | null; field: string | null; note?: boolean }[]; score?: number };
    // what a field's work typically costs: the outcomes library's finished work first (Part 5 item 72: Ideas suggest from it), else the
    // settled prices snapshot; and what it did to results elsewhere, from the library's measured jobs
    const lib = await db().selectFrom("outcome_stats").select(["field_id", "currency", "cost_p50", "n", "result_delta_p50", "result_unit", "results_n"]).where("type_code", "=", "").where("doer", "=", "people").where("n", ">=", 3).execute();
    const typicalRows = await db().selectFrom("price_stats_daily").select(["field_id", "p50", "currency", "n", "day"]).where("n", ">=", 3).orderBy("day", "desc").limit(400).execute();
    const typical = (fieldId: string) => {
      const l = lib.find((x) => x.field_id === fieldId && x.cost_p50 != null);
      if (l) return { minor: BigInt(l.cost_p50!), currency: l.currency };
      const r = typicalRows.find((x) => x.field_id === fieldId && x.p50 != null); return r ? { minor: BigInt(r.p50!), currency: r.currency } : null;
    };
    const results = (fieldId: string) => { const l = lib.filter((x) => x.field_id === fieldId && x.results_n >= 3 && x.result_delta_p50 != null).sort((a, b) => b.results_n - a.results_n)[0]; return l ? { deltaP50: Number(l.result_delta_p50), unit: l.result_unit ?? "", n: l.results_n } : null; };
    const open = await db().selectFrom("fields").select(["id", "name"]).where("open", "=", true).execute();
    const fields = new Set(open.map((x) => x.id));
    const has = helpers.length ? await projectFields(p.id) : new Set<string>();
    const drafts = [
      ...(scan ? ideasFromScan({ site: scan.site!, at: new Date(scan.done_at as unknown as string), status: f.facts?.status ?? null, findings: f.findings ?? [], proposed: (scan.proposed_jobs ?? []) as never, score: f.score ?? null }, typical, "GBP", results) : []),
      ...ideasFromSynergy(helpers, has, (id) => open.find((x) => x.id === id)?.name ?? null, typical),
    ];
    if (!drafts.length) continue;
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
// The new rows wait for the owner unless the owner switched the plan to post on its own (studio.repeatPost, within the limits).
registerJob("projects.repeatPlans", async () => {
  const plans = await db().selectFrom("studio_plans").select(["id", "company_id", "project_id", "cadence", "period_start", "rows"]).where("cadence", "in", ["weekly", "monthly"]).where("project_id", "is not", null).execute();
  for (const p of plans) {
    const start = p.period_start ? new Date(p.period_start as unknown as string) : null;
    const next = start ? nextPeriod(start, p.cadence as "weekly" | "monthly") : null;
    if (!start || !next || next.getTime() > Date.now()) continue;
    if (!(await switchGate(p.company_id, "repeating_plan")).ok) continue; // paused past the allowance; it comes round once credits are back
    await tx(async (t) => {
      const held = await t.selectFrom("studio_plans").select(["rows", "period_start", "auto_post"]).where("id", "=", p.id).forUpdate().executeTakeFirst();
      if (!held || String(held.period_start) !== String(p.period_start)) return; // another run moved it already
      if (!(await t.selectFrom("projects").select("id").where("id", "=", p.project_id!).where("closed_at", "is", null).forShare().executeTakeFirst())) return; // closed: nothing more is done in it (QA 18 Dec E-BA1)
      const rows = (Array.isArray(held.rows) ? held.rows : []) as RepeatRow[];
      const doneJobs = new Set((rows.some((r) => r.postedJobId) ? await t.selectFrom("jobs").select("id").where("id", "in", rows.flatMap((r) => (r.postedJobId ? [r.postedJobId] : []))).where("state", "in", ["confirmed", "paid"]).execute() : []).map((j) => j.id));
      const made = new Set((await t.selectFrom("studio_ai_works").select("seq").where("plan_id", "=", p.id).where("state", "=", "done").execute()).map((w) => w.seq));
      const again = repeatRows(rows, (r) => (r.postedJobId ? doneJobs.has(r.postedJobId) : made.has(r.seq) || !!r.doneAt));
      await t.updateTable("studio_plans").set({ rows: JSON.stringify([...rows, ...again]), period_start: next.toISOString().slice(0, 10), ...(again.length ? { state: "draft" } : {}) }).where("id", "=", p.id).execute();
      // posted on their own only when the owner switched that on, and only within the limits (Checklist Part 5 item 58.2): the Studio posts
      // them from the queue, with retries, or puts them on the to-do list with the reason
      if (again.length && held.auto_post) await enqueue("studio.repeatPost", { planId: p.id, seqs: again.map((r) => r.seq), period: next.toISOString().slice(0, 10) }, { tx: t, maxAttempts: 5 });
    });
  }
});
// Briefs (Checklist 38.1, 38.2, 61): the schedule fans out one job per project, so each project is written, sent and retried on its own.
// A brief is kept once per project, kind and period, and sent once (sent_at), however often a job runs again. A brief with no lines is
// kept, so the period is done, and not sent: a quiet week is not a message.
const fanOut = (kind: BriefKind) => async () => {
  const now = new Date(), period = periodFor(kind, now);
  const rows = await db().selectFrom("projects as p").leftJoin("project_brief_settings as s", "s.project_id", "p.id").select("p.id").where("p.demo", "=", false).where("p.closed_at", "is", null)
    .where(kind === "weekly" ? sql<boolean>`coalesce(s.weekly, true)` : sql<boolean>`coalesce(s.daily, false)`)
    .where((eb) => eb.not(eb.exists(eb.selectFrom("project_briefs as b").select("b.id").whereRef("b.project_id", "=", "p.id").where("b.kind", "=", kind).where("b.period", "=", period)))).execute();
  for (const r of rows) await enqueue("projects.brief", { projectId: r.id, kind, period, at: now.toISOString() }, { maxAttempts: 5 });
};
registerJob("projects.weeklyBriefs", fanOut("weekly"));
registerJob("projects.dailyBriefs", fanOut("daily"));

/** One brief of one project: its lines read now, kept, and sent in the app, by email and on Telegram. */
export async function writeBrief(projectId: string, kind: BriefKind, period: string, now = new Date()) {
  const lines = await briefLines(db(), projectId, kind, now);
  await tx(async (t) => {
    const p = await t.selectFrom("projects as p").leftJoin("project_brief_settings as s", "s.project_id", "p.id").select(["p.id", "p.code", "p.title", "p.company_id", "s.weekly", "s.daily"]).where("p.id", "=", projectId).where("p.closed_at", "is", null).executeTakeFirst();
    if (!p || !(kind === "weekly" ? p.weekly ?? true : p.daily ?? false)) return; // switched off or closed since the schedule ran
    await t.insertInto("project_briefs").values({ id: uuidv7(), project_id: p.id, company_id: p.company_id, kind, period, lines: JSON.stringify(lines) }).onConflict((oc) => oc.columns(["project_id", "kind", "period"]).doNothing()).execute();
    const b = await t.selectFrom("project_briefs").select(["id", "lines", "sent_at"]).where("project_id", "=", p.id).where("kind", "=", kind).where("period", "=", period).forUpdate().executeTakeFirstOrThrow();
    if (b.sent_at) return;
    await t.updateTable("project_briefs").set({ sent_at: new Date() }).where("id", "=", b.id).execute();
    const kept = linesOf(b.lines);
    if (!kept.length) return;
    const name = kind === "weekly" ? "Weekly brief" : "Daily brief", href = `/projects/${p.code}#briefs`;
    const counts = (Object.keys(SECTION_WORDS) as (keyof typeof SECTION_WORDS)[]).flatMap((s) => { const n = kept.filter((l) => l.section === s).length; return n ? [`${SECTION_WORDS[s]} ${n}`] : []; });
    // owners and managers both run the project day to day; the brief is what they read, not a decision only the owner takes
    await notifyCompany(t, p.company_id, { category: "projects", kind: `brief.${kind}`, title: `${name} · ${p.title}`.slice(0, 140), body: counts.join(" · "), href, names: [p.title],
      mail: { template: "project-brief", data: { kind, project: p.title, href, lines: kept } } });
    await tellTelegram(t, p.company_id, ["owner", "manager"], briefText({ kind, project: p.title, lines: kept, base: "" }));
  });
}
registerJob("projects.brief", async (payload) => {
  const kind = payload.kind === "daily" ? "daily" : "weekly";
  if (kind === "daily") { // the daily brief spends credits; paused past the allowance (Checklist 43)
    const co = await db().selectFrom("projects").select("company_id").where("id", "=", String(payload.projectId)).executeTakeFirst();
    if (co && !(await switchGate(co.company_id, "daily_brief")).ok) return;
  }
  await writeBrief(String(payload.projectId), kind, String(payload.period), typeof payload.at === "string" ? new Date(payload.at) : new Date());
});

// A job running late (item 38.3): held by someone, its deadline passed, nothing delivered. Read every half hour; told once per job and
// deadline, so a deadline moved later and missed again is told again.
export async function lateAlerts(now = new Date()) {
  const late = await db().selectFrom("jobs as j").select(["j.id", "j.code", "j.title", "j.deadline", "j.company_id", "j.project_id"]).where("j.state", "=", "accepted")
    .where("j.deadline", "<", now).where("j.delivered_at", "is", null).where("j.demo", "=", false).orderBy("j.deadline").limit(500).execute();
  let n = 0;
  for (const j of late) {
    const projects = await db().selectFrom("projects as p").select(["p.id", "p.code", "p.title"]).where("p.company_id", "=", j.company_id).where("p.closed_at", "is", null)
      .where((eb) => eb.or([eb("p.id", "=", j.project_id ?? "00000000-0000-0000-0000-000000000000"),
        eb.exists(eb.selectFrom("project_jobs as pj").select("pj.job_id").whereRef("pj.project_id", "=", "p.id").where("pj.job_id", "=", j.id)),
        eb.exists(eb.selectFrom("studio_plans as s").select("s.id").whereRef("s.project_id", "=", "p.id").where(sql<boolean>`s.rows @> ${JSON.stringify([{ postedJobId: j.id }])}::jsonb`))])).execute();
    for (const p of projects) {
      const told = await tx((t) => raiseAlert(t, { projectId: p.id, companyId: j.company_id, kind: "job_late", key: `${j.id}:${j.deadline!.toISOString()}`, notice: "job.late", when: j.deadline,
        title: `${j.title} is late`.slice(0, 140), body: `${p.title} · its deadline was {when} and nothing is delivered yet.`, href: `/jobs/${j.code}` }));
      if (told) n++;
    }
  }
  return n;
}
registerJob("projects.alerts", async () => { const n = await lateAlerts(); if (n) log.info({ n }, "late-job alerts raised"); });

/** A brief or an alert on Telegram, to one person who linked it. Nothing while Telegram is not set up here or the link is gone; a refusal
 *  (they blocked the bot) is not retried; a fault is, by the queue. */
export async function sendTelegram(personId: string, raw: string) {
  const port = telegramPort();
  if (!port) return;
  const l = await db().selectFrom("telegram_links").select("tg_user_id").where("person_id", "=", personId).where("tg_user_id", "is not", null).executeTakeFirst();
  if (!l?.tg_user_id) return;
  const base = env().APP_URL.replace(/\/$/, "");
  const text = raw.replace(/(^|\s)(\/[A-Za-z0-9/_#.-]*)/g, (_, sp: string, path: string) => `${sp}${base}${path}`);
  try { await port.tell(Number(l.tg_user_id), text); } catch (e) {
    if (e instanceof TelegramRefused) { log.warn({ err: e.message }, "telegram brief refused"); return; }
    throw e;
  }
}
registerJob("projects.telegram", async (payload) => sendTelegram(String(payload.personId), String(payload.text ?? "")));
// Switches, not paywalls (Checklist 43): every few minutes the companies that spent credits this month and were not yet warned are checked
// against 80% of their allowance: warned once a month, and the top-up asked for when the owner allowed it (core/switch-credits).
export async function creditWatch(now = new Date(), pageSize = 500): Promise<number> {
  let n = 0;
  // page by company id, so past 500 spending companies every one is still checked (QA 18 Dec E-SW1)
  for (let due = await companiesToCheck(now, pageSize); due.length; due = due.length < pageSize ? [] : await companiesToCheck(now, pageSize, due.at(-1))) {
    for (const co of due) await checkAllowance(co, now).catch((err) => log.warn({ company: co, err: String(err) }, "credit allowance not checked"));
    n += due.length;
  }
  return n;
}
registerJob("projects.creditWatch", async () => { await creditWatch(); });
