// An answer that read rows and wrote nothing is asked once more for its words (status report 2026-12-11, B02).
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { _resetEnvForTests } from "@/core/env";
import { claudeEngine } from "../claude";

beforeEach(() => { vi.stubEnv("ANTHROPIC_API_KEY", "sk-test"); _resetEnvForTests(); });
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); _resetEnvForTests(); });

const reply = (content: unknown[], stop_reason: string) => new Response(JSON.stringify({ content, stop_reason, usage: { input_tokens: 10, output_tokens: 5 } }), { status: 200 });
const read = () => reply([{ type: "tool_use", id: "t1", name: "my_money", input: {} }], "tool_use");
const ask = () => claudeEngine.answer({ question: "what am I owed", history: [], tools: [{ name: "my_money", description: "money", input: {} }] as never, call: async () => ({ text: "Owed: 90 GBP", sources: [{ table: "holds", id: "h", label: "J-1", href: "/jobs/J-1" }], rows: 3, thin: false }) });

describe("an answer with no words", () => {
  it("is asked once more, in the same message as the rows, and the second reply is the answer", async () => {
    const sent: string[] = []; const replies = [read(), reply([], "end_turn"), reply([{ type: "text", text: "You are owed 90 GBP." }], "end_turn")];
    vi.stubGlobal("fetch", vi.fn(async (_: string, o: { body: string }) => { sent.push(o.body); return replies.shift()!; }));
    const r = await ask();
    expect(r).toMatchObject({ outcome: "answered", text: "You are owed 90 GBP." });
    expect(sent).toHaveLength(3);
    const last = (JSON.parse(sent[2]!) as { messages: { role: string; content: { type: string }[] }[] }).messages;
    expect(last.at(-1)!.role).toBe("user");
    expect(last.at(-1)!.content.map((c) => c.type)).toEqual(["tool_result", "text"]); // no two user messages in a row
  });
  it("silent twice, it ends there with no words for the act to refuse", async () => {
    const replies = [read(), reply([], "max_tokens"), reply([], "end_turn")];
    const fetch = vi.fn(async () => replies.shift()!); vi.stubGlobal("fetch", fetch);
    expect(await ask()).toMatchObject({ outcome: "answered", text: "" });
    expect(fetch).toHaveBeenCalledTimes(3);
  });
});
