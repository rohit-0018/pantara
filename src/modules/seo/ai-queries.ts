// AI answers, read for the company only (GEO spec §34): its brands, prompts and runs, and one run's answers with every figure built from them.
import { sql } from "kysely";
import { db } from "@/core/db/client";
import { priceFor } from "@/core/ports/engine";
import { metricsOf, type Obs } from "./ai-metrics";
import { surfaces, AI_VIS_CALL } from "./ai-surfaces";

export async function aiSetupOf(companyId: string) {
  const [brands, prompts, runs, weekly] = await Promise.all([
    db().selectFrom("ai_vis_brands").select(["id", "name", "is_target", "aliases", "domains"]).where("company_id", "=", companyId).where("active", "=", true).orderBy("is_target", "desc").orderBy("name").execute(),
    db().selectFrom("ai_vis_prompts as p").innerJoin("ai_vis_prompt_versions as v", "v.prompt_id", "p.id")
      .select(["p.id", "p.provenance", "v.text", "v.version", "v.brand_class", "v.market"])
      .where("p.company_id", "=", companyId).where("p.active", "=", true)
      .where("v.version", "=", (eb) => eb.selectFrom("ai_vis_prompt_versions as w").select(sql<number>`max(w.version)`.as("m")).whereRef("w.prompt_id", "=", "p.id"))
      .orderBy("p.created_at").execute(),
    db().selectFrom("ai_vis_runs as r").select(["r.id", "r.state", "r.created_at", "r.done_at", "r.surfaces", "r.repeats", "r.credits_quoted",
      (eb) => eb.selectFrom("ai_vis_observations as o").select(sql<number>`count(*)::int`.as("n")).whereRef("o.run_id", "=", "r.id").as("asks"),
      (eb) => eb.selectFrom("ai_vis_observations as o").select(sql<number>`count(*)::int`.as("n")).whereRef("o.run_id", "=", "r.id").where("o.status", "=", "completed").as("answered"),
      (eb) => eb.selectFrom("ai_vis_observations as o").select(sql<number>`count(*)::int`.as("n")).whereRef("o.run_id", "=", "r.id").where("o.status", "=", "failed").as("failed")])
      .where("r.company_id", "=", companyId).orderBy("r.created_at", "desc").limit(10).execute(),
    db().selectFrom("ai_vis_schedules").select(["repeats", "next_at"]).where("company_id", "=", companyId).executeTakeFirst(),
  ]);
  return { brands, prompts, runs, weekly: weekly ? { repeats: weekly.repeats, next: weekly.next_at } : null, surfaces: surfaces().map((x) => ({ name: x.name, label: x.label })), each: await priceFor(db(), companyId, AI_VIS_CALL) };
}

/** One run, its answers with what each names and cites, and the figures; null when the run is not this company's. */
export async function aiRunOf(runId: string, companyId: string) {
  const run = await db().selectFrom("ai_vis_runs").selectAll().where("id", "=", runId).where("company_id", "=", companyId).executeTakeFirst();
  if (!run) return null;
  const rows = await db().selectFrom("ai_vis_observations as o").innerJoin("ai_vis_prompt_versions as v", "v.id", "o.prompt_version_id")
    .select(["o.id", "o.status", "o.error_code", "o.answer_text", "o.provider", "o.model", "o.surface_type", "o.surface_name", "o.collection_method", "o.cites", "o.repeat_index", "o.completed_at", "o.latency_ms", "v.text as prompt", "v.version", "v.brand_class"])
    .where("o.run_id", "=", runId).where("o.company_id", "=", companyId).orderBy("v.text").orderBy("o.surface_name").orderBy("o.repeat_index").execute();
  const ids = rows.map((r) => r.id);
  const [mentions, cites, brands, assessed] = await Promise.all([
    ids.length ? db().selectFrom("ai_vis_mentions").select(["observation_id", "brand_id", "matched_text", "start_offset", "end_offset", "match_type", "mention_order", "list_rank"]).where("observation_id", "in", ids).orderBy("start_offset").execute() : [],
    ids.length ? db().selectFrom("ai_vis_citations").select(["observation_id", "role", "position", "url", "domain", "title"]).where("observation_id", "in", ids).orderBy("position").execute() : [],
    db().selectFrom("ai_vis_brands").select(["id", "name", "is_target", "domains", "active"]).where("company_id", "=", companyId).execute(),
    ids.length ? db().selectFrom("ai_vis_assessments").select(["observation_id", "brand_id", "classifier", "present", "recommendation_rank", "recommendation_strength", "brand_tone", "recommendation_tone", "evidence", "valid", "flags"]).where("observation_id", "in", ids).execute() : [],
  ]);
  const answers = rows.map((r) => ({ ...r, mentions: mentions.filter((m) => m.observation_id === r.id), citations: cites.filter((c) => c.observation_id === r.id), assessed: assessed.filter((x) => x.observation_id === r.id) }));
  const target = brands.find((b) => b.is_target && b.active) ?? null;
  const obs: Obs[] = answers.map((a) => ({ id: a.id, status: a.status as Obs["status"], brandClass: a.brand_class as Obs["brandClass"], cites: a.cites, surface: a.surface_name,
    mentions: a.mentions.map((m) => ({ brandId: m.brand_id, listRank: m.list_rank })), citations: a.citations.map((c) => ({ url: c.url, role: c.role as Obs["citations"][number]["role"] })),
    // the classifier's reading counts only when every brand's item passed validation (spec §32 layer 3)
    ...(a.assessed.length && a.assessed.every((x) => x.valid) ? { assessed: a.assessed.map((x) => ({ brandId: x.brand_id, present: x.present, strength: x.recommendation_strength, brandTone: x.brand_tone })) } : {}) }));
  const rivals = brands.filter((b) => !b.is_target && b.active).map((b) => ({ id: b.id, name: b.name }));
  const domains = [...new Map(cites.filter((c) => c.role === "visible_citation").map((c) => [c.domain, cites.filter((d) => d.role === "visible_citation" && d.domain === c.domain).length])).entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);
  return { run, answers, brands, target, metrics: metricsOf(obs, target?.id ?? null, target?.domains ?? [], rivals), topDomains: domains };
}
