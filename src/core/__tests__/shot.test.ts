// The screenshot port (ADR-027): off by default, a missing Playwright is no screenshots rather than a crash, hosted adapters wait on Rohit.
import { describe, it, expect, vi, afterEach } from "vitest";
import { _resetEnvForTests } from "../env";
import { localShots, shots, setShotsForTests } from "../ports/shot";

afterEach(() => { vi.unstubAllEnvs(); _resetEnvForTests(); setShotsForTests(undefined); });

describe("shots", () => {
  it("is off unless SITE_SHOTS names an adapter; a test's fake wins", async () => {
    // @spec ADR-027 · SITE_SHOTS=off|local|cloudflare|service, default off
    expect(shots()).toBeNull();
    vi.stubEnv("SITE_SHOTS", "cloudflare"); _resetEnvForTests();
    expect(shots()).toBeNull(); // not built yet: no port, so the blind pass stays
    vi.stubEnv("SITE_SHOTS", "local"); _resetEnvForTests();
    expect(shots()!.name).toBe("local");
    const fake = { name: "fake", take: async () => null };
    setShotsForTests(fake);
    expect(shots()).toBe(fake);
  });

  it("takes no screenshots when Playwright is not installed", async () => {
    expect(await localShots(() => null).take("<p>x</p>")).toBeNull();
  });
});
