// A tool call cut off by the output cap is said, not dropped (prod 2026-10-29: "save the prices" read the plan and ended in silence).
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { _resetEnvForTests } from "@/core/env";
import { converseWithClaude, SILENT_NUDGE } from "../converse";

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
  it("a later step at the cap whose cut tool call the provider dropped is said as too long, not \"ask again\" (2026-12-02 18:33)", async () => {
    const first = sse([
      { type: "message_start", message: { usage: { input_tokens: 10 } } },
      { type: "content_block_start", index: 0, content_block: { type: "tool_use", id: "t0", name: "terminal" } },
      { type: "content_block_delta", index: 0, delta: { type: "input_json_delta", partial_json: "{}" } },
      { type: "content_block_stop", index: 0 },
      { type: "message_delta", delta: { stop_reason: "tool_use" }, usage: { output_tokens: 50 } },
    ]);
    const capped = sse([{ type: "message_start", message: { usage: { input_tokens: 10 } } }, { type: "message_delta", delta: { stop_reason: "max_tokens" }, usage: { output_tokens: 12000 } }]);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(first).mockResolvedValueOnce(capped));
    const r = await converseWithClaude({ system: "s", history: [], message: "build the site", tools: [], call: async () => "ok", onText: () => {} });
    expect(r.outcome === "answered" && r.text).toMatch(/That last step was too long to write, so it was not done; anything marked done above stands\./);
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
  it("a reply has room for a long answer or a whole plan (QA 2026-11-14)", async () => {
    const fetch = vi.fn(async () => cut()); vi.stubGlobal("fetch", fetch);
    await converseWithClaude({ system: "s", history: [], message: "x", tools: [], call: async () => "", onText: () => {} });
    expect(JSON.parse(String((fetch.mock.calls[0] as unknown as [string, RequestInit])[1].body)).max_tokens).toBe(8000);
  });
});

describe("a turn that would show the member nothing (2026-11-23)", () => {
  const tool = (name: string) => sse([
    { type: "message_start", message: { usage: { input_tokens: 10 } } },
    { type: "content_block_start", index: 0, content_block: { type: "tool_use", id: "t1", name } },
    { type: "content_block_delta", index: 0, delta: { type: "input_json_delta", partial_json: "{}" } },
    { type: "content_block_stop", index: 0 },
    { type: "message_delta", delta: { stop_reason: "tool_use" }, usage: { output_tokens: 5 } },
  ]);
  const silent = () => sse([{ type: "message_start", message: { usage: { input_tokens: 10 } } }, { type: "message_delta", delta: { stop_reason: "end_turn" }, usage: { output_tokens: 1 } }]);
  const words = (t: string) => sse([
    { type: "message_start", message: { usage: { input_tokens: 10 } } },
    { type: "content_block_start", index: 0, content_block: { type: "text" } },
    { type: "content_block_delta", index: 0, delta: { type: "text_delta", text: t } },
    { type: "content_block_stop", index: 0 },
    { type: "message_delta", delta: { stop_reason: "end_turn" }, usage: { output_tokens: 5 } },
  ]);
  const body = (fetch: ReturnType<typeof vi.fn>, n: number) => JSON.parse(String((fetch.mock.calls[n] as unknown as [string, RequestInit])[1].body)) as { messages: { role: string; content: unknown }[] };

  it("after a tool round, is asked once to answer, the nudge after the tool results, and the member gets words", async () => {
    const replies = [tool("studio_project"), silent(), words("Here is where the project stands.")];
    const fetch = vi.fn(async () => replies.shift()!); vi.stubGlobal("fetch", fetch);
    const r = await converseWithClaude({ system: "s", history: [], message: "how is it going?", tools: [], call: async () => "rows", onText: () => {}, blank: () => true });
    expect(r.outcome === "answered" && r.text).toBe("Here is where the project stands.");
    expect(fetch).toHaveBeenCalledTimes(3);
    const last = body(fetch, 2).messages.at(-1)!.content as { type: string; text?: string }[];
    expect(last.map((b) => b.type)).toEqual(["tool_result", "text"]);
    expect(last[1]!.text).toBe(SILENT_NUDGE);
  });

  it("on the first round too: a silent first reply is nudged on the member's own message", async () => {
    const replies = [silent(), words("Sure, tell me more.")];
    const fetch = vi.fn(async () => replies.shift()!); vi.stubGlobal("fetch", fetch);
    const r = await converseWithClaude({ system: "s", history: [], message: "hi", tools: [], call: async () => "", onText: () => {}, blank: () => true });
    expect(r.outcome === "answered" && r.text).toBe("Sure, tell me more.");
    expect(JSON.stringify(body(fetch, 1).messages.at(-1)!.content)).toContain(SILENT_NUDGE);
  });

  it("not when the member already has something (a card, a question panel, words): stopping there is the answer", async () => {
    const replies = [tool("ask_member"), silent()];
    const fetch = vi.fn(async () => replies.shift()!); vi.stubGlobal("fetch", fetch);
    await converseWithClaude({ system: "s", history: [], message: "export rice", tools: [], call: async () => "shown", onText: () => {}, blank: () => false });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("a silent reply that is one empty text block never sends an empty assistant message (review 2026-11-23)", async () => {
    const empty = sse([
      { type: "message_start", message: { usage: { input_tokens: 10 } } },
      { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } },
      { type: "content_block_stop", index: 0 },
      { type: "message_delta", delta: { stop_reason: "end_turn" }, usage: { output_tokens: 1 } },
    ]);
    const replies = [tool("studio_project"), empty, words("Here it is.")];
    const fetch = vi.fn(async () => replies.shift()!); vi.stubGlobal("fetch", fetch);
    await converseWithClaude({ system: "s", history: [], message: "x", tools: [], call: async () => "rows", onText: () => {}, blank: () => true });
    const sent = body(fetch, 2).messages;
    expect(sent.some((m) => m.role === "assistant" && Array.isArray(m.content) && !m.content.length)).toBe(false);
    expect(JSON.stringify(sent.at(-1)!.content)).toContain(SILENT_NUDGE);
  });

  it("a nudged request out of credit with nothing said lets the rules answer, as a first-round failure does", async () => {
    const replies = [silent(), new Response("{\"type\":\"error\",\"error\":{\"type\":\"billing_error\",\"message\":\"exceed your available credits\"}}", { status: 402 })];
    const fetch = vi.fn(async () => replies.shift()!); vi.stubGlobal("fetch", fetch);
    const r = await converseWithClaude({ system: "s", history: [], message: "x", tools: [], call: async () => "", onText: () => {}, blank: () => true });
    expect(r).toMatchObject({ outcome: "error", reason: "no-model" });
  });

  it("once only, and a nudged request that fails ends the turn instead of throwing", async () => {
    const twice = [tool("studio_project"), silent(), silent()];
    const f1 = vi.fn(async () => twice.shift()!); vi.stubGlobal("fetch", f1);
    await converseWithClaude({ system: "s", history: [], message: "x", tools: [], call: async () => "rows", onText: () => {}, blank: () => true });
    expect(f1).toHaveBeenCalledTimes(3);
    const failing = [tool("studio_project"), silent(), new Response("{\"type\":\"error\",\"error\":{\"type\":\"invalid_request_error\",\"message\":\"bad order\"}}", { status: 400 })];
    const f2 = vi.fn(async () => failing.shift()!); vi.stubGlobal("fetch", f2);
    const r = await converseWithClaude({ system: "s", history: [], message: "x", tools: [], call: async () => "rows", onText: () => {}, blank: () => true });
    expect(r.outcome).toBe("answered");
  });
});
