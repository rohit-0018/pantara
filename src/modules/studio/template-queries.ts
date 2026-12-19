// The platform templates as the Studio's start screen offers them (Kirill 2026-11-22): every template in an open field, with an estimate of
// what it costs and how long it runs from the settled work there is (the anonymous figures /prices prints), and whether a model will cut it.
import { db } from "@/core/db/client";
import { locksOf } from "./locks";
import { planFor, biggerPlan } from "@/core/plans";
import { env } from "@/core/env";
import { engine } from "@/core/ports/engine";
import { questionsOf, tailorNotes, answersFor } from "@/core/engine/tailor";
import { fits, clears } from "@/core/engine/rules";
import { normaliseCut, fixedFees } from "@/core/engine/cut";
import type { CutTemplate, CutRow } from "@/core/ports/engine";
import { typicalPrices } from "@/modules/prices/queries";
import { fieldHues } from "./studio-queries";
import { chainWeeks, sizedWeeks } from "./board";
import { toCard, byOrder, compact, type TemplateCard, type Typical } from "./ui/templates/shape";
import { learnedOf, LEARN_AFTER } from "./template-learning";
import { industryRank } from "@/core/industries";
import { industryTagsOf } from "@/core/industry-reads";
import { questionsToText } from "./template-text";
import { minorOf, type TemplateRow } from "./template-row";

/** Platform templates only: a company's own trades are offered among the suggestions, by their own short titles. */
export async function templateCards(currency = "GBP", companyId?: string | null): Promise<TemplateCard[]> {
  const [rows, hues, typical, types] = await Promise.all([
    db().selectFrom("cut_templates").innerJoin("fields as f", "f.id", "cut_templates.field_id")
      .select(["cut_templates.label", "cut_templates.title", "cut_templates.field_id", "cut_templates.rows", "cut_templates.questions", "cut_templates.confidence", "cut_templates.industry_tags"])
      .where("f.open", "=", true).where("cut_templates.source", "=", "platform").where("cut_templates.company_id", "is", null).limit(100).execute(),
    fieldHues(), typicalPrices(),
    db().selectFrom("job_types").innerJoin("fields as f", "f.id", "job_types.field_id").select(["job_types.code", "job_types.field_id", "job_types.name"]).where("f.open", "=", true).where("job_types.active", "=", true).execute(),
  ]);
  const open = { fields: new Set(types.map((t) => t.field_id)), types: new Set(types.map((t) => t.code)) }; // what can be posted today: the coverage
  const flat = Object.fromEntries(Object.entries(hues).map(([id, h]) => [id, { name: h.name, solid: h.hue.solid, deep: h.hue.deep }]));
  const registry = types.map((t) => ({ code: t.code, field: t.field_id, name: t.name, active: true }));
  const typ = (field: string) => typical.get(`${field}:${currency}`);
  // the reader's plan's ceiling on jobs a brief becomes (acts/plan toCap), so a template's review says when its jobs pass it (design/32)
  const plan = companyId ? await planFor(db(), companyId).catch(() => null) : null;
  const cap = plan ? { max: plan.caps.studio_jobs, plan: plan.name, up: await biggerPlan(db(), "studio_jobs", plan.caps.studio_jobs) } : undefined;
  // the company's own industry's templates first, then its bracket's (client checklist, item 74.5); the order is otherwise as it was
  const mine = await industryTagsOf(companyId);
  const rank = new Map(rows.map((t) => [t.label, industryRank(t.industry_tags, mine)]));
  return rows.map((t) => {
    const card = toCard(t, flat, typ, currency, questionsOf(t.questions), open);
    return { ...card, ...(cutEstimate(normaliseCut(t.rows, registry), currency, typ) ?? {}), ...(cap && Number.isFinite(cap.max) ? { cap } : {}) };
  }).sort(byOrder).sort((a, z) => (rank.get(a.label) ?? 2) - (rank.get(z.label) ?? 2));
}

/** Pure: a template's cost and weeks as a cut of it would print them (client call 2026-11-24, S7): the template's own estimate (an official
 *  fee as the fee), a bare row from its field's settled work, else the middle of the others (acts/plan settledPrice, estimateGaps); capital is no cost; weeks
 *  run along the longest chain, each row settled work's median or its size and phase (board sizedWeeks). Null when no row has a price. */
export function cutEstimate(rows: CutRow[], currency: string, typical: (field: string) => Typical | undefined): Pick<TemplateCard, "cost" | "weeks"> | null {
  const work = fixedFees(rows, currency).filter((r) => r.field !== "CP");
  let settled = 0, n = 0;
  const priced = work.map((r) => {
    const t = typical(r.field);
    const weeks = t && !t.thin && t.weeks && t.weeks >= 1 / 7 ? t.weeks : null;
    if (r.estimate) return { r, price: Number(r.estimate.minor), weeks };
    if (t && !t.thin && t.p50 !== null) { settled++; n += t.n; return { r, price: Number(t.p50), weeks }; }
    return { r, price: null, weeks };
  });
  const known = priced.map((x) => x.price).filter((v): v is number => v !== null).sort((a, z) => a - z);
  if (!known.length) return null;
  const mid = known[Math.floor((known.length - 1) / 2)]!;
  const total = priced.reduce((a, x) => a + (x.price ?? mid), 0);
  const weeksBy = new Map(priced.map((x) => [x.r.seq, x.weeks ?? (x.r.ai?.marketWeeks || sizedWeeks(x.r.phase, BigInt(Math.round(x.price ?? mid))))]));
  const w = Math.max(1, Math.round(chainWeeks(rows.map((r) => ({ seq: r.seq, dependsOn: r.dependsOn, weeks: weeksBy.get(r.seq) ?? 0 })))));
  const basis = settled === 0 ? "estimate" : settled === work.length ? "settled" : "mixed";
  return { cost: { low: total, high: total, currency, basis, n, say: compact(total, currency) }, weeks: { low: w, high: w, basis, say: `${w} wk${w === 1 ? "" : "s"}` } };
}

/** Each platform template's words for the templates page's goal search: its title, its jobs and its questions (client call 2026-11-24, S7). */
export async function templateWords(): Promise<Record<string, string>> {
  const rows = await db().selectFrom("cut_templates").innerJoin("fields as f", "f.id", "cut_templates.field_id").select(["cut_templates.label", "cut_templates.title", "cut_templates.rows", "cut_templates.questions", "f.name"])
    .where("f.open", "=", true).where("cut_templates.source", "=", "platform").where("cut_templates.company_id", "is", null).limit(100).execute();
  return Object.fromEntries(rows.map((t) => [t.label, [t.title, t.name, ...((Array.isArray(t.rows) ? t.rows : []) as { title?: unknown }[]).map((r) => (typeof r.title === "string" ? r.title : "")),
    ...questionsOf(t.questions).flatMap((q) => [q.ask, ...q.options.map((o) => o.label)])].join(" ")]));
}

const GENERIC = new Set(["starter", "open", "start", "build", "launch", "organise", "renovate", "run", "business", "product", "online", "local"]);
/** A template's words for a match: its own matches, the parts of its label and the words of its title (a starter's matches are its label). */
const termsOf = (t: { label: string; title: string; matches: string[] }) =>
  [...new Set([...t.matches, ...t.label.split("-"), ...(t.title.toLowerCase().match(/[a-z][a-z0-9]{2,}/g) ?? [])].filter((w) => w.length > 2 && !GENERIC.has(w)))];

export type FittingTemplate = { label: string; title: string; jobs: number; questions: number };
/** The written-up templates that fit an objective, best first (client call 2026-11-24, 01:15:39: offer one when it exists, never force it). */
export async function fittingTemplates(objective: string, companyId: string): Promise<FittingTemplate[]> {
  const rows = await db().selectFrom("cut_templates").innerJoin("fields as f", "f.id", "cut_templates.field_id")
    .select(["cut_templates.label", "cut_templates.title", "cut_templates.matches", "cut_templates.rows", "cut_templates.questions", "cut_templates.confidence", "cut_templates.field_id", "cut_templates.source"])
    .where("f.open", "=", true).where((eb) => eb.or([eb("cut_templates.source", "=", "platform"), eb("cut_templates.company_id", "=", companyId)])).execute();
  return fitting(objective, rows.map((t) => ({ label: t.label, title: t.title, field: t.field_id, matches: t.matches, rows: (Array.isArray(t.rows) ? t.rows : []) as CutTemplate["rows"], source: t.source, confidence: Number(t.confidence), questions: questionsOf(t.questions) })));
}

/** Offered only, never cut from these words: a pick still cuts by the template's exact title (rules cutFromNamedTemplate). */
export function fitting(objective: string, templates: CutTemplate[]): FittingTemplate[] {
  return fits(objective, templates.map((t) => ({ ...t, matches: termsOf(t) }))).filter((h) => clears(h, "strong") && h.t.rows.length > 0).slice(0, 3)
    .map((h) => ({ label: h.t.label, title: h.t.title, jobs: h.t.rows.length, questions: h.t.questions?.length ?? 0 }));
}

/** A model cuts the work here (its key is set), so a template's answers can shape the jobs; else Pantara's own rules build it as written. */
export async function aiCuts(): Promise<boolean> {
  return (await engine()).name === "claude" && !!env().ANTHROPIC_API_KEY;
}

const PHASE_WORD: Record<string, string> = { ground: "Groundwork", build: "Build", verify: "Checks", ship: "Launch" };

/** What the Studio says once a template is opened as a project (design/32): the template, each answer and what it changed, the plan by phase
 *  and who makes what, as markdown for the project's conversation. Read from the plan and its template; nothing is written here. */
export async function templateSummary(planId: string, companyId: string): Promise<string | null> {
  const p = await db().selectFrom("studio_plans").select(["id", "rows", "template_label", "template_answers", "objective", "project_id"]).where("id", "=", planId).where("company_id", "=", companyId).executeTakeFirst();
  if (!p?.template_label) return null;
  const t = await db().selectFrom("cut_templates").select(["title", "rows", "questions"]).where("label", "=", p.template_label).executeTakeFirst();
  if (!t) return null;
  const rows = (p.rows as { seq: number; title: string; phase?: string; ai?: unknown; by?: string; fieldId: string }[]) ?? [];
  const questions = questionsOf(t.questions);
  const kept = keptAnswers(p.template_answers);
  const notes = kept.saw?.notes ?? (kept.given ? tailorNotes(t.rows as CutRow[], questions, kept.given) : []);
  const phases = ["ground", "build", "verify", "ship"].map((ph) => ({ ph, n: rows.filter((r) => (r.phase ?? "build") === ph) })).filter((x) => x.n.length);
  const ai = rows.filter((r) => r.by === "ai" || (!!r.ai && r.by !== "market")).length;
  const changed = notes.flatMap((n) => [...n.dropped.map((d) => `- Left out: ${d}`), ...n.added.map((a) => `- Added: ${a}`)]);
  // the jobs the answers keep, against what the plan holds: the member's plan breaks a brief into so many (acts/plan toCap)
  const given = answersFor(questions, kept.given ?? {});
  const picked = questions.flatMap((q) => q.options.filter((o) => ([] as string[]).concat(given[q.id]!).includes(o.value)));
  const out = new Set(picked.flatMap((o) => o.drop ?? []));
  const meant = [...(t.rows as CutRow[]).filter((r) => !out.has(r.seq)).map((r) => r.title), ...picked.flatMap((o) => (o.add ?? []).map((r) => r.title))];
  const later = (kept.saw?.meant ?? meant).filter((title) => !rows.some((r) => r.title === title)); // a plan cut before every row was kept (client checklist 2026-12-14); as cut, not as the template reads now (QA 17 Dec E4)
  const locks = await locksOf(db(), companyId, p);
  const shut = rows.filter((r) => locks.locked.has(r.seq)).map((r) => r.title);
  const place = p.objective.split("\n").slice(1).join(" ").trim(); // "Based in Leeds." under the title
  return [
    `**Your plan from the template "${kept.saw?.title ?? t.title}"**${place ? `\n${place}` : ""}`,
    notes.length ? `**Your answers**\n${notes.map((n) => `- ${n.ask} **${n.said}**`).join("\n")}` : "",
    changed.length ? `**What that changed**\n${changed.join("\n")}` : "**What that changed**\nNothing: the template as written fits.",
    `**The plan: ${rows.length} job${rows.length === 1 ? "" : "s"}**\n${phases.map((x) => `- ${PHASE_WORD[x.ph] ?? x.ph}: ${x.n.map((r) => r.title).join(" · ")}`).join("\n")}`,
    shut.length ? `**Locked (${shut.length})**\n${locks.says} Locked: ${shut.join(" · ")}.` : "",
    later.length ? `**Listed for later (${later.length})**\nYour plan takes ${rows.length} jobs at a time, so these wait: ${later.join(" · ")}. A bigger plan (Plans) takes them all now.` : "",
    ai ? `Pantara AI can make ${ai} of these here; the rest go to companies on the Market when you post them.` : "Each job goes to companies on the Market when you post it.",
    "Check the prices on the map, then post the jobs you are ready for. Ask me to change anything.",
  ].filter(Boolean).join("\n\n");
}

/** Every platform template for the operator's Templates page (Checklist 32): its jobs and questions, how many plans were cut from it, how
 *  many of their jobs have finished, and whether an operator has changed it (then the system seed leaves it alone). */
export async function opsTemplates() {
  const [rows, plans, done] = await Promise.all([
    db().selectFrom("cut_templates").innerJoin("fields as f", "f.id", "cut_templates.field_id")
      .select(["cut_templates.label", "cut_templates.title", "cut_templates.rows", "cut_templates.questions", "cut_templates.edited_at", "f.name as field", "f.open"])
      .where("cut_templates.source", "=", "platform").where("cut_templates.company_id", "is", null).orderBy("cut_templates.title").execute(),
    db().selectFrom("studio_plans").select(["template_label", (eb) => eb.fn.countAll<string>().as("n")]).where("template_label", "is not", null).groupBy("template_label").execute(),
    db().selectFrom("cut_template_outcomes").select(["label", (eb) => eb.fn.countAll<string>().as("n")]).groupBy("label").execute(),
  ]);
  const cut = new Map(plans.map((p) => [p.template_label!, Number(p.n)])), fin = new Map(done.map((d) => [d.label, Number(d.n)]));
  return rows.map((t) => ({ label: t.label, title: t.title, field: t.field, open: t.open, jobs: Array.isArray(t.rows) ? t.rows.length : 0, questions: questionsOf(t.questions).length,
    starter: t.label.startsWith("starter-"), plans: cut.get(t.label) ?? 0, finished: fin.get(t.label) ?? 0, editedAt: t.edited_at }));
}

/** One platform template as its operator page edits it: the jobs, the questions as plain lines, the open fields and job types for an added
 *  job, and each job's finished figures (template-learning: three finished set its price). */
export async function opsTemplate(label: string) {
  const t = await db().selectFrom("cut_templates").select(["label", "title", "field_id", "matches", "rows", "questions", "edited_at"]).where("label", "=", label).where("source", "=", "platform").where("company_id", "is", null).executeTakeFirst();
  if (!t) return null;
  const [fields, types, outcomes, plans] = await Promise.all([
    db().selectFrom("fields").select(["id", "name"]).where("open", "=", true).orderBy("position").execute(),
    db().selectFrom("job_types").select(["code", "field_id", "name"]).where("active", "=", true).orderBy("code").execute(),
    db().selectFrom("cut_template_outcomes").select(["row_title", "currency", "price", "days"]).where("label", "=", label).execute(),
    db().selectFrom("studio_plans").select((eb) => eb.fn.countAll<string>().as("n")).where("template_label", "=", label).executeTakeFirstOrThrow(),
  ]);
  const learned = learnedOf(outcomes);
  const rows = ((t.rows ?? []) as TemplateRow[]).map((r) => {
    const all = [...learned].filter(([k]) => k.startsWith(`${r.title.trim().toLowerCase()}|`)).map(([, l]) => l);
    return { ...r, minor: minorOf(r), finished: all.map((l) => ({ n: l.n, p50: l.p50.toString(), currency: l.currency, days: l.days, counts: l.n >= LEARN_AFTER })) };
  });
  const questions = questionsOf(t.questions);
  return { label: t.label, title: t.title, field: t.field_id, matches: t.matches, rows, questions, questionsText: questionsToText(questions), editedAt: t.edited_at, fields, types, plans: Number(plans.n), learnAfter: LEARN_AFTER };
}

/** What a member's answers changed in a plan cut from a template (Checklist 32), for the plan and project pages: the template, each answer, and
 *  the jobs it left out or added. Null for a plan not cut from a template's questions. Read only. */
export async function templateChanges(planId: string, companyId: string): Promise<{ label: string; title: string; answers: { ask: string; said: string; dropped: string[]; added: string[] }[] } | null> {
  const p = await db().selectFrom("studio_plans").select(["template_label", "template_answers"]).where("id", "=", planId).where("company_id", "=", companyId).executeTakeFirst();
  if (!p?.template_label) return null;
  const kept = keptAnswers(p.template_answers);
  if (kept.saw) return { label: p.template_label, title: kept.saw.title, answers: kept.saw.notes };
  const t = await db().selectFrom("cut_templates").select(["label", "title", "rows", "questions"]).where("label", "=", p.template_label).executeTakeFirst();
  if (!t) return null;
  const questions = questionsOf(t.questions);
  return { label: t.label, title: t.title, answers: kept.given && questions.length ? tailorNotes(t.rows as CutRow[], questions, kept.given) : [] };
}

type Saw = { title: string; notes: ReturnType<typeof tailorNotes>; /** the jobs the answers meant, when the plan was cut */ meant?: string[] };
/** studio_plans.template_answers as kept: `{ answers, saw }`, what the member was asked and picked at the cut (acts/plan decompose), or the
 *  bare answers of a plan cut before, read against the live template. */
function keptAnswers(raw: unknown): { given: Record<string, unknown> | null; saw: Saw | null } {
  const o = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : null;
  const saw = o?.saw as Saw | undefined;
  return saw && typeof saw.title === "string" && Array.isArray(saw.notes) ? { given: (o!.answers ?? null) as Record<string, unknown> | null, saw } : { given: o, saw: null };
}
