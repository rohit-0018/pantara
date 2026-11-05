// What the model may spend (2026-10-27: the key's credit ran out): a day past ENGINE_DAILY_TOKENS is answered by the rules without a request
// leaving Pantara, and the conversation so far is cached so a tool loop does not pay for it again each round.
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { _resetEnvForTests } from "@/core/env";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { anthropic, billedInput, cacheTail, _resetSpendForTests } from "../anthropic";
import { claudeEngine } from "../claude";
import { converseWithClaude } from "../converse";

const ok = () => new Response(JSON.stringify({ content: [{ type: "text", text: "hi" }], stop_reason: "end_turn", usage: { input_tokens: 1, output_tokens: 1 } }), { status: 200 });
const spend = (input: number, output: number, adapter = "claude") => db().insertInto("engine_calls").values({ id: uuidv7(), kind: "answer", adapter, model: "m", input_hash: "x", input_tokens: input, output_tokens: output, outcome: "answered" }).execute();

let calls: ReturnType<typeof vi.fn>;
beforeEach(async () => {
  vi.stubEnv("ANTHROPIC_API_KEY", "sk-test"); vi.stubEnv("ENGINE_DAILY_TOKENS", "1000"); _resetEnvForTests(); _resetSpendForTests();
  calls = vi.fn(async () => ok()); vi.stubGlobal("fetch", calls);
  await db().deleteFrom("engine_calls").execute();
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); _resetEnvForTests(); _resetSpendForTests(); });

describe("the daily model budget", () => {
  it("lets a call through under the cap, counting output five times", async () => {
    await spend(400, 100, "claude"); await spend(50_000, 0, "rules"); // the rules spend nothing
    expect((await anthropic({})).status).toBe(200);
    expect(calls).toHaveBeenCalledTimes(1);
  });
  it("past the cap no request leaves Pantara and every caller answers through its rules", async () => {
    await spend(600, 100); // 600 + 5 × 100 = 1100 ≥ 1000
    expect((await anthropic({})).status).toBe(429);
    expect(await converseWithClaude({ system: "s", history: [], message: "hello there", tools: [], call: async () => "", onText: () => {} })).toEqual({ outcome: "error", reason: "no-model" });
    const a = await claudeEngine.answer({ question: "what is waiting on me", history: [], tools: [], call: async () => ({ text: "Nothing waits on you right now.", sources: [{ table: "screens", id: "/work", label: "My Work", href: "/work" }], rows: 1, thin: false }) });
    expect(a).toMatchObject({ outcome: "answered", usage: { model: "rules" } });
    expect(calls).not.toHaveBeenCalled();
  });
  it("0 turns the guard off", async () => {
    vi.stubEnv("ENGINE_DAILY_TOKENS", "0"); _resetEnvForTests();
    await spend(10_000_000, 0);
    expect((await anthropic({})).status).toBe(200);
  });
});

describe("what a call is counted as", () => {
  it("a cache write at 1.25, a cache read at a tenth", () => {
    expect(billedInput({ input_tokens: 10, cache_creation_input_tokens: 100, cache_read_input_tokens: 1000 })).toBe(10 + 125 + 100);
    expect(billedInput(undefined)).toBe(0);
  });
  it("marks only the newest block of the conversation for the cache", () => {
    const m = cacheTail([{ role: "user", content: "a" }, { role: "assistant", content: "b" }, { role: "user", content: [{ type: "tool_result", tool_use_id: "t", content: "r" }] }]);
    expect(m[0]).toEqual({ role: "user", content: "a" });
    expect(m[2]!.content).toEqual([{ type: "tool_result", tool_use_id: "t", content: "r", cache_control: { type: "ephemeral" } }]);
    expect(cacheTail([{ role: "user", content: "q" }])[0]!.content).toEqual([{ type: "text", text: "q", cache_control: { type: "ephemeral" } }]);
  });
});

describe("a cut that does not finish", () => {
  it("is an error the act words as 'did not finish', never a 'does not match' refusal (2026-11-05)", async () => {
    calls.mockImplementation(async () => new Response(JSON.stringify({ content: [{ type: "text", text: '{"rows":[{"title":"Video ca' }], stop_reason: "max_tokens", usage: { input_tokens: 10, output_tokens: 6000 } }), { status: 200 }));
    const r = await claudeEngine.decompose({ objective: "A web app for video calls like Zoom", registry: [], templates: [], fields: [] });
    expect(r).toMatchObject({ outcome: "error", usage: { outputTokens: 6000 } });
  });
});
