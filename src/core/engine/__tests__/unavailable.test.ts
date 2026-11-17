// A model out of reach (2026-10-27 prod: the account's credit ran out) is answered through the rules, never "No answer was reached".
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { _resetEnvForTests } from "@/core/env";
import { converseWithClaude } from "../converse";
import { claudeEngine } from "../claude";
import { modelError, isUnavailable } from "../unavailable";
import { withKey } from "../keys";

const broke = () => new Response(JSON.stringify({ type: "error", error: { type: "invalid_request_error", message: "Your credit balance is too low to access the Anthropic API." } }), { status: 400 });

beforeEach(() => { vi.stubEnv("ANTHROPIC_API_KEY", "sk-test"); _resetEnvForTests(); vi.stubGlobal("fetch", vi.fn(async () => broke())); });
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); _resetEnvForTests(); });

describe("a model out of reach", () => {
  it("is told apart from a request of ours that was wrong", async () => {
    expect(isUnavailable(await modelError(broke()))).toBe(true);
    expect(isUnavailable(await modelError(new Response("overloaded", { status: 529 })))).toBe(true);
    expect(isUnavailable(await modelError(new Response("Insufficient credits", { status: 402 })))).toBe(true); // OpenRouter out of credit
    expect(isUnavailable(await modelError(new Response("messages: text content blocks must be non-empty", { status: 400 })))).toBe(false);
  });
  it("under a company's own key, a refused key, no credit or a model its provider lacks is the key failing", async () => {
    const own = { key: "sk-or-x", base: "https://openrouter.ai/api", model: "nope/model" };
    for (const res of [new Response("bad key", { status: 401 }), new Response("no credit", { status: 402 }), new Response("model not found", { status: 404 }), new Response("nope/model is not a valid model ID", { status: 400 })])
      expect(isUnavailable(await withKey(own, () => modelError(res)))).toBe(true);
    expect(isUnavailable(await withKey(own, () => modelError(new Response("messages: text content blocks must be non-empty", { status: 400 }))))).toBe(false);
    expect(isUnavailable(await modelError(new Response("model not found", { status: 404 })))).toBe(false); // Pantara's own model name is ours to fix
  });
  it("a Studio turn hands over to the floor; an answer and a draft come from the rules", async () => {
    const r = await converseWithClaude({ system: "s", history: [], message: "hello there", tools: [], call: async () => "", onText: () => {} });
    expect(r).toEqual({ outcome: "error", reason: "no-model" });
    const a = await claudeEngine.answer({ question: "what is waiting on me", history: [], tools: [], call: async () => ({ text: "Nothing waits on you right now.", sources: [{ table: "screens", id: "/work", label: "My Work", href: "/work" }], rows: 1, thin: false }) });
    expect(a).toMatchObject({ outcome: "answered", usage: { model: "rules" } });
    const d = await claudeEngine.draftJob!({ brief: "a security review of our staking contract", fields: [{ id: "SC", name: "Security & Audit" }], types: [] });
    expect(d.outcome === "answered" ? d.by : d.outcome).toBe("rules");
  });
});
