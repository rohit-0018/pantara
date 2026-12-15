// AI answers (GEO spec 2026-09-17): brands found by rules, figures that never turn a missing answer into a zero, evidence that cannot change.
import { aiRunCsv } from "../ai-csv";
import { promptIdeas } from "../ai-suggest";
import { validateClaims } from "../ai-assess";
import { callTool } from "@/modules/agent/catalogue";
import { cohortKey, trendOf } from "../ai-trends";
import { filterAnswers } from "../ui/AiAnswers";
import { describe, it, expect, afterEach } from "vitest";
import { db } from "@/core/db/client";
import { setEngineForTests, type DecisionEngine, type ObserveRequest } from "@/core/ports/engine";
import { rulesEngine } from "@/core/engine/rules";
import { findMentions, brandClassOf, isOwnCite, type BrandRef } from "../ai-classify";
import { metricsOf, wilson, type Obs } from "../ai-metrics";
import { setBrands, setFacts, createBrandProject, trackCompetitor, markDone, shareRun, unshareRun, addPrompt, editPrompt, retirePrompt, runAnswers } from "../acts/ai";
import { runAnswersBatch } from "../jobs";
import { aiRunOf, aiSetupOf, trendFor, aiGlance, experimentsOf, sharedRun } from "../ai-queries";
import { AiGlance } from "../ui/AiGlance";
import { renderToStaticMarkup } from "react-dom/server";
import { surfaces } from "../ai-surfaces";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

afterEach(() => setEngineForTests(null));

const B: BrandRef[] = [
  { id: "t", name: "Bean & Co", isTarget: true, aliases: ["Bean and Co"], domains: ["beanandco.com"] },
  { id: "g", name: "Grind", isTarget: false, aliases: [], domains: ["grind.co.uk"] },
];

describe("reading an answer by rules", () => {
  it("finds names, other names and websites as whole words, in order, with each one's place in a list", () => {
    const text = "Top picks:\n1. Grind (grind.co.uk) for brunch\n2. Bean and Co, see beanandco.com\nA Grinder is not a cafe; Beanery neither.";
    const m = findMentions(text, B);
    expect(m.map((x) => [x.brandId, x.matched, x.matchType, x.order, x.listRank])).toEqual([
      ["g", "Grind", "name", 1, 1], ["g", "grind.co.uk", "domain", 1, 1], ["t", "Bean and Co", "alias", 2, 2], ["t", "beanandco.com", "domain", 2, 2],
    ]);
    expect(text.slice(m[2]!.start, m[2]!.end)).toBe("Bean and Co");
  });

  it("classes a prompt by who it names, and knows the business's own pages", () => {
    expect(brandClassOf("Is Bean & Co any good?", B)).toBe("branded");
    expect(brandClassOf("Grind vs others", B)).toBe("competitor_branded");
    expect(brandClassOf("Best coffee in Shoreditch", B)).toBe("unbranded");
    expect(isOwnCite("https://shop.beanandco.com/menu", ["beanandco.com"])).toBe(true);
    expect(isOwnCite("https://notbeanandco.com", ["beanandco.com"])).toBe(false);
  });
});

const o = (id: string, p: Partial<Obs> = {}): Obs => ({ id, status: "completed", brandClass: "unbranded", cites: true, surface: "s1", mentions: [], citations: [], ...p });

describe("figures never turn a missing answer into a zero (spec §4.3)", () => {
  it("every ask failed: the figure is null and says failed", () => {
    const vis = metricsOf([o("a", { status: "failed" }), o("b", { status: "failed" })], "t", [], []).headline[0]!;
    expect(vis).toMatchObject({ value: null, num: 0, den: 0, failed: 2, type: "failed" });
  });

  it("nothing back yet: not tested, not zero", () => {
    expect(metricsOf([o("a", { status: "queued" })], "t", [], []).headline[0]).toMatchObject({ value: null, type: "not_tested", untested: 1 });
  });

  it("counts only answers that came back, and only category prompts for visibility", () => {
    const obs = [o("a", { mentions: [{ brandId: "t", listRank: 1 }] }), o("b"), o("c", { status: "failed" }), o("d", { brandClass: "branded", mentions: [{ brandId: "t", listRank: null }] })];
    const [vis, top1] = metricsOf(obs, "t", [], []).headline;
    expect(vis).toMatchObject({ value: 0.5, num: 1, den: 2, failed: 1, ids: ["a"] });
    expect(top1).toMatchObject({ num: 1, den: 1 }); // only "a" has a ranked list
  });

  it("an engine that returned no citations in the run is outside the citation figure, and with none that did it is not tested (§15.8)", () => {
    const cited = o("a", { citations: [{ url: "https://beanandco.com/x", role: "visible_citation" }] });
    const plain = o("c"); // same engine, cited nothing: counts as 0, the engine showed it can cite
    expect(metricsOf([cited, plain, o("b", { surface: "s2" })], "t", ["beanandco.com"], []).headline.find((m) => m.key === "own_citation")).toMatchObject({ num: 1, den: 2 });
    expect(metricsOf([o("b", { surface: "s2" })], "t", ["beanandco.com"], []).headline.find((m) => m.key === "own_citation")).toMatchObject({ value: null, type: "not_tested" });
  });

  it("co-occurrence is over every eligible answer and is not capture; capture is given both ways; share of voice is among answers naming a brand (§15.7, §15.11-13)", () => {
    // @spec docs/GEO_AI_Visibility_Builder_Specification §15
    const T = { brandId: "t", listRank: null }, R = { brandId: "r", listRank: null };
    const obs = [o("both", { mentions: [T, R] }), o("you", { mentions: [T] }), o("rival", { mentions: [R] }), o("none")];
    const m = (k: string) => metricsOf(obs, "t", [], [{ id: "r", name: "Rival" }]).headline.find((x) => x.key === k)!;
    expect(m("co_occurrence")).toMatchObject({ num: 1, den: 4, ids: ["both"] });
    expect(m("captured")).toMatchObject({ num: 1, den: 4, ids: ["rival"] });
    expect(m("captured_absent")).toMatchObject({ num: 1, den: 2 }); // of the two answers without the business
    expect(m("share_of_voice")).toMatchObject({ num: 2, den: 3 }); // "none" names no tracked brand
  });

  it("a page only retrieved is not a citation, and tone is not tested", () => {
    const m = metricsOf([o("a", { citations: [{ url: "https://beanandco.com", role: "retrieved_source" }] })], "t", ["beanandco.com"], []);
    expect(m.headline.find((x) => x.key === "own_citation")).toMatchObject({ num: 0, den: 1 });
    expect(m.sentiment.type).toBe("not_tested");
    expect(wilson(0, 0)).toBeNull();
    const [lo, hi] = wilson(5, 10)!; expect(lo).toBeLessThan(0.5); expect(hi).toBeGreaterThan(0.5);
  });
});

async function house() {
  const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" });
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
const observer = (answer: (r: ObserveRequest) => string | null): DecisionEngine => ({ ...rulesEngine, name: "claude",
  async observe(r) { const text = answer(r); return text === null ? { outcome: "error", reason: "http_529" } : { outcome: "answered", text, citations: [{ url: "https://beanandco.com/about", title: "About" }], retrieved: [{ url: "https://grind.co.uk", title: "Grind" }], raw: { content: [] }, usage: { inputTokens: 1, outputTokens: 1, model: r.model } }; } });

describe("brands, prompts and a run", () => {
  it("keeps a dropped competitor's row, versions an edited prompt, and a version once written never changes", async () => {
    const s = await house();
    shows(await setBrands({ target: { name: "Bean & Co", domains: ["https://www.beanandco.com/"], aliases: [] }, competitors: [{ name: "Grind", domains: ["grind.co.uk"], aliases: [] }] }, { actor: s.actor }));
    expect((await aiSetupOf(s.co.id)).brands.map((b) => [b.name, b.domains])).toEqual([["Bean & Co", ["beanandco.com"]], ["Grind", ["grind.co.uk"]]]);
    shows(await setBrands({ target: { name: "Bean & Co", domains: ["beanandco.com"], aliases: [] }, competitors: [] }, { actor: s.actor }));
    expect(await db().selectFrom("ai_vis_brands").select(["name", "active"]).where("company_id", "=", s.co.id).orderBy("name").execute()).toEqual([{ name: "Bean & Co", active: true }, { name: "Grind", active: false }]);
    // a renamed business, then a rival promoted to the business: one target at a time, never a crash (review 2026-11-27)
    shows(await setBrands({ target: { name: "Kiln Coffee", domains: [], aliases: [] }, competitors: [{ name: "Bean & Co", domains: [], aliases: [] }] }, { actor: s.actor }));
    shows(await setBrands({ target: { name: "Bean & Co", domains: ["beanandco.com"], aliases: [] }, competitors: [] }, { actor: s.actor }));
    expect(await db().selectFrom("ai_vis_brands").select(["name", "is_target", "active"]).where("company_id", "=", s.co.id).orderBy("name").execute()).toEqual([
      { name: "Bean & Co", is_target: true, active: true }, { name: "Grind", is_target: false, active: false }, { name: "Kiln Coffee", is_target: false, active: false }]);
    const { promptId } = shows(await addPrompt({ text: "Is Bean & Co good?" }, { actor: s.actor })) as { promptId: string };
    expect((await aiSetupOf(s.co.id)).prompts[0]).toMatchObject({ brand_class: "branded", version: 1 });
    expect(await editPrompt({ promptId, text: "Is Bean & Co good?" }, { actor: s.actor })).toMatchObject({ ok: false, code: "empty" });
    shows(await editPrompt({ promptId, text: "Best cafe near Old Street" }, { actor: s.actor }));
    expect((await aiSetupOf(s.co.id)).prompts[0]).toMatchObject({ brand_class: "unbranded", version: 2 });
    await expect(db().updateTable("ai_vis_prompt_versions").set({ text: "rewritten" }).where("prompt_id", "=", promptId).execute()).rejects.toThrow(/immutable/);
    shows(await retirePrompt({ promptId }, { actor: s.actor }));
    expect((await aiSetupOf(s.co.id)).prompts).toEqual([]);
    const other = await house();
    expect(await editPrompt({ promptId, text: "mine now" }, { actor: other.actor })).toMatchObject({ ok: false, code: "not-found" });
  });

  it("refuses without House or without a model, asks every engine, keeps answers and citations apart, and a failed ask is a failure", async () => {
    const p = await makePerson(); const free = await makeCompany(p.id);
    expect(await runAnswers({ repeats: 1 }, { actor: await actorFor(p.id, free.id, "owner") })).toMatchObject({ ok: false, code: "plan" });
    const s = await house();
    shows(await setBrands({ target: { name: "Bean & Co", domains: ["beanandco.com"], aliases: [] }, competitors: [{ name: "Grind", domains: [], aliases: [] }] }, { actor: s.actor }));
    shows(await addPrompt({ text: "Best coffee in Shoreditch" }, { actor: s.actor }));
    shows(await addPrompt({ text: "Where to work from with good coffee" }, { actor: s.actor }));
    setEngineForTests({ ...rulesEngine });
    expect(await runAnswers({ repeats: 1 }, { actor: s.actor })).toMatchObject({ ok: false, code: "no-model" });
    setEngineForTests(observer((r) => (r.prompt.startsWith("Where") ? null : "1. Grind\n2. Bean & Co")));
    const { runId } = shows(await runAnswers({ repeats: 1 }, { actor: s.actor })) as { runId: string };
    // the run also starts itself after the act; it is driven here until it closes, whoever claims each ask
    // a 529 is asked again after a pause, twice (spec §39): the pauses are moved to now so the test does not wait
    for (let i = 0; i < 40 && ["queued", "running"].includes((await aiRunOf(runId, s.co.id))!.run.state); i++) {
      await db().updateTable("ai_vis_observations").set({ retry_at: new Date(Date.now() - 1000) }).where("run_id", "=", runId).where("retry_at", "is not", null).where("status", "=", "queued").execute();
      await runAnswersBatch(runId); await new Promise((r) => setTimeout(r, 25));
    }
    const v = (await aiRunOf(runId, s.co.id))!;
    expect(v.run.state).toBe("partial");
    expect((await db().selectFrom("ai_vis_observations").select("attempts").where("run_id", "=", runId).where("status", "=", "failed").execute()).every((x) => x.attempts === 2)).toBe(true); // tried three times, then failed
    const vis = v.metrics.headline[0]!;
    const n = surfaces().length; // every engine listed is asked each prompt
    expect(vis).toMatchObject({ num: n, den: n, failed: n, type: "measured" }); // the failed asks are not answers that left the business out
    const ok = v.answers.find((a) => a.status === "completed")!;
    expect(ok.mentions.map((m) => [m.list_rank, m.mention_order])).toEqual([[1, 1], [2, 2]]);
    expect(ok.citations.map((c) => c.role).sort()).toEqual(["retrieved_source", "visible_citation"]);
    expect(v.answers.find((a) => a.status === "failed")).toMatchObject({ error_code: "http_529", answer_text: null });
    expect(v.metrics.headline.find((m) => m.key === "own_citation")).toMatchObject({ num: n, den: n });
    expect(v.sources.top.find((t) => t.domain === "beanandco.com")?.kind).toBe("owned"); // the business's own site, by its domains (§17.1)
    // the CSV (spec P0): a header and one row per ask; a failed ask says so and counts as neither named nor not
    const csv = aiRunCsv(v).trim().split("\r\n");
    expect(csv[0]).toContain('"names_business"'); expect(csv).toHaveLength(v.answers.length + 1);
    expect(csv.some((l) => l.includes('"failed"') && l.includes('"http_529"'))).toBe(true);
    // the drill-down: a figure's answers, a filter by engine and by the business named or not
    const target = v.target!.id;
    expect(filterAnswers(v.answers, { metric: vis, engine: "", you: "", rival: "", domain: "", prompt: "", topic: "", tone: "" }, target).map((a) => a.id).sort()).toEqual([...vis.ids].sort());
    expect(filterAnswers(v.answers, { metric: null, engine: "", you: "no", rival: "", domain: "", prompt: "", topic: "", tone: "" }, target).every((a) => !a.mentions.some((m) => m.brand_id === target))).toBe(true);
    expect(filterAnswers(v.answers, { metric: null, engine: "", you: "", rival: "", domain: "beanandco.com", prompt: "", topic: "", tone: "" }, target).length).toBe(n);
    // by topic (spec §29 section 13): a topic no answer has keeps none; "No topic" keeps the untagged
    expect(filterAnswers(v.answers, { metric: null, engine: "", you: "", rival: "", domain: "", prompt: "", topic: "Nothing like this", tone: "" }, target)).toEqual([]);
    expect(filterAnswers(v.answers, { metric: null, engine: "", you: "", rival: "", domain: "", prompt: "", topic: v.answers[0]!.topic ?? "No topic", tone: "" }, target).length).toBeGreaterThan(0);
    // each answer costs its price; each failed one comes back once, so the failures cost nothing (review 2026-11-27)
    const ledger = await db().selectFrom("credit_ledger").select(["delta", "reason"]).where("company_id", "=", s.co.id).where("reason", "like", "%ai_visibility%").execute();
    const spent = ledger.filter((l) => l.reason === "spend:ai_visibility"), back = ledger.filter((l) => l.reason.startsWith("refund:ai_visibility"));
    expect(spent.length).toBe(n + 3 * n); // the answered, and each failed prompt's three tries (spec §39 retries)
    expect(back.length).toBe(3 * n); // every try that failed came back
    // what was kept is exactly the answered asks' price: every failed try was given back
    const each = -spent[0]!.delta;
    expect(spent.reduce((a, l) => a + l.delta, 0) + back.reduce((a, l) => a + l.delta, 0)).toBe(-n * each);
    expect(await aiRunOf(runId, (await house()).co.id)).toBeNull();
    await db().updateTable("ai_vis_runs").set({ state: "running" }).where("id", "=", runId).execute();
    expect(await runAnswers({ repeats: 1 }, { actor: s.actor })).toMatchObject({ ok: false, code: "already-running" });
  });

  it("an ask left running by a runner that died fails as interrupted and its price comes back once, however often the sweep runs", async () => {
    const s = await house();
    shows(await setBrands({ target: { name: "Bean & Co", domains: [], aliases: [] }, competitors: [] }, { actor: s.actor }));
    shows(await addPrompt({ text: "Best coffee in Shoreditch" }, { actor: s.actor }));
    setEngineForTests(observer(() => "Bean & Co"));
    const { runId } = shows(await runAnswers({ repeats: 1 }, { actor: s.actor })) as { runId: string };
    for (let i = 0; i < 40 && ["queued", "running"].includes((await aiRunOf(runId, s.co.id))!.run.state); i++) { await runAnswersBatch(runId); await new Promise((r) => setTimeout(r, 25)); }
    const one = await db().selectFrom("ai_vis_observations").select("id").where("run_id", "=", runId).executeTakeFirstOrThrow();
    await db().updateTable("ai_vis_observations").set({ status: "running", started_at: new Date(Date.now() - 3_600_000), completed_at: null }).where("id", "=", one.id).execute();
    await db().updateTable("ai_vis_runs").set({ state: "running" }).where("id", "=", runId).execute();
    await runAnswersBatch(runId);
    await db().updateTable("ai_vis_observations").set({ status: "running", started_at: new Date(Date.now() - 3_600_000) }).where("id", "=", one.id).execute();
    await db().updateTable("ai_vis_runs").set({ state: "running" }).where("id", "=", runId).execute();
    await runAnswersBatch(runId);
    expect(await db().selectFrom("ai_vis_observations").select("error_code").where("id", "=", one.id).executeTakeFirstOrThrow()).toEqual({ error_code: "interrupted" });
    expect(await db().selectFrom("credit_ledger").select("reason").where("reason", "=", `refund:ai_visibility:${one.id}`).execute()).toHaveLength(1);
  });
});

describe("the classifier on a run (GEO spec §32)", () => {
  it("a priced reading is in the run's quote with its ask (OPEN-ASKS A4), so the figure shown is the figure taken", async () => {
    const s = await house();
    shows(await setBrands({ target: { name: "Bean & Co", domains: [], aliases: [] }, competitors: [] }, { actor: s.actor }));
    shows(await addPrompt({ text: "Best coffee in Shoreditch" }, { actor: s.actor }));
    setEngineForTests({ ...observer(() => "Bean & Co"), async assess() { return { outcome: "answered", version: "llm-1:test", items: [] }; } });
    await db().insertInto("credit_prices").values({ kind: "ai_visibility_assess", credits: 2 }).onConflict((o) => o.column("kind").doUpdateSet({ credits: 2 })).execute();
    try {
      const { runId } = shows(await runAnswers({ repeats: 1 }, { actor: s.actor })) as { runId: string };
      const run = await db().selectFrom("ai_vis_runs").select(["credits_quoted"]).where("id", "=", runId).executeTakeFirstOrThrow();
      const asks = await db().selectFrom("ai_vis_observations").select("id").where("run_id", "=", runId).execute();
      const vis = (await db().selectFrom("credit_prices").select("credits").where("kind", "=", "ai_visibility").executeTakeFirst())?.credits ?? 0;
      expect(run.credits_quoted).toBe(asks.length * (vis + 2));
    } finally { await db().deleteFrom("credit_prices").where("kind", "=", "ai_visibility_assess").execute(); }
  });

  it("each kept answer is read for every brand, stored with its version; the recommendation figure is derived from it; an invented quote counts nowhere", async () => {
    // @spec docs/GEO_AI_Visibility_Builder_Specification §14, §32
    const s = await house();
    shows(await setBrands({ target: { name: "Bean & Co", domains: ["beanandco.com"], aliases: [] }, competitors: [{ name: "Grind", domains: [], aliases: [] }] }, { actor: s.actor }));
    shows(await addPrompt({ text: "Best coffee in Shoreditch" }, { actor: s.actor }));
    const brands = await db().selectFrom("ai_vis_brands").select(["id", "is_target"]).where("company_id", "=", s.co.id).execute();
    const t = brands.find((b) => b.is_target)!.id, g = brands.find((b) => !b.is_target)!.id;
    let n = 0;
    setEngineForTests({ ...observer(() => "My top pick is Bean & Co. Grind is an alternative."),
      async assess(r) { n++; return { outcome: "answered", version: "llm-1:test", items: [
        { brandId: t, present: true, rank: 1, strength: "primary_recommendation", brandTone: "positive", recTone: "positive", evidence: "My top pick is Bean & Co" },
        { brandId: g, present: true, rank: 2, strength: "alternative", brandTone: "neutral", recTone: "neutral", evidence: n === 1 ? "Grind is an alternative" : "Grind is the worst" }] }; } });
    const { runId } = shows(await runAnswers({ repeats: 1 }, { actor: s.actor })) as { runId: string };
    for (let i = 0; i < 40 && ["queued", "running"].includes((await aiRunOf(runId, s.co.id))!.run.state); i++) { await runAnswersBatch(runId); await new Promise((r) => setTimeout(r, 25)); }
    const v = (await aiRunOf(runId, s.co.id))!;
    expect(v.run.classifier_version).toBe("rules-1+llm-2");
    const rows = await db().selectFrom("ai_vis_assessments").select(["brand_id", "valid", "classifier"]).execute();
    expect(rows.every((r) => r.classifier === "llm-1:test")).toBe(true);
    const rec = v.metrics.headline.find((m) => m.key === "recommendation")!;
    const surfacesN = v.answers.length;
    expect(rec).toMatchObject({ type: "derived", num: 1, den: 1 }); // only the first answer's reading passed; the others quoted words not in the answer
    expect(rows.filter((r) => !r.valid).length).toBe(surfacesN - 1);
  });
});

describe("several brands per company (owner 2026-11-28)", () => {
  it("each brand project keeps its own business, competitors, prompts and runs; a name once; another company cannot use one", async () => {
    // @spec docs/GEO_AI_Visibility_Builder_Specification §31 projects · owner 2026-11-28 several brands
    const s = await house();
    shows(await setBrands({ target: { name: "Bean & Co", domains: ["beanandco.com"], aliases: [] }, competitors: [{ name: "Grind", domains: [], aliases: [] }] }, { actor: s.actor }));
    shows(await addPrompt({ text: "Best coffee in Shoreditch" }, { actor: s.actor }));
    const first = (await aiSetupOf(s.co.id)).project!;
    expect(first.name).toBe("Bean & Co"); // the default project took the business's name
    const { projectId: kiln } = shows(await createBrandProject({ name: "Kiln Coffee", market: "GB" }, { actor: s.actor })) as { projectId: string };
    expect(await createBrandProject({ name: "kiln coffee" }, { actor: s.actor })).toMatchObject({ ok: false, field: "name" });
    shows(await setBrands({ projectId: kiln, target: { name: "Kiln Coffee", domains: ["kiln.coffee"], aliases: [] }, competitors: [{ name: "Grind", domains: [], aliases: [] }] }, { actor: s.actor }));
    shows(await addPrompt({ projectId: kiln, text: "Best roastery in Bermondsey" }, { actor: s.actor }));
    shows(await addPrompt({ projectId: kiln, text: "Specialty coffee beans delivered" }, { actor: s.actor }));
    const a = await aiSetupOf(s.co.id, first.id), b = await aiSetupOf(s.co.id, kiln);
    expect(a.projects.map((p) => p.name)).toEqual(["Bean & Co", "Kiln Coffee"]);
    expect([a.brands.find((x) => x.is_target)!.name, a.prompts.length]).toEqual(["Bean & Co", 1]);
    expect([b.brands.find((x) => x.is_target)!.name, b.prompts.length]).toEqual(["Kiln Coffee", 2]);
    // a run in one brand asks only its prompts, and a run can go in each at once
    setEngineForTests(observer(() => "1. Kiln Coffee\n2. Grind"));
    const r1 = shows(await runAnswers({ projectId: kiln, repeats: 1 }, { actor: s.actor })) as { runId: string };
    const r2 = shows(await runAnswers({ repeats: 1 }, { actor: s.actor })) as { runId: string };
    const n = surfaces().length;
    expect((await db().selectFrom("ai_vis_observations").select("id").where("run_id", "=", r1.runId).execute()).length).toBe(2 * n);
    expect((await db().selectFrom("ai_vis_observations").select("id").where("run_id", "=", r2.runId).execute()).length).toBe(1 * n);
    expect((await aiSetupOf(s.co.id, kiln)).runs.map((r) => r.id)).toEqual([r1.runId]);
    const other = await house();
    expect(await addPrompt({ projectId: kiln, text: "not mine" }, { actor: other.actor })).toMatchObject({ ok: false, code: "not-found" });
    expect((await aiSetupOf(other.co.id, kiln)).project).toBeNull(); // another company's id reads as nothing
  });
});

describe("runs over time (GEO spec §4.5, §27, §34)", () => {
  it("a run keeps its prompt cohort and, once closed, a snapshot of its figures; the trend reads them, and topics split visibility", async () => {
    const s = await house();
    shows(await setBrands({ target: { name: "Bean & Co", domains: ["beanandco.com"], aliases: [] }, competitors: [] }, { actor: s.actor }));
    shows(await addPrompt({ text: "Best coffee in Shoreditch", topic: "Coffee", funnel: "discovery" }, { actor: s.actor }));
    shows(await addPrompt({ text: "Where to buy pastries near Old Street", topic: "Bakery" }, { actor: s.actor }));
    setEngineForTests(observer((r) => (r.prompt.includes("coffee") ? "1. Bean & Co" : "Try the market stalls.")));
    const drive = async (id: string) => { for (let i = 0; i < 40 && ["queued", "running"].includes((await aiRunOf(id, s.co.id))!.run.state); i++) { await runAnswersBatch(id); await new Promise((r) => setTimeout(r, 25)); } };
    const r1 = shows(await runAnswers({ repeats: 1 }, { actor: s.actor })) as { runId: string }; await drive(r1.runId);
    const r2 = shows(await runAnswers({ repeats: 1 }, { actor: s.actor })) as { runId: string }; await drive(r2.runId);
    const rows = await db().selectFrom("ai_vis_runs").select(["id", "cohort", "figures"]).where("id", "in", [r1.runId, r2.runId]).execute();
    const versions = (await db().selectFrom("ai_vis_observations").select("prompt_version_id").where("run_id", "=", r1.runId).execute()).map((o) => o.prompt_version_id);
    expect(rows[0]!.cohort).toBe(cohortKey(versions)); expect(rows[0]!.cohort).toBe(rows[1]!.cohort); // same prompts: same cohort
    expect((rows.find((r) => r.id === r1.runId)!.figures as { visibility: { num: number; den: number } }).visibility).toMatchObject({ num: surfaces().length, den: 2 * surfaces().length });
    const project = (await aiSetupOf(s.co.id)).project!.id;
    const t = await trendFor(project, s.co.id);
    expect(t.map((x) => x.id)).toEqual([r1.runId, r2.runId]); expect(t[1]!.visibility).toBe(0.5);
    // @spec Checklist 7 · a closed run says the share of answers naming the business, for the Rules on its website
    const said = await db().selectFrom("events").select("data").where("name", "=", "seo.ai_checked").where("subject_id", "=", s.co.id).orderBy("at").orderBy("id").execute();
    expect(said.map((e) => e.data)).toEqual([r1.runId, r2.runId].map((runId) => ({ companyId: s.co.id, runId, visibility: 0.5, domains: ["beanandco.com"] })));
    expect(trendOf(t).map((p) => p.changed)).toEqual([[], []]);
    const v = (await aiRunOf(r2.runId, s.co.id))!;
    expect(v.byTopic.map((x) => [x.topic, x.num, x.den])).toEqual(expect.arrayContaining([["Coffee", surfaces().length, surfaces().length], ["Bakery", 0, surfaces().length]]));
    expect(v.stability.volatility).toBeNull(); // asked once each: not tested, never 0
    // Insights' glance (G5): the latest snapshot with its count and the change since the run before
    const g = await aiGlance(s.co.id);
    expect(g[0]).toMatchObject({ name: "Bean & Co", run: r2.runId, visibility: 0.5, before: 0.5, n: 2 * surfaces().length });
    const html = renderToStaticMarkup(AiGlance({ rows: g })!);
    expect(html).toContain("Named in 50%"); expect(html).toContain("(+0 pts)"); expect(html).toContain(`/seo/ai?run=${r2.runId}`);
  });
});

describe("the Studio reads AI answers (GEO G5)", () => {
  it("ai_visibility: says how to start with no brand tracked; after a run, each figure with its count, the cited sites and what to do", async () => {
    const s = await house();
    const ctx = { actor: s.actor, threadId: crypto.randomUUID(), memberSaid: ["How visible am I in AI answers?"] };
    const none = await callTool("ai_visibility", { intent: "How visible am I in AI answers?" }, ctx as never);
    expect(none).toMatchObject({ kind: "read", result: { text: expect.stringContaining("No brand is tracked") } });
    shows(await setBrands({ target: { name: "Bean & Co", domains: ["beanandco.com"], aliases: [] }, competitors: [{ name: "Grind", domains: [], aliases: [] }] }, { actor: s.actor }));
    shows(await addPrompt({ text: "Best coffee in Shoreditch" }, { actor: s.actor }));
    setEngineForTests(observer(() => "1. Grind\n2. Somewhere else"));
    const r = shows(await runAnswers({ repeats: 1 }, { actor: s.actor })) as { runId: string };
    for (let i = 0; i < 40 && ["queued", "running"].includes((await aiRunOf(r.runId, s.co.id))!.run.state); i++) { await runAnswersBatch(r.runId); await new Promise((x) => setTimeout(x, 25)); }
    const read = (await callTool("ai_visibility", { intent: "How visible am I in AI answers?" }, ctx as never)) as { kind: string; result: { text: string; sources: { href: string }[] } };
    expect(read.result.text).toMatch(/Named in answers 0\/\d+/);
    expect(read.result.text).toContain("Answer \"Best coffee in Shoreditch\" on your own site"); // the opportunity, from the evidence
    expect(read.result.sources[0]!.href).toBe(`/seo/ai?run=${r.runId}`);
  });
});

describe("experiments and shared reports (GEO spec §25, §34, §37)", () => {
  it("an opportunity marked done is compared with the runs after it on its prompt; a report opens by link only while shared; quality and methodology come from the run", async () => {
    // @spec docs/GEO_AI_Visibility_Builder_Specification §6.5, §25, §44
    const s = await house();
    shows(await setBrands({ target: { name: "Bean & Co", domains: ["beanandco.com"], aliases: [] }, competitors: [{ name: "Grind", domains: [], aliases: [] }] }, { actor: s.actor }));
    shows(await addPrompt({ text: "Best coffee in Shoreditch" }, { actor: s.actor }));
    const drive = async (id: string) => { for (let i = 0; i < 40 && ["queued", "running"].includes((await aiRunOf(id, s.co.id))!.run.state); i++) { await runAnswersBatch(id); await new Promise((x) => setTimeout(x, 25)); } };
    setEngineForTests(observer(() => "1. Grind"));
    const r1 = shows(await runAnswers({ repeats: 1 }, { actor: s.actor })) as { runId: string }; await drive(r1.runId);
    const v1 = (await aiRunOf(r1.runId, s.co.id))!;
    expect(v1.quality.map((q) => q.key)).toEqual(["completion", "coverage", "repeats", "stability", "citations", "classifier"]);
    expect(v1.methodology.join(" ")).toContain("1 about the category");
    const opp = v1.opportunities.find((o) => o.kind === "absent_competitor_wins")!;
    shows(await markDone({ runId: r1.runId, key: opp.key, title: opp.title, prompts: opp.prompts }, { actor: s.actor }));
    expect(await markDone({ runId: r1.runId, key: opp.key, title: opp.title, prompts: opp.prompts }, { actor: s.actor })).toMatchObject({ ok: true, says: expect.stringContaining("Already") });
    setEngineForTests(observer(() => "1. Bean & Co\n2. Grind"));
    const r2 = shows(await runAnswers({ repeats: 1 }, { actor: s.actor })) as { runId: string }; await drive(r2.runId);
    const project = (await aiSetupOf(s.co.id)).project!.id;
    const [e] = await experimentsOf(project, s.co.id);
    expect(e!.comparison!.baseline).toMatchObject({ named: 0 });
    expect(e!.comparison!.after[0]).toMatchObject({ run: r2.runId, named: 1, caveats: [] });
    expect(e!.comparison!.after[0]!.words).toContain("associated improvement");
    // the report: private until shared, then by link, and closed again
    const handle = (await db().selectFrom("companies").select("handle").where("id", "=", s.co.id).executeTakeFirstOrThrow()).handle;
    await db().updateTable("companies").set({ state: "active" }).where("id", "=", s.co.id).execute();
    const other = await house();
    expect(await shareRun({ runId: r2.runId }, { actor: other.actor })).toMatchObject({ ok: false, code: "not-found" });
    const shared = shows(await shareRun({ runId: r2.runId }, { actor: s.actor })) as { href: string };
    const sid = shared.href.split("/").pop()!;
    expect(await sharedRun(handle, sid)).toMatchObject({ brand: "Bean & Co", company: expect.any(String) });
    expect((await sharedRun(handle, sid))!).not.toHaveProperty("answers"); // the answers' words stay private
    await unshareRun({ runId: r2.runId }, { actor: s.actor });
    expect(await sharedRun(handle, sid)).toBeNull();
  });
});

describe("alerts and tracking a suggested competitor (GEO spec §22.1, §28)", () => {
  it("a real drop on the same prompts sends one notice; a run with no move sends none; Track adds a competitor and keeps the others", async () => {
    const s = await house();
    shows(await setBrands({ target: { name: "Bean & Co", domains: ["beanandco.com"], aliases: [] }, competitors: [{ name: "Grind", domains: [], aliases: [] }] }, { actor: s.actor }));
    for (const q of ["Best coffee in Shoreditch", "Best flat white in Hoxton", "Coffee near Old Street", "Brunch and coffee in Shoreditch", "Quiet cafe to work in Shoreditch", "Specialty coffee beans in East London"]) shows(await addPrompt({ text: q }, { actor: s.actor }));
    const drive = async (id: string) => { for (let i = 0; i < 60 && ["queued", "running"].includes((await aiRunOf(id, s.co.id))!.run.state); i++) { await runAnswersBatch(id); await new Promise((x) => setTimeout(x, 25)); } };
    const alerts = () => db().selectFrom("notifications").select(["kind", "body"]).where("person_id", "=", s.p.id).where("kind", "=", "seo.ai_alert").execute();
    setEngineForTests(observer(() => "1. Bean & Co\n2. Somewhere"));
    const r1 = shows(await runAnswers({ repeats: 1 }, { actor: s.actor })) as { runId: string }; await drive(r1.runId);
    const r2 = shows(await runAnswers({ repeats: 1 }, { actor: s.actor })) as { runId: string }; await drive(r2.runId);
    expect(await alerts()).toEqual([]); // no move
    setEngineForTests(observer(() => "1. Grind\n2. Ozone Coffee"));
    const r3 = shows(await runAnswers({ repeats: 1 }, { actor: s.actor })) as { runId: string }; await drive(r3.runId);
    const a = await alerts();
    expect(a).toHaveLength(1); expect(a[0]!.body).toContain("Named in 0% of answers, down from 100%."); expect(a[0]!.body).toContain("Grind named in 100%");
    shows(await trackCompetitor({ name: "Ozone Coffee" }, { actor: s.actor }));
    expect((await aiSetupOf(s.co.id)).brands.filter((b) => !b.is_target).map((b) => b.name).sort()).toEqual(["Grind", "Ozone Coffee"]);
    expect(await trackCompetitor({ name: "ozone coffee" }, { actor: s.actor })).toMatchObject({ ok: true, says: expect.stringContaining("already") });
  });
});

describe("what AI says about the business (GEO spec §21)", () => {
  it("claims are kept with their quotes, checked against the facts; an incorrect one becomes an opportunity; a quote not in the answer is dropped", async () => {
    const s = await house();
    shows(await setBrands({ target: { name: "Bean & Co", domains: ["beanandco.com"], aliases: [] }, competitors: [] }, { actor: s.actor }));
    shows(await setFacts({ facts: "Open 7am to 6pm every day. Flat white £3.40." }, { actor: s.actor }));
    shows(await addPrompt({ text: "Best coffee in Shoreditch" }, { actor: s.actor }));
    const t = (await db().selectFrom("ai_vis_brands").select("id").where("company_id", "=", s.co.id).where("is_target", "=", true).executeTakeFirstOrThrow()).id;
    let facts: string | null | undefined;
    setEngineForTests({ ...observer(() => "Bean & Co is great but closes at 4pm. A flat white costs £3.40."),
      async assess(r) { facts = r.facts; return { outcome: "answered", version: "llm-2:test", items: [{ brandId: t, present: true, rank: 1, strength: "primary_recommendation", brandTone: "positive", recTone: "positive", evidence: "Bean & Co is great" }],
        claims: [{ topic: "hours", claim: "Closes at 4pm", evidence: "closes at 4pm", accuracy: "incorrect" }, { topic: "price", claim: "Flat white costs £3.40", evidence: "A flat white costs £3.40", accuracy: "accurate" }, { topic: "quality", claim: "Best in London", evidence: "the best in London", accuracy: "subjective" }] }; } });
    const r = shows(await runAnswers({ repeats: 1 }, { actor: s.actor })) as { runId: string };
    for (let i = 0; i < 40 && ["queued", "running"].includes((await aiRunOf(r.runId, s.co.id))!.run.state); i++) { await runAnswersBatch(r.runId); await new Promise((x) => setTimeout(x, 25)); }
    expect(facts).toContain("Open 7am to 6pm"); // the facts reached the classifier
    const v = (await aiRunOf(r.runId, s.co.id))!;
    expect(v.claims.map((c) => [c.claim, c.accuracy])).toEqual(expect.arrayContaining([["Closes at 4pm", "incorrect"], ["Flat white costs £3.40", "accurate"]]));
    expect(v.claims.some((c) => c.claim === "Best in London")).toBe(false); // its quote is not in the answer
    expect(v.opportunities.find((o) => o.kind === "claim_wrong")).toMatchObject({ title: expect.stringContaining("Closes at 4pm"), by: "ai" });
  });

  it("without facts, a verdict of accurate or incorrect becomes can't verify", () => {
    const c = validateClaims("It closes at 4pm.", [{ topic: "hours", claim: "Closes at 4pm", evidence: "closes at 4pm", accuracy: "incorrect" }, { topic: "quality", claim: "Great", evidence: "It closes", accuracy: "subjective" }], false);
    expect(c.map((x) => [x.accuracy, x.valid])).toEqual([["cannot_verify", true], ["subjective", true]]);
  });
});

describe("suggested questions (GEO G9)", () => {
  it("suggestions come back unsaved; one added is marked AI suggested; a brand with no business named is told to name it", async () => {
    const s = await house();
    shows(await setBrands({ target: { name: "Bean & Co", domains: [], aliases: [] }, competitors: [{ name: "Grind", domains: [], aliases: [] }] }, { actor: s.actor }));
    shows(await addPrompt({ text: "Best coffee in Shoreditch" }, { actor: s.actor }));
    const project = (await aiSetupOf(s.co.id)).project!.id;
    let seen: { business: string; competitors: string[]; existing: string[] } | null = null;
    setEngineForTests({ ...rulesEngine, name: "claude", async suggestPrompts(r) { seen = r; return { ok: true, ideas: [{ text: "Where to get a flat white near Old Street", topic: "Coffee", funnel: "discovery", branded: false }], usage: { inputTokens: 1, outputTokens: 1, model: "m" } }; } });
    const r = await promptIdeas(s.co.id, s.p.id, project);
    expect(r).toMatchObject({ ok: true, ideas: [{ text: "Where to get a flat white near Old Street" }] });
    expect(seen).toMatchObject({ business: "Bean & Co", competitors: ["Grind"], existing: ["Best coffee in Shoreditch"] });
    expect((await aiSetupOf(s.co.id)).prompts).toHaveLength(1); // nothing saved by suggesting
    shows(await addPrompt({ text: "Where to get a flat white near Old Street", suggested: true, topic: "Coffee", funnel: "discovery" }, { actor: s.actor }));
    expect((await aiSetupOf(s.co.id)).prompts.find((p) => p.text.startsWith("Where to get"))).toMatchObject({ provenance: "ai_suggested", topic: "Coffee" });
    const { projectId: empty } = shows(await createBrandProject({ name: "Kiln" }, { actor: s.actor })) as { projectId: string };
    expect(await promptIdeas(s.co.id, s.p.id, empty)).toMatchObject({ ok: false, says: expect.stringContaining("Name the business") });
  });
});


describe("since the last run on these prompts (GEO spec §6.3)", () => {
  it("lists the prompt that flipped by engine, the site cited now and not before, and says whether the move is past the variation", async () => {
    const { runDiff } = await import("../ai-queries");
    const s = await house();
    shows(await setBrands({ target: { name: "Bean & Co", domains: ["beanandco.com"], aliases: [] }, competitors: [{ name: "Grind", domains: [], aliases: [] }] }, { actor: s.actor }));
    shows(await addPrompt({ text: "Best coffee in Shoreditch" }, { actor: s.actor }));
    const drive = async (answer: string) => {
      setEngineForTests(observer(() => answer));
      const { runId } = shows(await runAnswers({ repeats: 1 }, { actor: s.actor })) as { runId: string };
      for (let i = 0; i < 40 && ["queued", "running"].includes((await aiRunOf(runId, s.co.id))!.run.state); i++) { await runAnswersBatch(runId); await new Promise((r) => setTimeout(r, 25)); }
      return runId;
    };
    const first = await drive("1. Grind\n2. Ozone");
    expect(await runDiff(first, s.co.id)).toBeNull(); // nothing earlier on these prompts
    const second = await drive("1. Bean & Co\n2. Grind");
    const d = (await runDiff(second, s.co.id))!;
    expect(d.previous.id).toBe(first);
    expect(d.flips.length).toBe(surfaces().length);
    expect(d.flips.every((f) => f.now && f.prompt === "Best coffee in Shoreditch")).toBe(true);
    expect(d.moved).toBe(1); expect(d.beyond).toBe(true);
  }, 30_000);
});
