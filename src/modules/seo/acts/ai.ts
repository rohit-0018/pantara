// seo.setBrands / addPrompt / editPrompt / retirePrompt / runAnswers — GEO spec §6.1, §7-8, §12; credits quoted, failed answers refunded.
import { ASSESS_VERSION } from "@/core/engine/assess";
import { sql } from "kysely";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { enqueue } from "@/core/jobs";
import { planFor } from "@/core/plans";
import { engine, creditBalance, priceFor } from "@/core/ports/engine";
import { markSwitchedOn } from "@/core/switch-credits";
import type { Tx } from "@/core/db/client";
import { SetBrandsInput, AddPromptInput, EditPromptInput, RetirePromptInput, RunAnswersInput, SetWeeklyInput, CreateBrandProjectInput, MarkDoneInput, ShareRunInput, TrackCompetitorInput, SetFactsInput } from "../schema";
import { brandClassOf, domainOf, CLASSIFIER_VERSION, type BrandRef } from "../ai-classify";
import { surfaces, AI_VIS_CALL, AI_ASSESS_CALL, MAX_PROMPTS } from "../ai-surfaces";
import { cohortKey } from "../ai-trends";
import { shareId } from "@/modules/studio/acts/share";

const clean = (xs: string[]) => [...new Set(xs.map((x) => x.trim()).filter(Boolean))];
const domains = (xs: string[]) => [...new Set(xs.map(domainOf).filter((d): d is string => !!d))];

/** The brand project an act works in: the one named, if it is this company's and active; else the company's first, made when it has none
 *  (owner 2026-11-28: several brands per company). Every brand, prompt, run and schedule below belongs to it. */
export async function projectFor(tx: Tx, companyId: string, projectId?: string): Promise<string> {
  if (projectId) {
    const p = await tx.selectFrom("ai_vis_projects").select("id").where("id", "=", projectId).where("company_id", "=", companyId).where("active", "=", true).executeTakeFirst();
    if (!p) throw new Refused("No such brand project.", "not-found");
    return p.id;
  }
  const first = await tx.selectFrom("ai_vis_projects").select("id").where("company_id", "=", companyId).where("active", "=", true).orderBy("created_at").orderBy("id").executeTakeFirst();
  if (first) return first.id;
  const id = uuidv7();
  await tx.insertInto("ai_vis_projects").values({ id, company_id: companyId, name: "Main brand" }).execute();
  return id;
}

async function brandsOf(tx: Tx, projectId: string): Promise<BrandRef[]> {
  return (await tx.selectFrom("ai_vis_brands").select(["id", "name", "is_target", "aliases", "domains"]).where("project_id", "=", projectId).where("active", "=", true).execute())
    .map((b) => ({ id: b.id, name: b.name, isTarget: b.is_target, aliases: b.aliases, domains: b.domains }));
}

/** Only House reads its visibility (Pantara-Plans.pdf: SEO & GEO), as the site scan. */
async function house(tx: Tx, companyId: string) {
  const plan = await planFor(tx, companyId);
  if (!plan.features.seo_scan) throw new Refused(`AI answers are part of House. ${plan.name} does not include them; move to House on Plans.`, "plan", { href: "/premium#plan-house" });
}

export const setBrands = defineAct({
  name: "seo.setBrands",
  input: SetBrandsInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.edit", null);
    const co = actor.companyId!;
    const pr = await projectFor(tx, co, input.projectId);
    await sql`select pg_advisory_xact_lock(hashtext(${`ai_vis:${pr}`}))`.execute(tx);
    const all = [{ ...input.target, isTarget: true }, ...input.competitors.map((c) => ({ ...c, isTarget: false }))];
    const names = all.map((b) => b.name.trim().toLowerCase());
    if (new Set(names).size !== names.length) throw new Refused("Each brand once: two have the same name.", "input", { field: "competitors" });
    const had = await tx.selectFrom("ai_vis_brands").select(["id", "name"]).where("project_id", "=", pr).forUpdate().execute();
    const kept: string[] = [];
    // one active target at a time (index ai_vis_brands_target): cleared first, so a renamed business or a promoted rival takes it (review 2026-11-27)
    await tx.updateTable("ai_vis_brands").set({ is_target: false }).where("project_id", "=", pr).execute();
    for (const b of all) {
      const row = { name: b.name.trim(), is_target: b.isTarget, aliases: clean(b.aliases), domains: domains(b.domains), active: true };
      const same = had.find((h) => h.name.toLowerCase() === row.name.toLowerCase());
      if (same) { await tx.updateTable("ai_vis_brands").set(row).where("id", "=", same.id).execute(); kept.push(same.id); }
      else { const id = uuidv7(); await tx.insertInto("ai_vis_brands").values({ id, company_id: co, project_id: pr, ...row }).execute(); kept.push(id); }
    }
    // a brand taken off the list is set aside, never deleted: the answers that named it stay as they were read
    if (had.length) await tx.updateTable("ai_vis_brands").set({ active: false, is_target: false }).where("project_id", "=", pr).where("id", "not in", kept.length ? kept : [uuidv7()]).execute();
    // a project still called "Main brand" takes the business's name
    await tx.updateTable("ai_vis_projects").set({ name: input.target.name.trim().slice(0, 80) }).where("id", "=", pr).where("name", "=", "Main brand").execute().catch(() => undefined);
    await emit({ name: "seo.ai_brands_set", subjectType: "company", subjectId: co, data: { brands: all.length, projectId: pr } });
    return did(`Saved ${input.target.name.trim()} and ${input.competitors.length} competitor${input.competitors.length === 1 ? "" : "s"}.`, { href: `/seo/ai?p=${pr}` });
  },
});

export const addPrompt = defineAct({
  name: "seo.addPrompt",
  input: AddPromptInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.edit", null);
    const co = actor.companyId!;
    const pr = await projectFor(tx, co, input.projectId);
    await sql`select pg_advisory_xact_lock(hashtext(${`ai_vis:${pr}`}))`.execute(tx);
    const n = await tx.selectFrom("ai_vis_prompts").select(sql<number>`count(*)::int`.as("n")).where("project_id", "=", pr).where("active", "=", true).executeTakeFirstOrThrow();
    if (n.n >= MAX_PROMPTS) throw new Refused(`Up to ${MAX_PROMPTS} prompts at once: retire one first.`, "cap");
    const id = uuidv7();
    await tx.insertInto("ai_vis_prompts").values({ id, company_id: co, project_id: pr, provenance: input.suggested ? "ai_suggested" : "manual", topic: input.topic ?? null, funnel: input.funnel ?? null }).execute();
    await tx.insertInto("ai_vis_prompt_versions").values({ id: uuidv7(), prompt_id: id, version: 1, text: input.text, language: input.language, market: input.market ?? null, brand_class: brandClassOf(input.text, await brandsOf(tx, pr)) }).execute();
    await emit({ name: "seo.ai_prompt_added", subjectType: "company", subjectId: co, data: { promptId: id } });
    return did("Prompt added.", { href: `/seo/ai?p=${pr}`, shows: { promptId: id } });
  },
});

export const editPrompt = defineAct({
  name: "seo.editPrompt",
  input: EditPromptInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.edit", null);
    const co = actor.companyId!;
    const p = await tx.selectFrom("ai_vis_prompts").select(["id", "project_id"]).where("id", "=", input.promptId).where("company_id", "=", co).forUpdate().executeTakeFirst();
    if (!p) throw new Refused("No such prompt.", "not-found");
    const last = await tx.selectFrom("ai_vis_prompt_versions").selectAll().where("prompt_id", "=", p.id).orderBy("version", "desc").executeTakeFirstOrThrow();
    if (last.text === input.text) throw new Refused("Nothing changed: the prompt already says that.", "empty");
    // a prompt once asked is evidence: an edit is the next version, and answers to the old one stay with it (spec §8.4)
    await tx.insertInto("ai_vis_prompt_versions").values({ id: uuidv7(), prompt_id: p.id, version: last.version + 1, text: input.text, language: last.language, market: last.market, brand_class: brandClassOf(input.text, await brandsOf(tx, p.project_id)) }).execute();
    await emit({ name: "seo.ai_prompt_edited", subjectType: "company", subjectId: co, data: { promptId: p.id, version: last.version + 1 } });
    return did(`Saved as version ${last.version + 1}; earlier answers stay with the words they answered.`, { href: "/seo/ai" });
  },
});

export const retirePrompt = defineAct({
  name: "seo.retirePrompt",
  input: RetirePromptInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.edit", null);
    const r = await tx.updateTable("ai_vis_prompts").set({ active: false }).where("id", "=", input.promptId).where("company_id", "=", actor.companyId!).where("active", "=", true).returning("id").executeTakeFirst();
    if (!r) throw new Refused("No such prompt in use.", "not-found");
    await emit({ name: "seo.ai_prompt_retired", subjectType: "company", subjectId: actor.companyId!, data: { promptId: r.id } });
    return did("Prompt retired; its answers stay in past runs.", { href: "/seo/ai" });
  },
});

/** A run of AI answers started for a company (the member's Ask, or its weekly run, seo.weekly): the same checks either way, the answers
 *  queued and the job enqueued. Refused, in words, when the plan, the business, the prompts, the model or the credits are not there. */
export async function startRun(tx: Tx, co: string, personId: string, repeats: number, projectId?: string, opts: { /** the first business check's run: no plan needed, no credits (Checklist 25) */ free?: boolean; maxPrompts?: number } = {}) {
  if (!opts.free) await house(tx, co);
  const pr = await projectFor(tx, co, projectId);
  await sql`select pg_advisory_xact_lock(hashtext(${`ai_vis:${pr}`}))`.execute(tx);
  if (await tx.selectFrom("ai_vis_runs").select("id").where("project_id", "=", pr).where("state", "in", ["queued", "running"]).executeTakeFirst()) throw new Refused("A run is already going; its answers land on this page as they come.", "already-running");
  const brands = await brandsOf(tx, pr);
  if (!brands.some((b) => b.isTarget)) throw new Refused("Name the business first, with its website.", "input", { field: "target" });
  const versions = await tx.selectFrom("ai_vis_prompts as p").innerJoin("ai_vis_prompt_versions as v", "v.prompt_id", "p.id").select(["v.id", "v.version", "p.id as prompt"])
    .where("p.project_id", "=", pr).where("p.active", "=", true).orderBy("p.created_at").orderBy("v.version", "desc").execute();
  const latest = versions.filter((v, i) => versions.findIndex((w) => w.prompt === v.prompt) === i).slice(0, opts.maxPrompts ?? Infinity);
  if (!latest.length) throw new Refused("Add at least one prompt to ask.", "input", { field: "text" });
  const eng = await engine();
  const where = surfaces();
  if (!eng.observe || !where.length) throw new Refused("No AI model is connected here, so nothing can be asked and nothing was charged.", "no-model");
  // an ask and, with the classifier, its reading: both said in the quote, so pricing the reading later (OPEN-ASKS A4) never undercounts
  const each = opts.free ? 0 : (await priceFor(tx, co, AI_VIS_CALL)) + (eng.assess ? await priceFor(tx, co, AI_ASSESS_CALL) : 0);
  const asks = latest.length * where.length * repeats;
  const quote = asks * each;
  const balance = await creditBalance(tx, co);
  if (balance < quote) throw new Refused(`This run asks ${asks} times and costs ${quote} credits; you have ${balance}. Ask fewer prompts or fewer repeats.`, "no-credits", { href: "/premium#credits" });
  const id = uuidv7();
  await tx.insertInto("ai_vis_runs").values({ id, company_id: co, project_id: pr, cohort: cohortKey(latest.map((v) => v.id)), requested_by: personId, surfaces: where.map((s) => s.name), repeats, credits_quoted: quote, free: !!opts.free, classifier_version: eng.assess ? `${CLASSIFIER_VERSION}+${ASSESS_VERSION}` : CLASSIFIER_VERSION }).execute();
  await tx.insertInto("ai_vis_observations").values(latest.flatMap((v) => where.flatMap((s) => Array.from({ length: repeats }, (_, r) => ({
    id: uuidv7(), run_id: id, company_id: co, prompt_version_id: v.id, provider: s.provider, model: s.model, surface_type: s.type, surface_name: s.name, collection_method: s.method, cites: s.cites, repeat_index: r + 1,
  }))))).execute();
  await enqueue("seo.aiRun", { runId: id }, { tx });
  return { id, asks, quote, engines: where.length, prompts: latest.length, projectId: pr };
}

/** The business as the target brand, where the brand project has none yet (a business check, Checklist 25): its name and its site. */
export async function ensureTarget(tx: Tx, co: string, pr: string, name: string, site: string) {
  const has = await tx.selectFrom("ai_vis_brands").select("id").where("project_id", "=", pr).where("is_target", "=", true).where("active", "=", true).executeTakeFirst();
  if (has) return;
  await tx.insertInto("ai_vis_brands").values({ id: uuidv7(), company_id: co, project_id: pr, name: name.trim().slice(0, 120), is_target: true, aliases: [], domains: domains([site]), active: true }).execute();
  await tx.updateTable("ai_vis_projects").set({ name: name.trim().slice(0, 80) }).where("id", "=", pr).where("name", "=", "Main brand").execute();
}

/** The first questions asked about a business, where the brand project has none yet: what a customer would ask an AI assistant. */
export async function ensurePrompts(tx: Tx, co: string, pr: string, texts: string[]) {
  const has = await tx.selectFrom("ai_vis_prompts").select("id").where("project_id", "=", pr).where("active", "=", true).executeTakeFirst();
  if (has) return;
  const brands = await brandsOf(tx, pr);
  for (const text of texts.slice(0, MAX_PROMPTS)) {
    const id = uuidv7();
    await tx.insertInto("ai_vis_prompts").values({ id, company_id: co, project_id: pr, provenance: "ai_suggested", topic: null, funnel: null }).execute();
    await tx.insertInto("ai_vis_prompt_versions").values({ id: uuidv7(), prompt_id: id, version: 1, text, language: "en", market: null, brand_class: brandClassOf(text, brands) }).execute();
  }
}

export const runAnswers = defineAct({
  name: "seo.runAnswers",
  input: RunAnswersInput,
  requires: "company",
  rate: { gate: "seo.scan", subject: (_, a) => a.companyId ?? a.personId },
  async run({ input, actor, tx, emit }) {
    may(actor, "company.edit", null);
    const r = await startRun(tx, actor.companyId!, actor.personId, input.repeats, input.projectId);
    await emit({ name: "seo.ai_run_requested", subjectType: "company", subjectId: actor.companyId!, data: { runId: r.id, asks: r.asks, credits: r.quote } });
    return did(`Asking ${r.engines} AI engine${r.engines === 1 ? "" : "s"} ${r.prompts} prompt${r.prompts === 1 ? "" : "s"}${input.repeats > 1 ? ` ${input.repeats} times each` : ""}: up to ${r.quote} credits, one back for each answer that fails.`, { href: `/seo/ai?run=${r.id}`, shows: { runId: r.id, asks: r.asks, credits: r.quote } });
  },
});

/** seo.setWeekly: the company's AI answers asked again every week (questions-2026-11-27 §15; design/31 G12), off by default. Each weekly run is
 *  charged as one the member started, and skipped, with a notice, when it cannot run (credits, plan, prompts). */
export const WEEK_MS = 7 * 24 * 3600_000;
export const setWeekly = defineAct({
  name: "seo.setWeekly",
  input: SetWeeklyInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.edit", null);
    const co = actor.companyId!;
    const pr = await projectFor(tx, co, input.projectId);
    if (!input.on) {
      await tx.deleteFrom("ai_vis_schedules").where("project_id", "=", pr).execute();
      await emit({ name: "seo.weekly_set", subjectType: "company", subjectId: co, data: { on: false } });
      return did("Weekly answers are off.", {});
    }
    await house(tx, co);
    const next = new Date(Date.now() + WEEK_MS);
    await tx.insertInto("ai_vis_schedules").values({ company_id: co, project_id: pr, person_id: actor.personId, repeats: input.repeats, next_at: next })
      .onConflict((oc) => oc.column("project_id").doUpdateSet({ person_id: actor.personId, repeats: input.repeats, next_at: next })).execute();
    await markSwitchedOn(tx, co, "ai_answers", actor.personId); // its credits line was shown once, before (Checklist 43.1)
    await emit({ name: "seo.weekly_set", subjectType: "company", subjectId: co, data: { on: true, repeats: input.repeats } });
    return did(`Asked again every week, next on ${next.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}, charged as a run each time.`, {});
  },
});

/** seo.createBrandProject — another brand to track (owner 2026-11-28: "yes we should track several brands"): its own business, competitors,
 *  prompts, runs and weekly schedule; nothing is shared with the company's other brands. */
export const BRAND_PROJECTS_MAX = 10;
export const createBrandProject = defineAct({
  name: "seo.createBrandProject",
  input: CreateBrandProjectInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.edit", null);
    const co = actor.companyId!;
    await house(tx, co);
    await sql`select pg_advisory_xact_lock(hashtext(${`ai_vis_projects:${co}`}))`.execute(tx);
    const all = await tx.selectFrom("ai_vis_projects").select(["id", "name"]).where("company_id", "=", co).where("active", "=", true).execute();
    if (all.length >= BRAND_PROJECTS_MAX) throw new Refused(`Up to ${BRAND_PROJECTS_MAX} brands at once.`, "cap");
    if (all.some((p) => p.name.toLowerCase() === input.name.toLowerCase())) throw new Refused("A brand of that name is tracked already.", "input", { field: "name" });
    const id = uuidv7();
    await tx.insertInto("ai_vis_projects").values({ id, company_id: co, name: input.name, market: input.market ?? null }).execute();
    await emit({ name: "seo.ai_project_created", subjectType: "company", subjectId: co, data: { projectId: id } });
    return did(`Tracking ${input.name}: name its business and competitors, then add prompts.`, { href: `/seo/ai?p=${id}`, shows: { projectId: id } });
  },
});

/** seo.markDone — the member did what an opportunity said: an experiment from the run it came from, so later runs are compared with it on the
 *  prompts it aims at (GEO spec §6.5, §25). Once per opportunity and run. */
export const markDone = defineAct({
  name: "seo.markDone",
  input: MarkDoneInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.edit", null);
    const run = await tx.selectFrom("ai_vis_runs").select(["id", "project_id", "state"]).where("id", "=", input.runId).where("company_id", "=", actor.companyId!).executeTakeFirst();
    if (!run) throw new Refused("No such run.", "not-found");
    if (run.state !== "done" && run.state !== "partial") throw new Refused("That run has not finished: mark it done from a finished run.", "not-done");
    const id = uuidv7();
    const made = await tx.insertInto("ai_vis_experiments").values({ id, company_id: actor.companyId!, project_id: run.project_id, opportunity_key: input.key, title: input.title, prompts: input.prompts, baseline_run_id: run.id, created_by: actor.personId })
      .onConflict((oc) => oc.doNothing()).returning("id").executeTakeFirst();
    if (!made) return did("Already marked done; the next runs are compared with this one.", { href: `/seo/ai?p=${run.project_id}#ai-experiments` });
    await emit({ name: "seo.ai_experiment_started", subjectType: "company", subjectId: actor.companyId!, data: { experimentId: id, runId: run.id } });
    return did("Marked done. The next runs are compared with this one on the prompts it aims at.", { href: `/seo/ai?p=${run.project_id}#ai-experiments`, shows: { experimentId: id } });
  },
});

/** seo.shareRun / seo.unshareRun — a run's report by link, private until shared (owner 2026-11-28, as studio.shareWork). */
export const shareRun = defineAct({
  name: "seo.shareRun",
  input: ShareRunInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.edit", null);
    const r = await tx.selectFrom("ai_vis_runs as r").innerJoin("companies as c", "c.id", "r.company_id").select(["r.id", "r.state", "r.share_id", "c.handle"]).where("r.id", "=", input.runId).where("r.company_id", "=", actor.companyId!).forUpdate("r").executeTakeFirst();
    if (!r) throw new Refused("No such run.", "not-found");
    if (r.state !== "done" && r.state !== "partial") throw new Refused("Only a finished run can be shared.", "not-done");
    const sid = r.share_id ?? shareId();
    if (!r.share_id) await tx.updateTable("ai_vis_runs").set({ share_id: sid, shared_at: new Date() }).where("id", "=", r.id).execute();
    await emit({ name: "seo.ai_run_shared", subjectType: "company", subjectId: actor.companyId!, data: { runId: r.id } });
    return did("The report is public: anyone with the link can open it. Stop sharing to close the link.", { href: `/r/${r.handle}/${sid}`, shows: { href: `/r/${r.handle}/${sid}` } });
  },
});
export const unshareRun = defineAct({
  name: "seo.unshareRun",
  input: ShareRunInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.edit", null);
    const r = await tx.updateTable("ai_vis_runs").set({ share_id: null, shared_at: null }).where("id", "=", input.runId).where("company_id", "=", actor.companyId!).returning("id").executeTakeFirst();
    if (!r) throw new Refused("No such run.", "not-found");
    await emit({ name: "seo.ai_run_unshared", subjectType: "company", subjectId: actor.companyId!, data: { runId: r.id } });
    return did("The report is private again: the old link no longer opens.", {});
  },
});

/** seo.trackCompetitor — a brand the answers kept naming, added to the competitors in one press (spec §22.1); the others stay as they are. */
export const trackCompetitor = defineAct({
  name: "seo.trackCompetitor",
  input: TrackCompetitorInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.edit", null);
    const co = actor.companyId!;
    const pr = await projectFor(tx, co, input.projectId);
    await sql`select pg_advisory_xact_lock(hashtext(${`ai_vis:${pr}`}))`.execute(tx);
    const had = await tx.selectFrom("ai_vis_brands").select(["id", "name", "active", "is_target"]).where("project_id", "=", pr).execute();
    if (had.filter((b) => b.active && !b.is_target).length >= 8) throw new Refused("Up to eight competitors: drop one first.", "cap");
    const same = had.find((b) => b.name.toLowerCase() === input.name.toLowerCase());
    if (same?.active) return did(`${same.name} is tracked already.`, { href: `/seo/ai?p=${pr}` });
    if (same) await tx.updateTable("ai_vis_brands").set({ active: true, is_target: false }).where("id", "=", same.id).execute();
    else await tx.insertInto("ai_vis_brands").values({ id: uuidv7(), company_id: co, project_id: pr, name: input.name, is_target: false, aliases: [], domains: [], active: true }).execute();
    await emit({ name: "seo.ai_competitor_tracked", subjectType: "company", subjectId: co, data: { projectId: pr, name: input.name } });
    return did(`Tracking ${input.name}: the next run counts it. Add its website in the competitors list to see when it is cited.`, { href: `/seo/ai?p=${pr}` });
  },
});

/** seo.setFacts — the business's own facts (prices, hours, what it offers…), that later runs check AI's claims against (spec §21). */
export const setFacts = defineAct({
  name: "seo.setFacts",
  input: SetFactsInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.edit", null);
    const pr = await projectFor(tx, actor.companyId!, input.projectId);
    await tx.updateTable("ai_vis_projects").set({ facts: input.facts || null }).where("id", "=", pr).execute();
    await emit({ name: "seo.ai_facts_set", subjectType: "company", subjectId: actor.companyId!, data: { projectId: pr, chars: input.facts.length } });
    return did(input.facts ? "Facts saved: the next run checks what AI says against them." : "Facts cleared.", { href: `/seo/ai?p=${pr}` });
  },
});

