// A picked model rate-limited at its provider mid-turn (prod 2026-12-01: GLM 5.3 Flash answered 429 after reading the member's pieces, the
// turn read "No answer came back" and a credit was taken). A public model hands the turn to the default chat model once; a private model
// never leaves its provider, so the member reads that it is busy; a model that drops out after a tool round says so in streamed words.
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { _resetEnvForTests } from "@/core/env";
import { converseWithClaude, _setPrivateRetryForTests } from "../converse";

const sse = (events: object[]) => new Response(events.map((e) => `event: x\ndata: ${JSON.stringify(e)}\n\n`).join(""), { status: 200, headers: { "content-type": "text/event-stream" } });
const toolRound = () => sse([
  { type: "message_start", message: { usage: { input_tokens: 10 } } },
  { type: "content_block_start", index: 0, content_block: { type: "tool_use", id: "t0", name: "ai_results" } },
  { type: "content_block_delta", index: 0, delta: { type: "input_json_delta", partial_json: "{}" } },
  { type: "content_block_stop", index: 0 },
  { type: "message_delta", delta: { stop_reason: "tool_use" }, usage: { output_tokens: 5 } },
]);
const words = (t: string) => sse([
  { type: "message_start", message: { usage: { input_tokens: 10 } } },
  { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } },
  { type: "content_block_delta", index: 0, delta: { type: "text_delta", text: t } },
  { type: "content_block_stop", index: 0 },
  { type: "message_delta", delta: { stop_reason: "end_turn" }, usage: { output_tokens: 5 } },
]);
const limited = () => new Response(JSON.stringify({ type: "error", error: { type: "rate_limit_error", message: "Provider returned error" }, metadata: { raw: "z-ai/glm-5.3-flash is temporarily rate-limited upstream." } }), { status: 429 });
const bodyOf = (call: unknown[]) => JSON.parse(String((call[1] as { body: string }).body)) as { model: string; provider?: unknown };

beforeEach(() => {
  vi.stubEnv("ANTHROPIC_API_KEY", "sk-test"); vi.stubEnv("ANTHROPIC_BASE_URL", "https://openrouter.ai/api"); vi.stubEnv("ENGINE_MODEL_CHAT", "anthropic/claude-haiku-5.5");
  vi.stubEnv("ENGINE_MODEL_CHOICES", "anthropic/claude-haiku-5.5|Claude Haiku 5.5|1,moonshotai/kimi-k2.5|Kimi K2.5|1,z-ai/glm-5.3-flash|GLM 5.3 Flash (private)|0.5|near-ai");
  vi.stubEnv("ENGINE_WEB_SEARCH", "false"); vi.stubEnv("ENGINE_DAILY_TOKENS", "0"); _resetEnvForTests();
  _setPrivateRetryForTests([1, 1]);
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); _resetEnvForTests(); });

describe("a picked model rate-limited mid-turn", () => {
  it("a public model: the turn carries on on the default chat model, once", async () => {
    const fetch = vi.fn().mockResolvedValueOnce(toolRound()).mockResolvedValueOnce(limited()).mockResolvedValueOnce(words("Here is the link.")); vi.stubGlobal("fetch", fetch);
    let streamed = "";
    const r = await converseWithClaude({ model: "moonshotai/kimi-k2.5", system: "s", history: [], message: "give me the public link", tools: [], call: async () => "one piece", onText: (d) => { streamed += d; } });
    expect(r).toMatchObject({ outcome: "answered", text: "Here is the link." });
    expect(streamed).toBe("Here is the link.");
    expect(fetch.mock.calls.map((c) => bodyOf(c).model)).toEqual(["moonshotai/kimi-k2.5", "moonshotai/kimi-k2.5", "anthropic/claude-haiku-5.5"]);
  });

  it("a private model is asked again on its own provider, and carries on when the spike clears", async () => {
    const fetch = vi.fn().mockResolvedValueOnce(toolRound()).mockResolvedValueOnce(limited()).mockResolvedValueOnce(words("Here is the link.")); vi.stubGlobal("fetch", fetch);
    const r = await converseWithClaude({ model: "z-ai/glm-5.3-flash", system: "s", history: [], message: "give me the public link", tools: [], call: async () => "one piece", onText: () => {} });
    expect(r).toMatchObject({ outcome: "answered", text: "Here is the link." });
    expect(fetch.mock.calls.every((c) => bodyOf(c).model === "z-ai/glm-5.3-flash" && !!bodyOf(c).provider)).toBe(true); // never another provider
  });

  it("a private model never leaves its provider: still limited after its retries, the member reads it is busy, streamed, and the turn is a refusal (refunded)", async () => {
    const fetch = vi.fn().mockResolvedValueOnce(toolRound()).mockResolvedValueOnce(limited()).mockResolvedValueOnce(limited()).mockResolvedValueOnce(limited()); vi.stubGlobal("fetch", fetch);
    let streamed = "";
    const r = await converseWithClaude({ model: "z-ai/glm-5.3-flash", system: "s", history: [], message: "give me the public link", tools: [], call: async () => "one piece", onText: (d) => { streamed += d; } });
    expect(r.outcome).toBe("refused");
    expect(streamed).toMatch(/^GLM 5\.3 Flash \(private\) is busy at its provider right now, so it could not finish this reply\. Nothing was changed or charged\. Pick another model below/);
    expect(fetch).toHaveBeenCalledTimes(4); // the tool round, then three tries on its own provider; never another
    expect(fetch.mock.calls.every((c) => bodyOf(c).model === "z-ai/glm-5.3-flash")).toBe(true);
  });

  it("each round gets its own retries: a spike before a tool round does not leave the round after it none (prod 2026-12-04)", async () => {
    const fetch = vi.fn().mockResolvedValueOnce(limited()).mockResolvedValueOnce(limited()).mockResolvedValueOnce(toolRound())
      .mockResolvedValueOnce(limited()).mockResolvedValueOnce(limited()).mockResolvedValueOnce(words("Your website is made.")); vi.stubGlobal("fetch", fetch);
    const r = await converseWithClaude({ model: "z-ai/glm-5.3-flash", system: "s", history: [], message: "make me a website", tools: [], call: async () => "made", onText: () => {} });
    expect(r).toMatchObject({ outcome: "answered", text: "Your website is made." });
    expect(fetch).toHaveBeenCalledTimes(6);
  });

  it("a private model busy after it already did a step says the step is kept, in plain words", async () => {
    const text = (t: string) => sse([
      { type: "message_start", message: { usage: { input_tokens: 10 } } },
      { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } },
      { type: "content_block_delta", index: 0, delta: { type: "text_delta", text: t } },
      { type: "content_block_stop", index: 0 },
      { type: "content_block_start", index: 1, content_block: { type: "tool_use", id: "t1", name: "studio_makePiece" } },
      { type: "content_block_delta", index: 1, delta: { type: "input_json_delta", partial_json: "{}" } },
      { type: "content_block_stop", index: 1 },
      { type: "message_delta", delta: { stop_reason: "tool_use" }, usage: { output_tokens: 5 } },
    ]);
    const fetch = vi.fn().mockResolvedValueOnce(text("Making your website now.")).mockResolvedValueOnce(limited()).mockResolvedValueOnce(limited()).mockResolvedValueOnce(limited()); vi.stubGlobal("fetch", fetch);
    let streamed = "";
    const r = await converseWithClaude({ model: "z-ai/glm-5.3-flash", system: "s", history: [], message: "make me a website", tools: [], call: async () => "made", onText: (d) => { streamed += d; } });
    expect(r.outcome).toBe("answered");
    expect(streamed).toBe("Making your website now.\n\nGLM 5.3 Flash (private) is busy at its provider right now, so it could not finish this reply. Everything above was done and is kept. Pick another model below, or ask again in a minute.");
  });

  it("the default model itself rate-limited after a tool round says so in streamed words and is refunded", async () => {
    const fetch = vi.fn().mockResolvedValueOnce(toolRound()).mockResolvedValueOnce(limited()); vi.stubGlobal("fetch", fetch);
    let streamed = "";
    const r = await converseWithClaude({ system: "s", history: [], message: "give me the public link", tools: [], call: async () => "one piece", onText: (d) => { streamed += d; } });
    expect(r.outcome).toBe("refused");
    expect(streamed).toBe("The model stopped answering partway, so nothing was changed. Ask again in a moment.");
  });
});
