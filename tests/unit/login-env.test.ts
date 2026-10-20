// The journeys' stand-in provider never runs on a host (design/07 §Sign-in with a provider).
import { describe, it, expect } from "vitest";
import { env, _resetEnvForTests } from "@/core/env";
describe("the stand-in provider", () => {
  it("is refused anywhere but test, or local on this machine", () => {
    const keep = { APP_ENV: process.env.APP_ENV, APP_URL: process.env.APP_URL, LOGIN_TEST_PROVIDER: process.env.LOGIN_TEST_PROVIDER };
    try {
      process.env.LOGIN_TEST_PROVIDER = "true";
      for (const [appEnv, url, ok] of [["test", "http://localhost:3100", true], ["local", "http://localhost:3000", true], ["local", "https://pantara.onrender.com", false], ["staging", "http://localhost:3000", false]] as const) {
        process.env.APP_ENV = appEnv; process.env.APP_URL = url; _resetEnvForTests();
        if (ok) expect(env().LOGIN_TEST_PROVIDER).toBe(true); else expect(() => env()).toThrow(/LOGIN_TEST_PROVIDER/);
      }
    } finally {
      for (const [k, v] of Object.entries(keep)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
      _resetEnvForTests();
    }
  });
});
