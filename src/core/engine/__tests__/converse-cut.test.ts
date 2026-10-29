// A tool call cut off by the output cap is said, not dropped (prod 2026-10-29: "save the prices" read the plan and ended in silence).
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { env, _resetEnvForTests } from "@/core/env";
import { converseWithClaude } from "../converse";

const sse = (events: object[]) => new Response(events.map((e) => `event: x\ndata: ${JSON.stringify(e)}\n\n`).join(""), { status: 200, headers: { "content-type": "text/event-stream" } });
const cut = () => sse([
  { type: "message_start", message: { usage: { input_tokens: 10 } } },
  { type: "content_block_start", index: 0, content_block: { type: "text" } },
  { type: "content_block_delta", index: 0, delta: { type: "text_delta", text: "Saving them now." } },
  { type: "content_block_stop", index: 0 },
  { type: "content_block_start", index: 1, content_block: { type: "tool_use", id: "t1", name: "studio_savePlan" } },
  { type: "content_block_delta", index: 1, delta: { type: "input_json_delta", partial_json: "{\"planId\":\"p\",\"rows\":[{\"seq\":1," } },
  { type: "content_block_stop", index: 1 },
  { type: "message_delta", delta: { stop_reason: "max_tokens" }, usage: { output_tokens: 8000 } },
]);

beforeEach(() => { vi.stubEnv("ANTHROPIC_API_KEY", "sk-test"); _resetEnvForTests(); });
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); _resetEnvForTests(); });

describe("a tool call past the output cap", () => {
  it("is not run, and the member is told nothing changed", async () => {
    const fetch = vi.fn(async () => cut()); vi.stubGlobal("fetch", fetch);
    const call = vi.fn(async () => "Done");
    let streamed = "";
    const r = await converseWithClaude({ system: "s", history: [], message: "ok save it", tools: [], call, onText: (d) => { streamed += d; } });
    expect(call).not.toHaveBeenCalled();
    expect(r.outcome).toBe("answered");
    expect(r.outcome === "answered" && r.text).toMatch(/^Saving them now\.\n\nThat was too long .* nothing was saved/);
    expect(streamed).toContain("nothing was saved");
    expect(fetch).toHaveBeenCalledTimes(1);
  });
  it("cut off on a later step, what an earlier step did is not denied", async () => {
    const first = sse([
      { type: "message_start", message: { usage: { input_tokens: 10 } } },
      { type: "content_block_start", index: 0, content_block: { type: "tool_use", id: "t0", name: "studio_editRows" } },
      { type: "content_block_delta", index: 0, delta: { type: "input_json_delta", partial_json: "{}" } },
      { type: "content_block_stop", index: 0 },
      { type: "message_delta", delta: { stop_reason: "tool_use" }, usage: { output_tokens: 50 } },
    ]);
    const fetch = vi.fn().mockResolvedValueOnce(first).mockResolvedValueOnce(cut()); vi.stubGlobal("fetch", fetch);
    const call = vi.fn(async () => "Done: Saved.");
    const r = await converseWithClaude({ system: "s", history: [], message: "price all and add a row", tools: [], call, onText: () => {} });
    expect(call).toHaveBeenCalledTimes(1);
    expect(r.outcome === "answered" && r.text).toMatch(/That last step was too long to write, so it was not done; anything marked done above stands\./);
    expect(r.outcome === "answered" && r.text).not.toMatch(/nothing was saved/);
  });
  it.each([["max_tokens"], ["refusal"], [null]])("a reply that stops early (%s) says so", async (stop) => {
    vi.stubGlobal("fetch", vi.fn(async () => sse([
      { type: "message_start", message: { usage: { input_tokens: 10 } } },
      { type: "content_block_start", index: 0, content_block: { type: "text" } },
      { type: "content_block_delta", index: 0, delta: { type: "text_delta", text: "I will save the" } },
      { type: "content_block_stop", index: 0 },
      ...(stop ? [{ type: "message_delta", delta: { stop_reason: stop }, usage: { output_tokens: 5 } }] : []),
    ])));
    const r = await converseWithClaude({ system: "s", history: [], message: "save it", tools: [], call: async () => "", onText: () => {} });
    expect(r.outcome === "answered" && r.text).toMatch(/^I will save the\n\nThe reply stopped before it finished, so nothing was changed\./);
  });
  it("a tool call whose input does not read is not run, and the model is told", async () => {
    const bad = sse([
      { type: "message_start", message: { usage: { input_tokens: 10 } } },
      { type: "content_block_start", index: 0, content_block: { type: "tool_use", id: "t0", name: "studio_editRows" } },
      { type: "content_block_delta", index: 0, delta: { type: "input_json_delta", partial_json: "{\"planId\":" } },
      { type: "content_block_stop", index: 0 },
      { type: "message_delta", delta: { stop_reason: "tool_use" }, usage: { output_tokens: 5 } },
    ]);
    const done = sse([{ type: "message_start", message: { usage: { input_tokens: 10 } } }, { type: "message_delta", delta: { stop_reason: "end_turn" }, usage: { output_tokens: 1 } }]);
    const fetch = vi.fn().mockResolvedValueOnce(bad).mockResolvedValueOnce(done); vi.stubGlobal("fetch", fetch);
    const call = vi.fn(async () => "Done");
    const r = await converseWithClaude({ system: "s", history: [], message: "save it", tools: [], call, onText: () => {} });
    expect(call).not.toHaveBeenCalled();
    expect(JSON.stringify(JSON.parse(String((fetch.mock.calls[1] as unknown as [string, RequestInit])[1].body)).messages)).toContain("could not be read as JSON");
    expect(r.outcome === "answered" && r.text).toMatch(/One step could not be read, so that step was not done/);
  });
  it("the reply's cap stays 2000", async () => {
    const fetch = vi.fn(async () => cut()); vi.stubGlobal("fetch", fetch);
    await converseWithClaude({ system: "s", history: [], message: "x", tools: [], call: async () => "", onText: () => {} });
    expect(JSON.parse(String((fetch.mock.calls[0] as unknown as [string, RequestInit])[1].body)).max_tokens).toBe(2000);
  });
});

describe("another server for testing on this machine (ANTHROPIC_BASE_URL)", () => {
  it("is called with the key as a bearer too, and is refused anywhere but local on localhost", async () => {
    vi.stubEnv("ANTHROPIC_BASE_URL", "https://openrouter.ai/api/"); vi.stubEnv("APP_ENV", "local"); vi.stubEnv("APP_URL", "http://localhost:3000"); _resetEnvForTests();
    const fetch = vi.fn(async () => cut()); vi.stubGlobal("fetch", fetch);
    await converseWithClaude({ system: "s", history: [], message: "x", tools: [], call: async () => "", onText: () => {} });
    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://openrouter.ai/api/v1/messages");
    expect(init.headers).toMatchObject({ authorization: "Bearer sk-test", "x-api-key": "sk-test" });
    for (const [appEnv, appUrl] of [["staging", "http://localhost:3000"], ["staging", "https://pantara.onrender.com"], ["local", "https://pantara.onrender.com"]]) { // production refuses earlier for its own missing settings
      vi.stubEnv("APP_ENV", appEnv!); vi.stubEnv("APP_URL", appUrl!); _resetEnvForTests();
      expect(() => env()).toThrow(/ANTHROPIC_BASE_URL/);
    }
  });
  it("is not there by default: the calls go to Anthropic with no bearer", async () => {
    const fetch = vi.fn(async () => cut()); vi.stubGlobal("fetch", fetch);
    await converseWithClaude({ system: "s", history: [], message: "x", tools: [], call: async () => "", onText: () => {} });
    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.anthropic.com/v1/messages");
    expect(init.headers).not.toHaveProperty("authorization");
  });
});
