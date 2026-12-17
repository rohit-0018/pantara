// The only reader of process.env (GUIDELINES §4). Fails loud in production; lists names, never values.
import { z } from "zod";

const ADDRESS = /^0x[0-9a-fA-F]{40}$/;
const PRIVATE_KEY = /^0x[0-9a-fA-F]{64}$/;
const hexKey = (v: string) => (v.startsWith("0x") ? v : `0x${v}`);

const envSchema = z.object({
  APP_ENV: z.enum(["local", "test", "staging", "production"]).default("local"),
  APP_URL: z.string().url().default("http://localhost:3000"),
  APP_KEY: z.string().min(32),
  DATABASE_URL: z.string().min(1),
  DATABASE_URL_UNPOOLED: z.string().min(1).optional(),
  DB_POOL_MAX: z.coerce.number().int().min(2).max(50).default(10), // a long-running server: one connection serialised every request and let an act that reads outside its transaction wait on itself (24 L-1)
  TEST_DATABASE_URL: z.string().optional(),
  MAIL_ADAPTER: z.enum(["resend", "gmail", "smtp", "console", "outbox"]).default("console"),
  RESEND_API_KEY: z.string().optional(),
  // a host trying out real mail: only these kinds go through MAIL_ADAPTER, e.g. "member-invite,export-ready"; every other kind is logged as
  // console does, and its code still shows on screen. Empty, every kind is sent. Never in production, where every mail must go
  MAIL_ONLY: z.string().default("").transform((v) => v.split(",").map((t) => t.trim()).filter(Boolean)),
  // MAIL_ADAPTER=gmail: a Gmail account's app password; it signs in as GMAIL_USER, else as the address in MAIL_FROM
  GMAIL_PSW: z.string().optional(),
  GMAIL_USER: z.string().optional(),
  // MAIL_ADAPTER=smtp: any other SMTP server
  SMTP_HOST: z.string().default("smtp.gmail.com"),
  SMTP_PORT: z.coerce.number().int().default(465),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  MAIL_FROM: z.string().default("Pantara <no-reply@localhost>"),
  SUPPORT_EMAIL: z.string().default("support@localhost"),
  // disk: files and backups under DISK_DIR. db: in Postgres (0056), so the host needs no persistent disk; while one is still mounted at
  // DISK_DIR, a file not moved yet is read from it and the storage.copy schedule moves it (core/ports/storage.ts)
  STORAGE_ADAPTER: z.enum(["disk", "db"]).default("disk"),
  DISK_DIR: z.string().default(".data/files"),
  // ClamAV's clamd, which scans every upload (SPEC l.73); unset, uploads are type-checked and capped but stored as "unscanned"
  CLAMAV_HOST: z.string().max(200).optional(),
  CLAMAV_PORT: z.coerce.number().int().min(1).max(65535).default(3310),
  ENGINE_ADAPTER: z.enum(["claude", "rules"]).default("rules"),
  // speech to text for the Studio mic where the browser has none: any OpenAI-compatible /audio/transcriptions (Groq, OpenAI); unset, the mic stays the browser's own
  STT_BASE_URL: z.string().url().optional(),
  STT_API_KEY: z.string().optional(),
  STT_MODEL: z.string().default("whisper-large-v3-turbo"),
  // the Studio's run_code sandbox (design/31 G1): E2B's code interpreter; unset, the Studio never offers to run code
  E2B_API_KEY: z.string().optional(),
  // real photographs for Studio websites (owner 2026-12-03): Openverse, public domain and CC0 only, no key; off, every slot is a generated photo
  SITE_STOCK_PHOTOS: z.enum(["openverse", "off"]).default("openverse"),
  // a business check reads the Google listing and its reviews with this key (Places API New, Text Search); unset, Google is not read (Checklist 25)
  GOOGLE_PLACES_KEY: z.string().optional(),
  // a UK company's registered activity (SIC) codes are read from Companies House with this key and fill in its industry (0166); unset, the
  // company types its codes itself. The key is the client's own, free from developer.company-information.service.gov.uk
  COMPANIES_HOUSE_API_KEY: z.string().optional(),
  // a new website is revised once against the art director's checklist before its photos go in (live Studio QA 2026-12-03); off saves one model call;
  // vision: screenshots of the finished page are critiqued and fixed by edits instead, when SITE_SHOTS can take them (ADR-027)
  SITE_POLISH: z.enum(["on", "off", "vision"]).default("on"),
  // where a website's screenshots are taken (ADR-027): local is this machine's Playwright; cloudflare and service wait on Rohit's choice
  SITE_SHOTS: z.enum(["off", "local", "cloudflare", "service"]).default("off"),
  ANTHROPIC_API_KEY: z.string().optional(),
  /** Another server speaking Anthropic's Messages API: OpenRouter anywhere (Kirill 2026-11-16), anything else on this machine only. */
  ANTHROPIC_BASE_URL: z.string().url().optional(),
  ENGINE_MODEL: z.string().default("claude-fable-5-1"),
  ENGINE_MODEL_CHEAP: z.string().default("claude-sonnet-5-5"),
  // the Studio's conversation: most turns are talk and reads, so the cheaper model; set to ENGINE_MODEL's for the top model there
  ENGINE_MODEL_CHAT: z.string().default("claude-sonnet-5-5"),
  ENGINE_MODEL_CHOICES: z.string().max(4000).default(""),
  // the models AI answers are collected from (GEO), comma between; unset, ENGINE_MODEL_CHOICES' ids, else ENGINE_MODEL_CHAT
  ENGINE_VISIBILITY_MODELS: z.string().max(2000).default(""),
  // the model that makes a member's website; unset, ENGINE_MODEL's (model check 2026-11-25: Sonnet's sites were the best and the most faithful)
  ENGINE_MODEL_SITE: z.string().max(200).optional(),
  // the model that makes pictures, through OpenRouter only: with another base there are none (design/09 §Pictures)
  ENGINE_MODEL_IMAGE: z.string().max(200).default("google/gemini-nano-banana-2.1"),
  // the Studio's conversation may search the web (design/09 §Web search); the Console org must allow it, and each search costs
  ENGINE_WEB_SEARCH: z.enum(["true", "false"]).default("false").transform((v) => v === "true"),
  // extended thinking on Claude models in the Studio (design/31 G3): the host decides, over /ops/settings; on unless set to false (user 2026-11-27)
  ENGINE_THINKING: z.enum(["true", "false"]).default("true").transform((v) => v === "true"),
  // the Studio's planning rules read on demand, not with every turn (design/31 G10); false puts them back in every turn
  ENGINE_PLANNING_SKILL: z.enum(["true", "false"]).default("true").transform((v) => v === "true"),
  // what all model calls may spend in 24 hours, in input-token units (output counts five times, core/engine/anthropic.ts); past it the rules
  // answer as with no credit. 0 turns the guard off.
  // the live model test spends real credit; it runs only with this set (src/modules/studio/__tests__/claude-live.test.ts)
  CLAUDE_LIVE_TEST: z.enum(["true", "false"]).default("false").transform((v) => v === "true"),
  E2B_LIVE_TEST: z.enum(["true", "false"]).default("false").transform((v) => v === "true"), // e2b-live.test.ts against E2B itself
  ENGINE_DAILY_TOKENS: z.coerce.number().int().min(0).default(5_000_000),
  ENGINE_PRICE_IN_MICRO: z.coerce.number().default(0),
  ENGINE_PRICE_OUT_MICRO: z.coerce.number().default(0),
  RAIL_FIAT: z.enum(["stripe", "manual"]).default("manual"),
  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),
  RAIL_CRYPTO: z.enum(["usdc", "off"]).default("usdc"),
  USDC_TREASURY_ADDRESS: z.string().max(80).optional(),
  // the USDC escrow on Arbitrum (ADR-016, contracts/): on when ESCROW_CONTRACT is set; otherwise USDC stays the operator-confirmed rail
  ESCROW_CHAIN_ID: z.coerce.number().int().refine((n) => n === 421614 || n === 42161, "Arbitrum Sepolia (421614) or Arbitrum One (42161)").default(421614),
  ESCROW_RPC_URL: z.string().url().default("https://sepolia-rollup.arbitrum.io/rpc"),
  ESCROW_EXPLORER: z.string().url().default("https://sepolia.arbiscan.io"),
  ESCROW_CONTRACT: z.string().regex(ADDRESS).optional(),
  ESCROW_TOKEN: z.string().regex(ADDRESS).optional(),
  /** Pantara's agent key: signs the terms a payer funds and settles deals between their two wallets; it can send money nowhere else */
  ESCROW_AGENT_KEY: z.string().transform(hexKey).pipe(z.string().regex(PRIVATE_KEY)).optional(),
  /** /faucet: a testnet wallet holding test ETH and Pantara Test USDC; never on Arbitrum One (read() refuses it) */
  FAUCET_PRIVATE_KEY: z.string().transform(hexKey).pipe(z.string().regex(PRIVATE_KEY)).optional(),
  FAUCET_USDC: z.coerce.number().int().min(1).max(100_000).default(1000),
  FAUCET_ETH: z.string().regex(/^0\.\d{1,6}$/).default("0.001"),
  /** Runs src/modules/money/__tests__/escrow-live.test.ts against the deployed escrow on Arbitrum Sepolia; every other test is offline */
  ESCROW_LIVE_TEST: z.enum(["true", "false"]).default("false").transform((v) => v === "true"),
  // "Continue with …" (core/ports/login.ts): a provider shows on /enter and /join only when both of its values are set
  GOOGLE_CLIENT_ID: z.string().max(300).optional(),
  GOOGLE_CLIENT_SECRET: z.string().max(300).optional(),
  // reading a member's inbox (gmail.readonly) is a restricted scope: Google's yearly security assessment first. Off, the Studio connector
  // asks only to send mail the member confirms (client checklist 2026-12-14: "start with sending emails only, add reading the inbox later")
  GOOGLE_GMAIL_READ: z.enum(["true", "false"]).default("false").transform((v) => v === "true"),
  // the Studio's Telegram (core/ports/telegram.ts): Pantara's bot, made in @BotFather with Business Mode on; the secret is the webhook's
  // X-Telegram-Bot-Api-Secret-Token, set by `npm run telegram:webhook`. Shown only once "telegram" is on in core/features.ts
  TELEGRAM_BOT_TOKEN: z.string().regex(/^\d{3,20}:[A-Za-z0-9_-]{20,100}$/).optional(),
  TELEGRAM_BOT_USERNAME: z.string().regex(/^[A-Za-z0-9_]{5,64}$/).optional(),
  TELEGRAM_WEBHOOK_SECRET: z.string().regex(/^[A-Za-z0-9_-]{24,256}$/).optional(),
  // the Studio's X (core/ports/x.ts): the OAuth 2.0 Client ID and Client Secret of Pantara's X app (Web App, confidential client), with
  // <APP_URL>/api/connectors/x/callback as its callback. Not the API Key and Secret (OAuth 1.0a). Shown only once "x" is on in core/features.ts
  X_CLIENT_ID: z.string().max(300).optional(),
  X_CLIENT_SECRET: z.string().max(300).optional(),
  // the Studio's WhatsApp (core/ports/whatsapp.ts): Pantara's Meta app (a Tech Provider, with WhatsApp and Facebook Login for Business), the
  // Embedded Signup configuration's id, and any long random token typed again in the app's webhook settings. Shown only once "whatsapp" is on
  META_APP_ID: z.string().regex(/^\d{5,30}$/).optional(),
  META_APP_SECRET: z.string().regex(/^[a-f0-9]{32}$/).optional(),
  WHATSAPP_CONFIG_ID: z.string().regex(/^\d{5,30}$/).optional(),
  WHATSAPP_VERIFY_TOKEN: z.string().regex(/^[A-Za-z0-9_-]{24,256}$/).optional(),
  MICROSOFT_CLIENT_ID: z.string().max(300).optional(),
  MICROSOFT_CLIENT_SECRET: z.string().max(300).optional(),
  MICROSOFT_TENANT: z.string().regex(/^[A-Za-z0-9.-]{1,100}$/).default("common"), // "common": work, school and personal accounts
  LINKEDIN_CLIENT_ID: z.string().max(300).optional(),
  LINKEDIN_CLIENT_SECRET: z.string().max(300).optional(),
  /** A stand-in provider for the journeys, never on a host: env() refuses it outside APP_ENV=test, or local on localhost. */
  LOGIN_TEST_PROVIDER: z.enum(["true", "false"]).default("false").transform((v) => v === "true"),
  IDENTITY_ADAPTER: z.enum(["manual", "stripe"]).default("manual"), // stripe: Stripe Identity for the person check (Money Services doc, "Stripe Identity"); every other check stays manual
  INVITE_ONLY: z.enum(["true", "false"]).default("false").transform((v) => v === "true"),
  // While testing is open (Rohit 2026-10-27): every company on Free is moved to House, the caps and features of the top plan and its month's
  // credits, so testers reach everything. Turned off, nothing moves back by itself; `npm run open-access -- --close` returns them to Free.
  OPEN_ACCESS: z.enum(["true", "false"]).default("false").transform((v) => v === "true"),
  CRON_SECRET: z.string().min(8).default("local-cron-secret"),
  /** Which proxy may name the client address: vercel (x-vercel-id marks the request), forwarded (X-Forwarded-For, the rightmost entry, the one our proxy appended: Render and most proxies; review 2026-10-17 S6), off (none, local) */
  TRUST_PROXY: z.enum(["off", "vercel", "forwarded"]).default("off"),
  /** behind TRUST_PROXY=forwarded: the country header the edge in front sets (e.g. cf-ipcountry behind Cloudflare); unset, no country is read */
  COUNTRY_HEADER: z.string().regex(/^[a-z0-9-]{1,40}$/).optional(),
  LOG_LEVEL: z.enum(["trace", "debug", "info", "warn", "error"]).default("info"),
});

export type Env = z.infer<typeof envSchema>;

/** The adapters that put mail in an inbox; console and outbox only keep it. */
export const SENDING_ADAPTERS: Env["MAIL_ADAPTER"][] = ["resend", "gmail", "smtp"];
/** The Gmail login: GMAIL_USER, else the address in MAIL_FROM ("Pantara <pantara.team@gmail.com>"). */
export const gmailUser = (e: Pick<Env, "GMAIL_USER" | "MAIL_FROM">) => e.GMAIL_USER || /<([^<>\s]+@[^<>\s]+)>|^([^<>\s]+@[^<>\s]+)$/.exec(e.MAIL_FROM.trim())?.slice(1).find(Boolean);

const REQUIRED_IN_PRODUCTION: (keyof Env)[] = [
  "APP_KEY", "DATABASE_URL", "DATABASE_URL_UNPOOLED", "MAIL_ADAPTER", "MAIL_FROM", "SUPPORT_EMAIL",
  "STORAGE_ADAPTER", "ENGINE_ADAPTER", "RAIL_FIAT", "IDENTITY_ADAPTER", "CRON_SECRET",
];

function read(): Env {
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const names = parsed.error.issues.map((i) => i.path.join(".")).join(", ");
    throw new Error(`environment is invalid: ${names}`);
  }
  const env = parsed.data;
  if (env.APP_ENV === "production") {
    const missing = REQUIRED_IN_PRODUCTION.filter((k) => process.env[k] === undefined);
    if (missing.length) throw new Error(`production is missing: ${missing.join(", ")}`);
    if (env.MAIL_ADAPTER === "console") throw new Error("MAIL_ADAPTER=console prints codes and addresses to the log; production needs resend, gmail or smtp");
    if (env.MAIL_ONLY.length) throw new Error("MAIL_ONLY holds back every other mail; production sends them all");
    if (env.STRIPE_SECRET_KEY?.startsWith("sk_test_")) throw new Error("STRIPE_SECRET_KEY is a test key in production");
  } else if (env.STRIPE_SECRET_KEY?.startsWith("sk_live_")) {
    throw new Error("STRIPE_SECRET_KEY is a live key outside production");
  }
  // APP_ENV defaults to "local", so a host that forgot it would pass that test alone: the address must be this machine too
  const onThisMachine = /^http:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?(\/|$)/i.test(env.APP_URL);
  if (env.LOGIN_TEST_PROVIDER && !(env.APP_ENV === "test" || (env.APP_ENV === "local" && onThisMachine))) throw new Error("LOGIN_TEST_PROVIDER signs anyone in as any address; it runs only in test, or local on localhost");
  if (env.ANTHROPIC_BASE_URL && !/^https:\/\/openrouter\.ai\/api\/?$/.test(env.ANTHROPIC_BASE_URL) && !(env.APP_ENV === "local" && onThisMachine)) throw new Error("ANTHROPIC_BASE_URL sends every prompt and the key to another server; only OpenRouter runs on a host, anything else only local on localhost");
  // a mail adapter without its login would fail every send in the outbox, out of sight: refuse to start instead
  if (env.MAIL_ADAPTER === "smtp" && !(env.SMTP_USER && env.SMTP_PASS)) throw new Error("MAIL_ADAPTER=smtp needs SMTP_USER and SMTP_PASS");
  if (env.MAIL_ADAPTER === "gmail" && !(env.GMAIL_PSW && gmailUser(env))) throw new Error("MAIL_ADAPTER=gmail needs GMAIL_PSW, and GMAIL_USER or an address in MAIL_FROM");
  if (env.MAIL_ADAPTER === "resend" && !env.RESEND_API_KEY) throw new Error("MAIL_ADAPTER=resend needs RESEND_API_KEY");
  if (env.MAIL_ONLY.length && !SENDING_ADAPTERS.includes(env.MAIL_ADAPTER)) throw new Error("MAIL_ONLY picks kinds to send for real; it needs MAIL_ADAPTER=gmail, smtp or resend");
  // the card rail without a key would refuse every funding with a generic fault (design/22 E4): refuse to start instead
  if (env.RAIL_FIAT === "stripe" && !env.STRIPE_SECRET_KEY) throw new Error("RAIL_FIAT=stripe needs STRIPE_SECRET_KEY");
  if (env.IDENTITY_ADAPTER === "stripe" && (!env.STRIPE_SECRET_KEY || !env.STRIPE_WEBHOOK_SECRET)) throw new Error("IDENTITY_ADAPTER=stripe needs STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET (the result comes by webhook)");
  // half an escrow would take money it cannot settle: the contract, its token and the agent key come together
  if (env.ESCROW_CONTRACT && (!env.ESCROW_TOKEN || !env.ESCROW_AGENT_KEY)) throw new Error("ESCROW_CONTRACT needs ESCROW_TOKEN and ESCROW_AGENT_KEY");
  if (env.FAUCET_PRIVATE_KEY && env.ESCROW_CHAIN_ID === 42161) throw new Error("FAUCET_PRIVATE_KEY gives money away: it runs only on Arbitrum Sepolia");
  return env;
}

let cached: Env | null = null;
export function env(): Env {
  if (!cached) cached = read();
  return cached;
}

/** Which host settings are present, by name only (for /ops/settings). */
export function settingsPresence(): { name: string; present: boolean; required: boolean }[] {
  return (Object.keys(envSchema.shape) as (keyof Env)[]).map((name) => ({
    name,
    present: process.env[name] !== undefined && process.env[name] !== "",
    required: REQUIRED_IN_PRODUCTION.includes(name),
  }));
}

/** A development build (next dev): fast refresh evaluates code, so the CSP allows 'unsafe-eval' there and nowhere else (src/proxy.ts). */
export const isDevBuild = process.env.NODE_ENV !== "production";

/** test-only: forget the cached environment */
export function _resetEnvForTests() { cached = null; }
