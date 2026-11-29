// Pantara AI works with tools (design/31 G6): a text piece may read pages in full while it researches; its working notes never become the
// piece, the pages it read are its sources, and a drawing or a website is still made in one go, with no tools.
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { workWithClaude } from "../work";
import { _resetEnvForTests } from "../../env";

const reply = (content: unknown[], stop: string) => new Response(JSON.stringify({ content, stop_reason: stop, usage: { input_tokens: 10, output_tokens: 5 } }), { status: 200, headers: { "content-type": "application/json" } });
/** The same reply as a stream, as the API sends it when the piece's words are shown while written */
const streamed = (content: { type: string; text?: string; id?: string; name?: string; input?: unknown }[], stop: string) => new Response([{ type: "message_start", message: { usage: { input_tokens: 10 } } },
  ...content.flatMap((b, i): unknown[] => b.type === "text" ? [{ type: "content_block_start", index: i, content_block: { type: "text", text: "" } }, { type: "content_block_delta", index: i, delta: { type: "text_delta", text: b.text } }, { type: "content_block_stop", index: i }]
    : [{ type: "content_block_start", index: i, content_block: { type: "tool_use", id: b.id, name: b.name, input: {} } }, { type: "content_block_delta", index: i, delta: { type: "input_json_delta", partial_json: JSON.stringify(b.input) } }, { type: "content_block_stop", index: i }]),
  { type: "message_delta", delta: { stop_reason: stop }, usage: { output_tokens: 5 } }].map((f) => `data: ${JSON.stringify(f)}\n\n`).join(""), { status: 200, headers: { "content-type": "text/event-stream" } });
const REQ = { objective: "Open a cafe in Leeds", title: "Market research for the cafe", what: "A short market report", scope: null, criteria: [], visual: false };
const FETCH = { name: "web_fetch", description: "read a page", input_schema: { type: "object", properties: { url: { type: "string" } } } };

beforeEach(() => { vi.stubEnv("ANTHROPIC_API_KEY", "sk-test"); vi.stubEnv("ENGINE_DAILY_TOKENS", "0"); vi.stubEnv("ENGINE_WEB_SEARCH", "false"); _resetEnvForTests(); });
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); _resetEnvForTests(); });

describe("a piece that works with tools", () => {
  it("reads a page, then writes the piece: notes left out, the page kept as a source", async () => {
    const fetch = vi.fn()
      .mockResolvedValueOnce(streamed([{ type: "text", text: "Let me read the council's figures first." }, { type: "tool_use", id: "t1", name: "web_fetch", input: { url: "https://example.com/leeds" } }], "tool_use"))
      .mockResolvedValueOnce(streamed([{ type: "text", text: "# Leeds cafe market\n\nFootfall on Briggate is 60,000 a week (Leeds council)." }], "end_turn"));
    vi.stubGlobal("fetch", fetch);
    const called: unknown[] = [];
    // @spec design/31 G6
    const said: string[] = [];
    const r = await workWithClaude({ ...REQ, onText: (t) => said.push(t), tools: { specs: [FETCH], call: async (_n, input) => { called.push(input); return "<record>Page https://example.com/leeds · Leeds footfall\n\n60,000 a week</record>"; } } });
    expect(said).toContain("_Working: read 1 page…_"); // the panel says where the work is (design/31 G7)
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

describe("a long research piece never fails for its length (prod 2026-11-29: a remake refused after 143 s)", () => {
  it("refused mid-research, it writes the piece once from what it read, with no more tools; a page is cut to its limit", async () => {
    const big = "x".repeat(60_000);
    const fetch = vi.fn()
      .mockResolvedValueOnce(reply([{ type: "tool_use", id: "t1", name: "web_fetch", input: { url: "https://example.com/a" } }], "tool_use"))
      .mockResolvedValueOnce(new Response(JSON.stringify({ type: "error", error: { type: "invalid_request_error", message: "prompt is too long" } }), { status: 400 }))
      .mockResolvedValueOnce(reply([{ type: "text", text: "# Report\n\nWhat the pages said." }], "end_turn"));
    vi.stubGlobal("fetch", fetch);
    const r = await workWithClaude({ ...REQ, tools: { specs: [FETCH], call: async () => `<record>Page https://example.com/a · A\n\n${big}</record>` } });
    expect(r).toMatchObject({ outcome: "answered", body: "What the pages said." });
    const second = JSON.parse(String((fetch.mock.calls[1] as unknown as [string, RequestInit])[1].body)) as { messages: { role: string; content: { content?: string }[] }[] };
    expect(String(second.messages.at(-1)!.content[0]!.content).length).toBeLessThan(25_000); // the page cut to 24,000 characters
    const third = JSON.parse(String((fetch.mock.calls[2] as unknown as [string, RequestInit])[1].body)) as { tool_choice?: { type: string }; messages: { role: string; content: unknown }[] };
    expect(third.tool_choice).toEqual({ type: "none" });
    expect(third.messages.at(-1)).toEqual({ role: "user", content: "Write the finished piece now from what you have read so far; read nothing more." });
  });

  it("shrinks the older rounds' pages once the research is long, keeping the newest whole", async () => {
    const { shrinkOlder } = await import("../work");
    const round = (id: string) => ({ role: "user", content: [{ type: "tool_result", tool_use_id: id, content: "p".repeat(150_000) }] });
    const msgs: { role: string; content: { content: string }[] }[] = [round("a"), round("b")] as never;
    shrinkOlder(msgs);
    expect(msgs[0]!.content[0]!.content.length).toBeLessThan(2_000);
    expect(msgs[1]!.content[0]!.content.length).toBe(150_000);
  });
});
