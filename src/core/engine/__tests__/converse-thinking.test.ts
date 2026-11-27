// Extended thinking (design/31 G3): ENGINE_THINKING on and a Claude model, the request asks the model to think within its budget and leaves
// room above it; off, or a model that is not Claude's, the request is as before; a 400 for it turns it off for the turn, which still answers.
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { converseWithClaude, THINKING_BUDGET } from "../converse";
import { _resetEnvForTests } from "../../env";
import { _resetStudioToolsForTests } from "../../agent/switches";

const sse = (text: string) => new Response([{ type: "message_start", message: { usage: { input_tokens: 5 } } }, { type: "content_block_start", index: 0, content_block: { type: "thinking", thinking: "" } }, { type: "content_block_delta", index: 0, delta: { type: "thinking_delta", thinking: "17 times 23" } }, { type: "content_block_delta", index: 0, delta: { type: "signature_delta", signature: "sig" } }, { type: "content_block_stop", index: 0 }, { type: "content_block_start", index: 1, content_block: { type: "text", text: "" } }, { type: "content_block_delta", index: 1, delta: { type: "text_delta", text } }, { type: "content_block_stop", index: 1 }, { type: "message_delta", delta: { stop_reason: "end_turn" }, usage: { output_tokens: 3 } }].map((f) => `data: ${JSON.stringify(f)}\n\n`).join(""), { status: 200, headers: { "content-type": "text/event-stream" } });
const req = (model?: string) => ({ system: "s", history: [], message: "What is 17 times 23?", tools: [], call: async () => "", onText: () => {}, model });
const sent = (f: ReturnType<typeof vi.fn>, i = 0) => JSON.parse(String((f.mock.calls[i] as unknown as [string, RequestInit])[1].body)) as { thinking?: { type: string; budget_tokens: number }; max_tokens: number };

beforeEach(() => { vi.stubEnv("ANTHROPIC_API_KEY", "sk-test"); vi.stubEnv("ENGINE_DAILY_TOKENS", "0"); _resetEnvForTests(); _resetStudioToolsForTests(); });
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); _resetEnvForTests(); _resetStudioToolsForTests(); });

describe("thinking", () => {
  it("on and a Claude model: asks to think within the budget, with room above it; the thinking is never said", async () => {
    vi.stubEnv("ENGINE_THINKING", "true"); _resetEnvForTests();
    const fetch = vi.fn(async () => sse("391")); vi.stubGlobal("fetch", fetch);
    // @spec design/31 G3
    const r = await converseWithClaude(req("anthropic/claude-opus-5.5"));
    expect(r).toMatchObject({ outcome: "answered", text: "391" });
    expect(sent(fetch)).toMatchObject({ thinking: { type: "enabled", budget_tokens: THINKING_BUDGET }, max_tokens: 8000 + THINKING_BUDGET });
  });

  it("off, or a model that is not Claude's: the request carries no thinking", async () => {
    vi.stubEnv("ENGINE_THINKING", "false"); _resetEnvForTests();
    const fetch = vi.fn(async () => sse("391")); vi.stubGlobal("fetch", fetch);
    await converseWithClaude(req("anthropic/claude-sonnet-5.5"));
    vi.stubEnv("ENGINE_THINKING", "true"); _resetEnvForTests(); _resetStudioToolsForTests();
    await converseWithClaude(req("openai/gpt-5"));
    expect([sent(fetch, 0).thinking, sent(fetch, 1).thinking]).toEqual([undefined, undefined]);
    expect(sent(fetch, 0).max_tokens).toBe(8000);
  });

  it("a 400 for thinking turns it off for the turn, and the turn still answers", async () => {
    vi.stubEnv("ENGINE_THINKING", "true"); _resetEnvForTests();
    const fetch = vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({ type: "error", error: { type: "invalid_request_error", message: "thinking is not supported" } }), { status: 400 })).mockResolvedValueOnce(sse("391"));
    vi.stubGlobal("fetch", fetch);
    expect(await converseWithClaude(req("anthropic/claude-opus-5.5"))).toMatchObject({ outcome: "answered", text: "391" });
    expect([sent(fetch, 0).thinking?.type, sent(fetch, 1).thinking]).toEqual(["enabled", undefined]);
  });
});
