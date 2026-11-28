// Private models (Kirill 2026-11-28: "public models + private models", NEAR/Phala TEE): a fourth field on ENGINE_MODEL_CHOICES pins a model
// to OpenRouter providers with zero data retention and no training, and such a model never searches the web (the query would leave).
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { _resetEnvForTests } from "@/core/env";
import { modelChoices, providerOf } from "../models";
import { converseWithClaude, WEB_SEARCH_LINE } from "../converse";

const said = new Response([
  { type: "message_start", message: { usage: { input_tokens: 10 } } },
  { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } },
  { type: "content_block_delta", index: 0, delta: { type: "text_delta", text: "Hi." } },
  { type: "content_block_stop", index: 0 },
  { type: "message_delta", delta: { stop_reason: "end_turn" }, usage: { output_tokens: 5 } },
].map((e) => `event: x\ndata: ${JSON.stringify(e)}\n\n`).join(""), { status: 200, headers: { "content-type": "text/event-stream" } });
const body = (fetch: ReturnType<typeof vi.fn>) => JSON.parse(String((fetch.mock.calls[0] as unknown as [string, RequestInit])[1].body));
const ask = (model: string) => converseWithClaude({ model, system: `s\n${WEB_SEARCH_LINE}`, history: [], message: "hello", tools: [{ name: "my_jobs", description: "d", input_schema: { type: "object" } }], call: async () => "", onText: () => {} });

beforeEach(() => {
  vi.stubEnv("ANTHROPIC_API_KEY", "sk-test"); vi.stubEnv("ANTHROPIC_BASE_URL", "https://openrouter.ai/api"); vi.stubEnv("ENGINE_DAILY_TOKENS", "0"); vi.stubEnv("ENGINE_WEB_SEARCH", "true");
  vi.stubEnv("ENGINE_MODEL_CHOICES", "anthropic/claude-haiku-5.5|Claude Haiku 5.5|1,z-ai/glm-5.3-flash|GLM 5.3 Flash|0.5|near-ai,qwen/qwen3.8-27b|Qwen 3.8|0.5|Near-AI+phala+bad provider!");
  _resetEnvForTests();
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); _resetEnvForTests(); });

describe("private models", () => {
  it("are read from the list's fourth field; a provider name that is not one is dropped", () => {
    expect(modelChoices()).toEqual([
      { id: "anthropic/claude-haiku-5.5", label: "Claude Haiku 5.5", times: 1 },
      { id: "z-ai/glm-5.3-flash", label: "GLM 5.3 Flash", times: 0.5, only: ["near-ai"] },
      { id: "qwen/qwen3.8-27b", label: "Qwen 3.8", times: 0.5, only: ["near-ai", "phala"] },
    ]);
    expect(providerOf("anthropic/claude-haiku-5.5")).toEqual({});
    expect(providerOf("not/listed")).toEqual({});
  });

  it("send only to their providers, with zero retention and no training, and never search", async () => {
    // @spec design/33 §Private models
    const fetch = vi.fn(async () => said.clone()); vi.stubGlobal("fetch", fetch);
    await ask("z-ai/glm-5.3-flash");
    const b = body(fetch);
    expect(b.provider).toEqual({ only: ["near-ai"], allow_fallbacks: false, zdr: true, data_collection: "deny" });
    expect(b.plugins).toBeUndefined();
    expect(JSON.stringify(b.system)).not.toContain("Search the web");
  });

  it("leave a public model as it was: no provider lock, the search on", async () => {
    const fetch = vi.fn(async () => said.clone()); vi.stubGlobal("fetch", fetch);
    await ask("anthropic/claude-haiku-5.5");
    const b = body(fetch);
    expect(b.provider).toBeUndefined();
    expect(b.plugins).toEqual([{ id: "web", max_results: 5 }]);
  });
});
