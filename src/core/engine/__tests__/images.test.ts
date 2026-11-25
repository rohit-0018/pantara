// Pictures through OpenRouter's image endpoint (Studio as Claude, 2026-11-26): the bytes come back checked, every failure reads as an outcome.
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { _resetEnvForTests } from "@/core/env";
import { makeImage, imagesUrl, MAX_IMAGE_REFS } from "../images";
import { withKey } from "../keys";

const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(40, 1)]);
const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(40, 2)]);
const made = (b64: string, cost?: number) => new Response(JSON.stringify({ created: 1, data: [{ b64_json: b64, media_type: "image/png" }], ...(cost !== undefined ? { usage: { cost } } : {}) }), { status: 200 });
const sent = (f: ReturnType<typeof vi.fn>) => { const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit]; return { url, init, body: JSON.parse(String(init.body)) as Record<string, unknown> }; };

let fetch: ReturnType<typeof vi.fn>;
beforeEach(() => {
  vi.stubEnv("ANTHROPIC_API_KEY", "sk-or-test"); vi.stubEnv("ANTHROPIC_BASE_URL", "https://openrouter.ai/api"); _resetEnvForTests();
  fetch = vi.fn(async () => made(PNG.toString("base64"), 0.034)); vi.stubGlobal("fetch", fetch);
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); _resetEnvForTests(); });

describe("making a picture", () => {
  it("posts one 1K picture to OpenRouter's images endpoint and hands back its bytes and cost", async () => {
    const r = await makeImage({ prompt: "  a cup of coffee on oak  ", aspect: "4:5", refs: [{ mediaType: "image/jpeg", data: JPEG.toString("base64") }] });
    expect(r).toEqual({ outcome: "made", images: [{ mediaType: "image/png", bytes: PNG }], costUsd: 0.034, model: "google/gemini-nano-banana-2.1" });
    const { url, init, body } = sent(fetch);
    expect(url).toBe("https://openrouter.ai/api/v1/images");
    expect((init.headers as Record<string, string>).authorization).toBe("Bearer sk-or-test");
    expect(body).toMatchObject({ model: "google/gemini-nano-banana-2.1", prompt: "a cup of coffee on oak", n: 1, aspect_ratio: "4:5", resolution: "1K" });
    expect(body.input_references).toEqual([{ type: "image_url", image_url: { url: `data:image/jpeg;base64,${JPEG.toString("base64")}` } }]);
  });
  it("caps the prompt and reads no cost as null", async () => {
    fetch.mockResolvedValueOnce(made(PNG.toString("base64")));
    const r = await makeImage({ prompt: "x".repeat(9000) });
    expect(r.outcome === "made" && r.costUsd).toBeNull();
    expect((sent(fetch).body.prompt as string).length).toBe(4000);
  });
  it("without the OpenRouter base, or with no key, there are no pictures and nothing is sent", async () => {
    vi.stubEnv("ANTHROPIC_BASE_URL", undefined); _resetEnvForTests();
    expect(await makeImage({ prompt: "a logo" })).toEqual({ outcome: "error", reason: "no-model" });
    vi.stubEnv("ANTHROPIC_API_KEY", undefined); vi.stubEnv("ANTHROPIC_BASE_URL", "https://openrouter.ai/api"); _resetEnvForTests();
    expect(await makeImage({ prompt: "a logo" })).toEqual({ outcome: "error", reason: "no-model" });
    expect(fetch).not.toHaveBeenCalled();
    expect(imagesUrl("https://openrouter.ai/api/")).toBe("https://openrouter.ai/api/v1/images");
    expect(imagesUrl(undefined)).toBeNull();
  });
  it("a company's own OpenRouter key makes it with that key and the picture model, not the key's chat model", async () => {
    await withKey({ key: "sk-or-own", base: "https://openrouter.ai/api", model: "deepseek/deepseek-v4-pro" }, () => makeImage({ prompt: "a poster" }));
    const { init, body } = sent(fetch);
    expect((init.headers as Record<string, string>).authorization).toBe("Bearer sk-or-own");
    expect(body.model).toBe("google/gemini-nano-banana-2.1");
  });
  it("a content-policy refusal is refused; an outage reads as no model; our own bad request is an engine error", async () => {
    fetch.mockResolvedValueOnce(new Response(JSON.stringify({ error: { message: "Request blocked by the provider's safety filter", code: 400 } }), { status: 400 }));
    expect(await makeImage({ prompt: "p" })).toEqual({ outcome: "error", reason: "refused" });
    fetch.mockResolvedValueOnce(new Response("Insufficient credits", { status: 402 }));
    expect(await withKey({ key: "k", base: "https://openrouter.ai/api" }, () => makeImage({ prompt: "p" }))).toEqual({ outcome: "error", reason: "no-model" });
    fetch.mockResolvedValueOnce(new Response(JSON.stringify({ error: { message: "aspect_ratio: invalid value" } }), { status: 400 }));
    expect(await makeImage({ prompt: "p" })).toEqual({ outcome: "error", reason: "engine error" });
    fetch.mockRejectedValueOnce(new DOMException("timed out", "TimeoutError"));
    expect(await makeImage({ prompt: "p", signal: AbortSignal.timeout(1) })).toEqual({ outcome: "error", reason: "engine error" });
  });
  it("a reference that is not a picture, too big, or one too many is refused before anything is sent", async () => {
    await expect(makeImage({ prompt: "p", refs: [{ mediaType: "image/png", data: Buffer.from("<svg onload=alert(1)>hello there</svg>").toString("base64") }] })).rejects.toThrow(/PNG, JPEG or WebP/);
    await expect(makeImage({ prompt: "p", refs: [{ mediaType: "image/png", data: Buffer.concat([PNG, Buffer.alloc(6 * 1024 * 1024)]).toString("base64") }] })).rejects.toThrow(/capped at 5 MB/);
    await expect(makeImage({ prompt: "p", refs: Array.from({ length: MAX_IMAGE_REFS + 1 }, () => ({ mediaType: "image/png", data: PNG.toString("base64") })) })).rejects.toThrow(/At most 4/);
    await expect(makeImage({ prompt: "   " })).rejects.toThrow(/Say what/);
    expect(fetch).not.toHaveBeenCalled();
  });
  it("a response with no picture, not a picture, or over 10 MB is empty", async () => {
    for (const res of [new Response(JSON.stringify({ data: [] }), { status: 200 }), made(Buffer.from("<html>not an image at all</html>").toString("base64")), made(Buffer.concat([PNG, Buffer.alloc(11 * 1024 * 1024)]).toString("base64")), new Response(JSON.stringify({ data: [{ url: "https://example.com/x.png" }] }), { status: 200 }), new Response("not json", { status: 200 })]) {
      fetch.mockResolvedValueOnce(res);
      expect(await makeImage({ prompt: "p" })).toEqual({ outcome: "error", reason: "empty" });
    }
  });
});
