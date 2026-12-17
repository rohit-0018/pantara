// The decision engine port (design/09). Adapters: rules (deterministic floor), claude (model), later jev.
// The wrapper meters every call: credits quoted and debited, an engine_calls row, a refund when nothing was answered.
import type { Doc } from "../documents";
import { createHash } from "node:crypto";
import { sql } from "kysely";
import { db, beside, tx as runTx, type Tx, type Db } from "../db/client";
import { env } from "../env";
import { uuidv7 } from "../ids";
import { log } from "../log";
import { Refused } from "../errors";
import { weighed } from "../engine/model-pick";
import { companyKey, withKey, hasOwnKey, modelKey } from "../engine/keys";

/** One job of a cut (design/19): the same shape from a template, from the model and in a plan. scope, criteria and phase are what
 * the SPEC asks a decomposition to carry (§The Studio · 2, 6); a row without them gets the plan's defaults. */
/** A test the rows after it wait on (client feedback 2026-11-29, "kill gates"): what is counted, and the figure that says go. */
export type Gate = { measure: string; pass: string };
export type CutRow = { seq: number; /** a cheap test of demand the costly rows after it wait on */ gate?: Gate; typeCode: string; field: string; title: string; /** the full working title the rules and Pantara AI read; title is the short one shown (call 2026-12-07) */ workTitle?: string; dependsOn: number[]; gap?: boolean; scope?: string; criteria?: string[]; phase?: "ground" | "build" | "verify" | "ship";
  /** Pantara AI could make it (design/19 §AI and capital rows); hours and weeks are the model's estimate, null when unsaid */ ai?: { kind: string; what: string | null; aiHours: number | null; marketWeeks: number | null }; capital?: "equity" | "raise"; /** good to have, not needed for the goal (call 2026-11-26, 07:02) */ optional?: boolean;
  /** the model's price for it in minor units, and the url it rests on (null: the model's own estimate); settled work replaces it */ estimate?: { minor: string; source: string | null };
  /** why this job is in the plan (QA 2026-11-14) */ from?: CutReason[] };
/** One choice of a template's question: the first choice is the template as written; another drops rows (by the template's seq) or adds rows. */
export type Choice = { value: string; label: string; drop?: number[]; add?: CutRow[] };
/** What a template asks before it fits a member's work (client call 2026-10-19, item 34). `multi`: several choices may be picked (what the
 *  member already has), each dropping its own rows; its first choice (nothing) stands alone. `why`: one line on why it changes the plan. */
export type Question = { id: string; ask: string; options: Choice[]; multi?: boolean; why?: string };
/** A member's answers to a template's questions: a choice's value, or several for a multi question (design/32). */
export type Answers = Record<string, string | string[]>;
export type CutTemplate = { label: string; title: string; field: string; matches: string[]; rows: CutRow[]; source: string; confidence: number; questions?: Question[] };
export type Registry = { code: string; field: string; name: string; active: boolean }[];

/** One question the Studio asked and what the member said, collected by the server, never by the model (QA 2026-11-14). */
export type BriefItem = { q: string; a: string; state: "answered" | "unknown" | "skipped"; /** options shown and not picked: declined (QA 2026-11-14) */ offered?: string[] };
/** Why a job is in the plan: an answer the member gave (its 1-based place in the brief), an assumption the cut made, or the goal's own words. */
export type CutReason = { source: "answer" | "assumption" | "goal"; answer: number; text: string };
/** What a plan rests on: each answer and what it changed, each assumption and how to change it, and what was left out and why. */
export type CutBasis = { summary: string; answers: { answer: number; effect: string; rows: number[] }[]; assumptions: { about: string; assumed: string; change: string; rows: number[] }[]; leftOut: { what: string; because: string }[] };
export type DecomposeRequest = { objective: string; /** the questions asked and the member's answers, verbatim */ brief?: BriefItem[]; /** the label of a trade the member picked to start from */ start?: string; /** the member's own budget for the work */ budget?: { amount: number; currency: string }; /** the currency estimates are written in */ currency?: string; /** the most jobs the company's plan takes from one brief */ maxRows?: number; /** market facts the conversation searched, each with its source (client call 2026-11-07) */ facts?: string; registry: Registry; templates: CutTemplate[]; /** the open fields by name: a refusal names them, and the model may place work with no type in one (26 C-5) */ fields?: { id: string; name: string }[]; /** the member's pick from ENGINE_MODEL_CHOICES */ model?: string; signal?: AbortSignal };
/** A cut's start-up money (Checklist 28): figures as plain amounts in the cut's currency, each with the url it came from, or none when
 *  assumed. Read into the plan's economics by studio/startup. */
export type CutStartUp = { item: string | null; figures: { key: string; value: string; source: string | null }[]; /** months a business like this usually takes to pay for itself (Checklist 30) */ usual?: { low: number; high: number; source: string | null } | null };
export type DecomposeResult =
  | { outcome: "answered"; path: "template" | "model"; from: string; confidence: number; rows: CutRow[]; usage?: Usage; /** the template it was cut from, when it was */ label?: string; /** a model cut: why this many jobs, and what it assumed when the objective said too little (client 2026-11-04) */ why?: string; assumed?: string; /** what the plan rests on: answers, assumptions, what was left out */ basis?: CutBasis; /** the start-up money, for a business that sells (Checklist 28) */ startUp?: CutStartUp }
  | { outcome: "refused"; reason: string; wouldPass: string; usage?: Usage }
  | { outcome: "error"; usage?: Usage; /** why nothing came back: the answer was cut off, could not be read, or the model is out of reach */ reason?: "cut-off" | "unreadable" | "model-out" };
export type Usage = { inputTokens: number; outputTokens: number; model: string; /** the first step's whole input, cached or not: how full the context was */ context?: number };

export type Source = { table: string; id: string; label: string; href: string };
export type ToolCall = (name: string, input: Record<string, unknown>) => Promise<{ text: string; sources: Source[]; rows: number; thin: boolean; /** the read drew a chart beside the answer (design/09 §Charts) */ chart?: unknown } | null>;
/** What a model reads after a read that drew a chart: the member sees the bars, so the words lead with what they mean. Only a model reads it;
 *  the rules engine says a tool's text as it is, so the note is never in the text itself. */
export const CHART_NOTE = " (These figures are drawn as a chart beside your answer: say what they mean in a sentence or two, the headline figure included, and do not list every bar again.)";
export const forModel = (r: { text: string; thin?: boolean; chart?: unknown }) => (r.chart && !r.thin ? `${r.text}${CHART_NOTE}` : r.text);
export type AnswerRequest = { question: string; screen?: string | null; history: { role: "member" | "assistant"; body: string; sources?: Source[] }[]; tools: { name: string; description: string; input_schema: Record<string, unknown> }[]; call: ToolCall; signal?: AbortSignal };
export type AnswerResult =
  | { outcome: "answered"; text: string; sources: Source[]; usage?: Usage }
  | { outcome: "refused"; reason: string; usage?: Usage };

/** One job drafted from a description (SPEC §The assistant · 7, design/09 draftJob): the open fields and their job types are the only
 *  words it may answer in; it never prices. */
export type DraftRequest = { brief: string; fields: { id: string; name: string; gloss?: string | null }[]; types: { code: string; field: string; name: string }[]; signal?: AbortSignal };
export type JobDraft = { title: string; fieldId: string; typeCode?: string; description: string; criteria: string[] };
export type DraftResult =
  | { outcome: "answered"; draft: JobDraft; by: "model" | "rules"; usage?: Usage }
  | { outcome: "refused"; reason: string; usage?: Usage };

/** One turn of the Studio's conversation (design/29): the model talks, calls tools (each one the agent's catalogue answers), and streams its
 *  words as they come. `call` returns what the model reads back; the agent loop, not the adapter, decides what a tool does. */
/** A tool result that carries a document or image block beside its words (Messages API tool_result content). */
export type ToolReply = { text: string; blocks: Record<string, unknown>[] };
export type ConverseRequest = {
  system: string; /** the first characters of `system` that stay the same turn to turn, kept in the model's cache */ staticChars?: number; history: { role: "member" | "assistant"; body: string }[]; message: string;
  tools: { name: string; description: string; input_schema: Record<string, unknown> }[];
  call: (name: string, input: Record<string, unknown>) => Promise<string>;
  /** content blocks the call just made wants beside its words (a kept PDF or image handed back, design/31 G4), taken once */
  takeBlocks?: () => Record<string, unknown>[];
  onText: (delta: string) => void; /** a tool call has begun: its input may take a while to write */ onTool?: (name: string) => void; signal?: AbortSignal; maxRounds?: number;
  /** pages the reply cited from a web search, each as a source with href = its url */ onSources?: (sources: Source[]) => void;
  /** files attached to this one message (core/documents): read with it, never kept */ documents?: Doc[];
  /** the member's pick from ENGINE_MODEL_CHOICES (core/engine/models) */ model?: string;
  /** reasoning effort, sent as output_config.effort (OpenRouter: reasoning.effort); unset, the model's default */ effort?: "max" | "xhigh" | "high" | "medium" | "low";
  /** true while the turn has shown the member nothing (no words, card or panel): a silent end is then nudged once */ blank?: () => boolean;
};
export type ConverseResult = { outcome: "answered"; text: string; usage?: Usage } | { outcome: "refused" | "error"; reason: string; usage?: Usage };

/** One plan row done by Pantara AI (client call 2026-11-07, P12): a markdown deliverable, and an SVG drawing when it is visual; never priced. */
export type WorkRequest = { objective: string; title: string; /** the project's venture brief, as briefText writes it (design/39) */ venture?: string; /** the project owner's standing instructions for Pantara AI (0134) */ instructions?: string; what: string | null; scope: string | null; criteria: string[]; visual: boolean; signal?: AbortSignal;
  /** what the business told Pantara to remember about its look, for a site (owner 2026-12-02) */ look?: string[];
  /** a clickable HTML preview of a website or app, for the developer who builds it (user decision 2026-11-08), or the business's own website */ site?: boolean | "website";
  /** the model that makes it, when not the engine's own */ model?: string;
  /** a visual piece that is a picture (a poster, a banner), not a mark and its guide */ picture?: boolean;
  /** a new logo: how many directions to draw, 1 to 5; left out, three (call 2026-11-26, 17:39) */ versions?: number;
  /** the real names to brand with, when there are any (client feedback 2026-11-08) */ company?: string | null; project?: string | null;
  /** a change to a piece already made: the member's words and the version it starts from */ change?: { ask: string; size: ChangeSize; body: string; svg: string | null; meta: unknown; html?: string | null; /** files the business attached to the change (call 2026-11-26, 19:06) */ files?: import("../documents").Doc[] };
  /** the drawing alone, again, for a visual piece whose first answer had none that could be kept */ redraw?: { meta: unknown; body: string };
  /** the brand and pieces already made for the business, for this one to match (Studio as Claude, 2026-11-26) */ brand?: unknown; made?: { title: string; excerpt: string }[];
  /** a text piece that is also handed over as this kind of file (Studio as Claude, 2026-11-26) */ office?: "docx" | "xlsx" | "pptx";
  /** code Pantara AI writes, every file whole with its tests (client 2026-11-30) */ code?: boolean;
  /** social posts, each under its own heading for the ready-to-post check (core/engine/posts.ts; call 2026-12-07) */ posts?: boolean;
  /** changes the business asked for on its earlier pieces of this kind, newest first (studio/corrections-queries; call 2026-12-07) */ corrections?: string[];
  /** tools the piece may use while it works, beside web search (design/31 G6): read a page in full; text pieces only */ tools?: { specs: { name: string; description: string; input_schema: Record<string, unknown> }[]; call: (name: string, input: Record<string, unknown>) => Promise<string> };
  /** the words written so far, while the piece is made, for the panel beside the chat (Studio as Claude, 2026-11-26) */ onText?: (sofar: string) => void };
export type WorkResult =
  | { outcome: "answered"; title: string; body: string; svg: string | null; sources: Source[]; usage?: Usage; /** a visual piece's parts: name, tagline, palette, type */ meta?: unknown; /** a website preview's page */ html?: string | null; /** the file spec of a piece asked for as a file */ office?: unknown }
  | { outcome: "refused" | "error"; reason: string; usage?: Usage };
/** How big a requested change is, and so its price: a tweak, a bigger change, or a remake at the full price. */
export type ChangeSize = "small" | "big" | "remake";
/** GEO spec §14 recommendation strength, §15.14 tone. */
export type Strength = "primary_recommendation" | "strong_recommendation" | "alternative" | "neutral_information" | "caution" | "negative_recommendation" | "not_recommended" | "not_applicable";
export type Tone = "positive" | "mixed_positive" | "neutral" | "mixed_negative" | "negative" | "not_applicable" | "uncertain";
export type AssessItem = { brandId: string; present: boolean; rank: number | null; strength: Strength; brandTone: Tone; recTone: Tone; evidence: string };
export type AssessClaim = { topic: string; claim: string; evidence: string; accuracy: string };
export type AssessRequest = { prompt: string; answer: string; brands: { id: string; name: string; aliases: string[] }[]; /** the business's own facts, to check claims against (GEO spec §21) */ facts?: string | null; /** whose claims to read */ targetId?: string | null; signal?: AbortSignal };
export type AssessResult = { outcome: "answered"; items: AssessItem[]; claims?: AssessClaim[]; version: string; usage?: Usage } | { outcome: "refused" | "error"; reason: string; usage?: Usage };
export type SizeRequest = { ask: string; title: string; visual: boolean; signal?: AbortSignal };
export type SizeResult = { size: ChangeSize; why: string; usage?: Usage };
/** The free check before a first run (user decision 2026-11-08): whether Pantara AI can make the row, exactly what it hands over, and its size. */
export type ScopeRequest = { objective: string; title: string; what: string | null; scope: string | null; criteria: string[]; form: "text" | "visual" | "site"; /** the business's own finished website, not a preview for a developer */ website?: boolean; /** code, written whole with its tests */ code?: boolean; signal?: AbortSignal };
export type ScopeResult = { can: boolean; delivers: string; size: "small" | "standard" | "large"; why: string; usage?: Usage };

/** One AI answer collected as evidence (GEO spec §9): the prompt as a customer asks it, on one model's API with web search. */
export type ObserveRequest = { model: string; prompt: string; signal?: AbortSignal };
export type ObserveResult =
  | { outcome: "answered"; text: string; citations: { url: string; title: string | null }[]; retrieved: { url: string; title: string | null }[]; raw: unknown; usage?: Usage }
  | { outcome: "refused" | "error"; reason: string; usage?: Usage };

export interface DecisionEngine {
  name: "rules" | "claude" | "jev";
  /** An adapter without it does no AI work: the act refuses before any credit is taken. */
  work?(req: WorkRequest): Promise<WorkResult>;
  /** An adapter without it sizes a change by the rules (core/engine/work.ts sizeByRules). */
  sizeChange?(req: SizeRequest): Promise<SizeResult>;
  /** An adapter without it scopes a first run by the rules (core/engine/work.ts scopeByRules). */
  scopeWork?(req: ScopeRequest): Promise<ScopeResult>;
  /** An adapter without it has the agent's own floor answer (modules/agent/loop.ts): no model, the same tools. */
  converse?(req: ConverseRequest): Promise<ConverseResult>;
  decompose(req: DecomposeRequest): Promise<DecomposeResult>;
  answer(req: AnswerRequest): Promise<AnswerResult>;
  /** An adapter without it drafts through the rules (core/engine/draft.ts). */
  draftJob?(req: DraftRequest): Promise<DraftResult>;
  /** An adapter without it collects no AI answers: seo.runAnswers refuses before any credit is taken. */
  observe?(req: ObserveRequest): Promise<ObserveResult>;
  /** The answer classifier (GEO spec §32 layer 2); without it an answer is read by rules only and recommendation figures are not tested. */
  assess?(req: AssessRequest): Promise<AssessResult>;
  /** Customer questions to track, suggested (GEO G9); without it nothing is suggested. */
  suggestPrompts?(req: { business: string; site: string | null; facts: string | null; market: string | null; competitors: string[]; existing: string[]; signal?: AbortSignal }): Promise<{ ok: true; ideas: { text: string; topic: string; funnel: string; branded: boolean }[]; usage: Usage } | { ok: false; reason: string }>;
  /** A first message to a contact (design/42 C7); without it the rules write a plain one. */
  draftOutreach?(req: import("../engine/draft-outreach").OutreachRequest): Promise<import("../engine/draft-outreach").OutreachResult>;
  /** A business's own words filed under the nearest industry (0166); without it the rules file them (core/industries). */
  fileWords?(req: import("../engine/sign-up").FileWordsRequest): Promise<import("../engine/sign-up").FileWordsResult>;
  /** A work card drafted from the public pages a person linked (0166); without it the rules draft it (modules/accounts/links). */
  draftCard?(req: import("../engine/sign-up").DraftCardRequest): Promise<import("../engine/sign-up").DraftCardResult>;
}

let override: DecisionEngine | null = null;
export function setEngineForTests(e: DecisionEngine | null) { override = e; }

export async function engine(): Promise<DecisionEngine> {
  if (override) return override;
  if (env().ENGINE_ADAPTER === "claude") return (await import("../engine/claude")).claudeEngine;
  return (await import("../engine/rules")).rulesEngine;
}

/** A model answers for this company (it may still be out of reach): for checks outside metered(), where modelKey() sees only Pantara's key (user 2026-11-17). */
export async function modelOnFor(companyId: string | null | undefined): Promise<boolean> {
  return (await engine()).name === "claude" && (!!modelKey() || (!!companyId && (await hasOwnKey(db(), companyId))));
}

/** `price`: what the call would have cost, so a refusal can say no credit was taken. */
export type Metered<T> = { result: T; callId: string; credits: number; balance: number; price: number; /** it ran on the company's own model key */ own: boolean };

/** The plan's credits given once in a company's life (Free's 50 "to try", Plans p1), if never given before: reason `grant:once`, which the
 *  month's sums (`grant:YYYY-MM…`) never count, so a move down never takes it back. */
async function onceGrant(tx: Tx, companyId: string): Promise<void> {
  const plan = await tx.selectFrom("companies").innerJoin("plans", "plans.code", "companies.plan").select("plans.credits_once").where("companies.id", "=", companyId).executeTakeFirst();
  const n = plan?.credits_once ?? 0;
  if (n <= 0) return;
  const had = await tx.selectFrom("credit_ledger").select("id").where("company_id", "=", companyId).where("reason", "=", "grant:once").executeTakeFirst();
  if (had) return;
  const sum = await sql<{ bal: number }>`select coalesce(sum(delta), 0)::int as bal from credit_ledger where company_id = ${companyId}`.execute(tx);
  await tx.insertInto("credit_ledger").values({ id: uuidv7(), company_id: companyId, delta: n, balance_after: (sum.rows[0]?.bal ?? 0) + n, reason: "grant:once" }).execute();
}

/** Monthly grant if this month has none yet (and the plan's once-in-a-life credits, if never given), then the balance. */
export async function creditBalance(tx: Tx, companyId: string): Promise<number> {
  const month = new Date().toISOString().slice(0, 7);
  await onceGrant(tx, companyId);
  const granted = await tx.selectFrom("credit_ledger").select("id").where("company_id", "=", companyId).where("reason", "=", `grant:${month}`).executeTakeFirst();
  if (!granted) {
    const plan = await tx.selectFrom("companies").innerJoin("plans", "plans.code", "companies.plan").select("plans.credits_monthly").where("companies.id", "=", companyId).executeTakeFirst();
    // the running balance is the sum of the ledger, never the newest row's: two rows can share a timestamp (verify N4)
    const sum = await sql<{ bal: number }>`select coalesce(sum(delta), 0)::int as bal from credit_ledger where company_id = ${companyId}`.execute(tx);
    const grant = plan?.credits_monthly ?? 0;
    await tx.insertInto("credit_ledger").values({ id: uuidv7(), company_id: companyId, delta: grant, balance_after: (sum.rows[0]?.bal ?? 0) + grant, reason: `grant:${month}` }).execute();
  }
  const r = await sql<{ bal: number }>`select coalesce(sum(delta), 0)::int as bal from credit_ledger where company_id = ${companyId}`.execute(tx);
  return r.rows[0]?.bal ?? 0;
}

/** A company moving down to a plan with a smaller monthly grant gives back what this month granted above it, never more than it still holds:
 *  Operator's 1000 spent down to 998, then back on Free (0 a month), leaves only what was held before this month, not 998 (25 T-24). The month's grants are summed
 *  from the ledger (the base grant and any upgrade top-up); the same lock as the top-up, so a model call cannot interleave. */
export async function settleCreditsToPlan(tx: Tx, companyId: string, planCode: string): Promise<number> {
  await sql`select pg_advisory_xact_lock(hashtext(${companyId}))`.execute(tx);
  const month = new Date().toISOString().slice(0, 7);
  const plan = await tx.selectFrom("plans").select("credits_monthly").where("code", "=", planCode).executeTakeFirstOrThrow();
  const grants = await tx.selectFrom("credit_ledger").select((eb) => eb.fn.coalesce(eb.fn.sum<number>("delta"), eb.lit(0)).as("n")).where("company_id", "=", companyId).where((eb) => eb.or([eb("reason", "like", `grant:${month}%`), eb("reason", "like", `settle:${month}%`)])).executeTakeFirstOrThrow();
  const sum = await sql<{ bal: number }>`select coalesce(sum(delta), 0)::int as bal from credit_ledger where company_id = ${companyId}`.execute(tx);
  const bal = sum.rows[0]?.bal ?? 0;
  const back = Math.min(Math.max(0, Number(grants.n) - plan.credits_monthly), Math.max(0, bal));
  if (back > 0) await tx.insertInto("credit_ledger").values({ id: uuidv7(), company_id: companyId, delta: -back, balance_after: bal - back, reason: `settle:${month}:${planCode}` }).execute();
  return bal - back;
}

/** A move up mid-month tops the month up to the new plan's grant: what this month already granted is counted, never granted twice, net of
 *  anything given back on a move down (settle:, 25 T-24). Under the lock metered() takes, so a model call cannot write a second grant. */
export async function topUpCreditsToPlan(tx: Tx, companyId: string, planCode: string): Promise<void> {
  await sql`select pg_advisory_xact_lock(hashtext(${companyId}))`.execute(tx);
  await creditBalance(tx, companyId); // writes this month's grant on the old plan if none yet (and Free's once-in-a-life credits, if never given)
  const month = new Date().toISOString().slice(0, 7);
  const plan = await tx.selectFrom("plans").select("credits_monthly").where("code", "=", planCode).executeTakeFirstOrThrow();
  const grants = await tx.selectFrom("credit_ledger").select((eb) => eb.fn.coalesce(eb.fn.sum<number>("delta"), eb.lit(0)).as("n")).where("company_id", "=", companyId).where((eb) => eb.or([eb("reason", "like", `grant:${month}%`), eb("reason", "like", `settle:${month}%`)])).executeTakeFirstOrThrow();
  const topUp = plan.credits_monthly - Number(grants.n);
  if (topUp <= 0) return;
  const sum = await sql<{ bal: number }>`select coalesce(sum(delta), 0)::int as bal from credit_ledger where company_id = ${companyId}`.execute(tx); // the ledger's sum, never the newest row's
  await tx.insertInto("credit_ledger").values({ id: uuidv7(), company_id: companyId, delta: topUp, balance_after: (sum.rows[0]?.bal ?? 0) + topUp, reason: `grant:${month}:${planCode}` }).execute();
}

/** What a company has to spend this month, read-only: the ledger plus the grant the first metered call will write. */
export async function creditsAvailable(q: Tx | Db, companyId: string): Promise<number> {
  const month = new Date().toISOString().slice(0, 7);
  const [granted, once, plan, bal] = await Promise.all([
    q.selectFrom("credit_ledger").select("id").where("company_id", "=", companyId).where("reason", "=", `grant:${month}`).executeTakeFirst(),
    q.selectFrom("credit_ledger").select("id").where("company_id", "=", companyId).where("reason", "=", "grant:once").executeTakeFirst(),
    q.selectFrom("companies").innerJoin("plans", "plans.code", "companies.plan").select(["plans.credits_monthly", "plans.credits_once"]).where("companies.id", "=", companyId).executeTakeFirst(),
    sql<{ bal: number }>`select coalesce(sum(delta), 0)::int as bal from credit_ledger where company_id = ${companyId}`.execute(q),
  ]);
  return (bal.rows[0]?.bal ?? 0) + (granted ? 0 : plan?.credits_monthly ?? 0) + (once ? 0 : plan?.credits_once ?? 0);
}

export async function creditPrice(tx: Tx | Db, kind: string): Promise<number> {
  const r = await tx.selectFrom("credit_prices").select("credits").where("kind", "=", kind).executeTakeFirst();
  return r?.credits ?? 0;
}

export const ownKeyPays = async (q: Tx | Db, companyId: string): Promise<boolean> => (await engine()).name === "claude" && (await hasOwnKey(q, companyId));
/** Nothing when its own model key pays, as metered() charges (user 2026-11-17). */
export const priceFor = async (q: Tx | Db, companyId: string, kind: string): Promise<number> => ((await ownKeyPays(q, companyId)) ? 0 : creditPrice(q, kind));

/** Quote → debit → call with a timeout → engine_calls row → refund unless answered.
 *  Runs in its own transactions, outside the calling act's: a refusal rolls the act back but the provenance and the credits stay. */
export async function metered<T extends { outcome: "answered" | "refused" | "error"; usage?: Usage }>(
  who: { companyId: string; personId: string }, kind: string, input: unknown, call: (signal: AbortSignal) => Promise<T>, timeoutMs = 25_000, /** credit weight (core/engine/models) */ times = 1,
  /** the key it was quoted on: "own" is refused without one, "pantara" never uses one (review 2026-11-17) */ keyFrom?: "own" | "pantara",
): Promise<Metered<T>> {
  const callId = uuidv7();
  const own = keyFrom !== "pantara" && (await engine()).name === "claude" ? await beside(() => companyKey(who.companyId)) : null;
  if (keyFrom === "own" && !own) throw new Refused("This was priced at no credits on your company's own model key, and that key is gone or cannot be read now, so nothing was made and nothing was charged. Ask again to see its price now.", "own-key-gone");
  const weight = own ? 0 : times; // the company's own key pays the model, so no Pantara credit is taken (Jamie 2026-11-16; user 2026-11-17)
  const { price, balance, spendId } = await beside(() => runTx(async (tx) => {
    await sql`select pg_advisory_xact_lock(hashtext(${who.companyId}))`.execute(tx); // concurrent asks cannot overdraw
    const price = weighed(await creditPrice(tx, kind), weight); // the same rounding as the shown price (core/engine/model-pick)
    const balance = await creditBalance(tx, who.companyId);
    if (balance < price) throw new Refused(`You have ${balance} credit${balance === 1 ? "" : "s"}; this costs ${price}. Credits renew monthly with your plan, and a bigger plan has more.`, "no-credits", { href: "/premium#credits" });
    const spendId = price > 0 ? uuidv7() : null; // this call's own spend row: linked to its call by id, never by reason (26 Q-17)
    if (spendId) await tx.insertInto("credit_ledger").values({ id: spendId, company_id: who.companyId, delta: -price, balance_after: balance - price, reason: `spend:${kind}`, engine_call_id: null }).execute();
    return { price, balance, spendId };
  }));
  const ac = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  // the clock bounds the whole call, not only what listens to the signal: a lookup or a stalled body that ignores the abort is no longer
  // waited on, so a question cannot hang for minutes (25 T-18: an answer came after 116 s with nothing on screen to say it was working)
  const late = new Promise<never>((_, reject) => { timer = setTimeout(() => { ac.abort(); reject(new Error("timeout")); }, timeoutMs); });
  const started = Date.now();
  let result: T;
  try {
    const running = own ? withKey(own, () => call(ac.signal)) : call(ac.signal);
    running.catch(() => {}); // a call that loses the race and fails later is not an unhandled rejection
    result = await Promise.race([running, late]);
  } catch (e) {
    result = (ac.signal.aborted ? { outcome: "error", reason: "timeout" } : { outcome: "error" }) as T;
    log.error({ kind, err: String(e), timedOut: ac.signal.aborted }, "engine call failed");
  } finally { clearTimeout(timer); }
  const eng = override ?? (await engine());
  const said = (result as { owed?: unknown }).owed;
  const owed = result.outcome === "answered" && typeof said === "number" && Number.isInteger(said) && said >= 0 && said < price ? said : null;
  const usage = result.usage ?? { inputTokens: 0, outputTokens: 0, model: eng.name };
  const cost = BigInt(Math.round(usage.inputTokens * env().ENGINE_PRICE_IN_MICRO / 10000 + usage.outputTokens * env().ENGINE_PRICE_OUT_MICRO / 10000));
  const after = await beside(() => runTx(async (tx) => {
  await tx.insertInto("engine_calls").values({
    id: callId, company_id: who.companyId, person_id: who.personId, kind, adapter: usage.model === "rules" || usage.model === "templates" ? usage.model : own ? "own" /* the company's key: outside Pantara's day and cost */ : eng.name /* an adapter that answered without its model says so */, model: usage.model, input_hash: createHash("sha256").update(JSON.stringify(input)).digest("hex").slice(0, 32),
    input_tokens: usage.inputTokens, output_tokens: usage.outputTokens, cost_minor: own ? 0n : cost, latency_ms: Date.now() - started, outcome: result.outcome,
    refusal_reason: result.outcome === "refused" ? String((result as { reason?: string }).reason ?? "") : result.outcome === "error" ? ((result as { reason?: string }).reason === "timeout" ? "timed out" : "engine error") : null,
  }).execute();
  if (spendId) await tx.updateTable("credit_ledger").set({ engine_call_id: callId }).where("id", "=", spendId).execute();
  if (price > 0 && result.outcome !== "answered") {
    // the running balance from the ledger's sum under the company lock, not the one read before the call: other calls moved it since (26 Q-17)
    await sql`select pg_advisory_xact_lock(hashtext(${who.companyId}))`.execute(tx);
    const sum = await sql<{ bal: number }>`select coalesce(sum(delta), 0)::int as bal from credit_ledger where company_id = ${who.companyId}`.execute(tx);
    const now = (sum.rows[0]?.bal ?? 0) + price;
    await tx.insertInto("credit_ledger").values({ id: uuidv7(), company_id: who.companyId, delta: price, balance_after: now, reason: `refund:${kind}`, engine_call_id: callId }).execute();
    return now;
  }
  if (!price) return balance;
  // an answer that did less than it was priced for says what it owes (a Studio turn whose files the model never read owes a plain turn):
  // the rest goes back at once, in the same transaction, under the company lock
  const back = owed !== null ? price - owed : 0;
  if (back > 0) {
    await sql`select pg_advisory_xact_lock(hashtext(${who.companyId}))`.execute(tx);
    const was = await sql<{ bal: number }>`select coalesce(sum(delta), 0)::int as bal from credit_ledger where company_id = ${who.companyId}`.execute(tx);
    await tx.insertInto("credit_ledger").values({ id: uuidv7(), company_id: who.companyId, delta: back, balance_after: (was.rows[0]?.bal ?? 0) + back, reason: `refund:${kind}`, engine_call_id: callId }).execute();
  }
  const sum = await sql<{ bal: number }>`select coalesce(sum(delta), 0)::int as bal from credit_ledger where company_id = ${who.companyId}`.execute(tx);
  return sum.rows[0]?.bal ?? balance - price;
  }));
  return { result, callId, credits: result.outcome === "answered" ? price - Math.max(0, owed !== null ? price - owed : 0) : 0, balance: after, price, own: !!own };
}
