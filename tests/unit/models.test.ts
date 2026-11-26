// The Studio's model picker and OpenRouter on a host (Kirill 2026-11-16).
import { describe, it, expect, afterEach, vi } from "vitest";
import { env, _resetEnvForTests } from "@/core/env";
import { modelChoices, pickModel } from "@/core/engine/models";
import { weighed, modelMenu } from "@/core/engine/model-pick";

const keep = { APP_ENV: process.env.APP_ENV, APP_URL: process.env.APP_URL, ANTHROPIC_BASE_URL: process.env.ANTHROPIC_BASE_URL, ENGINE_MODEL_CHOICES: process.env.ENGINE_MODEL_CHOICES };
afterEach(() => { vi.unstubAllEnvs(); for (const [k, v] of Object.entries(keep)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; } _resetEnvForTests(); });

describe("the model list", () => {
  it("reads id|label|weight, drops a bad entry, and never uses a model off the list", () => {
    process.env.ENGINE_MODEL_CHOICES = "anthropic/claude-sonnet-4.5|Claude Sonnet|2, qwen/qwen3|Qwen, bad|Bad|-1, ,x|X|nope"; _resetEnvForTests();
    expect(modelChoices()).toEqual([{ id: "anthropic/claude-sonnet-4.5", label: "Claude Sonnet", times: 2 }, { id: "qwen/qwen3", label: "Qwen", times: 1 }]);
    expect(pickModel("qwen/qwen3")?.id).toBe("qwen/qwen3");
    expect(pickModel("openai/gpt-something")?.id).toBe("anthropic/claude-sonnet-4.5");
    expect(pickModel(undefined)?.id).toBe("anthropic/claude-sonnet-4.5");
  });
  it("with no list there is no picker and no pick", () => {
    process.env.ENGINE_MODEL_CHOICES = ""; _resetEnvForTests();
    expect(modelChoices()).toEqual([]); expect(pickModel("anything")).toBeNull();
  });
});

describe("a shown price", () => {
  it("is weighed and rounded as it is charged, and free stays free", () => {
    expect([weighed(1, 3), weighed(10, 1.1), weighed(1, 0.5), weighed(2), weighed(0, 3)]).toEqual([3, 11, 1, 2, 0]);
  });
});

const HOST = { MAIL_ADAPTER: "outbox", MAIL_ONLY: "", MAIL_FROM: "Pantara <no-reply@example.test>", SUPPORT_EMAIL: "support@example.test", STORAGE_ADAPTER: "db", ENGINE_ADAPTER: "rules", RAIL_FIAT: "manual", IDENTITY_ADAPTER: "manual", CRON_SECRET: "host-cron-secret", STRIPE_SECRET_KEY: "" };
describe("another model server", () => {
  it("OpenRouter runs on a host; any other address only local on this machine", () => {
    for (const [appEnv, url, base, ok] of [["production", "https://pantara.onrender.com", "https://openrouter.ai/api", true], ["production", "https://pantara.onrender.com", "https://evil.example/api", false], ["local", "http://localhost:3000", "http://localhost:11434", true]] as const) {
      if (appEnv === "production") for (const [k, v] of Object.entries(HOST)) vi.stubEnv(k, v); // a host's required settings, which CI has no .env.local to give
      process.env.APP_ENV = appEnv; process.env.APP_URL = url; process.env.ANTHROPIC_BASE_URL = base; _resetEnvForTests();
      if (ok) expect(env().ANTHROPIC_BASE_URL).toBe(base); else expect(() => env()).toThrow(/ANTHROPIC_BASE_URL/);
    }
  });
});

describe("the picker's order (client call 2026-11-21)", () => {
  it("keeps the default on top as Most efficient, the rest cheapest first, and tags the cheapest", () => {
    const m = modelMenu([{ id: "s", label: "Sonnet", times: 1 }, { id: "o", label: "Opus", times: 3 }, { id: "d", label: "DeepSeek", times: 0.5 }, { id: "q", label: "Qwen", times: 0.8 }]);
    expect(m.map((c) => [c.id, c.tag])).toEqual([["s", "Most efficient"], ["d", "Most cost effective"], ["q", undefined], ["o", undefined]]);
  });
  it("tags no cheapest when the default is cheapest or every weight is the same", () => {
    expect(modelMenu([{ id: "d", label: "D", times: 0.5 }, { id: "o", label: "O", times: 3 }]).map((c) => c.tag)).toEqual(["Most efficient", undefined]);
    expect(modelMenu([{ id: "a", label: "A", times: 1 }, { id: "b", label: "B", times: 1 }]).map((c) => c.tag)).toEqual(["Most efficient", undefined]);
    expect(modelMenu([{ id: "d", label: "D", times: 0.5 }, { id: "e", label: "E", times: 0.5 }, { id: "o", label: "O", times: 3 }]).map((c) => c.tag)).toEqual(["Most efficient", undefined, undefined]);
    expect(modelMenu([])).toEqual([]);
  });
});
