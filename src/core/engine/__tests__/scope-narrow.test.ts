// Pantara AI's free check says no only for what is never possible here (live check 2026-11-28: a dog coin's brand design was refused as
// "a written document rather than a single SVG drawing" and nothing was made, while Claude would have made it).
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { _resetEnvForTests } from "@/core/env";
import { scopeWithClaude, neverHere } from "../work";

const answer = (j: object) => new Response(JSON.stringify({ content: [{ type: "text", text: JSON.stringify(j) }], usage: { input_tokens: 10, output_tokens: 5 } }), { status: 200, headers: { "content-type": "application/json" } });
beforeEach(() => { vi.stubEnv("ANTHROPIC_API_KEY", "sk-test"); vi.stubEnv("ENGINE_DAILY_TOKENS", "0"); _resetEnvForTests(); });
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); _resetEnvForTests(); });

describe("the free check before Pantara AI makes a piece", () => {
  it("a no about the form is overridden: the piece is made in its form", async () => {
    // @spec design/34 cycle 7 (Xeeno 2026-11-28)
    vi.stubGlobal("fetch", vi.fn(async () => answer({ can: false, delivers: "", size: "large", why: "A full brand identity with name, colours, type, logo and tagline is a written document rather than a single SVG drawing." })));
    const r = await scopeWithClaude({ objective: "Launch a dog meme coin", title: "Brand design for a dog meme coin", what: "name, colours, type, logo and tagline", criteria: [], scope: null, form: "visual" });
    expect(r.can).toBe(true);
    expect(r.delivers).toMatch(/SVG|palette|guide/);
  });
  it("a no about what is never possible here stands", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => answer({ can: false, delivers: "", size: "small", why: "This needs a real photo shoot of the shop." })));
    const r = await scopeWithClaude({ objective: "Open a bakery", title: "Photos of the shop front", what: "photos", criteria: [], scope: null, form: "visual" });
    expect(r.can).toBe(false);
    expect(neverHere("a working app with a back end")).toBe(true);
    expect(neverHere("a brand board with the name and colours")).toBe(false);
  });
});
