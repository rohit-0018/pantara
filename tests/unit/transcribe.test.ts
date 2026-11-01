// agent.transcribe: the speech service is asked the OpenAI way, and the act refuses before it is asked (design/29 §Dictation).
import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import { _resetEnvForTests } from "@/core/env";
import { transcribe } from "@/core/ports/stt";
import { transcribeAct } from "@/modules/agent/acts/transcribe";
import { actorFor, makePerson } from "../setup/helpers";

const KEYS = ["STT_BASE_URL", "STT_API_KEY", "STT_MODEL"] as const;
const kept = Object.fromEntries(KEYS.map((k) => [k, process.env[k]]));
const on = () => { process.env.STT_BASE_URL = "https://stt.test/openai/v1/"; process.env.STT_API_KEY = "k-123"; delete process.env.STT_MODEL; _resetEnvForTests(); };
const clip = (type = "audio/webm;codecs=opus", bytes = 2000) => new Blob([new Uint8Array(bytes)], { type });

beforeEach(() => { for (const k of KEYS) delete process.env[k]; _resetEnvForTests(); });
afterEach(() => { vi.unstubAllGlobals(); for (const k of KEYS) { if (kept[k] === undefined) delete process.env[k]; else process.env[k] = kept[k]; } _resetEnvForTests(); });

describe("the speech port", () => {
  it("posts the file, model, language and json format to /audio/transcriptions with the key, and returns the text", async () => {
    on();
    const f = vi.fn(async () => new Response(JSON.stringify({ text: " hello there " })));
    vi.stubGlobal("fetch", f);
    expect(await transcribe(clip(), "en")).toEqual({ ok: true, text: "hello there" });
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://stt.test/openai/v1/audio/transcriptions");
    expect((init.headers as Record<string, string>).authorization).toBe("Bearer k-123");
    const form = init.body as FormData;
    expect([form.get("model"), form.get("language"), form.get("response_format")]).toEqual(["whisper-large-v3-turbo", "en", "json"]);
    expect((form.get("file") as File).name).toBe("dictation.webm");
  });
  it("says so, without the key, when the service fails", async () => {
    on();
    vi.stubGlobal("fetch", vi.fn(async () => new Response("nope k-123", { status: 500 })));
    const r = await transcribe(clip());
    expect(r.ok).toBe(false);
    expect(JSON.stringify(r)).not.toContain("k-123");
  });
});

describe("agent.transcribe", () => {
  it("refuses when the service is not configured, without calling out", async () => {
    const f = vi.fn(); vi.stubGlobal("fetch", f);
    const p = await makePerson();
    const o = await transcribeAct({ audio: clip() }, { actor: await actorFor(p.id) });
    expect(o.ok).toBe(false);
    expect(f).not.toHaveBeenCalled();
  });
  it("refuses signed out, a recording over 10 MB, and a file that is not audio", async () => {
    on();
    const f = vi.fn(async () => new Response(JSON.stringify({ text: "x" }))); vi.stubGlobal("fetch", f);
    const p = await makePerson();
    const actor = await actorFor(p.id);
    expect((await transcribeAct({ audio: clip() }, { actor: null })).ok).toBe(false);
    expect((await transcribeAct({ audio: clip("audio/webm", 10 * 1024 * 1024 + 1) }, { actor })).ok).toBe(false);
    expect((await transcribeAct({ audio: clip("text/html") }, { actor })).ok).toBe(false);
    expect(f).not.toHaveBeenCalled();
  });
  it("returns the text, and stops a person after 120 in the hour", async () => {
    on();
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ text: "add a bathroom" }))));
    const actor = await actorFor((await makePerson()).id);
    const first = await transcribeAct({ audio: clip() }, { actor });
    expect(first.ok && (first.shows as { text: string }).text).toBe("add a bathroom");
    for (let i = 1; i < 120; i++) await transcribeAct({ audio: clip() }, { actor });
    const last = await transcribeAct({ audio: clip() }, { actor });
    expect(last.ok === false && last.code).toBe("rate-limited");
  });
});
