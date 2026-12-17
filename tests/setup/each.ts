// vitest setupFile: every test FILE gets its own database cloned from the template.
import { afterAll, beforeAll, beforeEach } from "vitest";
import postgres from "postgres";
import { loadEnvFiles } from "../../src/core/env-files";

loadEnvFiles();
process.env.APP_ENV = "test";
process.env.MAIL_ADAPTER = "outbox";
// a key in .env.local is for running the app; no test spends it unless it is the live test, asked for by name (claude-live.test.ts)
if (process.env.CLAUDE_LIVE_TEST !== "true") { delete process.env.ANTHROPIC_API_KEY; delete process.env.ANTHROPIC_BASE_URL; }
// the same for E2B: run_code and the code workspace use fakes, unless the live test is asked for (e2b-live.test.ts, workspace-live.test.ts)
if (process.env.E2B_LIVE_TEST !== "true") delete process.env.E2B_API_KEY;
// stock photographs come from the fake (setStockForTests), never Openverse
// Google sign-in and the Studio connector use fakes, never the real client in .env.local
delete process.env.GOOGLE_CLIENT_ID; delete process.env.GOOGLE_CLIENT_SECRET;
process.env.SITE_STOCK_PHOTOS = "off";
process.env.SITE_POLISH = "off";
process.env.SITE_SHOTS = "off";
// thinking is on in every host by default (design/31 G3); tests that are not about it send plain requests, as before
process.env.ENGINE_THINKING ??= "false";
// the planning rules in every turn, as the tests that read the system prompt expect; the skill has its own test (planning-skill.test.ts)
process.env.ENGINE_PLANNING_SKILL ??= "false";
// no model list, as in CI: a test that needs one stubs it (pieces are weighed by the list, client 2026-12-02)
process.env.ENGINE_MODEL_CHOICES = "";
process.env.APP_KEY ??= "dGVzdC1rZXktdGVzdC1rZXktdGVzdC1rZXktdGVzdC1rZXk=";

const admin = process.env.TEST_DATABASE_URL ?? "postgres://pantara:pantara@localhost:5433/postgres";
const name = `pantara_test_${process.pid}_${Math.random().toString(36).slice(2, 8)}`;
const url = admin.replace(/\/[^/]*$/, `/${name}`);
process.env.DATABASE_URL = url;
process.env.DATABASE_URL_UNPOOLED = url;
// mail templates exist in every test, as in the app through the registry; loaded after the env lines above, since an import would read the env first
await import("@/modules/accounts/mail"); await import("@/modules/notifications/mail"); await import("@/modules/support/mail");
// tests never touch a network: the USDC escrow and the faucet are off unless a test puts its fake in (setChainForTests)
(await import("@/core/ports/chain")).setChainForTests(null);

// every test starts as a fresh request: a form's op id and company held by opFrom (enterWith) would otherwise carry into the next test
beforeEach(async () => { const { opFrom } = await import("@/core/op"); opFrom(new FormData()); });

beforeAll(async () => {
  const sql = postgres(admin, { max: 1, onnotice: () => {} });
  await sql.unsafe(`create database ${name} template ${process.env.PANTARA_TEST_TEMPLATE ?? "pantara_test_template"}`);
  await sql.end();
});

afterAll(async () => {
  const { db } = await import("../../src/core/db/client");
  await db().destroy().catch(() => {});
  const sql = postgres(admin, { max: 1, onnotice: () => {} });
  await sql.unsafe(`drop database if exists ${name} with (force)`);
  await sql.end();
});
