// The Studio end to end against the real model (design/33): a production build on :3200 over the journey database, with the host's keys
// passed in by tests/live/run.sh. Never part of `npm run journeys` or CI: it spends credit.
import { defineConfig } from "@playwright/test";
import base from "./playwright.config";

export default defineConfig({
  ...base,
  testDir: "tests/live",
  timeout: 420_000,
  expect: { timeout: 30_000 },
  retries: 0,
  use: { ...base.use, baseURL: "http://localhost:3200", trace: "retain-on-failure", screenshot: "on" },
  webServer: { ...base.webServer!, command: "npx tsx tests/journeys/setup.ts && npx next build && npx next start -p 3200", url: "http://localhost:3200/api/health",
    env: { ...(base.webServer as { env: Record<string, string> }).env, APP_URL: "http://localhost:3200" } },
});
