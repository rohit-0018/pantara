// Shareable results (Checklist Part 5 item 74): the free business check, the live website's latest check and a finished milestone, each
// readable by anyone with its link while the owner shares it, with a link back to Pantara. Private until shared: a stopped or unknown link
// reads as nothing. The shared page says only what the owner chose to share: no prices, no buyers' names, no private notes.
import { sql } from "kysely";
import { db } from "@/core/db/client";
import { milestoneOf, type MilestoneRow } from "./milestone";
import { resultWords } from "./library";

export type ShareKind = "business_check" | "website" | "milestone";
const hostOf = (u: string) => { try { return new URL(u).hostname.replace(/^www\./i, ""); } catch { return u; } };
const scoreOf = (f: unknown) => { const s = (f as { score?: unknown } | null)?.score; return typeof s === "number" ? s : null; };
const passesOf = (f: unknown) => { const l = ((f as { findings?: { ok: boolean; note?: boolean }[] } | null)?.findings ?? []).filter((x) => !x.note); return { passed: l.filter((x) => x.ok).length, all: l.length }; };

/** The company's live shares, by kind and subject, for the switches on its pages. */
export async function sharesOf(companyId: string | null): Promise<Map<string, string>> {
  if (!companyId) return new Map();
  const rows = await db().selectFrom("shares").select(["id", "kind", "subject"]).where("company_id", "=", companyId).where("stopped_at", "is", null).execute();
  return new Map(rows.map((r) => [`${r.kind}:${r.subject}`, r.id]));
}
export const shareKey = (kind: ShareKind, subject: string) => `${kind}:${subject}`;
export const shareHref = (id: string) => `/shared/${id}`;

/** A plan as a milestone: its work done of all, with each brick's title, who did it and its result. The plan's own company only. */
export async function milestoneFor(planId: string, companyId: string) {
  const p = await db().selectFrom("studio_plans as s").leftJoin("projects as pr", "pr.id", "s.project_id").select(["s.id", "s.title", "s.objective", "s.rows", "s.success_measure", "s.updated_at", "pr.title as project", "pr.code"])
    .where("s.id", "=", planId).where("s.company_id", "=", companyId).executeTakeFirst();
  if (!p) return null;
  const rows = (Array.isArray(p.rows) ? p.rows : []) as (MilestoneRow & { title: string; fieldId?: string })[];
  const ids = rows.flatMap((r) => (r.postedJobId ? [r.postedJobId] : []));
  const [jobs, made, outcomes] = await Promise.all([
    ids.length ? db().selectFrom("jobs as j").leftJoin("companies as h", "h.id", "j.holder_company_id").select(["j.id", "j.state", "j.confirmed_at", "h.name as holder", "h.handle as holder_handle", "h.demo as holder_demo"]).where("j.id", "in", ids).execute() : [],
    db().selectFrom("studio_ai_works").select(["seq", "finished_at"]).where("plan_id", "=", planId).where("state", "=", "done").execute(),
    db().selectFrom("outcomes").select(["seq", "measure_kind", "measure_unit", "before_value", "after_value"]).where("plan_id", "=", planId).execute(),
  ]);
  const states = new Map(jobs.map((j) => [j.id, j.state]));
  const m = milestoneOf(rows, states, new Set(made.map((w) => w.seq)));
  const bricks = rows.filter((r) => !r.optional).map((r) => {
    const j = r.postedJobId ? jobs.find((x) => x.id === r.postedJobId) : undefined;
    const o = outcomes.find((x) => x.seq === r.seq);
    const who = r.by === "ai" && r.ai ? { kind: "ai" as const, name: "Pantara AI", handle: null } : r.by === "you" ? { kind: "in_house" as const, name: "In-House", handle: null } : j?.holder && !j.holder_demo ? { kind: "company" as const, name: j.holder, handle: j.holder_handle } : { kind: "company" as const, name: "A company on Pantara", handle: null };
    return { seq: r.seq, title: r.title, who, result: o ? resultWords(o.measure_kind as "website" | "plan" | null, o.measure_unit, o.before_value === null ? null : Number(o.before_value), o.after_value === null ? null : Number(o.after_value)) : null };
  });
  const lastJob = jobs.map((j) => j.confirmed_at).filter(Boolean).map((d) => new Date(d as unknown as string).getTime());
  const lastMade = made.map((w) => w.finished_at).filter(Boolean).map((d) => new Date(d as unknown as string).getTime());
  const at = [...lastJob, ...lastMade].length ? new Date(Math.max(...lastJob, ...lastMade)) : null;
  return { planId: p.id, goal: p.title ?? p.objective.split(/(?<=[.!?])\s/)[0]!.slice(0, 160), project: p.project, projectCode: p.code, successMeasure: p.success_measure, ...m, bricks, finishedAt: at };
}

/** The finished milestones of a company's project, for its Share switches. */
export async function milestonesOf(projectId: string, companyId: string) {
  const plans = await db().selectFrom("studio_plans").select("id").where("project_id", "=", projectId).where("company_id", "=", companyId).orderBy("created_at").execute();
  const out = [];
  for (const p of plans) { const m = await milestoneFor(p.id, companyId); if (m?.finished) out.push(m); }
  return out;
}

export type SharedResult =
  | { kind: "business_check"; company: string; handle: string; host: string; at: Date; website: { score: number | null; passed: number; all: number } | null; ai: { named: number; asked: number } | null; google: { rating: number | null; reviews: number } | null }
  | { kind: "website"; company: string; handle: string; site: string; host: string; at: Date; score: number | null; passed: number; all: number; weekly: boolean; before: number | null }
  | { kind: "milestone"; company: string; handle: string; m: NonNullable<Awaited<ReturnType<typeof milestoneFor>>> };

/** A shared result by its link, for anyone, signed in or not; null when it was never shared, was stopped, or its subject is gone. */
export async function sharedResult(id: string): Promise<SharedResult | null> {
  if (!/^[A-Za-z0-9]{12}$/.test(id)) return null;
  const s = await db().selectFrom("shares as s").innerJoin("companies as c", "c.id", "s.company_id").select(["s.kind", "s.subject", "s.company_id", "c.name", "c.handle", "c.state"])
    .where("s.id", "=", id).where("s.stopped_at", "is", null).executeTakeFirst();
  if (!s || s.state === "removed" || s.state === "suspended") return null;
  const co = { company: s.name, handle: s.handle };
  if (s.kind === "business_check") {
    const b = await db().selectFrom("business_checks").select(["site", "created_at", "scan_id", "ai_run_id", "google", "google_state"]).where("id", "=", s.subject).where("company_id", "=", s.company_id).executeTakeFirst();
    if (!b) return null;
    const scan = b.scan_id ? await db().selectFrom("visibility_scans").select(["state", "findings"]).where("id", "=", b.scan_id).executeTakeFirst() : null;
    const ai = b.ai_run_id ? await sql<{ asked: number; named: number }>`select count(*)::int as asked, count(*) filter (where exists (select 1 from ai_vis_mentions m join ai_vis_brands br on br.id = m.brand_id where m.observation_id = o.id and br.is_target))::int as named from ai_vis_observations o where o.run_id = ${b.ai_run_id} and o.status = 'completed'`.execute(db()) : null;
    const listing = b.google_state === "done" ? (b.google as { listing?: { rating: number | null; reviews: number } | null } | null)?.listing ?? null : null;
    return { kind: "business_check", ...co, host: hostOf(b.site), at: b.created_at, website: scan?.state === "done" ? { score: scoreOf(scan.findings), ...passesOf(scan.findings) } : null,
      ai: ai?.rows[0] && ai.rows[0].asked > 0 ? ai.rows[0] : null, google: listing ? { rating: listing.rating, reviews: listing.reviews } : null };
  }
  if (s.kind === "website") {
    const scans = await db().selectFrom("visibility_scans").select(["findings", "done_at"]).where("company_id", "=", s.company_id).where("site", "=", s.subject).where("state", "=", "done").orderBy("done_at", "desc").limit(2).execute();
    if (!scans[0]) return null;
    const watched = await db().selectFrom("site_watches").select("site").where("company_id", "=", s.company_id).where("site", "=", s.subject).executeTakeFirst();
    return { kind: "website", ...co, site: s.subject, host: hostOf(s.subject), at: new Date(scans[0].done_at as unknown as string), score: scoreOf(scans[0].findings), ...passesOf(scans[0].findings), weekly: !!watched, before: scans[1] ? scoreOf(scans[1].findings) : null };
  }
  const m = await milestoneFor(s.subject, s.company_id);
  return m && m.finished ? { kind: "milestone", ...co, m } : null;
}

/** Whether a subject can be shared by this company now: its own, and finished. The reason in words when not. */
export async function shareable(companyId: string, kind: ShareKind, subject: string): Promise<true | string> {
  if (kind === "business_check") {
    if (!/^[0-9a-f-]{36}$/i.test(subject)) return "No such business check.";
    const b = await db().selectFrom("business_checks").select("id").where("id", "=", subject).where("company_id", "=", companyId).executeTakeFirst();
    return b ? true : "No such business check of yours.";
  }
  if (kind === "website") {
    const done = await db().selectFrom("visibility_scans").select("id").where("company_id", "=", companyId).where("site", "=", subject).where("state", "=", "done").limit(1).executeTakeFirst();
    return done ? true : "That website has no finished check yet. Check it first, then share the result.";
  }
  if (!/^[0-9a-f-]{36}$/i.test(subject)) return "No such plan.";
  const m = await milestoneFor(subject, companyId);
  if (!m) return "No such plan of yours.";
  return m.finished ? true : `Only a finished milestone can be shared: ${m.done} of ${m.all} jobs are done.`;
}
