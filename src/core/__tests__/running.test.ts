// @spec design/31 G8 · a turn that outlives the tab is seen as running from the page, resume and Stop (live Studio QA 2026-12-03)
import { describe, it, expect, vi } from "vitest";

describe("the running-turn registry", () => {
  it("is one registry across separately loaded copies of the module, as Next's route, page and Stop bundles are", async () => {
    const route = await import("../agent/running");
    vi.resetModules();
    const page = await import("../agent/running");
    expect(page).not.toBe(route);
    const signal = route.startRun("t-1", "p-1");
    expect(page.isRunning("t-1")).toBe(true);
    expect(page.stopRun("t-1", "p-1")).toBe(true);
    expect(signal.aborted).toBe(true);
    route.endRun("t-1", signal);
    expect(page.isRunning("t-1")).toBe(false);
  });
});
