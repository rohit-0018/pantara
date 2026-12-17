// A step becoming unblocked raises one notification to whoever holds it (SPEC §Projects · 6, U2): when what it waited on is done, and
// when the owner takes away what blocked it (a dependency or a job removed, gap P2-13). Once per blocked spell, not once ever: a step
// blocked again by a new dependency is told again when that clears.
import { onEvent, emitEvent } from "@/core/events";
import { enqueue } from "@/core/jobs";
import { notifyCompany } from "@/core/notify";
import type { Tx } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { fmt } from "@/core/money";
import { fmtDate } from "@/core/when";
import { potsFor } from "./pot-queries";
import { bareHost, crossedOf, ruleWords, valueWords, type RuleAction, type RuleWatch } from "./rules";
import { ALERTS, type AlertKind } from "./briefs";
import { websiteOf } from "./queries";

const DONE = new Set(["confirmed", "paid"]);
const OVER = ["confirmed", "paid", "withdrawn", "expired", "handed_back"]; // a step that is over is never "unblocked"

/** Tell the holder (or the poster, while nobody holds it) of each step that nothing undone blocks any more. */
export async function tellUnblocked(tx: Tx, jobIds: string[]) {
  if (!jobIds.length) return;
  const steps = await tx.selectFrom("jobs as j").innerJoin("projects as p", "p.id", "j.project_id").select(["j.id", "j.code", "j.title", "j.holder_company_id", "j.company_id", "p.code as project_code"])
    .where("j.id", "in", [...new Set(jobIds)]).where("j.state", "not in", OVER).execute();
  for (const j of steps) {
    const still = await tx.selectFrom("project_dependencies as d").innerJoin("jobs as x", "x.id", "d.depends_on_job_id").select("x.id").where("d.job_id", "=", j.id).where("x.state", "not in", ["confirmed", "paid"]).executeTakeFirst();
    if (still) continue; // something else still blocks it
    const last = await tx.selectFrom("events").select(["name"]).where("subject_id", "=", j.id).where("name", "in", ["project.step_unblocked", "project.step_blocked"]).orderBy("at", "desc").orderBy("id", "desc").limit(1).executeTakeFirst();
    if (last?.name === "project.step_unblocked") continue; // told already since it was last blocked, however many predecessors finish
    await tx.insertInto("events").values({ id: uuidv7(), at: new Date(), name: "project.step_unblocked", subject_type: "job", subject_id: j.id, actor_person_id: null, actor_company_id: null, data: JSON.stringify({ code: j.code, project: j.project_code }), request_id: null, op_id: null }).execute();
    const who = j.holder_company_id ?? j.company_id;
    await notifyCompany(tx, who, { category: "projects", kind: "project.step_unblocked", title: `${j.code} is unblocked · ${j.title.slice(0, 40)}`, body: `${j.title} · nothing it waits on is left undone.`, href: `/jobs/${j.code}` });
  }
}

for (const name of ["job.confirmed", "job.paid", "dispute.decided", "job.team_done"]) { // team work done by the company itself counts as done too (Checklist 49.4)
  onEvent(name, "projects.unblock", async (e, tx) => {
    const done = await tx.selectFrom("jobs").select(["id", "project_id", "state"]).where("id", "=", e.subjectId).executeTakeFirst();
    if (!done?.project_id || !DONE.has(done.state)) return;
    const dependants = await tx.selectFrom("project_dependencies").select("job_id").where("project_id", "=", done.project_id).where("depends_on_job_id", "=", done.id).execute();
    await tellUnblocked(tx, dependants.map((d) => d.job_id));
  });
}

// A pot at 80% warns the owner once a period (Checklist 45.4): checked when a job is posted, alone (job.posted, its project_id) or from a
// plan (studio.posted, after the plan's rows carry the job). A job's price and Pantara's fee count from posting (item 11).
export async function warnPots(tx: Tx, projectId: string) {
  const p = await tx.selectFrom("projects").select(["id", "code", "title", "company_id"]).where("id", "=", projectId).executeTakeFirst();
  if (!p) return;
  const { pots } = await potsFor(tx, p.id, p.company_id);
  for (const pot of pots) {
    if (pot.suggested || !pot.figures.warn || pot.warnedFor === pot.periodNow) continue; // a suggested pot counts once kept (Checklist 31)
    await tx.updateTable("project_pots").set({ warned_for: pot.periodNow }).where("id", "=", pot.id).execute();
    const pct = Math.round(pot.figures.share * 100);
    await raiseAlert(tx, { projectId: p.id, companyId: p.company_id, kind: "pot_80", key: `${pot.id}:${pot.periodNow}`, notice: "pot.warning", title: `${pot.name} is at ${pct}%`, body: `${p.title} · ${pot.name} has ${fmt(pot.figures.left < 0n ? 0n : pot.figures.left, pot.currency)} left${pot.period === "month" ? " this month" : ""}.`, href: `/projects/${p.code}#pots` });
  }
}
onEvent("job.posted", "projects.potWarning", async (e, tx) => {
  const j = await tx.selectFrom("jobs").select("project_id").where("id", "=", e.subjectId).executeTakeFirst();
  if (j?.project_id) await warnPots(tx, j.project_id);
});
// a pot made smaller can cross 80% with nothing posted (QA 15 Dec Q15-12)
for (const name of ["pot.set", "pot.undone", "pot.kept"]) onEvent(name, "projects.potWarningSet", async (e, tx) => { await warnPots(tx, e.subjectId); });
onEvent("studio.posted", "projects.potWarningPlan", async (e, tx) => {
  const code = (e.data as { project?: string | null } | null)?.project;
  if (!code) return;
  const p = await tx.selectFrom("projects").select("id").where("code", "=", code).executeTakeFirst();
  if (p) await warnPots(tx, p.id);
});

// Rules (Checklist items 7, 8, 10): a finished weekly check is read against every Rule switched on for that website. The first check that
// finds the line crossed does what the owner chose, once a crossing: tell them, put the work on the to-do list, or start the work within the
// limits (the Studio's studio.ruleStart posts it, or hands it back to the owner with the reason). A check back on the right side re-arms it.
export async function checkRules(tx: Tx, companyId: string, watch: RuleWatch, hosts: string[], value: number | null) {
  const names = [...new Set(hosts.map(bareHost).filter(Boolean))];
  if (!names.length) return;
  const rules = await tx.selectFrom("project_rules as r").innerJoin("projects as p", "p.id", "r.project_id").selectAll("r").select(["p.code", "p.title as project_title"])
    .where("r.company_id", "=", companyId).where("r.watch", "=", watch).where("r.host", "in", names).where("r.active", "=", true).forUpdate().execute();
  const now = new Date();
  for (const r of rules) {
    const c = crossedOf(r.watch, r.line, value);
    if (c === null) { await tx.updateTable("project_rules").set({ checked_at: now }).where("id", "=", r.id).execute(); continue; }
    const fresh = c && r.state !== "crossed";
    await tx.updateTable("project_rules").set({ state: c ? "crossed" : "kept", last_value: value, checked_at: now, ...(fresh && { crossed_at: now, ...(r.action === "suggest" && { waiting: true, held_why: null }) }) }).where("id", "=", r.id).execute();
    if (!fresh) continue;
    const rule = ruleWords(r), found = valueWords(r.watch, value), action = r.action as RuleAction;
    await emitEvent(tx, null, { name: "rule.crossed", subjectType: "project", subjectId: r.project_id, data: { ruleId: r.id, rule, found, action } });
    // Start tells the owner once the limits decide (studio.ruleStart), with what this check found (QA 15 Dec Q15-11)
    if (action === "start") { await enqueue("studio.ruleStart", { ruleId: r.id, rule, found, crossedAt: now.getTime() }, { tx }); continue; }
    const body = action === "tell" ? `${r.project_title} · this week: ${found}.` : `${r.project_title} · this week: ${found}. "${r.work_title ?? "The work"}" is on your to-do list.`;
    await raiseAlert(tx, { projectId: r.project_id, companyId, kind: "rule_crossed", key: `${r.id}:${now.toISOString()}`, notice: "rule.crossed", title: `Rule crossed: ${rule}`.slice(0, 140), body: body.slice(0, 240), href: `/projects/${r.code}#rules` });
  }
}
onEvent("seo.ai_checked", "projects.rulesAi", async (e, tx) => {
  const d = (e.data ?? {}) as { companyId?: string; domains?: string[]; visibility?: number | null };
  if (d.companyId) await checkRules(tx, d.companyId, "ai_mentions", d.domains ?? [], typeof d.visibility === "number" ? Math.round(d.visibility * 100) : null);
});
onEvent("seo.site_checked", "projects.rulesSite", async (e, tx) => {
  const d = (e.data ?? {}) as { companyId?: string; host?: string; problems?: number | null };
  if (d.companyId && d.host) await checkRules(tx, d.companyId, "site_problems", [d.host], typeof d.problems === "number" ? d.problems : null);
});

// Instant alerts (Checklist 38.3, 39): one path for every kind, so each is a switch the owner sets, raised once per key (a late job and
// its deadline, a pot and its period, a site and its day, a Rule and its crossing), and told in the app, by email (the owner's mail
// settings) and on Telegram to each owner who linked it. Written in the transaction that found it; Telegram is sent from the queue.
export type Alert = { projectId: string; companyId: string; kind: AlertKind; key: string; title: string; body: string | null; href: string; /** the notification's kind */ notice: string; /** a date said as "{when}" */ when?: Date | null };
export async function raiseAlert(tx: Tx, a: Alert): Promise<boolean> {
  const set = await tx.selectFrom("project_alert_settings").select("on").where("project_id", "=", a.projectId).where("kind", "=", a.kind).executeTakeFirst();
  if (!(set?.on ?? ALERTS[a.kind].on)) return false;
  const row = await tx.insertInto("project_alerts").values({ id: uuidv7(), project_id: a.projectId, company_id: a.companyId, kind: a.kind, key: a.key.slice(0, 200), title: a.title.slice(0, 200), body: a.body, href: a.href })
    .onConflict((oc) => oc.columns(["project_id", "kind", "key"]).doNothing()).returning("id").executeTakeFirst();
  if (!row) return false; // raised already: a retry or a second check of the same thing
  await notifyCompany(tx, a.companyId, { category: "projects", kind: a.notice, title: a.title, body: a.body, href: a.href, when: a.when ?? null }, { roles: ["owner"] });
  const said = (x: string | null) => (x && a.when ? x.replaceAll("{when}", fmtDate(a.when)) : x);
  await tellTelegram(tx, a.companyId, ["owner"], [said(a.title), said(a.body), a.href].filter(Boolean).join("\n"));
  return true;
}

/** A message for each person of the company in these roles who linked Telegram (connectors' telegram_links); sent by projects.telegram,
 *  retried there, never while the request waits. `text` may end with a Pantara path, which the job makes a full link. */
export async function tellTelegram(tx: Tx, companyId: string, roles: ("owner" | "manager")[], text: string) {
  const people = await tx.selectFrom("memberships as m").innerJoin("telegram_links as l", "l.person_id", "m.person_id").select("m.person_id")
    .where("m.company_id", "=", companyId).where("m.removed_at", "is", null).where("m.role", "in", roles).where("l.tg_user_id", "is not", null).execute();
  for (const p of people) await enqueue("projects.telegram", { personId: p.person_id, text: text.slice(0, 4000) }, { tx, maxAttempts: 5 });
}

/** The website down (item 38.3): a check that could not read the site alerts each project whose website it is, once a day while it stays down. */
export async function siteDown(tx: Tx, companyId: string, host: string, now = new Date()) {
  const name = bareHost(host);
  if (!name) return;
  const projects = await tx.selectFrom("projects").select(["id", "code", "title", "business_profile", "reference_links"]).where("company_id", "=", companyId).execute();
  const ruled = new Set((await tx.selectFrom("project_rules").select("project_id").where("company_id", "=", companyId).where("host", "=", name).execute()).map((r) => r.project_id));
  for (const p of projects.filter((x) => ruled.has(x.id) || bareHost(websiteOf(x) ?? "") === name)) {
    await raiseAlert(tx, { projectId: p.id, companyId, kind: "site_down", key: `${name}:${now.toISOString().slice(0, 10)}`, notice: "site.down", title: `${name} is down`.slice(0, 140), body: `${p.title} · the website check could not read ${name}.`, href: `/projects/${p.code}#briefs` });
  }
}
onEvent("seo.site_checked", "projects.siteDown", async (e, tx) => {
  const d = (e.data ?? {}) as { companyId?: string; host?: string; problems?: number | null; blocked?: boolean };
  if (d.companyId && d.host && d.problems === null && !d.blocked) await siteDown(tx, d.companyId, d.host); // a site that blocked the check is not down: "couldn't read"
});

// every project has one owner (Checklist 96): the person who started it when they own the company, else the company's first owner; whoever
// else started it runs it as a manager through their company role
onEvent("project.created", "projects.owner", async (e, tx) => {
  if (await tx.selectFrom("project_roles").select("person_id").where("project_id", "=", e.subjectId).where("role", "=", "owner").executeTakeFirst()) return;
  const p = await tx.selectFrom("projects").select("company_id").where("id", "=", e.subjectId).executeTakeFirst();
  if (!p) return;
  const owners = await tx.selectFrom("memberships").select("person_id").where("company_id", "=", p.company_id).where("role", "=", "owner").where("removed_at", "is", null).orderBy("created_at").execute();
  const who = owners.find((o) => o.person_id === e.actorPersonId)?.person_id ?? owners[0]?.person_id;
  if (who) await tx.insertInto("project_roles").values({ project_id: e.subjectId, person_id: who, role: "owner", added_by: e.actorPersonId }).onConflict((oc) => oc.doNothing()).execute();
});
