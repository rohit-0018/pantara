// A company's own model key pays for all its AI (user 2026-11-17): Pantara AI work, document reads and the prices shown take no credits;
// work quoted free on a key removed before it runs is never made on Pantara's key.
import { describe, it, expect, afterEach, vi } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { encrypt } from "@/core/secret";
import { _resetEnvForTests } from "@/core/env";
import { setEngineForTests, metered, priceFor, modelOnFor, type DecisionEngine, type WorkRequest } from "@/core/ports/engine";
import { keyWorks } from "@/core/engine/keys";
import { rulesEngine } from "@/core/engine/rules";
import { quoteAiWork, runAiWork } from "../acts/ai-work";
import { doAiWork } from "../jobs";
import { aiWorkPrice, changePrices } from "../ai-queries";
import { creditsOf } from "../queries";
import { quote } from "@/modules/assistant/queries";
import { documentReadPrice } from "@/modules/projects/document-queries";
import { addDocument } from "@/modules/projects/acts/documents";
import { create } from "@/modules/projects/acts/project";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

const seen: WorkRequest[] = [];
const model: DecisionEngine = { ...rulesEngine, name: "claude", async work(r) { seen.push(r); return { outcome: "answered", title: "Report", body: "Body", svg: null, sources: [], usage: { inputTokens: 1, outputTokens: 1, model: "m" } }; } };
afterEach(() => { setEngineForTests(null); seen.length = 0; vi.unstubAllEnvs(); vi.unstubAllGlobals(); _resetEnvForTests(); });

async function company(own: boolean) {
  const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" });
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  if (own) await db().insertInto("company_model_keys").values({ company_id: co.id, provider: "anthropic", key_enc: encrypt("sk-ant-" + "d".repeat(40)), hint: "dddd", model: "claude-sonnet-5-5" }).execute();
  const ai = (seq: number) => ({ seq, title: `Research ${seq}`, fieldId: "DS", typeCode: null, price: null, currency: "GBP", criteria: ["A report"], scope: null, phase: "build", dependsOn: [], postedJobId: null, by: "ai", ai: { can: true, kind: "research", what: "A report" } });
  const planId = uuidv7();
  await db().insertInto("studio_plans").values({ id: planId, company_id: co.id, person_id: p.id, objective: "Open a cafe", state: "draft", rows: JSON.stringify([ai(1)]) }).execute();
  return { p, co, planId, actor: await actorFor(p.id, co.id, "owner") };
}
const spends = (companyId: string) => db().selectFrom("credit_ledger").select(["delta", "reason"]).where("company_id", "=", companyId).where((eb) => eb.or([eb("reason", "like", "spend:%"), eb("reason", "like", "refund:%")])).execute();

describe("a company's own model key and credits", () => {
  it("Pantara AI work is quoted, charged and shown at 0 with an own key, and at its price without one", async () => {
    setEngineForTests(model);
    const own = await company(true), plain = await company(false);
    const q = shows(await quoteAiWork({ planId: own.planId, seq: 1 }, { actor: own.actor }));
    expect(q.credits).toBe(0);
    const run = shows(await runAiWork({ quoteId: q.quoteId }, { actor: own.actor }));
    expect(run.credits).toBe(0);
    await doAiWork(run.workId);
    for (let i = 0; i < 100 && (await db().selectFrom("studio_ai_works").select("state").where("id", "=", run.workId).executeTakeFirstOrThrow()).state === "running"; i++) await new Promise((r) => setTimeout(r, 50));
    expect(seen).toHaveLength(1);
    expect(await spends(own.co.id)).toEqual([]);
    expect(await aiWorkPrice(own.co.id)).toBe(0);
    expect(await changePrices(own.co.id)).toEqual({ small: 0, big: 0, remake: 0 });
    expect(await quote(own.co.id)).toMatchObject({ credits: 0, draft: 0, cut: 0, doc: 0 });
    expect((await creditsOf(own.co.id)).decompose).toBe(0);
    expect(await documentReadPrice(own.co.id)).toBe(0);
    expect(shows(await quoteAiWork({ planId: plain.planId, seq: 1 }, { actor: plain.actor })).credits).toBeGreaterThan(0);
    expect(await aiWorkPrice(plain.co.id)).toBe(25);
    expect((await quote(plain.co.id)).credits).toBeGreaterThan(0);
  });

  it("work quoted free on a key removed before it runs is not made on Pantara's key, and nothing is charged", async () => {
    setEngineForTests(model);
    const s = await company(false); // the key is gone already
    const id = uuidv7();
    await db().insertInto("studio_ai_works").values({ id, company_id: s.co.id, person_id: s.p.id, plan_id: s.planId, seq: 1, kind: "text", title: "Research 1", state: "running", credits: 0, credit_kind: "ai_work_small", size: "small", version: 1 }).execute();
    await doAiWork(id);
    const w = await db().selectFrom("studio_ai_works").select(["state", "error"]).where("id", "=", id).executeTakeFirstOrThrow();
    expect(w.state).toBe("failed");
    expect(w.error).toContain("key was removed");
    expect(seen).toHaveLength(0);
    expect(await spends(s.co.id)).toEqual([]);
  });

  it("a PDF read is free with an own key even with no credits left", async () => {
    setEngineForTests(model);
    const s = await company(false);
    await db().insertInto("credit_ledger").values({ id: uuidv7(), company_id: s.co.id, delta: -100_000, balance_after: -100_000, reason: "test:drain" }).execute();
    const pr = shows(await create({ title: "Cafe", jobIds: [] }, { actor: s.actor }));
    const PDF = Buffer.from("%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF\n", "latin1");
    expect(await addDocument({ projectId: pr.id, name: "a.pdf", file: PDF }, { actor: s.actor })).toMatchObject({ ok: false, code: "no-credits" });
    await db().insertInto("company_model_keys").values({ company_id: s.co.id, provider: "anthropic", key_enc: encrypt("sk-ant-" + "d".repeat(40)), hint: "dddd", model: "claude-sonnet-5-5" }).execute();
    expect(await addDocument({ projectId: pr.id, name: "a.pdf", file: PDF }, { actor: s.actor })).toMatchObject({ ok: true });
  });

  it("the rules engine never uses the key, so its answers cost their price; a weight is rounded before it is charged", async () => {
    setEngineForTests(rulesEngine);
    const s = await company(true);
    const answered = async () => ({ outcome: "answered" as const, usage: { inputTokens: 0, outputTokens: 0, model: "rules" } });
    expect(await priceFor(db(), s.co.id, "answer")).toBeGreaterThan(0);
    expect((await metered({ companyId: s.co.id, personId: s.p.id }, "answer", {}, answered)).price).toBeGreaterThan(0);
    const plain = await company(false);
    expect((await metered({ companyId: plain.co.id, personId: plain.p.id }, "ai_work_std", {}, answered, 25_000, 1.1)).price).toBe(11); // 10 × 1.1, not 12
  });

  it("a model is on for a company with only its own key, outside any call", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", ""); _resetEnvForTests();
    setEngineForTests(model);
    expect(await modelOnFor((await company(true)).co.id)).toBe(true);
    expect(await modelOnFor((await company(false)).co.id)).toBe(false);
  });

  it("a key is refused only when the provider says so; a busy or unreachable provider is not a wrong key", async () => {
    for (const [status, says] of [[200, "ok"], [401, "refused"], [403, "refused"], [402, "no-credit"], [429, "unreachable"], [503, "unreachable"]] as const) {
      vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status })));
      expect(await keyWorks("openrouter", "sk-or-x")).toBe(says);
    }
  });
});
