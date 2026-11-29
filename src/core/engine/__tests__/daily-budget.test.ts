// Pantara's daily model budget (ENGINE_DAILY_TOKENS): a spent day is said as the real cause with when it frees up, and background work
// stops first so conversations keep the last share (user 2026-11-29: a day's GEO runs spent it and every Studio turn read "out of reach").
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { db } from "@/core/db/client";
import { _resetEnvForTests } from "@/core/env";
import { anthropic, freesAt, _resetSpendForTests, BACKGROUND_SHARE } from "../anthropic";
import { modelError, outReason } from "../unavailable";
import { backAt } from "@/modules/agent/loop";

const spend = (units: number, at: Date) => db().insertInto("engine_calls").values({ id: crypto.randomUUID(), kind: "answer", adapter: "claude", model: "m", input_hash: "h", outcome: "answered", input_tokens: units, output_tokens: 0, created_at: at } as never).execute();

describe("the daily model budget", () => {
  beforeEach(() => { vi.stubEnv("ANTHROPIC_API_KEY", "sk-test"); vi.stubEnv("ENGINE_DAILY_TOKENS", "1000"); _resetEnvForTests(); _resetSpendForTests(); });
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); _resetEnvForTests(); _resetSpendForTests(); });

  it("stops background work at its share and a conversation at the cap, and says when the day frees up", async () => {
    const fetch = vi.fn(async () => new Response("{}", { status: 200 })); vi.stubGlobal("fetch", fetch);
    const old = new Date(Date.now() - 20 * 3600_000);
    await spend(500, old); await spend(350, new Date(Date.now() - 3600_000)); // 850 of 1000: past the background share, under the cap
    expect(BACKGROUND_SHARE).toBe(0.8);
    const bg = await anthropic({ model: "m" }, undefined, { background: true });
    expect(bg.status).toBe(429);
    const reason = outReason(await modelError(bg));
    expect(reason).toMatch(/^no-model:budget:\d{4}-/);
    expect(new Date(reason.slice("no-model:budget:".length)).getTime()).toBeGreaterThan(old.getTime() + 86_400_000 - 1); // when the oldest call leaves the window
    expect((await anthropic({ model: "m" })).status).toBe(200); // a member in a conversation still gets an answer
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("works out when the rolling day is back under a limit, and says it in the member's time", () => {
    const t0 = new Date("2026-11-29T08:00:00Z");
    expect(freesAt([{ at: t0, units: 600 }, { at: new Date("2026-11-29T10:00:00Z"), units: 500 }], 1100, 1000)?.toISOString()).toBe("2026-11-30T08:01:00.000Z");
    expect(freesAt([], 0, 1000)).toBeNull();
    expect(backAt("2026-11-29T14:05:00Z", "Europe/London", new Date("2026-11-29T09:00:00Z"))).toBe("14:05");
    expect(backAt("2026-11-30T08:01:00Z", "Asia/Kolkata", new Date("2026-11-29T09:00:00Z"))).toBe("13:31 tomorrow");
    expect(backAt("nonsense", "UTC")).toBeNull();
    expect(outReason(new Error("x"))).toBe("no-model");
  });
});
