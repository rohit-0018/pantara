// A piece that reaches its length carries on where it stopped (Xeeno 2026-11-28: an Apple-style showcase site failed twice as "cut off").
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { _resetEnvForTests } from "@/core/env";
import { workWithClaude } from "../work";

const reply = (text: string, stop: string) => Response.json({ content: [{ type: "text", text }], stop_reason: stop, usage: { input_tokens: 10, output_tokens: 16000 } });
const req = { objective: "A product showcase", title: "Showcase website", what: null, scope: null, criteria: [], visual: false, site: "website" as const };
const body = (f: ReturnType<typeof vi.fn>, n: number) => JSON.parse(String((f.mock.calls[n] as unknown as [string, RequestInit])[1].body));
beforeEach(() => { vi.stubEnv("ANTHROPIC_API_KEY", "sk-test"); vi.stubEnv("ENGINE_DAILY_TOKENS", "0"); vi.stubEnv("ENGINE_WEB_SEARCH", "false"); _resetEnvForTests(); });
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); _resetEnvForTests(); });

describe("a piece that reaches its length", () => {
  it("carries on from where it stopped and comes back whole; a website has room for a full page", async () => {
    // @spec design/34 cycle 9 (Xeeno 2026-11-28)
    const f = vi.fn().mockResolvedValueOnce(reply("Brief.\n```html\n<html><body><h1>Phone</h1>\n", "max_tokens")).mockResolvedValueOnce(reply("<h2>Laptop</h2></body></html>\n```", "end_turn"));
    vi.stubGlobal("fetch", f);
    const r = await workWithClaude(req);
    expect(r.outcome).toBe("answered");
    expect(r.outcome === "answered" && r.html).toContain("<h1>Phone</h1>\n<h2>Laptop</h2></body></html>");
    expect(body(f, 0).max_tokens).toBe(32000);
    const second = body(f, 1).messages as { role: string; content: string }[];
    expect(second.at(-1)).toEqual({ role: "assistant", content: "Brief.\n```html\n<html><body><h1>Phone</h1>" }); // its own words so far, to go on from
  });
  it("still stops after carrying on twice, as cut off", async () => {
    const f = vi.fn(async () => reply("<p>more</p>\n", "max_tokens"));
    vi.stubGlobal("fetch", f);
    expect(await workWithClaude(req)).toMatchObject({ outcome: "error", reason: "cut off" });
    expect(f).toHaveBeenCalledTimes(3);
  });
});
