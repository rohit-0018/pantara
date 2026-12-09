// Effort (user 2026-12-09): the member's Low / Medium / High rides as output_config.effort, which OpenRouter maps to reasoning.effort;
// unset, the request is as before; a 400 for it drops it for the turn, which still answers.
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { converseWithClaude } from "../converse";
import { _resetEnvForTests } from "../../env";
import { _resetStudioToolsForTests } from "../../agent/switches";
import { effortOf } from "../model-pick";

const sse = (text: string) => new Response([{ type: "message_start", message: { usage: { input_tokens: 5 } } }, { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } }, { type: "content_block_delta", index: 0, delta: { type: "text_delta", text } }, { type: "content_block_stop", index: 0 }, { type: "message_delta", delta: { stop_reason: "end_turn" }, usage: { output_tokens: 3 } }].map((f) => `data: ${JSON.stringify(f)}\n\n`).join(""), { status: 200, headers: { "content-type": "text/event-stream" } });
const req = (effort?: "low" | "medium" | "high") => ({ system: "s", history: [], message: "Hi", tools: [], call: async () => "", onText: () => {}, model: "anthropic/claude-sonnet-5.5", effort });
const sent = (f: ReturnType<typeof vi.fn>, i = 0) => JSON.parse(String((f.mock.calls[i] as unknown as [string, RequestInit])[1].body)) as { output_config?: { effort: string } };

beforeEach(() => { vi.stubEnv("ANTHROPIC_API_KEY", "sk-test"); vi.stubEnv("ENGINE_DAILY_TOKENS", "0"); vi.stubEnv("ENGINE_THINKING", "false"); _resetEnvForTests(); _resetStudioToolsForTests(); });
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); _resetEnvForTests(); _resetStudioToolsForTests(); });

describe("effort", () => {
  it("picked: sent as output_config.effort; unset: no output_config", async () => {
    const fetch = vi.fn(async () => sse("ok")); vi.stubGlobal("fetch", fetch);
    // @spec design/31 G16
    await converseWithClaude(req("high"));
    await converseWithClaude(req());
    expect([sent(fetch, 0).output_config, sent(fetch, 1).output_config]).toEqual([{ effort: "high" }, undefined]);
  });

  it("a 400 for it drops it for the turn, and the turn still answers", async () => {
    const fetch = vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({ type: "error", error: { type: "invalid_request_error", message: "effort is not supported" } }), { status: 400 })).mockResolvedValueOnce(sse("ok"));
    vi.stubGlobal("fetch", fetch);
    expect(await converseWithClaude(req("low"))).toMatchObject({ outcome: "answered", text: "ok" });
    expect([sent(fetch, 0).output_config, sent(fetch, 1).output_config]).toEqual([{ effort: "low" }, undefined]);
  });

  it("only low, medium or high is read from the cookie", () => {
    expect([effortOf("high"), effortOf("max"), effortOf(""), effortOf(undefined)]).toEqual(["high", undefined, undefined, undefined]);
  });
});
