// A company's own model key (Jamie 2026-11-16; 0085): checked, sealed, shown by its last four, and its calls take no Pantara credit.
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { db } from "@/core/db/client";
import { _resetEnvForTests } from "@/core/env";
import { metered, priceFor } from "@/core/ports/engine";
import { encrypt } from "@/core/secret";
import { anthropic, _resetSpendForTests } from "@/core/engine/anthropic";
import { withKey, hasOwnKey, ownKey } from "@/core/engine/keys";
import { setModelKey, removeModelKey } from "../acts/model-key";
import { modelKeyOf } from "../queries";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

const OR_KEY = "sk-or-v1-" + "a".repeat(40) + "wxyz";
const ok = () => new Response(JSON.stringify({ content: [{ type: "text", text: "hi" }], stop_reason: "end_turn", usage: { input_tokens: 1, output_tokens: 1 } }), { status: 200 });
const OR_MODELS = () => new Response(JSON.stringify({ data: [{ id: "anthropic/claude-sonnet-4.5" }] }), { status: 200 });
const routed = async (url: unknown) => (String(url) === "https://openrouter.ai/api/v1/models" ? OR_MODELS() : String(url).includes("/v1/models/nope") ? new Response("{}", { status: 404 }) : ok());
let calls: ReturnType<typeof vi.fn>;

beforeEach(() => {
  vi.stubEnv("ANTHROPIC_API_KEY", "sk-pantara"); vi.stubEnv("ENGINE_DAILY_TOKENS", "1"); _resetEnvForTests(); _resetSpendForTests();
  calls = vi.fn(routed); vi.stubGlobal("fetch", calls);
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); _resetEnvForTests(); _resetSpendForTests(); });

async function setup() {
  const owner = await makePerson();
  const co = await makeCompany(owner.id);
  return { owner, co, actor: await actorFor(owner.id, co.id, "owner") };
}

describe("a company's own model key", () => {
  it("is checked with the provider, stored sealed, shown by its hint only, and removed", async () => {
    const { co, actor } = await setup();
    const r = await setModelKey({ provider: "openrouter", key: OR_KEY, model: "anthropic/claude-sonnet-4.5" }, { actor });
    expect(r.ok).toBe(true);
    expect(JSON.stringify(r)).not.toContain(OR_KEY);
    expect(calls).toHaveBeenCalledWith("https://openrouter.ai/api/v1/key", expect.objectContaining({ headers: { authorization: `Bearer ${OR_KEY}` } }));
    const row = await db().selectFrom("company_model_keys").selectAll().where("company_id", "=", co.id).executeTakeFirstOrThrow();
    expect(row.key_enc).not.toContain(OR_KEY.slice(6, 30));
    expect(row.hint).toBe("wxyz");
    const shown = await modelKeyOf(co.id);
    expect(shown).toMatchObject({ provider: "openrouter", hint: "wxyz", model: "anthropic/claude-sonnet-4.5" });
    expect(JSON.stringify(shown)).not.toContain(OR_KEY);
    expect((await removeModelKey({}, { actor })).ok).toBe(true);
    expect(await modelKeyOf(co.id)).toBeNull();
  });

  it("refuses a key of the wrong shape, one the provider turns down, and anyone but an owner", async () => {
    const { co, actor } = await setup();
    const wrong = await setModelKey({ provider: "anthropic", key: OR_KEY }, { actor });
    expect(wrong).toMatchObject({ ok: false, code: "bad-key" });
    expect(await setModelKey({ provider: "anthropic", key: "sk-ant-api03-abcdefghijklmnopqrstuvwxyz" }, { actor })).toMatchObject({ ok: false, code: "model-needed" }); // the picker's ids are OpenRouter's
    expect(await setModelKey({ provider: "openrouter", key: OR_KEY }, { actor })).toMatchObject({ ok: false, code: "model-needed" }); // Pantara's ids need not be OpenRouter's (review 2026-11-17)
    expect(calls).not.toHaveBeenCalled(); // refused before the provider is asked
    calls.mockImplementation(async () => new Response("{}", { status: 401 }));
    expect(await setModelKey({ provider: "openrouter", key: OR_KEY, model: "anthropic/claude-sonnet-4.5" }, { actor })).toMatchObject({ ok: false, code: "key-refused" });
    const manager = await makePerson();
    expect((await setModelKey({ provider: "openrouter", key: OR_KEY, model: "anthropic/claude-sonnet-4.5" }, { actor: await actorFor(manager.id, co.id, "manager") })).ok).toBe(false);
    expect(await db().selectFrom("company_model_keys").select("company_id").where("company_id", "=", co.id).executeTakeFirst()).toBeUndefined();
  });

  it("refuses a default model the provider does not have, checked on its fixed host", async () => {
    const { co, actor } = await setup();
    expect(await setModelKey({ provider: "openrouter", key: OR_KEY, model: "nope/model" }, { actor })).toMatchObject({ ok: false, code: "model-unknown" });
    expect(await setModelKey({ provider: "anthropic", key: "sk-ant-" + "b".repeat(40), model: "nope-model" }, { actor })).toMatchObject({ ok: false, code: "model-unknown" });
    expect(calls).toHaveBeenCalledWith("https://api.anthropic.com/v1/models/nope-model", expect.objectContaining({ redirect: "error" }));
    expect(calls).toHaveBeenCalledWith("https://openrouter.ai/api/v1/models", expect.objectContaining({ redirect: "error" }));
    expect(await db().selectFrom("company_model_keys").select("company_id").where("company_id", "=", co.id).executeTakeFirst()).toBeUndefined();
  });

  it("a key with a line break or a non-ASCII letter is not a valid key, said before the provider is asked", async () => {
    const { actor } = await setup();
    for (const key of [OR_KEY.slice(0, 20) + "\n" + OR_KEY.slice(20), OR_KEY.slice(0, 20) + "é" + OR_KEY.slice(20)]) {
      const r = await setModelKey({ provider: "openrouter", key, model: "anthropic/claude-sonnet-4.5" }, { actor });
      expect(r).toMatchObject({ ok: false, code: "input" });
      expect(JSON.stringify(r)).toContain("not a valid key");
    }
    expect(calls).not.toHaveBeenCalled();
  });

  it("someone who is not an owner using up the tries never locks the owner out", async () => {
    const { co, actor } = await setup();
    const manager = await makePerson();
    const other = await actorFor(manager.id, co.id, "manager");
    for (let i = 0; i < 11; i++) await setModelKey({ provider: "openrouter", key: OR_KEY, model: "anthropic/claude-sonnet-4.5" }, { actor: other });
    expect((await setModelKey({ provider: "openrouter", key: OR_KEY, model: "anthropic/claude-sonnet-4.5" }, { actor })).ok).toBe(true);
  });

  it("a call under the key sends it, to its provider's base, with its model, past Pantara's daily cap", async () => {
    await db().deleteFrom("engine_calls").execute();
    await db().insertInto("engine_calls").values({ id: crypto.randomUUID(), kind: "answer", adapter: "claude", model: "m", input_hash: "x", input_tokens: 100, output_tokens: 0, outcome: "answered" }).execute();
    expect((await anthropic({ model: "pantara-model" })).status).toBe(429); // Pantara's own key is over its cap
    const res = await withKey({ key: OR_KEY, base: "https://openrouter.ai/api", model: "own/model" }, () => anthropic({ model: "pantara-model" }));
    expect(res.status).toBe(200);
    const [url, init] = calls.mock.calls[0]! as [string, RequestInit & { headers: Record<string, string> }];
    expect(url).toBe("https://openrouter.ai/api/v1/messages");
    expect(init.headers.authorization).toBe(`Bearer ${OR_KEY}`);
    expect(JSON.parse(String(init.body)).model).toBe("own/model");
  });

  it("a metered call for a company with its own key takes no credits and runs on the key", async () => {
    vi.stubEnv("ENGINE_ADAPTER", "claude"); _resetEnvForTests(); // an own key pays only on the model engine (ownKeyPays)
    const { co, owner, actor } = await setup();
    expect((await setModelKey({ provider: "anthropic", key: "sk-ant-" + "b".repeat(40), model: "claude-sonnet-5-5" }, { actor })).ok).toBe(true);
    calls.mockClear();
    const m = await metered({ companyId: co.id, personId: owner.id }, "answer", { q: "a" }, async () => { await anthropic({ model: "x" }); return { outcome: "answered" as const, usage: { inputTokens: 10, outputTokens: 2, model: "claude-sonnet-5-5" } }; }, 25_000, 3);
    expect(m.price).toBe(0); expect(m.credits).toBe(0);
    const [url, init] = calls.mock.calls[0]! as [string, RequestInit & { headers: Record<string, string> }];
    expect(url).toBe("https://api.anthropic.com/v1/messages");
    expect(init.headers["x-api-key"]).toBe("sk-ant-" + "b".repeat(40));
    expect(await db().selectFrom("credit_ledger").select("id").where("company_id", "=", co.id).where("reason", "like", "spend:%").executeTakeFirst()).toBeUndefined();
    expect(await db().selectFrom("engine_calls").select(["adapter", "cost_minor"]).where("company_id", "=", co.id).execute()).toMatchObject([{ adapter: "own", cost_minor: "0" }]); // outside Pantara's day cap and cost (spentToday counts 'claude')
  });
  it("a stored key that will not open is no own key: priced, charged and called as Pantara's; work priced on it is refused before any call", async () => {
    vi.stubEnv("ENGINE_ADAPTER", "claude"); _resetEnvForTests();
    const { co, owner } = await setup();
    const [iv, , enc] = encrypt("sk-ant-" + "e".repeat(40)).split(".");
    await db().insertInto("company_model_keys").values({ company_id: co.id, provider: "anthropic", key_enc: `${iv}.${Buffer.alloc(16).toString("base64")}.${enc}`, hint: "eeee", model: "claude-sonnet-5-5" }).execute();
    expect(await hasOwnKey(db(), co.id)).toBe(false);
    expect(await priceFor(db(), co.id, "answer")).toBeGreaterThan(0);
    const m = await metered({ companyId: co.id, personId: owner.id }, "answer", {}, async () => ({ outcome: "answered" as const, own: ownKey(), usage: { inputTokens: 1, outputTokens: 1, model: "m" } }));
    expect(m.price).toBeGreaterThan(0); expect(m.own).toBe(false); expect(m.result.own).toBeNull();
    const call = vi.fn(async () => ({ outcome: "answered" as const }));
    await expect(metered({ companyId: co.id, personId: owner.id }, "ai_work.run", {}, call, 25_000, 1, "own")).rejects.toMatchObject({ code: "own-key-gone" });
    await db().deleteFrom("company_model_keys").where("company_id", "=", co.id).execute(); // removed before the call: the same refusal
    await expect(metered({ companyId: co.id, personId: owner.id }, "ai_work.run", {}, call, 25_000, 1, "own")).rejects.toMatchObject({ code: "own-key-gone" });
    expect(call).not.toHaveBeenCalled();
  });
});
