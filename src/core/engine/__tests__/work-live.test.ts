// A piece written live into the panel beside the chat (Studio as Claude, 2026-11-26): streamed words, and the page or text made of them so far.
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { _resetEnvForTests } from "@/core/env";
import { workWithClaude, scopeWithClaude } from "../work";
import { draftOf } from "@/modules/studio/ai-queries";

const sse = (chunks: string[]) => new Response([
  { type: "message_start", message: { usage: { input_tokens: 10 } } },
  { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } },
  ...chunks.map((text) => ({ type: "content_block_delta", index: 0, delta: { type: "text_delta", text } })),
  { type: "content_block_stop", index: 0 },
  { type: "message_delta", delta: { stop_reason: "end_turn" }, usage: { output_tokens: 30 } },
].map((e) => `event: x\ndata: ${JSON.stringify(e)}\n\n`).join(""), { status: 200, headers: { "content-type": "text/event-stream" } });
const req = { objective: "Open a cafe", title: "Website", what: null, scope: null, criteria: [], visual: false, site: "website" as const };

beforeEach(() => { vi.stubEnv("ANTHROPIC_API_KEY", "sk-test"); vi.stubEnv("ENGINE_DAILY_TOKENS", "0"); vi.stubEnv("ENGINE_WEB_SEARCH", "false"); _resetEnvForTests(); });
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); _resetEnvForTests(); });

describe("a piece written live", () => {
  it("streams when asked, passes the words so far, and keeps the same result", async () => {
    const fetch = vi.fn(async () => sse(["Brief.\n```html\n<h1>Bean", " & Leaf</h1>\n```"])); vi.stubGlobal("fetch", fetch);
    const seen: string[] = [];
    const r = await workWithClaude({ ...req, onText: (s) => seen.push(s) });
    expect(JSON.parse(String((fetch.mock.calls[0] as unknown as [string, RequestInit])[1].body)).stream).toBe(true);
    expect(seen.at(-1)).toContain("Leaf</h1>");
    expect(r).toMatchObject({ outcome: "answered", html: "<h1>Bean & Leaf</h1>\n", usage: { outputTokens: 30 } });
  });

  it("tells a new piece the brand and the pieces already made, so they match", async () => {
    const fetch = vi.fn(async () => Response.json({ content: [{ type: "text", text: "Menu." }], stop_reason: "end_turn", usage: { input_tokens: 1, output_tokens: 1 } })); vi.stubGlobal("fetch", fetch);
    await workWithClaude({ ...req, site: false, brand: { name: "Bean & Leaf", palette: [{ name: "Moss", hex: "#2F5D50" }], type: { heading: "Fraunces", body: "Inter" } }, made: [{ title: "Menu copy", excerpt: "Flat white £3.20" }] });
    const sent = JSON.parse(String((fetch.mock.calls[0] as unknown as [string, RequestInit])[1].body)).messages[0].content as string;
    expect(sent).toContain("Bean & Leaf; palette Moss #2f5d50; type Fraunces / Inter");
    expect(sent).toContain("- Menu copy: Flat white £3.20");
  });

  it("asks for a file spec beside the text of a piece handed over as a file, and keeps it out of the text", async () => {
    const fetch = vi.fn(async () => Response.json({ content: [{ type: "text", text: "# Plan\nGrow.\n```office\n{\"title\":\"Plan\",\"blocks\":[]}\n```" }], stop_reason: "end_turn", usage: { input_tokens: 1, output_tokens: 1 } })); vi.stubGlobal("fetch", fetch);
    const r = await workWithClaude({ ...req, site: false, office: "docx" });
    expect(JSON.parse(String((fetch.mock.calls[0] as unknown as [string, RequestInit])[1].body)).system).toContain("```office fenced block");
    expect(r).toMatchObject({ outcome: "answered", title: "Plan", body: "Grow.", office: { title: "Plan", blocks: [] } });
  });

  it("tells the free check that a financial model is handed over as an Excel workbook", async () => {
    const fetch = vi.fn(async () => Response.json({ content: [{ type: "text", text: JSON.stringify({ can: true, delivers: "A model", size: "standard", why: "A workbook." }) }], stop_reason: "end_turn", usage: { input_tokens: 1, output_tokens: 1 } })); vi.stubGlobal("fetch", fetch);
    await scopeWithClaude({ objective: "Open a cafe", title: "12-month financial model", what: null, scope: null, criteria: [], form: "text" });
    expect(JSON.parse(String((fetch.mock.calls[0] as unknown as [string, RequestInit])[1].body)).system).toContain("also handed over as an Excel workbook with live formulas");
  });

  it("checks the business's own website as a finished page, where a contact form is fine and only a back end is not", async () => {
    const fetch = vi.fn(async () => Response.json({ content: [{ type: "text", text: JSON.stringify({ can: true, delivers: "A site", size: "large", why: "A page." }) }], stop_reason: "end_turn", usage: { input_tokens: 1, output_tokens: 1 } })); vi.stubGlobal("fetch", fetch);
    await scopeWithClaude({ objective: "Coffee brand", title: "Coffee brand website", what: null, scope: "Contact form and email", criteria: [], form: "site", website: true });
    const sys = JSON.parse(String((fetch.mock.calls[0] as unknown as [string, RequestInit])[1].body)).system as string;
    expect(sys).toContain("a finished one-page website as HTML and CSS, ready to publish (a contact form sends by email");
    expect(sys).not.toContain("never real code");
  });

  it("does not stream without a listener", async () => {
    const fetch = vi.fn(async () => Response.json({ content: [{ type: "text", text: "Menu." }], stop_reason: "end_turn", usage: { input_tokens: 1, output_tokens: 1 } })); vi.stubGlobal("fetch", fetch);
    expect(await workWithClaude({ ...req, site: false })).toMatchObject({ outcome: "answered", body: "Menu." });
    expect(JSON.parse(String((fetch.mock.calls[0] as unknown as [string, RequestInit])[1].body)).stream).toBeUndefined();
  });

  it("shows a half-written page made safe, text up to its first fence, and no drawing until it is whole", () => {
    expect(draftOf("Brief.\n```html\n<h1>Bean</h1><script>alert(1)</script><p>Open da", "site")).not.toMatch(/script|alert/);
    expect(draftOf("Brief.\n```html\n<h1>Bean</h1><p>Open da", "site")).toContain("<h1>Bean</h1>");
    expect(draftOf("Brief only so far", "site")).toBeNull();
    expect(draftOf("## Menu\nFlat white\n```json\n{\"na", "text")).toBe("## Menu\nFlat white");
    expect(draftOf("<svg>", "visual")).toBeNull();
  });
});
