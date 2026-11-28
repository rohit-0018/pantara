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
import type { Tx } from "@/core/db/client";
import { SetBrandsInput, AddPromptInput, EditPromptInput, RetirePromptInput, RunAnswersInput, SetWeeklyInput } from "../schema";
import { brandClassOf, domainOf, CLASSIFIER_VERSION, type BrandRef } from "../ai-classify";
import { surfaces, AI_VIS_CALL, MAX_PROMPTS } from "../ai-surfaces";

const clean = (xs: string[]) => [...new Set(xs.map((x) => x.trim()).filter(Boolean))];
const domains = (xs: string[]) => [...new Set(xs.map(domainOf).filter((d): d is string => !!d))];

async function brandsOf(tx: Tx, companyId: string): Promise<BrandRef[]> {
  return (await tx.selectFrom("ai_vis_brands").select(["id", "name", "is_target", "aliases", "domains"]).where("company_id", "=", companyId).where("active", "=", true).execute())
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
    await sql`select pg_advisory_xact_lock(hashtext(${`ai_vis:${co}`}))`.execute(tx);
    const all = [{ ...input.target, isTarget: true }, ...input.competitors.map((c) => ({ ...c, isTarget: false }))];
    const names = all.map((b) => b.name.trim().toLowerCase());
    if (new Set(names).size !== names.length) throw new Refused("Each brand once: two have the same name.", "input", { field: "competitors" });
    const had = await tx.selectFrom("ai_vis_brands").select(["id", "name"]).where("company_id", "=", co).forUpdate().execute();
    const kept: string[] = [];
    // one active target at a time (index ai_vis_brands_target): cleared first, so a renamed business or a promoted rival takes it (review 2026-11-27)
    await tx.updateTable("ai_vis_brands").set({ is_target: false }).where("company_id", "=", co).execute();
    for (const b of all) {
      const row = { name: b.name.trim(), is_target: b.isTarget, aliases: clean(b.aliases), domains: domains(b.domains), active: true };
      const same = had.find((h) => h.name.toLowerCase() === row.name.toLowerCase());
      if (same) { await tx.updateTable("ai_vis_brands").set(row).where("id", "=", same.id).execute(); kept.push(same.id); }
      else { const id = uuidv7(); await tx.insertInto("ai_vis_brands").values({ id, company_id: co, ...row }).execute(); kept.push(id); }
    }
    // a brand taken off the list is set aside, never deleted: the answers that named it stay as they were read
    if (had.length) await tx.updateTable("ai_vis_brands").set({ active: false, is_target: false }).where("company_id", "=", co).where("id", "not in", kept.length ? kept : [uuidv7()]).execute();
    await emit({ name: "seo.ai_brands_set", subjectType: "company", subjectId: co, data: { brands: all.length } });
    return did(`Saved ${input.target.name.trim()} and ${input.competitors.length} competitor${input.competitors.length === 1 ? "" : "s"}.`, { href: "/seo/ai" });
  },
});

export const addPrompt = defineAct({
  name: "seo.addPrompt",
  input: AddPromptInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.edit", null);
    const co = actor.companyId!;
    await sql`select pg_advisory_xact_lock(hashtext(${`ai_vis:${co}`}))`.execute(tx);
    const n = await tx.selectFrom("ai_vis_prompts").select(sql<number>`count(*)::int`.as("n")).where("company_id", "=", co).where("active", "=", true).executeTakeFirstOrThrow();
    if (n.n >= MAX_PROMPTS) throw new Refused(`Up to ${MAX_PROMPTS} prompts at once: retire one first.`, "cap");
    const id = uuidv7();
    await tx.insertInto("ai_vis_prompts").values({ id, company_id: co, provenance: "manual" }).execute();
    await tx.insertInto("ai_vis_prompt_versions").values({ id: uuidv7(), prompt_id: id, version: 1, text: input.text, language: input.language, market: input.market ?? null, brand_class: brandClassOf(input.text, await brandsOf(tx, co)) }).execute();
    await emit({ name: "seo.ai_prompt_added", subjectType: "company", subjectId: co, data: { promptId: id } });
    return did("Prompt added.", { href: "/seo/ai", shows: { promptId: id } });
  },
});

export const editPrompt = defineAct({
  name: "seo.editPrompt",
  input: EditPromptInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.edit", null);
    const co = actor.companyId!;
    const p = await tx.selectFrom("ai_vis_prompts").select("id").where("id", "=", input.promptId).where("company_id", "=", co).forUpdate().executeTakeFirst();
    if (!p) throw new Refused("No such prompt.", "not-found");
    const last = await tx.selectFrom("ai_vis_prompt_versions").selectAll().where("prompt_id", "=", p.id).orderBy("version", "desc").executeTakeFirstOrThrow();
    if (last.text === input.text) throw new Refused("Nothing changed: the prompt already says that.", "empty");
    // a prompt once asked is evidence: an edit is the next version, and answers to the old one stay with it (spec §8.4)
    await tx.insertInto("ai_vis_prompt_versions").values({ id: uuidv7(), prompt_id: p.id, version: last.version + 1, text: input.text, language: last.language, market: last.market, brand_class: brandClassOf(input.text, await brandsOf(tx, co)) }).execute();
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
export async function startRun(tx: Tx, co: string, personId: string, repeats: number) {
  await house(tx, co);
  await sql`select pg_advisory_xact_lock(hashtext(${`ai_vis:${co}`}))`.execute(tx);
  if (await tx.selectFrom("ai_vis_runs").select("id").where("company_id", "=", co).where("state", "in", ["queued", "running"]).executeTakeFirst()) throw new Refused("A run is already going; its answers land on this page as they come.", "already-running");
  const brands = await brandsOf(tx, co);
  if (!brands.some((b) => b.isTarget)) throw new Refused("Name the business first, with its website.", "input", { field: "target" });
  const versions = await tx.selectFrom("ai_vis_prompts as p").innerJoin("ai_vis_prompt_versions as v", "v.prompt_id", "p.id").select(["v.id", "v.version", "p.id as prompt"])
    .where("p.company_id", "=", co).where("p.active", "=", true).orderBy("p.created_at").orderBy("v.version", "desc").execute();
  const latest = versions.filter((v, i) => versions.findIndex((w) => w.prompt === v.prompt) === i);
  if (!latest.length) throw new Refused("Add at least one prompt to ask.", "input", { field: "text" });
  const eng = await engine();
  const where = surfaces();
  if (!eng.observe || !where.length) throw new Refused("No AI model is connected here, so nothing can be asked and nothing was charged.", "no-model");
  const each = await priceFor(tx, co, AI_VIS_CALL);
  const asks = latest.length * where.length * repeats;
  const quote = asks * each;
  const balance = await creditBalance(tx, co);
  if (balance < quote) throw new Refused(`This run asks ${asks} times and costs ${quote} credits; you have ${balance}. Ask fewer prompts or fewer repeats.`, "no-credits", { href: "/premium#credits" });
  const id = uuidv7();
  await tx.insertInto("ai_vis_runs").values({ id, company_id: co, requested_by: personId, surfaces: where.map((s) => s.name), repeats, credits_quoted: quote, classifier_version: eng.assess ? `${CLASSIFIER_VERSION}+${ASSESS_VERSION}` : CLASSIFIER_VERSION }).execute();
  await tx.insertInto("ai_vis_observations").values(latest.flatMap((v) => where.flatMap((s) => Array.from({ length: repeats }, (_, r) => ({
    id: uuidv7(), run_id: id, company_id: co, prompt_version_id: v.id, provider: s.provider, model: s.model, surface_type: s.type, surface_name: s.name, collection_method: s.method, cites: s.cites, repeat_index: r + 1,
  }))))).execute();
  await enqueue("seo.aiRun", { runId: id }, { tx });
  return { id, asks, quote, engines: where.length, prompts: latest.length };
}

export const runAnswers = defineAct({
  name: "seo.runAnswers",
  input: RunAnswersInput,
  requires: "company",
  rate: { gate: "seo.scan", subject: (_, a) => a.companyId ?? a.personId },
  async run({ input, actor, tx, emit }) {
    may(actor, "company.edit", null);
    const r = await startRun(tx, actor.companyId!, actor.personId, input.repeats);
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
    if (!input.on) {
      await tx.deleteFrom("ai_vis_schedules").where("company_id", "=", co).execute();
      await emit({ name: "seo.weekly_set", subjectType: "company", subjectId: co, data: { on: false } });
      return did("Weekly answers are off.", {});
    }
    await house(tx, co);
    const next = new Date(Date.now() + WEEK_MS);
    await tx.insertInto("ai_vis_schedules").values({ company_id: co, person_id: actor.personId, repeats: input.repeats, next_at: next })
      .onConflict((oc) => oc.column("company_id").doUpdateSet({ person_id: actor.personId, repeats: input.repeats, next_at: next })).execute();
    await emit({ name: "seo.weekly_set", subjectType: "company", subjectId: co, data: { on: true, repeats: input.repeats } });
    return did(`Asked again every week, next on ${next.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}, charged as a run each time.`, {});
  },
});