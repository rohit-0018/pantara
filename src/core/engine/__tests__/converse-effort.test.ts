// Effort (user 2026-12-09): the level picked under a model's arrow rides as output_config.effort, which OpenRouter maps to reasoning.effort;
// unset, the request is as before; a 400 for it drops it for the turn, which still answers.
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { converseWithClaude } from "../converse";
import { _resetEnvForTests } from "../../env";
import { _resetStudioToolsForTests } from "../../agent/switches";
import { effortFor } from "../model-pick";
import { levelsFrom, pickerChoices, _resetEffortsForTests } from "../efforts";

const sse = (text: string) => new Response([{ type: "message_start", message: { usage: { input_tokens: 5 } } }, { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } }, { type: "content_block_delta", index: 0, delta: { type: "text_delta", text } }, { type: "content_block_stop", index: 0 }, { type: "message_delta", delta: { stop_reason: "end_turn" }, usage: { output_tokens: 3 } }].map((f) => `data: ${JSON.stringify(f)}\n\n`).join(""), { status: 200, headers: { "content-type": "text/event-stream" } });
const req = (effort?: "max" | "xhigh" | "high" | "medium" | "low") => ({ system: "s", history: [], message: "Hi", tools: [], call: async () => "", onText: () => {}, model: "anthropic/claude-sonnet-5.5", effort });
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

  it("a model offers only the levels OpenRouter lists for it, highest first; none listed, no choice", () => {
    const lv = levelsFrom({ data: [
      { id: "a/haiku", reasoning: { supported_efforts: ["max", "xhigh", "high", "medium", "low", "none"], default_effort: "medium" } },
      { id: "d/seek", reasoning: { supported_efforts: ["xhigh", "high", "none"], default_effort: "high" } },
      { id: "k/k2", reasoning: { default_enabled: true } },
      { id: "o/any", reasoning: { supported_efforts: null } },
      { id: "plain" },
    ] });
    expect(lv).toEqual({ "a/haiku": { efforts: ["max", "xhigh", "high", "medium", "low"], def: "medium" }, "d/seek": { efforts: ["xhigh", "high"], def: "high" }, "o/any": { efforts: ["high", "medium", "low"], def: undefined } });
  });

  it("an effort belongs to the model it was picked for; anything else reads as none", () => {
    expect([effortFor("a%2Fhaiku~high", "a/haiku"), effortFor("a/haiku~high", "d/seek"), effortFor("a/haiku~none", "a/haiku"), effortFor("%E0%A4", "a/haiku"), effortFor(undefined, "a/haiku")]).toEqual(["high", undefined, undefined, undefined, undefined]);
  });

  it("a page never waits on a slow models list: no efforts now, then the read fills them for the next page (QA 15 Dec perf)", async () => {
    vi.stubEnv("ANTHROPIC_BASE_URL", "https://openrouter.ai/api"); vi.stubEnv("ENGINE_MODEL_CHOICES", "anthropic/claude-sonnet-5.5|Sonnet"); _resetEnvForTests(); _resetEffortsForTests();
    let answer!: (r: Response) => void;
    vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>((r) => { answer = r; })));
    const started = Date.now();
    const first = await pickerChoices();
    expect(Date.now() - started).toBeLessThan(2_000);
    expect(first.some((c) => c.efforts?.length)).toBe(false);
    answer(new Response(JSON.stringify({ data: [{ id: "anthropic/claude-sonnet-5.5", reasoning: { supported_efforts: ["high", "low"] } }] })));
    await new Promise((r) => setTimeout(r, 20));
    expect((await pickerChoices()).some((c) => c.efforts?.length)).toBe(true);
  });
});
