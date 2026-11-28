// AI answers (GEO spec 2026-09-17): brands found by rules, figures that never turn a missing answer into a zero, evidence that cannot change.
import { aiRunCsv } from "../ai-csv";
import { filterAnswers } from "../ui/AiAnswers";
import { describe, it, expect, afterEach } from "vitest";
import { db } from "@/core/db/client";
import { setEngineForTests, type DecisionEngine, type ObserveRequest } from "@/core/ports/engine";
import { rulesEngine } from "@/core/engine/rules";
import { findMentions, brandClassOf, isOwnCite, type BrandRef } from "../ai-classify";
import { metricsOf, wilson, type Obs } from "../ai-metrics";
import { setBrands, addPrompt, editPrompt, retirePrompt, runAnswers } from "../acts/ai";
import { runAnswersBatch } from "../jobs";
import { aiRunOf, aiSetupOf } from "../ai-queries";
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
    for (let i = 0; i < 40 && ["queued", "running"].includes((await aiRunOf(runId, s.co.id))!.run.state); i++) { await runAnswersBatch(runId); await new Promise((r) => setTimeout(r, 25)); }
    const v = (await aiRunOf(runId, s.co.id))!;
    expect(v.run.state).toBe("partial");
    const vis = v.metrics.headline[0]!;
    const n = surfaces().length; // every engine listed is asked each prompt
    expect(vis).toMatchObject({ num: n, den: n, failed: n, type: "measured" }); // the failed asks are not answers that left the business out
    const ok = v.answers.find((a) => a.status === "completed")!;
    expect(ok.mentions.map((m) => [m.list_rank, m.mention_order])).toEqual([[1, 1], [2, 2]]);
    expect(ok.citations.map((c) => c.role).sort()).toEqual(["retrieved_source", "visible_citation"]);
    expect(v.answers.find((a) => a.status === "failed")).toMatchObject({ error_code: "http_529", answer_text: null });
    expect(v.metrics.headline.find((m) => m.key === "own_citation")).toMatchObject({ num: n, den: n });
    // the CSV (spec P0): a header and one row per ask; a failed ask says so and counts as neither named nor not
    const csv = aiRunCsv(v).trim().split("\r\n");
    expect(csv[0]).toContain('"names_business"'); expect(csv).toHaveLength(v.answers.length + 1);
    expect(csv.some((l) => l.includes('"failed"') && l.includes('"http_529"'))).toBe(true);
    // the drill-down: a figure's answers, a filter by engine and by the business named or not
    const target = v.target!.id;
    expect(filterAnswers(v.answers, { metric: vis, engine: "", you: "", rival: "", domain: "", prompt: "" }, target).map((a) => a.id).sort()).toEqual([...vis.ids].sort());
    expect(filterAnswers(v.answers, { metric: null, engine: "", you: "no", rival: "", domain: "", prompt: "" }, target).every((a) => !a.mentions.some((m) => m.brand_id === target))).toBe(true);
    expect(filterAnswers(v.answers, { metric: null, engine: "", you: "", rival: "", domain: "beanandco.com", prompt: "" }, target).length).toBe(n);
    // each answer costs its price; each failed one comes back once, so the failures cost nothing (review 2026-11-27)
    const ledger = await db().selectFrom("credit_ledger").select(["delta", "reason"]).where("company_id", "=", s.co.id).where("reason", "like", "%ai_visibility%").execute();
    const spent = ledger.filter((l) => l.reason === "spend:ai_visibility"), back = ledger.filter((l) => l.reason.startsWith("refund:ai_visibility"));
    expect(spent.length).toBe(2 * n);
    expect(back.length).toBe(n);
    expect(back.reduce((a, l) => a + l.delta, 0)).toBe(-spent.filter((_, i) => i < n).reduce((a, l) => a + l.delta, 0));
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
    expect(v.run.classifier_version).toBe("rules-1+llm-1");
    const rows = await db().selectFrom("ai_vis_assessments").select(["brand_id", "valid", "classifier"]).execute();
    expect(rows.every((r) => r.classifier === "llm-1:test")).toBe(true);
    const rec = v.metrics.headline.find((m) => m.key === "recommendation")!;
    const surfacesN = v.answers.length;
    expect(rec).toMatchObject({ type: "derived", num: 1, den: 1 }); // only the first answer's reading passed; the others quoted words not in the answer
    expect(rows.filter((r) => !r.valid).length).toBe(surfacesN - 1);
  });
});

