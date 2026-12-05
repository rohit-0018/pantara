// A recommended model per piece and the Best quality switch (client 2026-12-02): the map, the model a piece is made with, the own-key case.
import { describe, it, expect, afterEach, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { encrypt } from "@/core/secret";
import { _resetEnvForTests } from "@/core/env";
import { setEngineForTests, type DecisionEngine, type WorkRequest } from "@/core/ports/engine";
import { rulesEngine } from "@/core/engine/rules";
import { recommend, pieceFormOf, pieceModelLine } from "@/core/engine/model-pick";
import { pieceModel, bestSwitch } from "@/core/engine/models";
import { ModelPick } from "@/modules/agent/ui/ModelPick";
import { quoteAiWork, runAiWork } from "../acts/ai-work";
import { doAiWork } from "../jobs";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

const LIST = "a/haiku|Claude Haiku 5.5|1,a/kimi|Kimi K2.5|1,a/opus|Claude Opus 5.5|3";
const list = (s: string) => s.split(",").map((x) => { const [id, label, t] = x.split("|"); return { id: id!, label: label!, times: Number(t) }; });
const seen: WorkRequest[] = [];
const fake: DecisionEngine = { ...rulesEngine, name: "claude", async work(r) { seen.push(r); return { outcome: "answered", title: "Made", body: "Body", svg: null, sources: [], usage: { inputTokens: 1, outputTokens: 1, model: "m" } }; } };
afterEach(() => { setEngineForTests(null); seen.length = 0; vi.unstubAllEnvs(); _resetEnvForTests(); });

describe("the recommended model per piece (pure)", () => {
  it("a website or design takes Opus, then Fable, then Sonnet; none of them listed, no recommendation", () => {
    expect(recommend("website", list(LIST))?.choice.id).toBe("a/opus");
    expect(recommend("design", list("a/kimi|Kimi|1,a/sonnet|Claude Sonnet 5.5|3"))?.choice.id).toBe("a/sonnet");
    expect(recommend("website", list("a/kimi|Kimi|1,a/glm|GLM|0.5"))).toBeNull();
    expect(recommend("document", list(LIST))?.choice.id).toBe("a/haiku"); // the list's default
    expect(recommend("code", list("a/kimi|Kimi|1,a/glm|GLM|0.5"))?.choice.id).toBe("a/kimi");
    expect(recommend("document", [])).toBeNull();
  });
  it("a piece's form, and the card's line with the credit difference against the pick", () => {
    expect([pieceFormOf("site"), pieceFormOf("visual"), pieceFormOf("text", "code"), pieceFormOf("text", "financial model"), pieceFormOf("text", "research"), pieceFormOf("photo")])
      .toEqual(["website", "design", "code", "plan", "document", null]);
    expect(pieceModelLine({ form: "website", made: "Kimi K2.5", rec: "Claude Opus 5.5", why: "Builds pages", gap: 50, picked: "Kimi K2.5" }))
      .toBe("Recommended: Claude Opus 5.5. Builds pages · 50 credits more than Kimi K2.5. Made with Kimi K2.5.");
    expect(pieceModelLine({ form: "document", made: "Claude Haiku 5.5", rec: "Claude Haiku 5.5", why: "Writes", gap: 0, picked: "Claude Haiku 5.5" })).toBe("Recommended: Claude Haiku 5.5. Writes. Made with it.");
  });
  it("Best quality picks the recommended model for websites and designs only; no list or an own key, the server's own", () => {
    vi.stubEnv("ENGINE_MODEL_CHOICES", LIST); _resetEnvForTests();
    expect(pieceModel({ form: "website", picked: "a/kimi", best: true, own: false })?.made.id).toBe("a/opus");
    expect(pieceModel({ form: "website", picked: "a/kimi", best: false, own: false })?.made.id).toBe("a/kimi");
    expect(pieceModel({ form: "document", picked: "a/kimi", best: true, own: false })?.made.id).toBe("a/kimi");
    expect(pieceModel({ form: "website", picked: "a/kimi", best: true, own: true })).toBeNull();
    vi.stubEnv("ENGINE_MODEL_CHOICES", "a/kimi|Kimi K2.5|1,a/glm|GLM|0.5"); _resetEnvForTests();
    expect(pieceModel({ form: "design", picked: "a/glm", best: true, own: false })).toMatchObject({ made: { id: "a/glm" }, rec: null }); // no Opus listed: the pick
    vi.stubEnv("ENGINE_MODEL_CHOICES", ""); _resetEnvForTests();
    expect(pieceModel({ form: "website", picked: "a/opus", best: true, own: false })).toBeNull();
  });
});

async function company(own: boolean) {
  const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" });
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  if (own) await db().insertInto("company_model_keys").values({ company_id: co.id, provider: "anthropic", key_enc: encrypt("sk-ant-" + "d".repeat(40)), hint: "dddd", model: "claude-sonnet-5-5" }).execute();
  const row = (seq: number, title: string, kind: string) => ({ seq, title, fieldId: "DS", typeCode: null, price: null, currency: "GBP", criteria: ["Done"], scope: null, phase: "build", dependsOn: [], postedJobId: null, by: "ai", ai: { can: true, kind, what: title } });
  const planId = uuidv7();
  await db().insertInto("studio_plans").values({ id: planId, company_id: co.id, person_id: p.id, objective: "Open a cafe", state: "draft", rows: JSON.stringify([row(1, "Cafe website", "website"), row(2, "Market research", "research")]) }).execute();
  return { co, planId, actor: await actorFor(p.id, co.id, "owner") };
}
const madeWith = async (quoteId: string, actor: Awaited<ReturnType<typeof company>>["actor"]) => {
  const run = shows(await runAiWork({ quoteId }, { actor }));
  await doAiWork(run.workId);
  for (let i = 0; i < 100 && (await db().selectFrom("studio_ai_works").select("state").where("id", "=", run.workId).executeTakeFirstOrThrow()).state === "running"; i++) await new Promise((r) => setTimeout(r, 50));
  return seen.at(0)?.model;
};

describe("the model a piece is made with", () => {
  // @spec client chat 2026-12-02 · recommended model per brick, Best quality
  it("Best quality on: the website is made with Opus and weighed by it; off: with the picked model", async () => {
    vi.stubEnv("ENGINE_MODEL_CHOICES", LIST); _resetEnvForTests(); setEngineForTests(fake);
    const s = await company(false);
    const off = shows(await quoteAiWork({ planId: s.planId, seq: 1, __model: "a/kimi", __best: false }, { actor: s.actor }));
    const on = shows(await quoteAiWork({ planId: s.planId, seq: 1, __model: "a/kimi", __best: true }, { actor: s.actor }));
    expect(off.credits).toBeGreaterThan(0);
    expect(on.credits).toBe(off.credits * 3);
    expect(on.model).toBe(`Recommended: Claude Opus 5.5. Builds the most polished, faithful pages · ${on.credits - off.credits} credits more than Kimi K2.5. Made with it.`);
    expect(off.model).toContain("Made with Kimi K2.5.");
    expect(await madeWith(on.quoteId!, s.actor)).toBe("a/opus");
  });

  it("with Best quality off the website is made with the picked model", async () => {
    vi.stubEnv("ENGINE_MODEL_CHOICES", LIST); _resetEnvForTests(); setEngineForTests(fake);
    const s = await company(false);
    const off = shows(await quoteAiWork({ planId: s.planId, seq: 1, __model: "a/kimi", __best: false }, { actor: s.actor }));
    expect(await madeWith(off.quoteId!, s.actor)).toBe("a/kimi");
  });

  it("a document is made with the picked model whatever Best quality says", async () => {
    vi.stubEnv("ENGINE_MODEL_CHOICES", LIST); _resetEnvForTests(); setEngineForTests(fake);
    const s = await company(false);
    const q = shows(await quoteAiWork({ planId: s.planId, seq: 2, __model: "a/kimi", __best: true }, { actor: s.actor }));
    expect(q.model).toContain("Recommended: Claude Haiku 5.5.");
    expect(await madeWith(q.quoteId!, s.actor)).toBe("a/kimi");
  });

  it("on the company's own key: no model is chosen or weighed, and the switch is not drawn", async () => {
    vi.stubEnv("ENGINE_MODEL_CHOICES", LIST); vi.stubEnv("ENGINE_MODEL_SITE", ""); _resetEnvForTests(); setEngineForTests(fake);
    const s = await company(true);
    const q = shows(await quoteAiWork({ planId: s.planId, seq: 1, __model: "a/kimi", __best: true }, { actor: s.actor }));
    expect(q).toMatchObject({ credits: 0 });
    expect(q.model).toBeUndefined();
    expect((await db().selectFrom("studio_ai_works").select("model").where("id", "=", q.quoteId!).executeTakeFirstOrThrow()).model).toBeNull();
    expect(await madeWith(q.quoteId!, s.actor)).toBeUndefined();
    const choices = list(LIST);
    expect(renderToStaticMarkup(<ModelPick choices={choices} initial="a/kimi" />)).not.toContain("Best quality"); // the own-key page sends no `best`
    expect(renderToStaticMarkup(<ModelPick choices={choices} initial="a/kimi" best />)).toMatch(/role="switch" aria-checked="true"[^>]*>.*Best quality/);
    expect([bestSwitch(false), bestSwitch(undefined), bestSwitch(true)]).toEqual([false, true, true]); // the account's; unset reads as on
    vi.stubEnv("ENGINE_MODEL_CHOICES", "a/kimi|Kimi|1"); _resetEnvForTests();
    expect(bestSwitch(undefined)).toBeUndefined(); // one model: nothing to switch
  });
});
