// AI answers, read for the company only (GEO spec §34): its brands, prompts and runs, and one run's answers with every figure built from them.
import { sql } from "kysely";
import { db } from "@/core/db/client";
import { priceFor, engine } from "@/core/ports/engine";
import { metricsOf, type Obs } from "./ai-metrics";
import { surfaces, AI_VIS_CALL, AI_ASSESS_CALL, AI_SUGGEST_CALL } from "./ai-surfaces";
import { stabilityOf, type TrendRun } from "./ai-trends";
import { sourceKind, concentration, citationGap } from "./ai-sources";
import { opportunitiesOf, discoverBrands } from "./ai-opportunities";
import { dataQualityOf, methodologyOf } from "./ai-quality";
import { compareExperiment, type ExpRun } from "./ai-experiments";
import type { AiReadiness } from "./report";

/** The company's brand projects (owner 2026-11-28: several brands), oldest first, and the one in view: the one asked for if it is this
 *  company's, else the first. None yet when the company has never set one up (the first act makes it). */
export async function brandProjectsOf(companyId: string, want?: string | null) {
  const all = await db().selectFrom("ai_vis_projects").select(["id", "name", "market", "facts"]).where("company_id", "=", companyId).where("active", "=", true).orderBy("created_at").orderBy("id").execute();
  return { all, current: all.find((p) => p.id === want) ?? all[0] ?? null };
}

export async function aiSetupOf(companyId: string, projectId?: string | null) {
  const { all: projects, current } = await brandProjectsOf(companyId, projectId);
  const pr = current?.id ?? "00000000-0000-0000-0000-000000000000"; // no project yet: every list below is empty
  const [brands, prompts, runs, weekly] = await Promise.all([
    db().selectFrom("ai_vis_brands").select(["id", "name", "is_target", "aliases", "domains"]).where("company_id", "=", companyId).where("project_id", "=", pr).where("active", "=", true).orderBy("is_target", "desc").orderBy("name").execute(),
    db().selectFrom("ai_vis_prompts as p").innerJoin("ai_vis_prompt_versions as v", "v.prompt_id", "p.id")
      .select(["p.id", "p.provenance", "p.topic", "p.funnel", "v.text", "v.version", "v.brand_class", "v.market"])
      .where("p.company_id", "=", companyId).where("p.project_id", "=", pr).where("p.active", "=", true)
      .where("v.version", "=", (eb) => eb.selectFrom("ai_vis_prompt_versions as w").select(sql<number>`max(w.version)`.as("m")).whereRef("w.prompt_id", "=", "p.id"))
      .orderBy("p.created_at").execute(),
    db().selectFrom("ai_vis_runs as r").select(["r.id", "r.state", "r.created_at", "r.done_at", "r.surfaces", "r.repeats", "r.credits_quoted",
      (eb) => eb.selectFrom("ai_vis_observations as o").select(sql<number>`count(*)::int`.as("n")).whereRef("o.run_id", "=", "r.id").as("asks"),
      (eb) => eb.selectFrom("ai_vis_observations as o").select(sql<number>`count(*)::int`.as("n")).whereRef("o.run_id", "=", "r.id").where("o.status", "=", "completed").as("answered"),
      (eb) => eb.selectFrom("ai_vis_observations as o").select(sql<number>`count(*)::int`.as("n")).whereRef("o.run_id", "=", "r.id").where("o.status", "=", "failed").as("failed")])
      .where("r.company_id", "=", companyId).where("r.project_id", "=", pr).orderBy("r.created_at", "desc").limit(10).execute(),
    db().selectFrom("ai_vis_schedules").select(["repeats", "next_at"]).where("company_id", "=", companyId).where("project_id", "=", pr).executeTakeFirst(),
  ]);
  return { projects, project: current, brands, prompts, runs, weekly: weekly ? { repeats: weekly.repeats, next: weekly.next_at } : null, surfaces: surfaces().map((x) => ({ name: x.name, label: x.label })), each: (await priceFor(db(), companyId, AI_VIS_CALL)) + ((await engine()).assess ? await priceFor(db(), companyId, AI_ASSESS_CALL) : 0), suggest: await priceFor(db(), companyId, AI_SUGGEST_CALL) };
}

/** One run, its answers with what each names and cites, and the figures; null when the run is not this company's. */
export async function aiRunOf(runId: string, companyId: string) {
  const run = await db().selectFrom("ai_vis_runs").selectAll().where("id", "=", runId).where("company_id", "=", companyId).executeTakeFirst();
  if (!run) return null;
  const rows = await db().selectFrom("ai_vis_observations as o").innerJoin("ai_vis_prompt_versions as v", "v.id", "o.prompt_version_id").innerJoin("ai_vis_prompts as pp", "pp.id", "v.prompt_id")
    .select(["o.id", "o.status", "o.error_code", "o.answer_text", "o.provider", "o.model", "o.surface_type", "o.surface_name", "o.collection_method", "o.cites", "o.repeat_index", "o.completed_at", "o.latency_ms", "v.text as prompt", "v.version", "pp.topic", "pp.funnel", "v.brand_class"])
    .where("o.run_id", "=", runId).where("o.company_id", "=", companyId).orderBy("v.text").orderBy("o.surface_name").orderBy("o.repeat_index").execute();
  const ids = rows.map((r) => r.id);
  const [mentions, cites, brands, assessed] = await Promise.all([
    ids.length ? db().selectFrom("ai_vis_mentions").select(["observation_id", "brand_id", "matched_text", "start_offset", "end_offset", "match_type", "mention_order", "list_rank"]).where("observation_id", "in", ids).orderBy("start_offset").execute() : [],
    ids.length ? db().selectFrom("ai_vis_citations").select(["observation_id", "role", "position", "url", "domain", "title"]).where("observation_id", "in", ids).orderBy("position").execute() : [],
    // a closed run reads the brands it was counted against (0113, spec §34); an older run, the brands as they are now
    run.brands ? Promise.resolve(run.brands as { id: string; name: string; is_target: boolean; domains: string[]; active: boolean }[]) : db().selectFrom("ai_vis_brands").select(["id", "name", "is_target", "domains", "active"]).where("company_id", "=", companyId).where("project_id", "=", run.project_id).execute(),
    ids.length ? db().selectFrom("ai_vis_assessments").select(["observation_id", "brand_id", "classifier", "present", "recommendation_rank", "recommendation_strength", "brand_tone", "recommendation_tone", "evidence", "valid", "flags"]).where("observation_id", "in", ids).execute() : [],
  ]);
  // one classifier's reading per answer (spec §33): the run's own version where it has rows, else the newest kept; versions never mix
  const own = (run.classifier_version ?? "").split("+")[1] ?? "";
  const readingOf = (id: string) => { const rs = assessed.filter((x) => x.observation_id === id); if (!rs.length) return rs; const mineOf = (c: string) => !!own && (c === own || c.startsWith(`${own}:`)); const v = rs.find((x) => mineOf(x.classifier))?.classifier ?? [...new Set(rs.map((x) => x.classifier))].sort().at(-1)!; return rs.filter((x) => x.classifier === v); };
  const answers = rows.map((r) => ({ ...r, mentions: mentions.filter((m) => m.observation_id === r.id), citations: cites.filter((c) => c.observation_id === r.id), assessed: readingOf(r.id) }));
  const target = brands.find((b) => b.is_target && b.active) ?? null;
  const obs: Obs[] = answers.map((a) => ({ id: a.id, status: a.status as Obs["status"], brandClass: a.brand_class as Obs["brandClass"], cites: a.cites, surface: a.surface_name,
    mentions: a.mentions.map((m) => ({ brandId: m.brand_id, listRank: m.list_rank })), citations: a.citations.map((c) => ({ url: c.url, role: c.role as Obs["citations"][number]["role"] })),
    // the classifier's reading counts only when every brand's item passed validation (spec §32 layer 3)
    ...(a.assessed.length && a.assessed.every((x) => x.valid) ? { assessed: a.assessed.map((x) => ({ brandId: x.brand_id, present: x.present, strength: x.recommendation_strength, brandTone: x.brand_tone, rank: x.recommendation_rank })) } : {}) }));
  const rivals = brands.filter((b) => !b.is_target && b.active).map((b) => ({ id: b.id, name: b.name }));
  const domains = [...new Map(cites.filter((c) => c.role === "visible_citation").map((c) => [c.domain, cites.filter((d) => d.role === "visible_citation" && d.domain === c.domain).length])).entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);
  // visibility by topic (spec §29 section 5): unbranded answers that came back, per prompt topic; a prompt with none is "No topic"
  const topics = new Map<string, { num: number; den: number }>();
  for (const a of answers) {
    if (a.status !== "completed" || a.brand_class !== "unbranded") continue;
    const t = topics.get(a.topic ?? "No topic") ?? { num: 0, den: 0 };
    t.den++; if (target && a.mentions.some((m) => m.brand_id === target.id)) t.num++;
    topics.set(a.topic ?? "No topic", t);
  }
  const stability = stabilityOf(answers.filter((a) => a.status === "completed" && a.brand_class === "unbranded").map((a) => ({ prompt: a.prompt, surface: a.surface_name, named: !!target && a.mentions.some((m) => m.brand_id === target.id) })));
  // sources (spec §17): each cited site's kind, citations by kind, how concentrated they are, and the citation gap
  const rivalDomains = brands.filter((b) => !b.is_target && b.active).flatMap((b) => b.domains);
  const counts = new Map<string, number>();
  for (const c of cites) if (c.role === "visible_citation" && c.domain) counts.set(c.domain, (counts.get(c.domain) ?? 0) + 1);
  const kinds = new Map<string, number>();
  for (const [d, n] of counts) { const k = sourceKind(d, target?.domains ?? [], rivalDomains); kinds.set(k, (kinds.get(k) ?? 0) + n); }
  const rivalIds = new Set(rivals.map((x) => x.id));
  const sources = {
    top: [...counts].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([domain, n]) => ({ domain, n, kind: sourceKind(domain, target?.domains ?? [], rivalDomains) })),
    byKind: [...kinds].sort((a, b) => b[1] - a[1]).map(([kind, n]) => ({ kind, n })),
    concentration: concentration(counts),
    gap: citationGap(answers.filter((a) => a.status === "completed").map((a) => ({ id: a.id, namesTarget: !!target && a.mentions.some((m) => m.brand_id === target.id), namesCompetitor: a.mentions.some((m) => rivalIds.has(m.brand_id)),
      citedDomains: a.citations.filter((c) => c.role === "visible_citation").map((c) => c.domain) }))).filter((g) => g.gap >= 0.25 && g.rival.n >= 2).slice(0, 6), // a gap worth looking at
  };
  // the latest finished site scan's AI-readiness part, for the crawler opportunities (spec §23); none when never scanned
  const scan = await db().selectFrom("visibility_scans").select("findings").where("company_id", "=", companyId).where("state", "=", "done").orderBy("done_at", "desc").executeTakeFirst();
  const scanAi = ((scan?.findings as { ai?: AiReadiness } | null)?.ai) ?? null;
  const view = { target: target ? { name: target.name, domains: target.domains } : null, brands, sources,
    answers: answers.map((a) => ({ ...a, assessed: a.assessed.map((x) => ({ brand_id: x.brand_id, present: x.present, recommendation_strength: x.recommendation_strength, valid: x.valid })) })) };
  // what the answers say about the business (spec §21): valid claims only, each with its answer
  const claims = ids.length ? await db().selectFrom("ai_vis_claims").select(["observation_id", "topic", "claim", "evidence", "accuracy"]).where("observation_id", "in", ids).where("valid", "=", true).orderBy("created_at").execute() : [];
  const opportunities = [...opportunitiesOf(view, scanAi), ...claims.filter((c) => c.accuracy === "incorrect" || c.accuracy === "outdated").slice(0, 3).map((c) => ({
    key: `claim:${c.observation_id}:${c.claim.slice(0, 80)}`, kind: "claim_wrong" as const, by: "ai" as const, title: `Correct what AI says: "${c.claim.slice(0, 80)}"`, target: "What AI says",
    why: `An answer says "${c.evidence.slice(0, 160)}", which your facts mark ${c.accuracy}.`, mechanism: "A clear, current statement of the fact on your own site, and anywhere it is listed, gives engines a source to correct from; it may take several runs to show.",
    ask: `Write a short, clear page section for ${target?.name ?? "the business"} that states the correct fact about this (${c.topic}): AI answers currently say "${c.evidence.slice(0, 200)}", which is ${c.accuracy}.`,
    ids: [c.observation_id], prompts: [] as string[], score: c.accuracy === "incorrect" ? 80 : 65, components: [{ label: c.accuracy === "incorrect" ? "Incorrect claim" : "Outdated claim", value: 1 }], confidence: "medium" as const }))];
  const discovered = discoverBrands(answers, brands.map((b) => b.name));
  const promptMix = { branded: 0, unbranded: 0, competitor: 0 };
  for (const p of new Map(answers.map((a) => [a.prompt, a.brand_class])).values()) { if (p === "branded") promptMix.branded++; else if (p === "unbranded") promptMix.unbranded++; else promptMix.competitor++; }
  const quality = dataQualityOf(answers, stability.volatility, new Set(answers.map((a) => a.prompt)).size, run.classifier_version.includes("+"));
  const methodology = methodologyOf(run, answers.map((a) => a.collection_method), promptMix);
  // the same figures per engine (spec §29 section 4, P0 platform comparison): each surface's answers alone, never pooled across them
  const pick = ["visibility", "recommendation", "top3", "own_citation"];
  const byEngine = [...new Set(obs.map((o) => o.surface ?? ""))].sort().map((surface) => {
    const mine = obs.filter((o) => (o.surface ?? "") === surface);
    const m = metricsOf(mine, target?.id ?? null, target?.domains ?? [], rivals);
    return { surface, answered: mine.filter((o) => o.status === "completed").length, failed: mine.filter((o) => o.status === "failed").length, figures: m.headline.filter((x) => pick.includes(x.key)) };
  });
  return { run, answers, brands, target, sources, opportunities, discovered, quality, methodology, claims, byEngine, metrics: metricsOf(obs, target?.id ?? null, target?.domains ?? [], rivals), topDomains: domains,
    byTopic: [...topics].map(([topic, t]) => ({ topic, ...t })).sort((a, b) => b.den - a.den), stability };
}

const FIG_KEYS = ["visibility", "recommendation", "own_citation", "share_of_voice"] as const;
type Fig = { value: number | null; num: number; den: number; type: string };
/** A run's headline figures as a snapshot (spec §34): stored on the run as it closes, read back for trends. */
export async function snapshotOf(runId: string, companyId: string): Promise<Record<string, Fig> | null> {
  const v = await aiRunOf(runId, companyId);
  if (!v) return null;
  return { ...Object.fromEntries(FIG_KEYS.map((k) => { const m = v.metrics.headline.find((x) => x.key === k); return [k, m ? { value: m.value, num: m.num, den: m.den, type: m.type } : { value: null, num: 0, den: 0, type: "not_tested" }]; })),
    // each competitor's share too, for the competitor-surge alert (spec §28)
    ...Object.fromEntries(v.metrics.share.map((m) => [m.key, { value: m.value, num: m.num, den: m.den, type: m.type }])) };
}

/** What a closing run needs for its alerts (spec §28): the run's snapshot, the previous finished run of the brand on the same prompts, the
 *  share of asks that came back, the run's volatility and the competitors' names. */
export async function closingRead(runId: string, companyId: string) {
  const v = await aiRunOf(runId, companyId);
  if (!v) return null;
  const figures = await snapshotOf(runId, companyId);
  const prev = v.run.cohort ? await db().selectFrom("ai_vis_runs").select(["id", "figures"]).where("project_id", "=", v.run.project_id).where("company_id", "=", companyId).where("cohort", "=", v.run.cohort)
    .where("state", "in", ["done", "partial"]).where("id", "<>", runId).where("created_at", "<", v.run.created_at).orderBy("created_at", "desc").executeTakeFirst() : null;
  const asked = v.answers.length, back = v.answers.filter((a) => a.status === "completed").length;
  // what the run found, for findingsAlertsOf: wrong claims, the sites cited now and in the last run on these prompts, blocked crawlers
  const citedBefore = prev ? (await db().selectFrom("ai_vis_citations as c").innerJoin("ai_vis_observations as o", "o.id", "c.observation_id").select("c.domain").distinct()
    .where("o.run_id", "=", prev.id).where("c.role", "=", "visible_citation").execute()).map((r) => r.domain) : null;
  const findings = { wrongClaims: v.claims.filter((c) => c.accuracy === "incorrect" || c.accuracy === "outdated").map((c) => ({ claim: c.claim, accuracy: c.accuracy })),
    cited: v.sources.top.map((t) => ({ domain: t.domain, n: t.n })), citedBefore, blocked: v.opportunities.filter((x) => x.kind === "crawler_blocked").map((x) => x.key.replace(/^crawler:/, "")) };
  return { figures, findings, previous: (prev?.figures as Record<string, Fig> | null) ?? null, completion: asked ? back / asked : null, volatility: v.stability.volatility,
    names: Object.fromEntries(v.brands.filter((b) => !b.is_target).map((b) => [`brand:${b.id}`, b.name])), projectId: v.run.project_id };
}

/** A brand project's closed runs as a trend, oldest first, with what changed between runs (spec §27); the snapshot where there is one,
 *  else (a run closed before snapshots) its figures read now. */
export async function trendFor(projectId: string, companyId: string, limit = 20): Promise<TrendRun[]> {
  const runs = await db().selectFrom("ai_vis_runs").select(["id", "created_at", "cohort", "classifier_version", "surfaces", "figures", "state"]).where("project_id", "=", projectId).where("company_id", "=", companyId)
    .where("state", "in", ["done", "partial"]).orderBy("created_at", "desc").limit(limit).execute();
  const out: TrendRun[] = [];
  for (const r of runs.reverse()) {
    const f = ((r.figures as Record<string, Fig> | null) ?? (await snapshotOf(r.id, companyId))) ?? {};
    const val = (k: string) => (f[k] && (f[k]!.type === "measured" || f[k]!.type === "derived") ? f[k]!.value : null);
    out.push({ id: r.id, at: r.created_at, cohort: r.cohort ?? r.id, classifier: r.classifier_version, surfaces: r.surfaces, visibility: val("visibility"), recommendation: val("recommendation"), ownCitation: val("own_citation"), n: f.visibility?.den ?? 0 });
  }
  return out;
}

/** How many competitors and brands a company tracks in AI answers, for the Business analytics hub's Competitors card. */
export async function competitorCount(companyId: string): Promise<{ rivals: number; brands: number }> {
  const r = await db().selectFrom("ai_vis_brands as b").innerJoin("ai_vis_projects as p", "p.id", "b.project_id")
    .select([sql<number>`count(*) filter (where not b.is_target)::int`.as("rivals"), sql<number>`count(distinct p.id)::int`.as("brands")])
    .where("b.company_id", "=", companyId).where("b.active", "=", true).where("p.active", "=", true).executeTakeFirst();
  return { rivals: r?.rivals ?? 0, brands: r?.brands ?? 0 };
}

/** Each tracked brand's latest closed run in a line of figures, for Insights (GEO G5): visibility and recommendation with their counts. */
export async function aiGlance(companyId: string) {
  const { all } = await brandProjectsOf(companyId);
  return Promise.all(all.slice(0, 6).map(async (p) => {
    const t = await trendFor(p.id, companyId, 2);
    const last = t.at(-1) ?? null;
    return { project: p.id, name: p.name, run: last?.id ?? null, at: last?.at ?? null, visibility: last?.visibility ?? null, recommendation: last?.recommendation ?? null, n: last?.n ?? 0, before: t.length > 1 ? t[0]!.visibility : null };
  }));
}

/** A run's answers as an experiment reads them: on each, the business named, recommended (by a valid classifier reading) and its site cited. */
async function expRun(runId: string, companyId: string): Promise<ExpRun | null> {
  const v = await aiRunOf(runId, companyId);
  if (!v) return null;
  const t = v.target?.id ?? null;
  return { id: v.run.id, at: v.run.created_at, cohort: v.run.cohort, surfaces: v.run.surfaces, answers: v.answers.map((a) => {
    const reading = a.assessed.length && a.assessed.every((x) => x.valid) ? a.assessed.find((x) => x.brand_id === t) : undefined;
    return { prompt: a.prompt, status: a.status, named: !!t && a.mentions.some((m) => m.brand_id === t), recommended: reading ? reading.present && ["primary_recommendation", "strong_recommendation", "alternative"].includes(reading.recommendation_strength) : null,
      ownCited: a.citations.some((c) => c.role === "visible_citation" && (v.target?.domains ?? []).some((d) => c.domain === d || c.domain.endsWith(`.${d}`))) };
  }) };
}

/** A brand project's experiments, newest first, each compared with the finished runs after it (spec §25), at most four runs each. */
export async function experimentsOf(projectId: string, companyId: string) {
  const list = await db().selectFrom("ai_vis_experiments").selectAll().where("project_id", "=", projectId).where("company_id", "=", companyId).orderBy("implemented_at", "desc").limit(10).execute();
  return Promise.all(list.map(async (e) => {
    const base = await expRun(e.baseline_run_id, companyId);
    const later = await db().selectFrom("ai_vis_runs").select("id").where("project_id", "=", projectId).where("company_id", "=", companyId).where("state", "in", ["done", "partial"]).where("created_at", ">", e.implemented_at).orderBy("created_at").limit(4).execute();
    const after = (await Promise.all(later.map((r) => expRun(r.id, companyId)))).filter((x): x is ExpRun => !!x);
    return { id: e.id, title: e.title, prompts: e.prompts, implemented: e.implemented_at, comparison: base ? compareExperiment(e.prompts, base, after) : null };
  }));
}

/** A run's report shared by its company (seo.shareRun): its frozen figures, sources, quality and methodology, for anyone with the link while
 *  shared. The answers' words stay private. */
export async function sharedRun(handle: string, shareId: string) {
  if (!/^[A-Za-z0-9]{12}$/.test(shareId) || !/^[a-z0-9-]{1,60}$/.test(handle)) return null;
  const r = await db().selectFrom("ai_vis_runs as r").innerJoin("companies as c", "c.id", "r.company_id").innerJoin("ai_vis_projects as p", "p.id", "r.project_id")
    .select(["r.id", "r.company_id", "c.name as company", "c.handle", "c.state as company_state", "p.name as brand"]).where("r.share_id", "=", shareId).where("c.handle", "=", handle).where("r.shared_at", "is not", null).executeTakeFirst();
  if (!r || r.company_state !== "active") return null;
  const v = await aiRunOf(r.id, r.company_id);
  return v ? { company: r.company, handle: r.handle, brand: r.brand, run: v.run, metrics: v.metrics, sources: v.sources, quality: v.quality, methodology: v.methodology, byTopic: v.byTopic } : null;
}

export type RunDiff = { previous: { id: string; at: Date }; flips: { prompt: string; surface: string; now: boolean }[]; rivalsUp: { name: string; before: number; after: number }[];
  newSites: string[]; goneSites: string[]; moved: number | null; volatility: number | null; beyond: boolean };

/** What changed since the brand's last finished run on the same prompts (spec §6.3, investigate a drop): the prompts and engines where the
 *  business stopped or started being named, the competitors named more, the sites cited now and not before (and the reverse), and whether
 *  the visibility move is past the run-to-run volatility. Null when there is no earlier run on these prompts. */
export async function runDiff(runId: string, companyId: string): Promise<RunDiff | null> {
  const run = await db().selectFrom("ai_vis_runs").select(["id", "project_id", "cohort", "created_at", "figures"]).where("id", "=", runId).where("company_id", "=", companyId).executeTakeFirst();
  if (!run?.cohort) return null;
  const prev = await db().selectFrom("ai_vis_runs").select(["id", "created_at", "figures"]).where("project_id", "=", run.project_id).where("company_id", "=", companyId).where("cohort", "=", run.cohort)
    .where("state", "in", ["done", "partial"]).where("id", "<>", run.id).where("created_at", "<", run.created_at).orderBy("created_at", "desc").executeTakeFirst();
  if (!prev) return null;
  const target = await db().selectFrom("ai_vis_brands").select("id").where("project_id", "=", run.project_id).where("company_id", "=", companyId).where("is_target", "=", true).executeTakeFirst();
  const rivals = await db().selectFrom("ai_vis_brands").select(["id", "name"]).where("project_id", "=", run.project_id).where("company_id", "=", companyId).where("is_target", "=", false).where("active", "=", true).execute();
  const read = async (id: string) => {
    const obs = await db().selectFrom("ai_vis_observations as o").innerJoin("ai_vis_prompt_versions as v", "v.id", "o.prompt_version_id").select(["o.id", "v.text as prompt", "o.surface_name", "v.brand_class"])
      .where("o.run_id", "=", id).where("o.status", "=", "completed").execute();
    const ids = obs.map((o) => o.id);
    const ms = ids.length ? await db().selectFrom("ai_vis_mentions").select(["observation_id", "brand_id"]).where("observation_id", "in", ids).execute() : [];
    const cs = ids.length ? await db().selectFrom("ai_vis_citations").select(["domain"]).distinct().where("observation_id", "in", ids).where("role", "=", "visible_citation").execute() : [];
    const named = new Map<string, boolean>(); // prompt|engine → named in any repeat
    const unb = obs.filter((o) => o.brand_class === "unbranded");
    for (const o of unb) { const k = `${o.prompt}\u0000${o.surface_name}`; named.set(k, (named.get(k) ?? false) || ms.some((m) => m.observation_id === o.id && m.brand_id === target?.id)); }
    const rival = Object.fromEntries(rivals.map((r) => [r.id, unb.length ? unb.filter((o) => ms.some((m) => m.observation_id === o.id && m.brand_id === r.id)).length / unb.length : 0]));
    return { named, rival, sites: new Set(cs.map((c) => c.domain).filter(Boolean)) };
  };
  const [a, b] = await Promise.all([read(prev.id), read(run.id)]);
  const flips = [...b.named].flatMap(([k, now]) => (a.named.has(k) && a.named.get(k) !== now ? [{ prompt: k.split("\u0000")[0]!, surface: k.split("\u0000")[1]!, now }] : []));
  const rivalsUp = rivals.map((r) => ({ name: r.name, before: a.rival[r.id] ?? 0, after: b.rival[r.id] ?? 0 })).filter((x) => x.after - x.before >= 0.1).sort((x, y) => (y.after - y.before) - (x.after - x.before));
  const fig = (f: unknown) => { const v = (f as Record<string, { value: number | null; type: string }> | null)?.visibility; return v && (v.type === "measured" || v.type === "derived") ? v.value : null; };
  const before = fig(prev.figures), after = fig(run.figures);
  const moved = before !== null && after !== null ? after - before : null;
  const answers = (await db().selectFrom("ai_vis_observations as o").innerJoin("ai_vis_prompt_versions as v", "v.id", "o.prompt_version_id").select(["v.text as prompt", "o.surface_name"]).select(sql<boolean>`exists (select 1 from ai_vis_mentions m where m.observation_id = o.id and m.brand_id = ${target?.id ?? null})`.as("named"))
    .where("o.run_id", "=", run.id).where("o.status", "=", "completed").where("v.brand_class", "=", "unbranded").execute());
  const volatility = stabilityOf(answers.map((x) => ({ prompt: x.prompt, surface: x.surface_name, named: x.named }))).volatility;
  return { previous: { id: prev.id, at: prev.created_at }, flips: flips.slice(0, 20), rivalsUp: rivalsUp.slice(0, 5), newSites: [...b.sites].filter((d) => !a.sites.has(d)).slice(0, 8), goneSites: [...a.sites].filter((d) => !b.sites.has(d)).slice(0, 8),
    moved, volatility, beyond: moved !== null && Math.abs(moved) >= Math.max(0.15, volatility ?? 0) };
}

