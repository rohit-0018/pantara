// A project's briefs and alerts as the owner reads them (Checklist 38, 39, 61), and the lines a brief is made of, read from what is
// stored: the project's jobs, the pieces Pantara AI made for its plans, its website checks and Rules, and its pots. Nothing is
// generated here; a week with nothing in it has no lines. The project's own company only, in the WHERE of every read.
import { db, type Tx } from "@/core/db/client";
import { allowed } from "@/core/authz";
import type { Actor } from "@/core/session";
import { fmt } from "@/core/money";
import { potsFor, projectPlans } from "./pot-queries";
import { bareHost, ruleWords, valueWords } from "./rules";
import { websiteOf } from "./queries";
import { newLinksFor } from "@/core/synergy";
import { ALERTS, alertSettings, lateWords, linesOf, type AlertKind, type BriefKind, type BriefLine } from "./briefs";

type Q = ReturnType<typeof db> | Tx;
const DAY = 86_400_000;
const LIVE = ["open", "accepted"];
const DUE = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", weekday: "short", day: "numeric", month: "short" });

/** Every job of a project, as its pots count them: on the project, linked to it, or posted from one of its plans. */
export async function projectJobs(q: Q, projectId: string, co: string) {
  const plans = await projectPlans(q, projectId, co);
  const posted = plans.flatMap((p) => (Array.isArray(p.rows) ? (p.rows as { postedJobId?: string | null }[]) : []).flatMap((r) => (r?.postedJobId ? [r.postedJobId] : [])));
  const jobs = await q.selectFrom("jobs as j").select(["j.id", "j.code", "j.title", "j.state", "j.deadline", "j.accepted_at", "j.delivered_at", "j.confirmed_at"]).where("j.company_id", "=", co)
    .where((eb) => eb.or([eb("j.project_id", "=", projectId), eb.exists(eb.selectFrom("project_jobs as pj").select("pj.job_id").whereRef("pj.job_id", "=", "j.id").where("pj.project_id", "=", projectId)),
      ...(posted.length ? [eb("j.id", "in", posted)] : [])]))
    .orderBy("j.deadline").limit(500).execute();
  return { jobs, planIds: plans.map((p) => p.id) };
}

/** The jobs of a project whose deadline passed with nothing delivered: held by someone, so late, not merely unpicked. */
export const lateJobs = (jobs: Awaited<ReturnType<typeof projectJobs>>["jobs"], now: Date) => jobs.filter((j) => j.state === "accepted" && j.deadline && j.deadline < now && !j.delivered_at);

/** The lines of one brief of one project, at `now`. A weekly brief: results and money of the last seven days and the next seven; a daily
 *  one: what changed in the last day and anything urgent. */
export async function briefLines(q: Q, projectId: string, kind: BriefKind, now = new Date()): Promise<BriefLine[]> {
  const p = await q.selectFrom("projects").select(["id", "code", "company_id", "business_profile", "reference_links"]).where("id", "=", projectId).executeTakeFirst();
  if (!p) return [];
  const co = p.company_id, since = new Date(+now - (kind === "weekly" ? 7 : 1) * DAY), page = `/projects/${p.code}`;
  const { jobs, planIds } = await projectJobs(q, p.id, co);
  const host = bareHost(websiteOf(p) ?? "");
  const [works, rules, checks] = await Promise.all([
    planIds.length ? q.selectFrom("studio_ai_works").select(["id", "plan_id", "title"]).where("company_id", "=", co).where("plan_id", "in", planIds).where("state", "=", "done")
      .where("finished_at", ">=", since).orderBy("finished_at").limit(20).execute() : [],
    q.selectFrom("project_rules").select(["watch", "host", "line", "last_value", "state", "waiting", "work_title"]).where("project_id", "=", p.id).where("company_id", "=", co).where("active", "=", true).execute(),
    host ? q.selectFrom("business_checks").select(["id", "site"]).where("company_id", "=", co).where("created_at", ">=", since).orderBy("created_at", "desc").limit(20).execute() : [],
  ]);
  const out: BriefLine[] = [];
  const add = (section: BriefLine["section"], text: string, href: string) => out.push({ section, text: text.slice(0, 200), href });
  const job = (j: { code: string }) => `/jobs/${j.code}`;
  const late = lateJobs(jobs, now);

  if (kind === "weekly") {
    for (const j of jobs.filter((x) => x.confirmed_at && x.confirmed_at >= since)) add("results", `Done: ${j.title}`, job(j));
    for (const w of works) add("results", `Made by Pantara AI: ${w.title}`, `/studio/${w.plan_id}/ai/${w.id}`);
    for (const c of checks.filter((x) => bareHost(x.site) === host)) add("results", `Website check of ${host}`, `/seo/check/${c.id}`);
    for (const r of rules.filter((x) => x.state !== "unknown")) add("results", `${ruleWords(r)}: ${valueWords(r.watch, r.last_value)}${r.state === "crossed" ? " (crossed)" : ""}`, `${page}#rules`);
    const { pots } = await potsFor(q, p.id, co, now);
    for (const pot of pots.filter((x) => !x.suggested)) {
      const f = pot.figures, c = pot.currency;
      add("money", `${pot.name}: ${fmt(f.spent, c)} spent, ${fmt(f.held, c)} held, ${fmt(f.left < 0n ? 0n : f.left, c)} left of ${fmt(f.size + f.carried, c)}${pot.period === "month" ? " this month" : ""}`, `${page}#pots`);
    }
    for (const j of late) add("next", `Late: ${j.title}, ${lateWords(j.deadline!, now)}`, job(j));
    const until = new Date(+now + 7 * DAY);
    for (const j of jobs.filter((x) => LIVE.includes(x.state) && x.deadline && x.deadline >= now && x.deadline < until)) add("next", `Due ${DUE.format(j.deadline!)}: ${j.title}`, job(j));
    for (const j of jobs.filter((x) => x.state === "delivered")) add("next", `Waiting on your confirmation: ${j.title}`, job(j));
    for (const r of rules.filter((x) => x.waiting)) add("next", `Waiting on you: ${r.work_title ?? ruleWords(r)}`, `${page}#rules`);
    // new links Synergy found this week, strongest first (Checklist 93.8): as the company may see them, money links left to the Capital tab
    for (const l of await newLinksFor(q, co, since, 3)) add("links", `${l.kind === "intro" ? `${l.other} should meet` : l.other}: ${l.says}`, `/network/links#l-${l.id}`);
    return out;
  }
  for (const j of jobs) {
    if (j.confirmed_at && j.confirmed_at >= since) add("changed", `Done: ${j.title}`, job(j));
    else if (j.delivered_at && j.delivered_at >= since) add("changed", `Delivered, waiting on your confirmation: ${j.title}`, job(j));
    else if (j.accepted_at && j.accepted_at >= since) add("changed", `Taken: ${j.title}`, job(j));
  }
  for (const w of works) add("changed", `Made by Pantara AI: ${w.title}`, `/studio/${w.plan_id}/ai/${w.id}`);
  for (const c of checks.filter((x) => bareHost(x.site) === host)) add("changed", `Website check of ${host}`, `/seo/check/${c.id}`);
  for (const j of late) add("urgent", `Late: ${j.title}, ${lateWords(j.deadline!, now)}`, job(j));
  const alerts = await q.selectFrom("project_alerts").select(["kind", "title", "href"]).where("project_id", "=", p.id).where("company_id", "=", co).where("created_at", ">=", since)
    .where("kind", "!=", "job_late").orderBy("created_at").limit(20).execute(); // a late job is said above, from the job itself
  for (const a of alerts) add("urgent", a.title, a.href);
  return out;
}

export type BriefView = { kind: BriefKind; on: boolean; latest: { period: string; at: Date; lines: BriefLine[] } | null };
export type AlertView = { kind: AlertKind; label: string; says: string; on: boolean; needs: string | null; thresholdMinor: bigint | null; currency: string | null };
export type BriefsRead = {
  projectId: string; code: string; canSet: boolean; weekly: BriefView; daily: BriefView; alerts: AlertView[];
  recent: { title: string; href: string; at: Date }[];
  /** the reader has linked Telegram, so briefs and alerts reach them there too */ telegram: boolean;
};

/** The project's briefs and alert switches, or null when the reader is not on the project's company. Settings are the owner's. */
export async function briefsOf(viewer: Actor | null, projectId: string): Promise<BriefsRead | null> {
  const co = viewer?.companyId;
  if (!viewer || !co) return null;
  const p = await db().selectFrom("projects").select(["id", "code", "company_id"]).where("id", "=", projectId).where("company_id", "=", co).executeTakeFirst();
  if (!p) return null;
  const [settings, alertRows, briefs, recent, tg] = await Promise.all([
    db().selectFrom("project_brief_settings").select(["weekly", "daily"]).where("project_id", "=", p.id).where("company_id", "=", co).executeTakeFirst(),
    db().selectFrom("project_alert_settings").select(["kind", "on", "threshold_minor", "currency"]).where("project_id", "=", p.id).where("company_id", "=", co).execute(),
    db().selectFrom("project_briefs").select(["kind", "period", "created_at", "lines"]).distinctOn("kind").where("project_id", "=", p.id).where("company_id", "=", co)
      .orderBy("kind").orderBy("created_at", "desc").execute(),
    db().selectFrom("project_alerts").select(["title", "href", "created_at"]).where("project_id", "=", p.id).where("company_id", "=", co).orderBy("created_at", "desc").limit(5).execute(),
    db().selectFrom("telegram_links").select("tg_user_id").where("person_id", "=", viewer.personId).where("tg_user_id", "is not", null).executeTakeFirst(),
  ]);
  const brief = (kind: BriefKind, on: boolean): BriefView => {
    const b = briefs.find((x) => x.kind === kind);
    return { kind, on, latest: b ? { period: b.period, at: b.created_at, lines: linesOf(b.lines) } : null };
  };
  return {
    projectId: p.id, code: p.code, canSet: allowed(viewer, "project.alerts", { companyId: p.company_id }).ok,
    weekly: brief("weekly", settings?.weekly ?? true), daily: brief("daily", settings?.daily ?? false),
    alerts: alertSettings(alertRows).map((a) => ({ ...a, label: ALERTS[a.kind].label, says: ALERTS[a.kind].says, needs: ALERTS[a.kind].needs ?? null })),
    recent: recent.map((r) => ({ title: r.title, href: r.href, at: r.created_at })), telegram: !!tg,
  };
}
