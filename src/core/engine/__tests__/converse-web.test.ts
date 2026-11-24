// The Studio's web search (design/09 §Web search): off unless ENGINE_WEB_SEARCH, cited pages come back as sources, errors and pauses never end the turn.
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { _resetEnvForTests } from "@/core/env";
import type { Source } from "@/core/ports/engine";
import { converseWithClaude, WEB_SEARCH_LINE, OPENROUTER_SEARCH } from "../converse";

const sse = (events: object[]) => new Response(events.map((e) => `event: x\ndata: ${JSON.stringify(e)}\n\n`).join(""), { status: 200, headers: { "content-type": "text/event-stream" } });
const said = (text: string, stop = "end_turn") => sse([
  { type: "message_start", message: { usage: { input_tokens: 10 } } },
  { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } },
  { type: "content_block_delta", index: 0, delta: { type: "text_delta", text } },
  { type: "content_block_stop", index: 0 },
  { type: "message_delta", delta: { stop_reason: stop }, usage: { output_tokens: 5 } },
]);
const searched = (result: unknown, stop = "end_turn", url = "https://news.example/drinks") => sse([
  { type: "message_start", message: { usage: { input_tokens: 10 } } },
  { type: "content_block_start", index: 0, content_block: { type: "server_tool_use", id: "srv1", name: "web_search", input: {} } },
  { type: "content_block_delta", index: 0, delta: { type: "input_json_delta", partial_json: "{\"query\":\"energy drink trends\"}" } },
  { type: "content_block_stop", index: 0 },
  { type: "content_block_start", index: 1, content_block: { type: "web_search_tool_result", tool_use_id: "srv1", content: result } },
  { type: "content_block_stop", index: 1 },
  { type: "content_block_start", index: 2, content_block: { type: "text", text: "", citations: [] } },
  { type: "content_block_delta", index: 2, delta: { type: "citations_delta", citation: { type: "web_search_result_location", url, title: "Drinks 2026", cited_text: "Low sugar leads", encrypted_index: "x" } } },
  { type: "content_block_delta", index: 2, delta: { type: "text_delta", text: "Low sugar is the angle." } },
  { type: "content_block_stop", index: 2 },
  { type: "message_delta", delta: { stop_reason: stop }, usage: { output_tokens: 20, server_tool_use: { web_search_requests: 1 } } },
]);
const results = [{ type: "web_search_result", url: "https://news.example/drinks", title: "Drinks 2026", encrypted_content: "e" }];
const body = (fetch: ReturnType<typeof vi.fn>, n = 0) => JSON.parse(String((fetch.mock.calls[n] as unknown as [string, RequestInit])[1].body));
const ask = (onSources?: (s: Source[]) => void) => converseWithClaude({ system: `s\n${WEB_SEARCH_LINE}`, history: [], message: "what angle should an energy drink take now?", tools: [{ name: "my_jobs", description: "d", input_schema: { type: "object" } }], call: async () => "", onText: () => {}, onSources });

beforeEach(() => { vi.stubEnv("ANTHROPIC_API_KEY", "sk-test"); vi.stubEnv("ENGINE_DAILY_TOKENS", "0"); vi.stubEnv("ENGINE_WEB_SEARCH", "false"); _resetEnvForTests(); });
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); _resetEnvForTests(); });

describe("the Studio's web search", () => {
  it("is not offered with the flag off", async () => {
    const fetch = vi.fn(async () => said("Hi.")); vi.stubGlobal("fetch", fetch);
    await ask();
    expect(body(fetch).tools.map((t: { name: string }) => t.name)).toEqual(["my_jobs"]);
  });
  it("is offered with the flag on, eight searches at most, on the same model", async () => {
    const off = vi.fn(async () => said("Hi.")); vi.stubGlobal("fetch", off);
    await ask();
    vi.stubEnv("ENGINE_WEB_SEARCH", "true"); _resetEnvForTests();
    const on = vi.fn(async () => said("Hi.")); vi.stubGlobal("fetch", on);
    await ask();
    expect(body(on).tools.at(-1)).toMatchObject({ type: "web_search_20260209", name: "web_search", max_uses: 8 });
    expect(body(on).model).toBe(body(off).model);
  });
  it("a cited answer streams its words and gives its pages as sources", async () => {
    vi.stubEnv("ENGINE_WEB_SEARCH", "true"); _resetEnvForTests();
    vi.stubGlobal("fetch", vi.fn(async () => searched(results)));
    const got: Source[] = [];
    const r = await ask((s) => got.push(...s));
    expect(r.outcome === "answered" && r.text).toBe("Low sugar is the angle.");
    expect(got).toEqual([{ table: "web", id: "https://news.example/drinks", label: "Drinks 2026", href: "https://news.example/drinks" }]);
  });
  it("a search that failed does not throw, and the turn still answers", async () => {
    vi.stubEnv("ENGINE_WEB_SEARCH", "true"); _resetEnvForTests();
    vi.stubGlobal("fetch", vi.fn(async () => searched({ type: "web_search_tool_result_error", error_code: "too_many_requests" })));
    const r = await ask();
    expect(r.outcome === "answered" && r.text).toBe("Low sugar is the angle.");
  });
  it("a paused turn is resumed with what it had so far, and finishes", async () => {
    vi.stubEnv("ENGINE_WEB_SEARCH", "true"); _resetEnvForTests();
    const fetch = vi.fn().mockResolvedValueOnce(searched(results, "pause_turn")).mockResolvedValueOnce(said(" Then go bold.")); vi.stubGlobal("fetch", fetch);
    const r = await ask();
    expect(fetch).toHaveBeenCalledTimes(2);
    const last = body(fetch, 1).messages.at(-1);
    expect(last.role).toBe("assistant");
    expect(last.content.map((b: { type: string }) => b.type)).toEqual(["server_tool_use", "web_search_tool_result", "text"]);
    expect(r.outcome === "answered" && r.text).toBe("Low sugar is the angle. Then go bold.");
  });
  it("a 400 for the search is retried once without it, and the turn answers", async () => {
    vi.stubEnv("ENGINE_WEB_SEARCH", "true"); _resetEnvForTests();
    const refused = new Response(JSON.stringify({ type: "error", error: { type: "invalid_request_error", message: "web search is not enabled" } }), { status: 400 });
    const fetch = vi.fn().mockResolvedValueOnce(refused).mockResolvedValueOnce(said("Without the web.")); vi.stubGlobal("fetch", fetch);
    const r = await ask();
    expect(r.outcome === "answered" && r.text).toBe("Without the web.");
    expect(body(fetch, 1).tools.map((t: { name: string }) => t.name)).toEqual(["my_jobs"]);
    expect(body(fetch, 1).system[0].text).toBe("s");
  });
  it("only http(s) pages become sources", async () => {
    vi.stubEnv("ENGINE_WEB_SEARCH", "true"); _resetEnvForTests();
    vi.stubGlobal("fetch", vi.fn(async () => searched(results, "end_turn", "javascript:alert(1)")));
    const onSources = vi.fn();
    await ask(onSources);
    expect(onSources).not.toHaveBeenCalled();
  });
  it("a reply that names its sources only in words still lists the pages the search returned (client call 2026-11-07)", async () => {
    vi.stubEnv("ENGINE_WEB_SEARCH", "true"); _resetEnvForTests();
    const uncited = () => { const r = searched(results); return r.text().then((t) => new Response(t.split("\n\n").filter((f) => !f.includes("citations_delta")).join("\n\n"), { status: 200 })); };
    vi.stubGlobal("fetch", vi.fn(uncited));
    const got: Source[] = [];
    await ask((s) => got.push(...s));
    expect(got.map((g) => g.href)).toEqual(["https://news.example/drinks"]);
  });
  it("a page cited again after a resume is listed once", async () => {
    vi.stubEnv("ENGINE_WEB_SEARCH", "true"); _resetEnvForTests();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(searched(results, "pause_turn")).mockResolvedValueOnce(searched(results)));
    const onSources = vi.fn();
    await ask(onSources);
    expect(onSources).toHaveBeenCalledTimes(1);
  });
});

// Through OpenRouter (2026-11-19): its web plugin in place of Anthropic's tool, for every model; citations come on the text blocks as before.
describe("the Studio's web search through OpenRouter", () => {
  const cited = (url = "https://news.example/drinks") => sse([
    { type: "message_start", message: { usage: { input_tokens: 10 } } },
    { type: "content_block_start", index: 0, content_block: { type: "text", text: "", citations: [] } },
    { type: "content_block_delta", index: 0, delta: { type: "citations_delta", citation: { type: "web_search_result_location", url, title: "Drinks 2026", cited_text: "Low sugar leads" } } },
    { type: "content_block_delta", index: 0, delta: { type: "text_delta", text: "Low sugar is the angle." } },
    { type: "content_block_stop", index: 0 },
    { type: "message_delta", delta: { stop_reason: "end_turn" }, usage: { output_tokens: 20 } },
  ]);
  beforeEach(() => { vi.stubEnv("ANTHROPIC_BASE_URL", "https://openrouter.ai/api"); _resetEnvForTests(); });
  it("sends the plugin and not the tool, with the flag on", async () => {
    vi.stubEnv("ENGINE_WEB_SEARCH", "true"); _resetEnvForTests();
    const fetch = vi.fn(async () => said("Hi.")); vi.stubGlobal("fetch", fetch);
    await ask();
    expect(body(fetch).plugins).toEqual(OPENROUTER_SEARCH.plugins);
    expect(body(fetch).plugins).toEqual([{ id: "web", max_results: 5 }]);
    expect(body(fetch).tools.map((t: { name: string }) => t.name)).toEqual(["my_jobs"]);
    expect(String((fetch.mock.calls[0] as unknown as [string])[0])).toBe("https://openrouter.ai/api/v1/messages");
  });
  it("sends neither with the flag off", async () => {
    const fetch = vi.fn(async () => said("Hi.")); vi.stubGlobal("fetch", fetch);
    await ask();
    expect(body(fetch).plugins).toBeUndefined();
    expect(body(fetch).tools.map((t: { name: string }) => t.name)).toEqual(["my_jobs"]);
  });
  it("a model's cited answer gives its pages as sources", async () => {
    vi.stubEnv("ENGINE_WEB_SEARCH", "true"); _resetEnvForTests();
    vi.stubGlobal("fetch", vi.fn(async () => cited()));
    const got: Source[] = [];
    const r = await ask((s) => got.push(...s));
    expect(r.outcome === "answered" && r.text).toBe("Low sugar is the angle.");
    expect(got).toEqual([{ table: "web", id: "https://news.example/drinks", label: "Drinks 2026", href: "https://news.example/drinks" }]);
  });
  it("a 400 for the plugin is retried once without it, and the turn answers", async () => {
    vi.stubEnv("ENGINE_WEB_SEARCH", "true"); _resetEnvForTests();
    const refused = new Response(JSON.stringify({ type: "error", error: { type: "invalid_request_error", message: "plugin not available" } }), { status: 400 });
    const fetch = vi.fn().mockResolvedValueOnce(refused).mockResolvedValueOnce(said("Without the web.")); vi.stubGlobal("fetch", fetch);
    const r = await ask();
    expect(r.outcome === "answered" && r.text).toBe("Without the web.");
    expect(body(fetch, 1).plugins).toBeUndefined();
    expect(body(fetch, 1).system[0].text).toBe("s");
  });
});
