// Journeys run against a fresh, migrated, system-seeded database on :3100 (GUIDELINES §5).
import { defineConfig } from "@playwright/test";
import { loadEnvFiles } from "./src/core/env-files";

// read .env.local before TEST_DATABASE_URL is: without it a worktree's journeys fell back to the default server on :5433
loadEnvFiles();

export const JOURNEY_DB = "pantara_journey";
const admin = process.env.TEST_DATABASE_URL ?? "postgres://pantara:pantara@localhost:5433/postgres";
export const JOURNEY_URL = admin.replace(/\/[^/]*$/, `/${JOURNEY_DB}`);
const ci = !!process.env.CI;

export default defineConfig({
  testDir: "tests/journeys",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  retries: ci ? 1 : 0,
  workers: 1,
  reporter: ci ? "github" : "list",
  use: { baseURL: "http://localhost:3100", trace: "retain-on-failure", viewport: { width: 1200, height: 900 } },
  webServer: {
    // The database is prepared in the same command because the health URL must answer 200 before tests run.
    // next dev refuses a second instance per directory, and a production build is the better proof anyway.
    command: "npx tsx tests/journeys/setup.ts && npx next build && npx next start -p 3100",
    stdout: "pipe", stderr: "pipe",
    url: "http://localhost:3100/api/health",
    reuseExistingServer: false,
    timeout: 240_000,
    env: {
      APP_ENV: "test", APP_URL: "http://localhost:3100", MAIL_ADAPTER: "outbox", LOGIN_TEST_PROVIDER: "true", // the provider buttons, against a stand-in form DISK_DIR: ".data/journey-files",
      DATABASE_URL: JOURNEY_URL, DATABASE_URL_UNPOOLED: JOURNEY_URL,
      APP_KEY: process.env.APP_KEY ?? "am91cm5leS1rZXktam91cm5leS1rZXktam91cm5leS1rZXk=",
    },
  },
});
