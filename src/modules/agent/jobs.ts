// agent.watch — Pantara AI's daily look at each business (Checklist Part 5 items 54-56), from the queue with its retries, never from a page.
// For every project it reads what is connected and Pantara's own checks (the newest website check, AI answers, the Google profile from the
// business check, which socials are connected; bank and bookkeeping wait on Xero or QuickBooks and say so), never running a check again
// while a fresh one stands (core/fresh.ts). It compares the plans' goals with their results, writes what it thinks with how sure it is,
// and keeps the day's notes as one `ai.watched` event on the project, the project's company's alone. It acts on nothing.
import { sql } from "kysely";
import { registerJob, type StepResult } from "@/core/jobs";
import { db, tx } from "@/core/db/client";
import { writeEvent } from "@/core/events";
import { AI_WATCHED } from "@/core/agent/ai-log";
import { actorForSeat } from "@/core/session";
import { log } from "@/core/log";
import { websiteOf } from "@/modules/projects/queries";
import { moneyProfitOf } from "@/modules/projects/money-profit-queries";
import { couldntRead } from "@/modules/seo/report";
import { watchOf, type Signals } from "./watch";

const BATCH = 25;
const hostOf = (u: string | null) => { try { return u ? new URL(u).hostname.replace(/^www\./, "") : null; } catch { return null; } };

/** One project's signals, read for its own company only. */
export async function signalsOf(project: { id: string; company_id: string; business_profile: unknown; reference_links: unknown }, now = new Date()): Promise<Signals> {
  const co = project.company_id;
  const host = hostOf(websiteOf(project));
  const scans = db().selectFrom("visibility_scans").select(["site", "state", "done_at", "findings", "error"]).where("company_id", "=", co).where("state", "in", ["done", "failed"]).where("site", "is not", null);
  const scan = await (host ? scans.where(sql<boolean>`site ilike ${`%${host}%`}`) : scans).orderBy("done_at", "desc").limit(1).executeTakeFirst();
  const f = (scan?.findings ?? {}) as { findings?: { ok: boolean; note?: boolean }[]; score?: number };
  const checks = (f.findings ?? []).filter((x) => !x.note);
  const answered = await db().selectFrom("events").select(["at", "data"]).where("name", "=", "seo.ai_checked").where("subject_type", "=", "company").where("subject_id", "=", co).orderBy("at", "desc").limit(1).executeTakeFirst();
  const runId = (answered?.data as { runId?: string } | null)?.runId;
  const asked = runId ? Number((await db().selectFrom("ai_vis_observations").select((eb) => eb.fn.countAll<number>().as("n")).where("run_id", "=", runId).where("status", "=", "completed").executeTakeFirst())?.n ?? 0) : 0;
  const check = await db().selectFrom("business_checks").select(["google_state", "google_at", "google"]).where("company_id", "=", co).orderBy("created_at", "desc").limit(1).executeTakeFirst();
  const listing = (check?.google as { listing?: { rating?: number | null; reviews?: number } | null } | null)?.listing ?? null;
  const people = db().selectFrom("memberships").select("person_id").where("company_id", "=", co).where("removed_at", "is", null);
  const [x, wa] = await Promise.all([
    db().selectFrom("x_connections").select("id").where("person_id", "in", people).where("state", "=", "live").executeTakeFirst(),
    db().selectFrom("whatsapp_connections").select("id").where("person_id", "in", people).where("state", "=", "live").executeTakeFirst(),
  ]);
  const [plans, results] = await Promise.all([
    db().selectFrom("studio_plans").select(["id", "title", "objective", "success_measure"]).where("project_id", "=", project.id).where("company_id", "=", co).execute(),
    db().selectFrom("plan_results").select(["plan_id", "count", "unit"]).where("project_id", "=", project.id).where("company_id", "=", co).execute(),
  ]);
  // the money model reads as one of the project's owners: weeks of cash left, from the estimates until accounts are connected
  const owner = await db().selectFrom("memberships").select("person_id").where("company_id", "=", co).where("role", "=", "owner").where("removed_at", "is", null).limit(1).executeTakeFirst();
  const actor = owner ? await actorForSeat(owner.person_id, co) : null;
  const money = actor ? await moneyProfitOf(actor, project.id, undefined, now).catch((e: unknown) => { log.warn({ project: project.id, err: String(e) }, "watch: money not read"); return null; }) : null;
  return {
    now,
    site: scan && scan.done_at ? { host: hostOf(scan.site) ?? String(scan.site), state: scan.state as "done" | "failed", at: new Date(scan.done_at as unknown as string), checks: checks.length, failed: checks.filter((c) => !c.ok).length, score: f.score ?? null, error: scan.error, couldntRead: scan.state === "failed" && couldntRead(scan.error) } : null,
    answers: answered ? { at: new Date(answered.at as unknown as string), share: typeof (answered.data as { visibility?: unknown }).visibility === "number" ? (answered.data as { visibility: number }).visibility : null, asked } : null,
    google: check ? { at: check.google_at ? new Date(check.google_at as unknown as string) : null, state: check.google_state, rating: listing?.rating ?? null, reviews: listing?.reviews ?? null } : null,
    socials: { x: !!x, whatsapp: !!wa },
    goals: plans.map((p) => { const r = results.find((x) => x.plan_id === p.id); return { planId: p.id, plan: (p.title ?? p.objective).slice(0, 80), measure: p.success_measure, result: r ? { count: Number(r.count), unit: r.unit } : null }; }),
    cash: money ? { weeks: money.cash.weeks, source: money.cash.source } : null,
  };
}

/** Watch every project not yet watched today, a batch a step; idempotent per project and day. */
export async function watchAll(cursor: unknown, now = new Date()): Promise<StepResult> {
  const day = now.toISOString().slice(0, 10);
  const after = typeof cursor === "string" ? cursor : null;
  const projects = await db().selectFrom("projects").select(["id", "company_id", "business_profile", "reference_links"]).$if(!!after, (q) => q.where("id", ">", after!)).orderBy("id").limit(BATCH).execute();
  for (const p of projects) {
    const seen = await db().selectFrom("events").select("id").where("name", "=", AI_WATCHED).where("subject_type", "=", "project").where("subject_id", "=", p.id).where(sql<string>`data->>'day'`, "=", day).executeTakeFirst();
    if (seen) continue;
    const w = watchOf(await signalsOf(p, now));
    await tx(async (t) => {
      // the project's own lock, so two runs of the same day write it once
      await sql`select pg_advisory_xact_lock(hashtext(${`ai.watched:${p.id}:${day}`}))`.execute(t);
      if (await t.selectFrom("events").select("id").where("name", "=", AI_WATCHED).where("subject_id", "=", p.id).where(sql<string>`data->>'day'`, "=", day).executeTakeFirst()) return;
      await writeEvent(t, { personId: null as unknown as string, companyId: p.company_id }, { name: AI_WATCHED, subjectType: "project", subjectId: p.id, data: w }, null, null);
    });
  }
  return projects.length === BATCH ? { done: false, cursor: projects.at(-1)!.id } : { done: true };
}
registerJob("agent.watch", (_, { cursor }) => watchAll(cursor));
