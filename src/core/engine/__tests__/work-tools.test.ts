// Pantara AI works with tools (design/31 G6): a text piece may read pages in full while it researches; its working notes never become the
// piece, the pages it read are its sources, and a drawing or a website is still made in one go, with no tools.
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { workWithClaude } from "../work";
import { _resetEnvForTests } from "../../env";

const reply = (content: unknown[], stop: string) => new Response(JSON.stringify({ content, stop_reason: stop, usage: { input_tokens: 10, output_tokens: 5 } }), { status: 200, headers: { "content-type": "application/json" } });
const REQ = { objective: "Open a cafe in Leeds", title: "Market research for the cafe", what: "A short market report", scope: null, criteria: [], visual: false };
const FETCH = { name: "web_fetch", description: "read a page", input_schema: { type: "object", properties: { url: { type: "string" } } } };

beforeEach(() => { vi.stubEnv("ANTHROPIC_API_KEY", "sk-test"); vi.stubEnv("ENGINE_DAILY_TOKENS", "0"); vi.stubEnv("ENGINE_WEB_SEARCH", "false"); _resetEnvForTests(); });
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); _resetEnvForTests(); });

describe("a piece that works with tools", () => {
  it("reads a page, then writes the piece: notes left out, the page kept as a source", async () => {
    const fetch = vi.fn()
      .mockResolvedValueOnce(reply([{ type: "text", text: "Let me read the council's figures first." }, { type: "tool_use", id: "t1", name: "web_fetch", input: { url: "https://example.com/leeds" } }], "tool_use"))
      .mockResolvedValueOnce(reply([{ type: "text", text: "# Leeds cafe market\n\nFootfall on Briggate is 60,000 a week (Leeds council)." }], "end_turn"));
    vi.stubGlobal("fetch", fetch);
    const called: unknown[] = [];
    // @spec design/31 G6
    const r = await workWithClaude({ ...REQ, tools: { specs: [FETCH], call: async (_n, input) => { called.push(input); return "<record>Page https://example.com/leeds · Leeds footfall\n\n60,000 a week</record>"; } } });
    expect(called).toEqual([{ url: "https://example.com/leeds" }]);
    expect(r).toMatchObject({ outcome: "answered", title: "Leeds cafe market", body: "Footfall on Briggate is 60,000 a week (Leeds council).", sources: [{ table: "web", id: "https://example.com/leeds", label: "Leeds footfall", href: "https://example.com/leeds" }] });
    const second = JSON.parse(String((fetch.mock.calls[1] as unknown as [string, RequestInit])[1].body)) as { tools: { name: string }[]; messages: { role: string; content: unknown }[] };
    expect(second.tools.map((t) => t.name)).toEqual(["web_fetch"]);
    expect(second.messages.at(-1)).toEqual({ role: "user", content: [{ type: "tool_result", tool_use_id: "t1", content: "<record>Page https://example.com/leeds · Leeds footfall\n\n60,000 a week</record>" }] });
  });

  it("a drawing is made in one go, with no tools offered", async () => {
    const fetch = vi.fn().mockResolvedValueOnce(reply([{ type: "text", text: "# Mark\n\n```json\n{\"name\":\"Bean\",\"palette\":[]}\n```\nA guide.\n```svg\n<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 10 10\"><rect id=\"bg\" width=\"10\" height=\"10\" fill=\"#fff\"/><text id=\"name\">Bean</text></svg>\n```" }], "end_turn"));
    vi.stubGlobal("fetch", fetch);
    await workWithClaude({ ...REQ, title: "Logo", visual: true, tools: { specs: [FETCH], call: async () => "" } });
    const sent = JSON.parse(String((fetch.mock.calls[0] as unknown as [string, RequestInit])[1].body)) as { tools?: unknown };
    expect(sent.tools).toBeUndefined();
  });
});
