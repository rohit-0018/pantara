// Switches, not paywalls (Checklist 43, 44; design/49): anything that runs by itself is a switch, and every switch draws on the monthly
// credits of the company's plan. This is the kernel's half, because the background handlers that start a switch's run live in several
// modules (seo, projects, studio) and a module may not import another: the catalogue of kinds and their rough monthly credits, the
// company's standing against its allowance, the 80% warning (once a month), the top-up request or the pause after it, and the gate a
// handler asks before it starts a run. The gate is asked only before a run starts: a run already going always finishes and is charged.
import { sql } from "kysely";
import type { Tx, Db } from "./db/client";
import { tx as runTx, db } from "./db/client";
import { planFor } from "./plans";
import { creditsAvailable, ownKeyPays } from "./ports/engine";
import { notifyCompany } from "./notify";

export const SWITCH_KINDS = ["site_watch", "ai_answers", "rule", "repeating_plan", "daily_brief", "alerts", "act_within_limits"] as const;
export type SwitchKind = (typeof SWITCH_KINDS)[number];

/** Weeks in a month, on average: a weekly switch runs this often a month. */
export const WEEKS_A_MONTH = 52 / 12;
/** The share of the month's allowance used at which the owner is warned, and after which a top-up or the pause starts. */
export const WARN_AT = 0.8;

/** What one kind of switch is, in the owner's words, and what one run costs: the credit kinds it charges (credit_prices, as the code that
 *  runs it charges them) and how often it runs a month. `pieces` and `runs` are the defaults a caller's context can replace. */
export type SwitchSpec = {
  kind: SwitchKind; name: string; says: string;
  /** credit_prices kinds charged on one run, each once; empty: a run costs nothing */ pieces: string[];
  /** runs a month */ runs: number;
  /** background AI work the pause holds back; false: urgent or free, never paused */ pausable: boolean;
};

export const SWITCHES: Record<SwitchKind, SwitchSpec> = {
  // seo.watch: a weekly scan is made with credits 0 (scans are part of House, seo/acts/scan.ts); it reads the site, no AI model
  site_watch: { kind: "site_watch", name: "Website check every week", says: "Checks the website every week and tells you what changed.", pieces: [], runs: WEEKS_A_MONTH, pausable: false },
  // seo.weekly → startRun: each question on each AI assistant, each repeat, is one ai_visibility ask and, with the classifier, one reading
  ai_answers: { kind: "ai_answers", name: "AI answers every week", says: "Asks AI assistants your questions every week and counts how often they name you.", pieces: ["ai_visibility", "ai_visibility_assess"], runs: WEEKS_A_MONTH, pausable: true },
  // a Rule reads the weekly check that already ran (projects/events.ts): no model call of its own
  rule: { kind: "rule", name: "A Rule", says: "Reads the weekly checks and acts when a line is crossed.", pieces: [], runs: WEEKS_A_MONTH, pausable: false },
  // a repeating plan makes its Pantara AI pieces again each time (studio ai_work kinds); weekly by default, monthly with runs: 1
  repeating_plan: { kind: "repeating_plan", name: "A repeating plan", says: "Makes its Pantara AI pieces again every week or month.", pieces: ["ai_work_std"], runs: WEEKS_A_MONTH, pausable: true },
  // one written brief a day: one answer
  daily_brief: { kind: "daily_brief", name: "Daily brief", says: "What changed and anything urgent, every morning.", pieces: ["answer"], runs: 30, pausable: true },
  // alerts are urgent and read what is already known: no model call, never paused
  alerts: { kind: "alerts", name: "Instant alerts", says: "Tells you at once when a Rule is crossed or something urgent happens.", pieces: [], runs: 0, pausable: false },
  // Pantara AI deciding a move within the pot's limits and making it: an answer to decide, a standard piece to do it; about one a week
  act_within_limits: { kind: "act_within_limits", name: "Act within my limits", says: "Pantara AI makes small moves itself, inside the limits you set.", pieces: ["answer", "ai_work_std"], runs: WEEKS_A_MONTH, pausable: true },
};

/** What the estimate is worked from. `prices` is credit_prices by kind (creditPricesOf); the rest replaces a kind's defaults. */
export type SwitchCtx = {
  prices: Record<string, number>;
  /** AI answers: questions asked, assistants asked, repeats of each, and whether each answer is also read by the classifier */
  prompts?: number; surfaces?: number; repeats?: number; assess?: boolean;
  /** a repeating plan or a move: the credit kinds of its pieces, each charged once a run */ pieces?: string[];
  /** runs a month: a monthly plan is 1, a weekly one WEEKS_A_MONTH */ runs?: number;
};

export type SwitchCredits = { kind: SwitchKind; name: string; perRun: number; runs: number; /** rounded up: never under-said */ monthly: number };

/** Roughly how many credits a switch uses a month: what one run costs (the credit kinds it charges, at their prices) × runs a month. */
export function switchCredits(kind: SwitchKind, ctx: SwitchCtx): SwitchCredits {
  const s = SWITCHES[kind];
  const price = (k: string) => Math.max(0, ctx.prices[k] ?? 0);
  let perRun: number;
  if (kind === "ai_answers") {
    const asks = Math.max(0, ctx.prompts ?? 5) * Math.max(0, ctx.surfaces ?? 1) * Math.max(1, ctx.repeats ?? 1);
    perRun = asks * (price("ai_visibility") + (ctx.assess === false ? 0 : price("ai_visibility_assess")));
  } else {
    perRun = (s.pieces.length ? ctx.pieces ?? s.pieces : []).reduce((t, k) => t + price(k), 0);
  }
  const runs = s.runs === 0 ? 0 : Math.max(0, ctx.runs ?? s.runs);
  return { kind, name: s.name, perRun, runs, monthly: Math.max(0, Math.ceil(perRun * runs - 1e-9)) || 0 };
}

/** The credit price list, by kind. */
export async function creditPricesOf(q: Tx | Db): Promise<Record<string, number>> {
  const rows = await q.selectFrom("credit_prices").select(["kind", "credits"]).execute();
  return Object.fromEntries(rows.map((r) => [r.kind, r.credits]));
}

/** A switch's monthly credits for one company: nothing when its own model key pays (metered charges nothing then). */
export async function switchCreditsFor(q: Tx | Db, companyId: string, kind: SwitchKind, ctx: Omit<SwitchCtx, "prices"> = {}): Promise<SwitchCredits> {
  const prices = (await ownKeyPays(q, companyId)) ? {} : await creditPricesOf(q);
  return switchCredits(kind, { ...ctx, prices });
}

/** "about 22 credits a month" */
export const creditsWords = (n: number): string => (n <= 0 ? "no credits" : `about ${n.toLocaleString("en-GB")} credit${n === 1 ? "" : "s"} a month`);

export const monthOf = (now: Date): string => now.toISOString().slice(0, 7); // the ledger's own month (grant:YYYY-MM), UTC
const nextMonth = (now: Date): Date => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
const firstOf = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });

/** Where a company stands this month: its allowance, what is left, whether it was warned, whether a top-up is allowed or was asked for,
 *  and whether background AI work is paused. Paused is read, never stored: a top-up or the next month's grant lifts it by itself. */
export type CreditStanding = {
  month: string; allowance: number; left: number; used: number; /** 0..1 of the allowance */ share: number; over: boolean;
  warned: boolean; autoTopUp: boolean; cap: number; topUpRequested: number | null; paused: boolean; resumes: Date;
};

export async function creditStanding(q: Tx | Db, companyId: string, now = new Date()): Promise<CreditStanding> {
  const month = monthOf(now);
  const [plan, left, set] = await Promise.all([
    planFor(q, companyId),
    creditsAvailable(q, companyId),
    q.selectFrom("company_credit_settings").selectAll().where("company_id", "=", companyId).executeTakeFirst(),
  ]);
  const allowance = plan.creditsMonthly;
  const used = Math.max(0, allowance - left);
  const share = allowance > 0 ? Math.min(1, used / allowance) : 0;
  const over = allowance > 0 && share >= WARN_AT;
  const autoTopUp = !!set?.auto_top_up && (set?.top_up_cap ?? 0) > 0;
  return {
    month, allowance, left, used, share, over, warned: set?.warned_month === month, autoTopUp, cap: set?.top_up_cap ?? 0,
    topUpRequested: set?.top_up_month === month ? set.top_up_credits : null, paused: over && !autoTopUp, resumes: nextMonth(now),
  };
}

/** The sentence a paused switch says. */
export const pausedWords = (s: Pick<CreditStanding, "resumes">): string =>
  `Paused: 80% of this month's credits are used, so background AI work waits until ${firstOf(s.resumes)} or a top-up. Anything you ask for yourself still runs.`;

/** At 80% of the month's allowance: warn the owners once a month (in the app and by email, as their settings say), and, if they allowed it,
 *  ask for the top-up once a month. Credits cannot be bought in the app yet (premium/ui/BuyCredits), so an automatic top-up cannot pay by
 *  itself: it is recorded as requested, on the owner's to-do list, and said so plainly; nothing is charged. Idempotent; safe to call often. */
export async function checkAllowance(companyId: string, now = new Date()): Promise<CreditStanding> {
  return runTx(async (t) => {
    await sql`select pg_advisory_xact_lock(hashtext(${`switch-credits:${companyId}`}))`.execute(t); // two checks at once warn once
    const s = await creditStanding(t, companyId, now);
    if (!s.over) return s;
    const ask = s.autoTopUp && s.topUpRequested === null;
    if (s.warned && !ask) return s;
    await t.insertInto("company_credit_settings").values({ company_id: companyId, warned_month: s.month, ...(ask && { top_up_month: s.month, top_up_credits: s.cap }) })
      .onConflict((oc) => oc.column("company_id").doUpdateSet({ warned_month: s.month, ...(ask && { top_up_month: s.month, top_up_credits: s.cap }) })).execute();
    const pct = Math.round(s.share * 100);
    const then = ask || s.autoTopUp
      ? ` You allowed an automatic top-up of up to ${s.cap.toLocaleString("en-GB")} credits a month. Credits cannot be bought in the app yet, so it is on your to-do list as a top-up request and nothing was charged. Your switches keep running until the credits run out.`
      : ` Background AI work (weekly AI answers, briefs, repeating pieces) is paused until ${firstOf(s.resumes)} or a top-up. Anything you ask for yourself still runs, and nothing stops halfway.`;
    if (!s.warned) {
      await notifyCompany(t, companyId, { category: "system", kind: "credits.warned", title: `You have used ${pct}% of this month's credits`, body: `${s.left.toLocaleString("en-GB")} of ${s.allowance.toLocaleString("en-GB")} left.${then}`, href: "/premium#credits" }, { roles: ["owner"] });
    } else if (ask) {
      await notifyCompany(t, companyId, { category: "system", kind: "credits.top_up_requested", title: `Top-up of ${s.cap.toLocaleString("en-GB")} credits requested`, body: then.trim(), href: "/premium#credits" }, { roles: ["owner"] });
    }
    return { ...s, warned: true, topUpRequested: ask ? s.cap : s.topUpRequested };
  });
}

export type SwitchGate = { ok: true } | { ok: false; why: string; code: "paused" };

/** Asked by a background handler before it starts a switch's run, never during one: a run already going always finishes and is charged.
 *  A switch that costs nothing, or is urgent (alerts, Rules, the website check), always runs. Server-side: the UI only says so. */
export async function switchGate(companyId: string, kind: SwitchKind, now = new Date()): Promise<SwitchGate> {
  if (!SWITCHES[kind].pausable) return { ok: true };
  const s = await checkAllowance(companyId, now);
  return s.paused ? { ok: false, why: pausedWords(s), code: "paused" } : { ok: true };
}

/** Recorded when a switch of this kind goes on for a company (its first time ever), inside the act that switches it on. True: the first. */
export async function markSwitchedOn(t: Tx, companyId: string, kind: SwitchKind, personId: string | null): Promise<boolean> {
  const r = await t.insertInto("switch_firsts").values({ company_id: companyId, kind, first_on_by: personId }).onConflict((oc) => oc.columns(["company_id", "kind"]).doNothing()).returning("kind").executeTakeFirst();
  return !!r;
}

/** What a switch's UI shows: its rough monthly credits, while it has never been on for the company (shown once); and the pause, while it is. */
export type CreditsLineData = { kind: SwitchKind; name: string; monthly: number; first: boolean; left: number; allowance: number; paused: string | null };

export async function creditsLineOf(companyId: string, kind: SwitchKind, ctx: Omit<SwitchCtx, "prices"> = {}, now = new Date()): Promise<CreditsLineData> {
  const [c, first, s] = await Promise.all([
    switchCreditsFor(db(), companyId, kind, ctx),
    db().selectFrom("switch_firsts").select("kind").where("company_id", "=", companyId).where("kind", "=", kind).executeTakeFirst(),
    creditStanding(db(), companyId, now),
  ]);
  return { kind, name: c.name, monthly: c.monthly, first: !first, left: s.left, allowance: s.allowance, paused: SWITCHES[kind].pausable && s.paused ? pausedWords(s) : null };
}

/** The companies with credits spent this month that were not yet warned: the 80% sweep (projects.creditWatch) checks each. */
export async function companiesToCheck(now = new Date(), limit = 500, after?: string): Promise<string[]> {
  const from = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const month = monthOf(now);
  const rows = await db().selectFrom("credit_ledger as l").leftJoin("company_credit_settings as s", "s.company_id", "l.company_id").select("l.company_id").distinct()
    .where("l.at", ">=", from).where("l.reason", "like", "spend:%")
    .where((eb) => eb.or([eb("s.warned_month", "is", null), eb("s.warned_month", "!=", month), eb.and([eb("s.auto_top_up", "=", true), eb.or([eb("s.top_up_month", "is", null), eb("s.top_up_month", "!=", month)])])]))
    .$if(!!after, (q) => q.where("l.company_id", ">", after!)).orderBy("l.company_id").limit(limit).execute();
  return rows.map((r) => r.company_id);
}
