// @spec Checklist 34.1 · Long work always finishes: a Studio turn that uses all its steps writes up what it found instead of stopping
// halfway, a search the server keeps pausing is carried on to its end, and a turn is bounded only against a call that hangs.
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { _resetEnvForTests } from "@/core/env";
import { converseWithClaude, STEPS_CAP, WRAP_UP, TURN_ROUNDS, PAUSE_RESUMES } from "../converse";
import { TURN_LIMIT_MS } from "@/app/api/studio/turn/route";

const sse = (events: object[]) => new Response(events.map((e) => `event: x\ndata: ${JSON.stringify(e)}\n\n`).join(""), { status: 200, headers: { "content-type": "text/event-stream" } });
const said = (text: string, stop = "end_turn") => sse([
  { type: "message_start", message: { usage: { input_tokens: 10 } } },
  { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } },
  { type: "content_block_delta", index: 0, delta: { type: "text_delta", text } },
  { type: "content_block_stop", index: 0 },
  { type: "message_delta", delta: { stop_reason: stop }, usage: { output_tokens: 5 } },
]);
let n = 0;
const reads = () => sse([
  { type: "message_start", message: { usage: { input_tokens: 10 } } },
  { type: "content_block_start", index: 0, content_block: { type: "tool_use", id: `t${++n}`, name: "web_fetch", input: {} } },
  { type: "content_block_delta", index: 0, delta: { type: "input_json_delta", partial_json: "{\"url\":\"https://www.gov.uk/x\"}" } },
  { type: "content_block_stop", index: 0 },
  { type: "message_delta", delta: { stop_reason: "tool_use" }, usage: { output_tokens: 5 } },
]);
type Body = { tool_choice?: { type: string }; messages: { role: string; content: unknown }[] };
const body = (fetch: ReturnType<typeof vi.fn>, i: number) => JSON.parse(String((fetch.mock.calls[i] as unknown as [string, RequestInit])[1].body)) as Body;
const ask = () => converseWithClaude({ system: "s", history: [], message: "research cafés in Leeds", tools: [{ name: "web_fetch", description: "d", input_schema: { type: "object" } }], call: async () => "page text", onText: () => {} });

beforeEach(() => { vi.stubEnv("ANTHROPIC_API_KEY", "sk-test"); vi.stubEnv("ENGINE_DAILY_TOKENS", "0"); vi.stubEnv("ENGINE_WEB_SEARCH", "false"); _resetEnvForTests(); });
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); _resetEnvForTests(); });

describe("a long Studio turn finishes (Checklist 34.1)", () => {
  it("research that uses every step is written up in one more step with no tool, never cut off with \"go on\"", async () => {
    const fetch = vi.fn(async (_u: string, init: RequestInit) => (JSON.parse(String(init.body)).tool_choice ? said("Here is what I found: 40 cafés, rent £18 a sq ft (gov.uk).") : reads()));
    vi.stubGlobal("fetch", fetch);
    const r = await ask();
    expect(fetch).toHaveBeenCalledTimes(TURN_ROUNDS + 1);
    const last = body(fetch, TURN_ROUNDS);
    expect(last.tool_choice).toEqual({ type: "none" });
    // the last step's results carry the ask to write up
    expect(JSON.stringify(last.messages.at(-1))).toContain(WRAP_UP);
    expect(r.outcome === "answered" && r.text).toBe("Here is what I found: 40 cafés, rent £18 a sq ft (gov.uk).");
    expect(r.outcome === "answered" && r.text).not.toContain(STEPS_CAP);
    // the steps before the last call tools as before
    expect(body(fetch, 0).tool_choice).toBeUndefined();
  });

  it("a write-up that still calls a tool ends with what was said and the note to go on", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => reads()));
    const r = await ask();
    expect(r.outcome === "answered" && r.text).toContain(STEPS_CAP);
  });

  it("a search the server pauses again and again is carried on until it ends", async () => {
    const fetch = vi.fn();
    for (let i = 0; i < PAUSE_RESUMES; i++) fetch.mockResolvedValueOnce(said(`part ${i}. `, "pause_turn"));
    fetch.mockResolvedValueOnce(said("Done."));
    vi.stubGlobal("fetch", fetch);
    const r = await ask();
    expect(fetch).toHaveBeenCalledTimes(PAUSE_RESUMES + 1);
    expect(r.outcome === "answered" && r.text.endsWith("Done.")).toBe(true);
    expect(PAUSE_RESUMES).toBeGreaterThan(2);
  });

  it("a one-step reader is not asked to write up", async () => {
    const fetch = vi.fn(async () => said("Read."));
    vi.stubGlobal("fetch", fetch);
    await converseWithClaude({ system: "s", history: [], message: "m", tools: [], call: async () => "", onText: () => {}, maxRounds: 1 });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("the turn's own clock is no longer 240 seconds: only a call that hangs for 20 minutes is stopped", () => {
    expect(TURN_LIMIT_MS).toBe(20 * 60_000);
  });
});
