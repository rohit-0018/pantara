// studio.decompose / savePlan / postPlan / deletePlan — SPEC §The Studio · 1–11, U1–U5
import { pickModel } from "@/core/engine/models";
import { RAISE_FEE } from "../raise-fee";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { engine, metered, priceFor, type CutTemplate, type CutRow, type Registry, type DecomposeResult, type Metered, type CutBasis, type BriefItem } from "@/core/ports/engine";
import { OWN_KEY_FAILED, OWN_KEY_CHECK } from "@/core/engine/keys";
import { RETRY_CODE } from "@/core/agent/proposals";
import type { PlanBasis } from "@/core/agent/turns";
import { db, tx as ownTx } from "@/core/db/client";
import { sql } from "kysely";
import { cutFromNamedTemplate } from "@/core/engine/rules";
import { tailor, tailorNotes, answersFor, questionsOf } from "@/core/engine/tailor";
import { keepAsTemplate } from "./templates";
import type { Actor } from "@/core/session";
import type { Tx, Db } from "@/core/db/client";
type Emit = Parameters<Parameters<typeof defineAct>[0]["run"]>[0]["emit"];
import { writeJob, offeredTo, writeOffer } from "@/modules/jobs/acts/post";
import { planRoute, startRoute, type RoutePlan } from "@/modules/jobs/acts/route";
import { ROUTE_WORDS, ROUTE_WAIT_HOURS, brickRoute, isBounty } from "@/modules/jobs/route";
import { createProject } from "@/modules/projects/acts/project";
import { roleIn } from "@/modules/projects/role-queries";
import { typicalPrice, stats } from "@/modules/prices/queries";
import { libraryFor } from "@/modules/outcomes/queries";
import { CAPITAL_FIELD, type Viewer } from "@/modules/jobs/queries";
import { z } from "zod";
import { fmt, toMinor, toDecimalString, CURRENCIES, takeRate, noFeeOnTop } from "@/core/money";
import { underCap, openJobsOf, openJobsNeeded, planFor, intoProject } from "@/core/plans";
import { acyclic, dropRow } from "../reshape";
import { gateWhy } from "../gates";
import { JobBody } from "@/modules/jobs/schema";
import { enqueue } from "@/core/jobs";
import { heldNow, type HeldRow } from "../held";
import { cutEconomics } from "../startup";
import { learnedOf, withLearned, isLearned } from "../template-learning";
import type { TemplateRow } from "../template-row";
import { locksOf } from "../locks";
import { DecomposeInput, SavePlanInput, EditRowsInput, AddBrickInput, PostPlanInput, PostAfterAiInput, PlanIdInput, TailorPlanInput, MarkYoursInput, SetByInput, SetRouteInput, FitBudgetInput, PlanRow } from "../schema";
import { aiAllowed, aiMode, aiKindOf, namesPiece, isFixedFee, isCodeRow, rowFacts, ownerTask, withCompanySetUp, withFormCheck, withPolicyReview, withOwnerActs, renumberText } from "@/core/engine/cut";
import { trustOf } from "@/core/trust";
import { headline } from "@/core/text";
import { plainWords } from "@/core/plain";
import { judge, notReadyWords, accessNeeds, type BriefFacts, type DraftFacts } from "@/core/readiness";
import { recordTerms, UNTICKED } from "@/core/job-terms";
import { measuresFor, termsOf } from "../terms";
import { chainDues } from "@/modules/projects/ui/map-model";

/** Posting checks only what the job itself carries; the brief, draft and access are checked when it would reach a person (Checklist 52). */
const EMPTY_BRIEF: BriefFacts = { business: "", about: [], tone: [], keep: [] };
const NO_DRAFT: DraftFacts = { possible: false, state: "none", workId: null, planId: null, title: null, excerpt: null, kind: null };
import { planWeeks, madeByAi, budgetOf } from "../board";
import { planMoney, payIn, paidInMoney, paidInCredits } from "../money";

/** How a row was priced: `basis` "type" is settled work of the row's own job type, "field" is its whole field (the same figures /prices
 *  shows) when the type alone has too few; `typeN` is how many of the exact type there were. Older plans carry no basis: read as "type". */
export type Priced = { p50: string | null; n: number; thin: boolean; sample: string[]; /** library: the outcomes library's finished work, all time (Part 5 item 72) */ basis?: "type" | "field" | "library"; typeN?: number; /** the median weeks from taken to confirmed of the same jobs; absent on older plans, null when too few to say */ weeks?: number | null };
export type Estimate = { cost: Record<string, string>; weeks: number | null; thinRows: number[]; priced: Record<number, Priced> };

/** A row's price from settled work where it has none, or only a model's estimate (user decision 2026-11-08); a member's or an earlier settled price stands. */
export function settledPrice(r: PlanRow, p50: bigint | null, n: number, settle: boolean): PlanRow {
  // a price learned from this template's own finished projects stands like an official fee: it is the same job, not just the same type (Checklist 32)
  if (p50 === null || (r.price != null && (r.priceFrom !== "estimate" || !settle || isFixedFee(r.priceSource) || isLearned(r.priceSource)))) return { ...r, price: r.price ?? null };
  return { ...r, price: p50, priceFrom: "settled", priceSource: `settled work, ${n} job${n === 1 ? "" : "s"}` };
}

/** The cut card's key figures in one sentence after "Key figures:" (client call 2026-11-26, 06:45: "we don't have key data here"): how many jobs
 *  Pantara AI makes, what the Market work comes to (in whole units, against the budget when it is over) and how long the plan runs, by the
 *  board's own sums (planCost, planWeeks). Empty when none is known. */
export function keyFigures(est: { rows: PlanRow[]; estimate: Estimate }, overBudget?: { minor: bigint; currency: string } | null): string {
  const ai = est.rows.filter(paidInCredits).length;
  const { weeks, rough } = planWeeks(est);
  // no money figure in the sentence: it is kept as said, and the plan's total moves with every edit; the card's live line under it and every
  // other screen read the one sum (studio/money, Checklist 28: the same café showed four totals)
  const bits = [ai ? `Pantara AI makes ${ai} of them` : "", overBudget ? `the jobs come to more than your budget of ${fmt(overBudget.minor, overBudget.currency)}` : "", weeks ? `about ${weeks} week${weeks === 1 ? "" : "s"}${rough ? " (rough)" : ""} end to end` : ""].filter(Boolean);
  return bits.length ? ` Key figures: ${bits.join(", ")}.` : "";
}

/** Price every row from settled work and estimate the whole: cost by currency, weeks along the longest dependency chain (SPEC §Studio · 3, 7, U3). */
export async function estimate(rows: PlanRow[], viewer: Viewer = null, fill = true, /** replace a model's estimate with settled work: on a write only, so a read shows what posting sends */ settle = true): Promise<{ rows: PlanRow[]; estimate: Estimate }> {
  const priced: Estimate["priced"] = {};
  const weeksOf: Record<number, number | null> = {};
  const out: PlanRow[] = [];
  const byField = new Map<string, Promise<{ p50: bigint | null; n: number; thin: boolean; sample: string[]; weeks: number | null }>>();
  const libs = new Map<string, ReturnType<typeof libraryFor>>();
  // the field's own figure, once per field and currency: the median /prices prints, and the field's measured duration
  const fieldFigure = (fieldId: string, currency: string) => {
    const key = `${fieldId}|${currency}`;
    if (!byField.has(key)) byField.set(key, Promise.all([stats({ field: fieldId, currency }, viewer), typicalPrice(fieldId, null, currency, viewer)]).then(([[s], t]) => ({ p50: s?.p50 ?? null, n: s?.n ?? 0, thin: !s || s.thin, sample: s?.sample ?? [], weeks: t.weeks })));
    return byField.get(key)!;
  };
  for (const r of rows) {
    // a capital row is a raise, not a price: never filled from settled work and never in the cost (user decision 2026-11-08)
    if (r.fieldId === CAPITAL_FIELD) { priced[r.seq] = { p50: null, n: 0, thin: true, sample: [], weeks: null }; weeksOf[r.seq] = null; out.push({ ...r, price: r.price ?? null }); continue; }
    // the owner's own job is never posted, so it is never priced (Checklist 23; live check 2026-12-14: an estimate was filled in after the cut)
    if (r.by === "you") { priced[r.seq] = { p50: null, n: 0, thin: true, sample: [], weeks: null }; weeksOf[r.seq] = null; const { priceFrom: _f, priceSource: _s, ...rest } = r; void _f; void _s; out.push({ ...rest, price: null }); continue; }
    const t = r.typeCode ? await typicalPrice(r.fieldId, r.typeCode, r.currency, viewer) : null; // the sample names only jobs the planner may open (P4-3)
    if (t && !t.thin) {
      priced[r.seq] = { p50: t.p50?.toString() ?? null, n: t.n, thin: false, sample: t.sample, basis: "type", typeN: t.n, weeks: t.weeks };
      weeksOf[r.seq] = t.weeks;
      out.push(settledPrice(r, fill ? t.p50 : null, t.n, settle));
      continue;
    }
    // too few of the exact type (or no type): the field's settled median, and the row says that is what it is
    const f = await fieldFigure(r.fieldId, r.currency);
    if (!f.thin) {
      priced[r.seq] = { p50: f.p50?.toString() ?? null, n: f.n, thin: false, sample: f.sample, basis: "field", typeN: t?.n ?? 0, weeks: f.weeks };
      weeksOf[r.seq] = f.weeks;
      out.push(settledPrice(r, fill ? f.p50 : null, f.n, false)); // the whole field's median only fills an empty price: an app is not priced like a landing page (client call 2026-11-13)
      continue;
    }
    // thin both ways in the last year: the outcomes library's finished work of this kind, all time and without names (Part 5 item 72),
    // fills an empty price and says what it rests on; a price the member or the cut gave stays
    const libKey = `${r.fieldId}|${r.typeCode ?? ""}|${r.currency}`;
    if (!libs.has(libKey)) libs.set(libKey, libraryFor(r.fieldId, r.typeCode, r.currency));
    const lib = await libs.get(libKey)!;
    if (!lib.cost.thin && lib.cost.value !== null) {
      priced[r.seq] = { p50: lib.cost.value.toString(), n: lib.n, thin: false, sample: [], basis: "library", typeN: t?.n ?? 0, weeks: lib.days.value !== null ? Math.round((lib.days.value / 7) * 10) / 10 : null };
      weeksOf[r.seq] = priced[r.seq]!.weeks ?? null;
      out.push(fill && r.price == null ? { ...r, price: lib.cost.value, priceFrom: "settled", priceSource: `finished work on Pantara, ${lib.n} job${lib.n === 1 ? "" : "s"}` } : { ...r, price: r.price ?? null });
      continue;
    }
    // thin both ways: no figure, but the sample is still named, however small
    const sample = t && t.n >= f.n ? t.sample : f.sample;
    priced[r.seq] = { p50: null, n: Math.max(t?.n ?? 0, f.n), thin: true, sample, basis: t && t.n >= f.n ? "type" : "field", typeN: t?.n ?? 0, weeks: null };
    weeksOf[r.seq] = null;
    out.push({ ...r, price: r.price ?? null });
  }
  for (const r of out) if (r.weeks) weeksOf[r.seq] = r.weeks;
  const cost: Record<string, bigint> = {};
  for (const r of out) if (r.price && r.fieldId !== CAPITAL_FIELD && !madeByAi(r) && r.by !== "you") cost[r.currency] = (cost[r.currency] ?? 0n) + r.price; // Pantara AI's rows are paid in credits (board.planCost)
  // longest chain of medians; a row without a measured duration contributes nothing and the estimate says so through thinRows
  const memo = new Map<number, number>();
  const chain = (seq: number, seen: Set<number>): number => {
    if (memo.has(seq)) return memo.get(seq)!;
    if (seen.has(seq)) return 0;
    const row = out.find((x) => x.seq === seq);
    const own = weeksOf[seq] ?? 0;
    const prev = row ? Math.max(0, ...row.dependsOn.map((d) => chain(d, new Set([...seen, seq])))) : 0;
    const v = own + prev; memo.set(seq, v); return v;
  };
  const weeks = out.length && Object.values(weeksOf).some((w) => w !== null) ? Math.max(...out.map((r) => chain(r.seq, new Set()))) : null;
  return { rows: out, estimate: { cost: Object.fromEntries(Object.entries(cost).map(([k, v]) => [k, v.toString()])), weeks: weeks === null ? null : Math.round(weeks * 10) / 10, thinRows: out.filter((r) => priced[r.seq]?.thin).map((r) => r.seq), priced } };
}

async function registryAndTemplates(tx: Db, companyId: string, currency: string): Promise<{ registry: Registry; templates: CutTemplate[]; fields: { id: string; name: string }[] }> {
  // only types in open fields: a cut must never land a row where nothing can be posted (QA row 36)
  const types = await tx.selectFrom("job_types").innerJoin("fields as f", "f.id", "job_types.field_id").select(["job_types.code", "job_types.field_id", "job_types.name", "job_types.active"]).where("f.open", "=", true).execute();
  // a trade written up in a field that is not open yet is not offered either: its rows would all be dropped, and its words would still
  // pull sentences away from the trades that can be cut
  const temps = await tx.selectFrom("cut_templates").innerJoin("fields as f", "f.id", "cut_templates.field_id").selectAll("cut_templates").where("f.open", "=", true)
    // the platform's trades and this company's own: another company's kept trade is its own, never offered here (item 34)
    .where((eb) => eb.or([eb("cut_templates.source", "=", "platform"), eb("cut_templates.company_id", "=", companyId)])).orderBy("confidence", "desc").execute();
  // the one fields-of-work list, each named with its bracket (client checklist, item 74.6); Introductions are Synergy's now, so no row lands
  // there, while Capital stays for a plan's raise (it is listed in the Capital tab)
  const fields = (await tx.selectFrom("fields").leftJoin("field_brackets as b", "b.id", "fields.bracket_id").select(["fields.id", "fields.name", "b.name as bracket"]).where("fields.open", "=", true)
    .where((eb) => eb.or([eb("fields.retired_to", "is", null), eb("fields.retired_to", "=", "capital")])).orderBy("fields.position").execute())
    .map((f) => ({ id: f.id, name: f.bracket ? `${f.bracket}: ${f.name}` : f.name }));
  // what each template's jobs really cost on finished projects, in this company's currency: a job three projects finished prices from them (Checklist 32)
  const outcomes = temps.length ? await tx.selectFrom("cut_template_outcomes").select(["label", "row_title", "currency", "price", "days"]).where("label", "in", temps.map((t) => t.label)).where("currency", "=", currency).execute() : [];
  const learned = new Map([...new Set(outcomes.map((o) => o.label))].map((l) => [l, learnedOf(outcomes.filter((o) => o.label === l))]));
  return {
    fields,
    registry: types.map((t) => ({ code: t.code, field: t.field_id, name: t.name, active: t.active })),
    templates: temps.map((t) => ({ label: t.label, title: t.title, field: t.field_id, matches: t.matches, rows: (learned.has(t.label) ? withLearned(t.rows as TemplateRow[], learned.get(t.label)!, currency) : t.rows) as CutTemplate["rows"], /* stored loose, read by normaliseCut */ source: t.source, confidence: Number(t.confidence), questions: questionsOf(t.questions) })),
  };
}

type Answered = Extract<DecomposeResult, { outcome: "answered" }>;
/** The cut made before the act's transaction opens, handed to its run: a model call of up to six minutes never holds a pooled connection (QA 2026-11-14). */
const made = new WeakMap<object, { m: Metered<DecomposeResult>; templates: CutTemplate[]; adapter: string }>();
const CUT_MS = 360_000; // a cut after web research ran past three minutes (Kirill, Telegram 2026-12-07)

/** What a failed cut says: a real refusal of the work, or a card to press again when nothing came back whole (QA 2026-11-14). */
function cutFailed(r: Exclude<DecomposeResult, Answered>, own: boolean): Refused {
  if (r.outcome === "refused") return new Refused(`${r.reason} ${r.wouldPass}`, "cannot-cut");
  const why = (r as { reason?: string }).reason;
  return new Refused(why === "model-out" && own ? `${OWN_KEY_FAILED} So this was not broken down; no credits were used. ${OWN_KEY_CHECK}`
    : why === "model-out" ? "The AI model is out of reach right now, so this was not broken down; no credits were used. Try again in a few minutes."
    : why === "timeout" ? "Breaking this down took longer than six minutes, so it was stopped and nothing was saved; no credits were used. Press Try again."
    : "The answer came back incomplete, so nothing was saved; no credits were used. Press Try again.", RETRY_CODE);
}

/** The basis as the plan keeps it: only jobs it still has, what the plan's cap left out, the questions it points at, and the budget against the jobs. */
function keptBasis(b: CutBasis, brief: BriefItem[], kept: Set<number>, left: string[], budget: PlanBasis["budget"]): PlanBasis {
  const only = (rows: number[]) => rows.filter((n) => kept.has(n));
  return { ...b, answers: b.answers.map((a) => ({ ...a, rows: only(a.rows) })), assumptions: b.assumptions.map((a) => ({ ...a, rows: only(a.rows) })),
    leftOut: [...b.leftOut, ...(left.length ? [{ what: left.join(", "), because: "Your plan breaks a brief into fewer jobs than this work has; a bigger plan on Plans takes them all." }] : [])], brief, ...(budget && { budget }) };
}

/** A cut charged in metered()'s own write and then not kept: its credits go back in a write of their own, as metered() refunds (review 2026-11-17). */
async function giveBack(companyId: string, m: Metered<DecomposeResult>) {
  if (m.credits <= 0) return;
  await ownTx(async (t) => {
    await sql`select pg_advisory_xact_lock(hashtext(${companyId}))`.execute(t);
    const sum = await sql<{ bal: number }>`select coalesce(sum(delta), 0)::int as bal from credit_ledger where company_id = ${companyId}`.execute(t);
    await t.insertInto("credit_ledger").values({ id: uuidv7(), company_id: companyId, delta: m.credits, balance_after: (sum.rows[0]?.bal ?? 0) + m.credits, reason: "refund:decompose", engine_call_id: m.callId }).execute();
  });
}

export const decompose = defineAct({
  name: "studio.decompose",
  input: DecomposeInput,
  requires: "company",
  rate: { gate: "studio.decompose", subject: (_, a) => a.companyId ?? a.personId },
  async prepare(input, actor) {
    may(actor, "job.post", null); // before any credit is spent
    if (input.projectId) { // a project's own conversation cuts into that project, and only into one of the company's own
      const pr = await db().selectFrom("projects").select("company_id").where("id", "=", input.projectId).executeTakeFirst();
      if (!pr || pr.company_id !== actor.companyId) throw new Refused("No such project.", "not-found");
    }
    const { registry, templates, fields } = await registryAndTemplates(db(), actor.companyId!, ownCurrency(actor));
    const eng = await engine(); const currency = ownCurrency(actor); const pick = input.template ? null : pickModel(input.__model); // a trade picked from the list is cut by the rules, so no model is weighed
    // metering runs in its own transactions: a refusal later rolls the act back, the engine_calls row and the refund stay
    const m = await metered({ companyId: actor.companyId!, personId: actor.personId }, "decompose", { objective: input.objective, adapter: eng.name, ...(pick && { model: pick.id }) }, async (signal): Promise<DecomposeResult> => {
      const r = await ((input.template ? cutFromNamedTemplate({ objective: input.objective, registry, templates, brief: input.__brief }, input.template, input.__answers) : null)
        ?? eng.decompose({ objective: input.objective, facts: input.facts, brief: input.__brief, start: templates.find((t) => t.title.trim() === input.__opened?.trim())?.label, budget: input.budget ? { amount: input.budget, currency: input.budgetCurrency ?? currency } : undefined, currency, registry, templates, fields, model: pick?.id, signal }));
      // the whole cut is kept: rows past the plan's limit are shown locked, never left out (client checklist 2026-12-14)
      const moved = new Map<number, number>(), left: { what: string; because: string }[] = [];
      const fit: DecomposeResult = r.outcome === "answered" ? { ...r, rows: withOwnerActs(withFormCheck(withPolicyReview(withCompanySetUp(r.rows, { objective: input.objective, brief: input.__brief }, registry))), [input.objective, input.__opened ?? "", ...(input.__brief ?? []).map((b) => b.a)], moved, left) } : r;
      if (fit.outcome === "answered" && left.length) fit.basis = fit.basis ? { ...fit.basis, leftOut: [...fit.basis.leftOut, ...left] } // a cut with no basis gets one, so Left out shows them (QA 15 Dec round 5)
        : { summary: fit.why ?? "", answers: [], assumptions: fit.assumed ? [{ about: "What was assumed", assumed: fit.assumed, change: "Tell me what is different.", rows: [] }] : [], leftOut: left };
      if (fit.outcome === "answered" && moved.size) { // owner rows moved the seqs the basis and its words name
        const to = (rows: number[]) => rows.flatMap((n) => (moved.has(n) ? [moved.get(n)!] : [])), w = (t: string) => renumberText(t, moved);
        if (fit.basis) fit.basis = { summary: w(fit.basis.summary), answers: fit.basis.answers.map((x) => ({ ...x, effect: w(x.effect), rows: to(x.rows) })), assumptions: fit.basis.assumptions.map((x) => ({ ...x, assumed: w(x.assumed), change: w(x.change), rows: to(x.rows) })), leftOut: fit.basis.leftOut.map((x) => ({ what: w(x.what), because: w(x.because) })) };
        if (fit.why) fit.why = w(fit.why);
        if (fit.assumed) fit.assumed = w(fit.assumed);
      }
      return fit.outcome === "answered" && fit.path !== "model" ? ({ ...fit, owed: await priceFor(db(), actor.companyId!, "decompose") } as DecomposeResult) : fit; // only a model's cut is weighed (user 2026-11-17)
    }, CUT_MS, pick?.times);
    const ready = { ...input }; made.set(ready, { m, templates, adapter: eng.name });
    return ready;
  },
  async run({ input, actor, tx, emit }) {
    const cut = made.get(input);
    if (!cut) throw new Error("studio.decompose ran without its cut");
    const { m, templates } = cut;
    if (m.result.outcome !== "answered") throw cutFailed(m.result, m.own);
    const res = m.result;
    // the project may have been deleted while the model worked; held so a delete waits for this plan (ship-gate 2026-11-16)
    if (input.projectId && !(await tx.selectFrom("projects").select("id").where("id", "=", input.projectId).where("company_id", "=", actor.companyId!).forKeyShare().executeTakeFirst())) {
      await giveBack(actor.companyId!, m);
      throw new Refused("That project was deleted while this was being broken down, so nothing was saved; no credits were used.", "not-found");
    }
    const id = uuidv7();
    const capped = await toCap(tx, actor, planRows(res.rows, actor, input.raise), { id, project_id: input.projectId ?? null });
    const rows = capped.rows;
    const first = await estimate(rows, actor);
    const currency = ownCurrency(actor);
    const budgetCurrency = input.budgetCurrency === "USD" && currency === "USDC" ? currency : input.budgetCurrency ?? currency; // "$40k" to a USDC company is its own money (QA 2026-12-12 #49)
    const budgetMinor = input.budget && budgetCurrency === currency ? BigInt(Math.round(input.budget * 100)) : null; // a budget in another currency is kept, never weighed against the work
    const gapped = estimateGaps(first.rows, budgetMinor);
    const est = gapped.some((r, i) => r !== first.rows[i]) ? await estimate(gapped, actor, false, false) : first;
    const label = res.label && templates.some((t) => t.label === res.label) ? res.label : null;
    const total = payIn(planMoney(est).all, currency); // what the jobs are paid, Pantara's fee in it: the board's own total (Checklist 28)
    const raised = suggestRaise(est.rows, total, budgetMinor, currency, input.budget && budgetMinor === null ? { minor: BigInt(Math.round(input.budget * 100)), currency: budgetCurrency } : undefined);
    const kept = res.basis ? keptBasis(res.basis, input.__brief ?? [], new Set(rows.map((r) => r.seq)), capped.left, budgetMinor ? { amount: input.budget!, currency, totalMinor: total.toString() } : undefined) : null;
    const basis = kept && raised.assumption ? { ...kept, assumptions: [...kept.assumptions, raised.assumption] } : kept;
    const why = basis ? basis.summary || null : res.why ?? null;
    const econ = cutEconomics(res.startUp, currency); // the start-up money the cut found or assumed, each marked so (Checklist 28)
    const assumed = basis ? basis.assumptions.map((a) => a.assumed).join(" ") || null : [res.assumed, raised.assumption?.assumed].filter(Boolean).join(" ") || null; // a cut with no basis keeps the raise (review 2026-11-23)
    await tx.insertInto("studio_plans").values({ id, company_id: actor.companyId!, person_id: actor.personId, project_id: input.projectId ?? null, objective: plainWords(input.objective) || input.objective, state: "draft", path: res.path, from_label: res.from, template_label: label, ...(label && input.__answers ? { template_answers: JSON.stringify(keptAnswers(templates.find((t) => t.label === label)!, input.__answers)), answers: JSON.stringify(input.__answers) } : {}), /* answers too: the plan page asks them again ticked as given (TailorPlan) */ rows: JSON.stringify(raised.rows.map(serialise)), dependencies: JSON.stringify(est.rows.flatMap((r) => r.dependsOn.map((d) => ({ from: d, to: r.seq })))), estimate: JSON.stringify(est.estimate), engine_call_id: m.callId, ...(input.budget ? { budget_minor: String(BigInt(Math.round(input.budget * 100))), budget_currency: budgetCurrency } : {}), why, assumed, basis: basis ? JSON.stringify(basis) : null, economics: econ ? JSON.stringify(econ) : null }).execute();
    await emit({ name: "studio.decomposed", subjectType: "studio_plan", subjectId: id, data: { adapter: cut.adapter, path: res.path, rows: rows.length, credits: m.credits } });
    const over = budgetMinor && total > budgetMinor ? "Ask me to fit the plan to your budget." : ""; // the sum against the budget is in the key figures, on the card too (review of #65)
    // no credits line on a cut (client call 2026-11-04) and no argument about how many jobs (QA 2026-11-14)
    return did([`Cut into ${rows.length} job${rows.length === 1 ? "" : "s"} from ${res.from}.${keyFigures(est, over && budgetMinor ? { minor: budgetMinor, currency } : null)}${capped.said}`, why ?? "", over].filter(Boolean).join(" "), { href: `/studio/${id}`, shows: { planId: id, rows: rows.length, path: res.path } });
  },
});

/** A cut against the plan's jobs a project (Plans p2 "Studio: jobs one brief can be broken into", counted a project since the client checklist
 *  2026-12-14): every row is kept, and the ones past the limit are said to be locked until an upgrade (studio/locks.ts), never left out. */
async function toCap(tx: Tx, actor: Actor, rows: PlanRow[], p: { id: string; project_id: string | null }): Promise<{ rows: PlanRow[]; said: string; left: string[] }> {
  const l = await locksOf(tx, actor.companyId!, { ...p, rows });
  return { rows, said: l.says ? ` ${l.says}` : "", left: [] };
}

/** Every cut leaves its work priced (QA 2026-11-08), after settled work has had its say: a row still empty takes the middle of the cut's other
 *  prices in its currency, else an even share of what the budget has left, as an estimate with no source ("AI estimate"); capital rows stay empty. */
export function estimateGaps(rows: PlanRow[], budget: bigint | null = null): PlanRow[] {
  const empty = rows.filter((r) => r.price == null && r.fieldId !== CAPITAL_FIELD && r.by !== "you");
  if (!empty.length) return rows;
  return rows.map((r) => {
    if (r.price != null || r.fieldId === CAPITAL_FIELD || r.by === "you") return r;
    const priced = rows.filter((x) => x.price != null && x.fieldId !== CAPITAL_FIELD && x.currency === r.currency).map((x) => x.price!);
    const mid = [...priced].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))[Math.floor((priced.length - 1) / 2)];
    const left = budget !== null ? (budget - priced.reduce((a, v) => a + v, 0n)) / BigInt(empty.filter((x) => x.currency === r.currency).length) : 0n;
    const price = mid ?? (left > 0n ? left : null);
    return price ? { ...r, price, priceFrom: "estimate" as const, priceSource: null } : r;
  });
}

/** Pure: a capital row the member gave no amount for raises what the other jobs add up to, or only what the budget leaves short, said as an
 *  assumption (client call 2026-11-21, 01:19:41: "fund the cafe for £81,600"). */
export function suggestRaise(rows: PlanRow[], total: bigint, budget: bigint | null, currency: string, /** a budget said in another currency, never weighed */ apart?: { minor: bigint; currency: string }): { rows: PlanRow[]; assumption: CutBasis["assumptions"][number] | null } {
  const capital = rows.find((r) => r.fieldId === CAPITAL_FIELD); // one raise funds the plan: only the first capital row carries it (review 2026-11-23)
  const raise = budget === null ? total : total - budget;
  if (!capital || rows.some((r) => r.fieldId === CAPITAL_FIELD && r.raise) || raise <= 0n) return { rows, assumption: null };
  const sofar = rows.some((r) => paidInMoney(r) && !r.price) ? " so far" : "";
  return { rows: rows.map((r) => (r.seq === capital.seq ? { ...r, raise: raise.toString() } : r)),
    assumption: { about: "How much to raise", assumed: budget === null ? `Raise ${fmt(raise, currency)}, what the other jobs add up to${sofar}, ${apart ? `as your budget of ${fmt(apart.minor, apart.currency)} is in another currency, so it was not set against the work` : "as you did not say you have money for them"}.` : `Raise ${fmt(raise, currency)}, what the jobs cost${sofar} beyond your budget of ${fmt(budget, currency)}.`, change: "Tell me how much you have and I will raise only the rest.", rows: [capital.seq] } };
}

/** A cut's rows as plan rows: the cut's own scope, phase and criteria (design/19), or the plan's defaults where a row has none. */
function planRows(cut: CutRow[], actor: Actor, raise?: number): PlanRow[] {
  return cut.map((r) => ({ seq: r.seq, ...(r.gate && { gate: r.gate }), title: r.title, ...(r.workTitle && { workTitle: r.workTitle }), fieldId: r.field, typeCode: r.gap ? null : r.typeCode, price: null, currency: ownCurrency(actor), scope: r.scope ?? null, phase: r.phase ?? null, criteria: r.criteria?.length ? r.criteria : doneChecks(r.title), dependsOn: r.dependsOn, gap: r.gap, ...(ownerTask(r.title, { workTitle: r.workTitle }) ? { by: "you" as const } : r.ai && { ai: r.ai, by: aiMode(r.field, r.title, rowFacts({ typeCode: r.gap ? null : r.typeCode, ai: r.ai, scope: r.scope, workTitle: r.workTitle })) === "full" ? "ai" as const : "market" as const }) /* what Pantara AI can make whole is its by default (user 2026-11-27) */, ...(r.capital && { capital: r.capital }), ...(r.optional && { optional: true }), ...(r.estimate && !ownerTask(r.title, { workTitle: r.workTitle }) && { price: BigInt(r.estimate.minor), priceFrom: "estimate" as const, priceSource: r.estimate.source }), ...(r.field === CAPITAL_FIELD && raise ? { raise: String(Math.round(raise * 100)) } : {}), ...(r.from?.length && { from: r.from }) }));
}
// what the member was asked and picked, kept so a later edit of the template never rewrites it (QA 17 Dec E4, template-queries keptAnswers)
const keptAnswers = (t: CutTemplate, answers: Record<string, unknown>) => { const notes = tailorNotes(t.rows, t.questions ?? [], answers); const out = new Set(notes.flatMap((n) => n.dropped)); return { answers, saw: { title: t.title, notes, meant: [...t.rows.map((r) => r.title).filter((x) => !out.has(x)), ...notes.flatMap((n) => n.added)] } }; }; // the jobs the answers meant, kept as the member saw them (QA 17 Dec E4)
const ownCurrency = (actor: Actor) => CURRENCIES.find((c) => c === actor.settings?.currency) ?? "GBP";
const doneChecks = (title: string) => [`Done: ${title}`, "Reviewed by the poster with nothing left open", "Handed over with what the next job needs"];

/** studio.tailorPlan — a plan cut from a template, fitted by the member's answers to its questions (client call 2026-10-19, item 34).
 *  The rows are made again from the template with the answers applied, so hand edits are replaced (the page says so before). Free: no
 *  model is asked. Once any row is posted the plan is the record of what was posted, and is not remade. */
export const tailorPlan = defineAct({
  name: "studio.tailorPlan",
  input: TailorPlanInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const p = await ownPlan(tx, actor, input.planId);
    if (p.state === "posted" || (p.rows as { postedJobId?: string | null }[]).some((r) => r.postedJobId)) throw new Refused("Rows of this plan are posted already, so it is not remade; edit the rows by hand instead.", "posted");
    const { registry, templates } = await registryAndTemplates(tx, actor.companyId!, ownCurrency(actor));
    const t = templates.find((x) => x.label === p.template_label);
    if (!t || !t.questions?.length) throw new Refused("This plan was not cut from a template that asks questions.", "no-questions");
    const answers = answersFor(t.questions, input.answers);
    const cut = tailor(t.rows, t.questions, answers, registry);
    if (!cut.length) throw new Refused("Those answers leave nothing to post. Change one of them, or post the work yourself as a single job.", "empty");
    const capped = await toCap(tx, actor, planRows(withFormCheck(withPolicyReview(cut)), actor), p);
    const est = await estimate(capped.rows, actor);
    await tx.updateTable("studio_plans").set({ rows: JSON.stringify(est.rows.map(serialise)), dependencies: JSON.stringify(est.rows.flatMap((r) => r.dependsOn.map((d) => ({ from: d, to: r.seq })))), estimate: JSON.stringify(est.estimate), answers: JSON.stringify(answers), template_answers: JSON.stringify(keptAnswers(t, answers)), why: null, assumed: null, basis: null }).where("id", "=", p.id).execute();
    await emit({ name: "studio.plan_tailored", subjectType: "studio_plan", subjectId: p.id, data: { template: t.label, answers, rows: capped.rows.length } });
    return did(`Fitted to your answers: ${capped.rows.length} job${capped.rows.length === 1 ? "" : "s"}.${capped.said}`, { href: `/studio/${p.id}`, shows: { rows: capped.rows.length } });
  },
});

/** The rows' "waits on" links inside a project, written in one insert (25 F-17). */
async function dependOn(tx: Tx, projectId: string, rows: { seq: number; dependsOn: number[] }[], bySeq: Map<number, string>) {
  const links = rows.flatMap((r) => r.dependsOn.filter((d) => bySeq.has(d)).map((d) => ({ project_id: projectId, job_id: bySeq.get(r.seq)!, depends_on_job_id: bySeq.get(d)! })));
  if (links.length) await tx.insertInto("project_dependencies").values(links).onConflict((oc) => oc.doNothing()).execute();
}

/** The owner's own job is theirs whoever wrote the row: a title naming it is a "you" row; a "you" row renamed to other work is the market's
 *  again (Checklist 23). A posted row keeps what it was. */
function withDoer<R extends { title: string; workTitle?: string | null; by?: "market" | "ai" | "you"; doneAt?: string | null; postedJobId?: string | null }>(r: R): R {
  if (r.postedJobId) return r;
  const mine = !!ownerTask(r.title, { workTitle: r.workTitle });
  if (mine && r.by !== "you") return { ...r, by: "you" };
  if (!mine && r.by === "you") { const { by: _b, doneAt: _d, ...rest } = r; void _b; void _d; return rest as R; }
  return r;
}

const serialise = (r: PlanRow) => ({ ...r, price: r.price?.toString() ?? null });

async function ownPlan(tx: Tx, actor: Parameters<typeof may>[0], planId: string) {
  const p = await tx.selectFrom("studio_plans").selectAll().where("id", "=", planId).forUpdate().executeTakeFirst();
  if (!p || p.company_id !== actor.companyId) throw new Refused("No such plan.", "not-found");
  may(actor, "job.post", null);
  if (p.project_id) { // a plan in a project is run by its owner and managers: a member named on it suggests, a viewer reads (Checklist 96)
    const r = await roleIn(p.project_id, actor, tx);
    may(actor, "project.run", { role: r?.role ?? null, closed: r?.closed });
  }
  return p;
}

export const savePlan = defineAct({
  name: "studio.savePlan",
  input: SavePlanInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const p = await ownPlan(tx, actor, input.planId);
    if (p.state === "posted") throw new Refused("This plan is posted; edit the jobs themselves.", "posted");
    // checked under the row lock: a turn or another tab saving between the form's read and this write would otherwise be lost
    if (input.at && new Date(p.updated_at).toISOString() !== input.at) throw new Refused("This plan changed since it was drawn; here it is now. Make your change again.", "stale", { href: `/studio/${p.id}` });
    const { est } = await writeRows(tx, actor, p, input.rows, { title: input.title });
    await emit({ name: "studio.plan_saved", subjectType: "studio_plan", subjectId: p.id, data: { rows: input.rows.length } });
    return did(`Saved: ${input.rows.length} job${input.rows.length === 1 ? "" : "s"}, ${costWords(est.estimate)}.`, { href: `/studio/${p.id}`, shows: est.estimate });
  },
});

const costWords = (e: Estimate) => Object.entries(e.cost).map(([c, v]) => fmt(v, c)).join(" · ") || "no cost yet";

/** A plan's rows checked and written under its lock (numbers, waits, loops, the cap, posted rows, open fields), then priced; savePlan and editRows both end here. */
async function writeRows(tx: Tx, actor: Actor, p: Awaited<ReturnType<typeof ownPlan>>, input: PlanRow[], o: { title?: string; exact?: boolean }) {
  const seqs = new Set(input.map((r) => r.seq));
  if (seqs.size !== input.length) throw new Refused("Two rows share a number.", "dup-seq");
  for (const r of input) for (const d of r.dependsOn) {
    if (d === r.seq) throw new Refused(`Row ${r.seq} waits on itself; take its own number out of "Waits on".`, "bad-dependency");
    if (!seqs.has(d)) throw new Refused(`Row ${r.seq} waits on row ${d}, which is not in the plan.`, "bad-dependency");
  }
  if (!acyclic(input)) throw new Refused("Those dependencies make a loop.", "cycle");
  // a row past the plan's limit is kept and shown locked until an upgrade (studio/locks.ts, client checklist 2026-12-14), never refused here
  // a row already posted keeps its marker whatever the editor sent, so it cannot be posted twice
  const stored = p.rows as { seq: number; title: string; workTitle?: string | null; postedJobId?: string | null; ai?: PlanRow["ai"]; by?: PlanRow["by"]; doneAt?: string | null; capital?: PlanRow["capital"]; price?: string | null; priceFrom?: PlanRow["priceFrom"]; priceSource?: string | null; from?: PlanRow["from"] }[];
  const postedBySeq = new Map(stored.map((r) => [r.seq, r]));
  const nth = (rows: { title: string }[]) => { const k = new Map<string, number>(); return rows.map((r) => { const n = k.get(r.title) ?? 0; k.set(r.title, n + 1); return `${n}|${r.title}`; }); };
  const byTitle = new Map(nth(stored).map((key, i) => [key, stored[i]!])); // a job keeps its reasons wherever it moves; a renamed or new one has none (QA 2026-11-14)
  const keyOf = nth(input);
  for (const [seq, stored] of postedBySeq) if (stored.postedJobId && !input.some((r) => r.seq === seq && r.title === stored.title)) throw new Refused(`Row ${seq} is posted already; it cannot be removed, renamed or renumbered here. Edit the job itself.`, "posted-row");
  // an editor that does not know the AI marking keeps it as stored (client call 2026-11-07)
  const rows = input.map((r, i) => { const was = postedBySeq.get(r.seq); return withDoer({ ...r, postedJobId: was?.postedJobId ?? null, ...(r.ai === undefined && was?.ai ? { ai: was.ai } : {}), ...(r.workTitle === undefined && was?.workTitle && was.title === r.title ? { workTitle: was.workTitle } : {}) /* a board save keeps the cut's working title on rows it did not rename (review of #62) */, ...(r.by === undefined && was?.by ? { by: was.by } : {}), ...(was?.doneAt ? { doneAt: was.doneAt } : {}) /* the board never sends it */, ...(r.capital === undefined && was?.capital ? { capital: was.capital } : {}), ...(r.from === undefined && byTitle.get(keyOf[i]!)?.from ? { from: byTitle.get(keyOf[i]!)!.from } : {}), ...priceMark(r.price, was) }); });
  const known = new Set((await tx.selectFrom("fields").select("id").where("open", "=", true).execute()).map((f) => f.id));
  for (const r of input) if (!known.has(r.fieldId)) throw new Refused(`Row ${r.seq}: "${r.fieldId}" is not an open field.`, "bad-field");
  const est = await estimate(rows, actor, !o.exact, false); // an estimate becomes settled only when the member takes the suggestion (clears the price)
  const saved = await tx.updateTable("studio_plans").set({ rows: JSON.stringify(est.rows.map((r) => ({ ...serialise(r), postedJobId: postedBySeq.get(r.seq)?.postedJobId ?? null }))), dependencies: JSON.stringify(est.rows.flatMap((r) => r.dependsOn.map((d) => ({ from: d, to: r.seq })))), estimate: JSON.stringify(est.estimate), ...(sameJobs(input, p.rows) ? {} : p.basis ? { basis: JSON.stringify(moveBasis(p.basis as PlanBasis, new Map(rows.flatMap((r, i) => (byTitle.has(keyOf[i]!) ? [[byTitle.get(keyOf[i]!)!.seq, r.seq]] : []))))) } : { why: null, assumed: null }), ...(o.title && o.title.length >= 3 ? { objective: o.title } : {}) }).where("id", "=", p.id).returning("updated_at").executeTakeFirstOrThrow(); // a plan is named by its objective: a new title renames it (it wrote the old one back)
  return { est, at: new Date(saved.updated_at).toISOString() };
}

/** A plan's basis after its jobs changed: each reference follows its job to its new number, and one to a job taken out goes (QA 2026-11-14). */
function moveBasis(b: PlanBasis, moved: Map<number, number>): PlanBasis {
  const to = (rows: number[]) => rows.flatMap((n) => (moved.has(n) ? [moved.get(n)!] : [])).sort((x, y) => x - y);
  return { ...b, answers: b.answers.map((a) => ({ ...a, rows: to(a.rows) })), assumptions: b.assumptions.map((a) => ({ ...a, rows: to(a.rows) })) };
}

/** Where a saved row's price came from: kept when the price is the stored one, the member's when they changed it, none when cleared (settled work may fill it). */
function priceMark(price: bigint | null | undefined, was: { price?: string | null; priceFrom?: PlanRow["priceFrom"]; priceSource?: string | null } | undefined): Pick<PlanRow, "priceFrom" | "priceSource"> {
  if (price == null) return { priceFrom: undefined, priceSource: null };
  if (was?.price != null && String(price) === String(was.price)) return { priceFrom: was.priceFrom, priceSource: was.priceSource ?? null };
  return { priceFrom: "member", priceSource: null };
}

// the cut's reasons describe its jobs: any job added or dropped makes them untrue (client call 2026-11-04)
const sameJobs = (a: { seq: number }[], b: unknown) => { const x = a.map((r) => r.seq).sort().join(), y = (b as { seq: number }[]).map((r) => r.seq).sort().join(); return x === y; };

const rowWord = (seqs: number[]) => `row${seqs.length === 1 ? "" : "s"} ${seqs.join(", ")}`;
const RowWord = (seqs: number[]) => rowWord(seqs).replace(/^r/, "R");
const they = (seqs: number[], one: string, many: string) => (seqs.length === 1 ? one : many);

const MARKS: [RegExp, string][] = [[/£|\bGBP\b/i, "GBP"], [/€|\bEUR\b/i, "EUR"], [/\bUSDC\b/i, "USDC"], [/\$|\bUSD\b/i, "USD"]];

/** A price as the member says it ("100", "£1,200.50"), into minor units; null clears it, so the estimate's suggestion comes back. */
function typedMinor(v: number | string | null | undefined, seq: number | null, currency: string, zeroOk = false): bigint | null | undefined {
  if (v === undefined || v === null) return v;
  const who = seq === null ? "A new row" : `Row ${seq}`;
  const text = String(v);
  const said = MARKS.filter(([m]) => m.test(text)).map(([, c]) => c).find((c) => c !== currency); // every mark said must be the row's own
  if (said) throw new Refused(`${who} is priced in ${currency}, not ${said}; give the figure in ${currency}, or change its currency with the price.`, "bad-price");
  const bare = text.replace(/[£$€]|\b(?:GBP|EUR|USDC|USD)\b/gi, "").trim();
  // a comma only between thousands: "1,5" is not 15
  const minor = /,/.test(bare) && !/^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(bare) ? null : toMinor(bare);
  if (minor === null || minor < 0n || (minor === 0n && !zeroOk)) throw new Refused(`${who}: write the price as a number, like 1200 or 1,200.50.`, "bad-price");
  return minor;
}

/** studio.editRows — the Studio's change to a plan: only what changes is sent, merged onto the rows as stored under the plan's lock (design/29 §Canvas). */
export const editRows = defineAct({
  name: "studio.editRows",
  input: EditRowsInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const p = await ownPlan(tx, actor, input.planId);
    // a posted plan still takes new jobs (call 2026-11-26, 13:40): only changes to what was posted are the jobs' own
    if (p.state === "posted" && (input.set.length || input.drop.length || input.order)) throw new Refused("This plan is posted; edit the jobs themselves, or add a new one here.", "posted");
    if (new Date(p.updated_at).toISOString() !== input.at) throw new Refused("This plan changed since it was read, so nothing was changed. Read it again and make the change on what is there now.", "stale", { href: `/studio/${p.id}` });
    if (!input.set.length && !input.add.length && !input.drop.length && !input.order) throw new Refused("Say what to change: a price, a title, the order, a row to add or one to take out.", "empty");
    const stored = (p.rows as (Omit<PlanRow, "price"> & { price: string | null })[]).map((r) => ({ ...r, price: r.price ? BigInt(r.price) : null }));
    const bySeq = new Map(stored.map((r) => [r.seq, r]));
    const named = [...input.set.map((s) => s.seq), ...input.drop];
    const twice = named.find((s, i) => named.indexOf(s) !== i);
    if (twice !== undefined) throw new Refused(`Row ${twice} is named twice; say each row's change once.`, "dup-seq");
    const missing = named.find((s) => !bySeq.has(s));
    if (missing !== undefined) throw new Refused(`There is no row ${missing} in this plan.`, "not-found");
    // a posted row is the job on the market now: its price and words change on the job, so the plan leaves it as it is
    const skipped = input.set.filter((s) => bySeq.get(s.seq)!.postedJobId).map((s) => s.seq);
    const changes = input.set.filter((s) => !bySeq.get(s.seq)!.postedJobId);
    if (!changes.length && !input.add.length && !input.drop.length && !input.order) throw new Refused(`${RowWord(skipped)} ${they(skipped, "is", "are")} posted already, so nothing was changed; change ${they(skipped, "it", "them")} on the job itself.`, "posted-row");
    const setBy = new Map(changes.map((s) => [s.seq, s]));
    let rows: PlanRow[] = stored.map((r) => {
      const s = setBy.get(r.seq);
      if (!s) return r;
      const price = typedMinor(s.price, r.seq, s.currency ?? r.currency, !!input.__exact); // Undo may put back a 0 a saved plan held
      if (s.currency && s.currency !== r.currency && price === undefined && r.price) throw new Refused(`Row ${r.seq}: give the price with the new currency; ${fmt(r.price, r.currency)} is in ${r.currency}.`, "bad-price");
      if (s.raise !== undefined && r.fieldId !== CAPITAL_FIELD && s.fieldId !== CAPITAL_FIELD) throw new Refused(`Row ${r.seq} is not a capital job, so it has no amount to raise; give it a price instead.`, "not-capital");
      const raise = s.raise === undefined ? undefined : s.raise === null ? null : String(typedMinor(s.raise, r.seq, r.currency));
      const { seq: _seq, price: _price, gap, raise: _raise, workTitle, ...rest } = s;
      const moved = s.fieldId !== undefined && s.fieldId !== r.fieldId; // a row moved to another field is a general job there: its old type would price and post it wrongly
      return { ...r, ...(Object.fromEntries(Object.entries(rest).filter(([, v]) => v !== undefined)) as Partial<PlanRow>), ...(price !== undefined ? { price } : {}), ...(raise !== undefined ? { raise } : {}), ...(moved ? { typeCode: s.typeCode ?? null, gap: undefined } : {}), ...(gap !== undefined && input.__exact ? { gap: gap ?? undefined } : {}), ...(input.__exact ? (workTitle !== undefined ? { workTitle } : {}) : s.title !== undefined && s.title !== r.title ? { workTitle: null } : {}) }; // gap and workTitle are Undo's alone; a member's own title replaces the cut's working one: anyone else sending it changes nothing
    });
    for (const seq of input.drop) {
      const out = dropRow(rows, seq);
      if (!out.ok) throw new Refused(out.says, bySeq.get(seq)?.postedJobId ? "posted-row" : "reshape");
      rows = out.rows;
    }
    const was = rows.map((r) => r.seq);
    if (input.order) rows = inOrder(rows, input.order);
    const ordered = input.order && input.order.some((seq, i) => seq !== was[i]) ? input.order : null;
    if (input.order && !ordered && !changes.length && !input.add.length && !input.drop.length) throw new Refused("The rows are in that order already, so nothing was changed.", "empty");
    // new rows number on from the highest the plan had, in the order given, so `dependsOn` can name them and a number taken out is not reused
    let next = Math.max(0, ...stored.map((r) => r.seq)) + 1;
    const added: number[] = [];
    for (const a of input.add) {
      if (next > 60) throw new Refused("A plan holds rows numbered up to 60; take one out before adding another.", "seq-limit");
      rows.push(withDoer(newRow(a, next, actor)));
      added.push(next++);
    }
    const checked = z.array(PlanRow).min(1).max(60).safeParse(rows.map(serialise));
    if (!checked.success) { const i = checked.error.issues[0]!; throw new Refused(`Row ${rows[Number(i.path[0])]?.seq ?? "?"}: ${i.message}`, "input"); }
    const { est, at } = await writeRows(tx, actor, p, checked.data, { exact: input.__exact });
    if (p.state === "posted") await tx.updateTable("studio_plans").set({ state: "draft" }).where("id", "=", p.id).execute(); // the new job is to post
    const changed = changes.map((s) => s.seq);
    // the changed rows' values before, from the same locked read, for the chat's Undo
    const before = changes.map((s) => {
      const was = bySeq.get(s.seq)! as Record<string, unknown>;
      const keys = Object.keys(s).filter((k) => k !== "seq" && (s as Record<string, unknown>)[k] !== undefined);
      return { seq: s.seq, ...Object.fromEntries([...(s.fieldId !== undefined ? [...keys, "typeCode", "gap"] : keys), ...(s.title !== undefined ? ["workTitle"] : [])].map((k) => [k, k === "price" ? (was.price == null ? null : toDecimalString(was.price as bigint)) : was[k] ?? null])) };
    });
    await emit({ name: "studio.rows_edited", subjectType: "studio_plan", subjectId: p.id, data: { changed, added, dropped: input.drop, skipped, ...(ordered ? { order: ordered } : {}) } });
    const done = [ordered ? `the order is now ${ordered.map((s) => `#${s}`).join(", ")}` : "", changed.length ? `${rowWord(changed)} changed` : "", added.length ? `${rowWord(added)} added` : "", input.drop.length ? `${rowWord(input.drop)} taken out` : ""].filter(Boolean).join("; ");
    const left = skipped.length ? ` ${RowWord(skipped)} ${they(skipped, "is", "are")} posted already, so ${they(skipped, "it was", "they were")} left as ${they(skipped, "it is", "they are")}; change ${they(skipped, "it", "them")} on the job itself.` : "";
    // a row left without a figure takes settled work's suggestion on any save; the reply names it, so no price appears unsaid
    const suggested = est.rows.filter((r) => r.price !== null && r.price !== undefined && checked.data.find((x) => x.seq === r.seq)?.price == null).map((r) => r.seq);
    const took = suggested.length ? ` ${RowWord(suggested)} took the suggested price from settled work.` : "";
    return did(`Saved: ${done}.${left}${took} The plan is ${checked.data.length} job${checked.data.length === 1 ? "" : "s"}, ${costWords(est.estimate)}.`, { href: `/studio/${p.id}`, shows: { at, changed, before, added, dropped: input.drop, skipped, suggested, cost: costWords(est.estimate), ...(ordered ? { order: ordered, orderBefore: was } : {}) } });
  },
});

type NewRow = { title: string; fieldId: string; typeCode?: string | null; price?: number | string | null; currency?: PlanRow["currency"]; scope?: string | null; phase?: PlanRow["phase"] | null; criteria?: string[]; dependsOn?: number[] };
const newRow = (a: NewRow, seq: number, actor: Actor): PlanRow => ({ seq, title: a.title, fieldId: a.fieldId, typeCode: a.typeCode ?? null, price: typedMinor(a.price, null, a.currency ?? ownCurrency(actor)) ?? null, currency: a.currency ?? ownCurrency(actor), scope: a.scope ?? null, phase: a.phase ?? null, criteria: a.criteria ?? doneChecks(a.title), dependsOn: a.dependsOn ?? [], ...aiMarkOf(a.title, a.fieldId, a.typeCode) } as PlanRow);

export const addBrick = defineAct({
  name: "studio.addBrick",
  input: AddBrickInput,
  requires: "company",
  run: ({ input, actor, tx, emit }) => addRow(tx, actor, emit, input),
});

/** One job added to a project's plan: the plan named (it must be the project's), else the newest; a project with none gets one. Shared by
 *  studio.addBrick and an Idea's "Do it" (Checklist 48). */
export async function addRow(tx: Tx, actor: Actor, emit: Emit, input: z.infer<typeof AddBrickInput>) {
    may(actor, "job.post", null);
    const pr = await tx.selectFrom("projects").select(["id", "code", "title", "objective"]).where("id", "=", input.projectId).where("company_id", "=", actor.companyId!).forUpdate().executeTakeFirst(); // held, so two adds to a project with no plan make one plan
    if (!pr) throw new Refused("No such project.", "not-found");
    // the project's newest plan takes it; a project with none gets a plan of its own (a piece's one-row plan is never it)
    const named = input.planId ? await tx.selectFrom("studio_plans").select("id").where("id", "=", input.planId).where("project_id", "=", pr.id).where("company_id", "=", actor.companyId!).executeTakeFirst() : null;
    if (input.planId && !named) throw new Refused("That plan is not one of this project's.", "not-found");
    const last = named ?? await tx.selectFrom("studio_plans").select("id").where("project_id", "=", pr.id).where("company_id", "=", actor.companyId!).where((eb) => eb.or([eb("path", "is", null), eb("path", "!=", "piece")])).orderBy("created_at", "desc").limit(1).executeTakeFirst();
    const planId = last?.id ?? uuidv7();
    if (!last) await tx.insertInto("studio_plans").values({ id: planId, company_id: actor.companyId!, person_id: actor.personId, project_id: pr.id, objective: (pr.objective ?? pr.title).slice(0, 4000), state: "draft", path: "manual" }).execute();
    const p = await ownPlan(tx, actor, planId);
    const stored = (p.rows as (Omit<PlanRow, "price"> & { price: string | null })[]).map((r) => ({ ...r, price: r.price ? BigInt(r.price) : null }));
    const seq = Math.max(0, ...stored.map((r) => r.seq)) + 1;
    if (seq > 60) throw new Refused("This project's plan holds rows numbered up to 60; take one out before adding another.", "seq-limit");
    const checked = z.array(PlanRow).min(1).max(60).safeParse([...stored, withDoer(newRow(input, seq, actor))].map(serialise));
    if (!checked.success) throw new Refused(`The new job: ${checked.error.issues[0]!.message}`, "input");
    const { est } = await writeRows(tx, actor, p, checked.data, {});
    if (p.state === "posted") await tx.updateTable("studio_plans").set({ state: "draft" }).where("id", "=", p.id).execute(); // the new job is to post
    await emit({ name: "studio.rows_edited", subjectType: "studio_plan", subjectId: p.id, data: { changed: [], added: [seq], dropped: [], skipped: [] } });
    const row = est.rows.find((r) => r.seq === seq);
    const priced = row?.price != null ? ` at ${fmt(row.price, row.currency)}` : "";
    return did(`Added "${input.title}" to ${pr.title}'s map as job ${seq}${priced}; post it from the map when it is ready.`, { href: `/projects/${pr.code}`, shows: { planId: p.id, seq } });
}

/** The rows put in the order the member set (SPEC §The Studio · 4, client call 2026-11-03): each row named once, and none before a row it waits on, so the order stays the order things happen. */
function inOrder(rows: PlanRow[], order: number[]): PlanRow[] {
  const bySeq = new Map(rows.map((r) => [r.seq, r]));
  const twice = order.find((s, i) => order.indexOf(s) !== i);
  if (twice !== undefined) throw new Refused(`Row ${twice} is in the order twice; name each row once.`, "dup-seq");
  const unknown = order.find((s) => !bySeq.has(s));
  if (unknown !== undefined) throw new Refused(`There is no row ${unknown} in this plan.`, "not-found");
  const left = rows.filter((r) => !order.includes(r.seq)).map((r) => r.seq);
  if (left.length) throw new Refused(`The order leaves out ${rowWord(left)}; name every row, first to last.`, "input");
  const at = new Map(order.map((s, i) => [s, i]));
  for (const seq of order) {
    const first = bySeq.get(seq)!.dependsOn.find((d) => at.has(d) && at.get(d)! > at.get(seq)!);
    if (first !== undefined) throw new Refused(`Row ${seq} waits on row ${first}, so it can't come before it. Move row ${first} up first, or take it out of row ${seq}'s "Waits on".`, "order");
  }
  return order.map((s) => bySeq.get(s)!);
}

/** Pantara's flat fee for a raise (jobs/raise-fee.ts charges it at posting; House's first two are free). */
export const CAPITAL_RAISE_FEE_MINOR = RAISE_FEE.minor;
/** A capital job's words: the target, if set, and that investors' money never passes through Pantara. */
export const raiseScope = (scope: string | null, raise: string | null, currency = "GBP") => [scope, `${raise ? `Raising up to ${fmt(BigInt(raise), currency)}` : "Raising money"} · investors' money never passes through Pantara.`].filter(Boolean).join("\n\n").slice(0, 600);

export const postPlan = defineAct({
  name: "studio.postPlan",
  input: PostPlanInput,
  requires: "company",
  rate: { gate: "jobs.post", subject: (_, a) => a.companyId ?? a.personId },
  async run({ input, actor, tx, emit }) {
    const p = await ownPlan(tx, actor, input.planId);
    if (p.state === "posted") throw new Refused("Already posted.", "posted");
    // the owner reads what Pantara AI suggested and ticks before anything is posted: a dispute is judged on it (Checklist 54)
    if (!input.confirmed) throw new Refused(UNTICKED, "unconfirmed", { href: p.project_id ? `/projects/${(await tx.selectFrom("projects").select("code").where("id", "=", p.project_id).executeTakeFirst())?.code ?? ""}#run` : `/studio/${p.id}` });
    const all = (p.rows as (Omit<PlanRow, "price"> & { price: string | null })[]).map((r) => ({ ...r, price: r.price ? BigInt(r.price) : null }));
    const named = input.seqs?.length ? all.filter((r) => input.seqs!.includes(r.seq)) : all;
    const yours = named.filter((r) => r.by === "you" && !r.postedJobId); // the owner's own act: never posted (Checklist 23)
    if (input.seqs?.length && yours.length) throw new Refused(`${RowWord(yours.map((r) => r.seq))} ${they(yours.map((r) => r.seq), "is", "are")} yours to do: only the owner can, so ${they(yours.map((r) => r.seq), "it is", "they are")} on your to-do list, never posted.`, "yours");
    const byAi = named.filter((r) => r.by === "ai" && !r.postedJobId && aiMode(r.fieldId, r.title, factsOf(r)) === "full"); // a preview rides beside its market build; a row the rules no longer give Pantara AI goes to the market (review of #61)
    if (input.seqs?.length && byAi.length) throw new Refused(`${RowWord(byAi.map((r) => r.seq))} ${they(byAi.map((r) => r.seq), "is", "are")} set to Pantara AI, so ${they(byAi.map((r) => r.seq), "it is", "they are")} not posted; switch ${they(byAi.map((r) => r.seq), "it", "them")} to Market first.`, "by-ai");
    // a row Pantara AI makes is not put on the market. A capital job is a raise: it is listed at the amount it seeks and holds nothing (writeJob
    // sets no hold, so investors' money never passes through Pantara); Pantara's charge is the flat raise fee, invoiced at posting (Capital Tab)
    const chosen = named.filter((r) => !r.postedJobId && !byAi.includes(r) && !yours.includes(r)).map((r) => (r.fieldId === CAPITAL_FIELD ? { ...r, price: r.raise ? BigInt(r.raise) : null, scope: raiseScope(r.scope ?? null, r.raise ?? null, r.currency) } : r));
    if (!chosen.length) throw new Refused(all.some((r) => r.postedJobId) ? "Those rows are posted already." : byAi.length || yours.length ? "Every row left is Pantara AI's or yours to do, so there is nothing to post." : "Pick at least one row.", "none");
    const locks = await locksOf(tx, actor.companyId!, p); // a job past the plan's limit stays on the map, locked until an upgrade (client checklist 2026-12-14)
    const shut = chosen.filter((r) => locks.locked.has(r.seq)).map((r) => r.seq);
    if (shut.length) throw new Refused(`${RowWord(shut)} ${they(shut, "is", "are")} locked. ${locks.says ?? ""}`.trim(), "locked", { href: "/premium" });
    const gated = chosen.map((r) => gateWhy(all, r.seq)).find(Boolean); // a costly row waits on its test of demand (client feedback 2026-11-29)
    if (gated) throw new Refused(gated, "gated");
    const capital = chosen.filter((r) => r.fieldId === CAPITAL_FIELD);
    if (capital.length) { const why = await capitalLock(tx, actor.companyId!); if (why) throw new Refused(`${RowWord(capital.map((r) => r.seq))}: ${why}`, "capital-locked", { href: "/settings#verification" }); }
    const noTarget = capital.find((r) => !r.price || r.price <= 0n);
    if (noTarget) throw new Refused(`Row ${noTarget.seq}: say how much this raise seeks before posting it; the raise is listed at that amount.`, "raise-amount");
    const unpriced = chosen.filter((r) => !r.price || r.price <= 0n);
    if (unpriced.length) throw new Refused(`Row${unpriced.length === 1 ? "" : "s"} ${unpriced.map((r) => r.seq).join(", ")} ha${unpriced.length === 1 ? "s" : "ve"} no price: the record is too thin to suggest one, so set it yourself before posting.`, "unpriced");
    // the open-jobs cap is checked once for the whole plan before any job is written: the per-job check inside writeJob counted the
    // plan's own first rows and said "you have 10" when 8 were open (verify-CD COULD-5)
    await underCap(tx, actor.companyId!, "open_jobs", () => openJobsOf(tx, actor.companyId!), "open jobs at once", openJobsNeeded(chosen.length === all.length ? "This plan posts" : "These rows post", chosen.length, "Post fewer rows"));
    const posted: { seq: number; jobId: string; code: string; title: string; route: RoutePlan }[] = [], offers: string[] = [];
    // a job is posted with a deadline (the readiness check, Checklist 52.6): the member's own date, else the date the confirm sheet showed
    const dues = chainDues(all.map((r) => ({ seq: r.seq, weeks: r.weeks ?? null, after: r.dependsOn.map((s) => ({ seq: s })) })), Object.fromEntries(all.filter((r) => r.due).map((r) => [r.seq, r.due!])));
    for (const r of chosen) {
      const to = input.__to?.find((t) => t.seq === r.seq);
      // the owner's route for this brick (Checklist 51): the post sheet's pick, else the one set on the brick before posting
      const named = to?.companyId ?? (r.route?.pick === "chosen" ? r.route.companyId ?? undefined : undefined);
      const direct = named ? await offeredTo(tx, actor, named) : null; // offered to one company, never on the market, as jobs.post does it
      const contest = isBounty(r.title) && !direct && !to?.societyId && r.fieldId !== CAPITAL_FIELD; // a bounty goes out as a contest (Checklist 50.1)
      const route = await planRoute(tx, actor.companyId!, { fieldId: r.fieldId, hold: input.hold, chosen: !!direct || !!to?.societyId, competition: contest }, { pick: direct || to?.societyId ? "chosen" : r.route?.pick === "chosen" ? null : r.route?.pick ?? null, movesOn: r.route?.movesOn ?? undefined });
      const quiet = route.steps[0] === "team" || route.steps[0] === "known"; // offered privately first: off the Market for its 48 hours
      const parsed = JobBody.safeParse({ title: r.title, description: r.scope || r.title, /* the job's own words: the owner's written goal (their money, notes) never reaches the Market (Checklist 35) */ fieldId: r.fieldId, jobTypeCode: r.typeCode ?? undefined, price: r.price!.toString(), currency: r.currency, deadline: r.due ?? input.deadline ?? dues[r.seq] ?? null, criteria: r.criteria.map((text) => ({ text })), measures: measuresFor(r, p.success_measure), paymentTerms: input.hold ? { hold: input.hold } : {}, ...(direct || quiet ? { visibility: "members" } : to?.societyId ? { visibility: "society", societyId: to.societyId } : { visibility: input.visibility ?? "public" }) });
      if (!parsed.success) throw new Refused(`Row ${r.seq}: ${parsed.error.issues[0]?.message ?? "the job would not post"}`, "bad-job"); // a refusal, not a fault (QA row 35)
      const body = parsed.data;
      const ready = judge({ brief: EMPTY_BRIEF, draft: NO_DRAFT, access: { lines: [], set: true, live: { google: false, x: false } }, criteria: body.criteria.length, price: BigInt(body.price), currency: body.currency, hold: body.paymentTerms.hold, held: null, deadline: body.deadline ?? null }, "post", { outside: "allowed" });
      if (!ready.ready) throw new Refused(`Row ${r.seq}: ${notReadyWords(ready)}`, "not-ready");
      const out = await writeJob(tx, actor, body, { direct: !!direct || quiet, competition: contest, access: accessNeeds(`${r.workTitle ?? r.title} ${body.description}`) });
      const tick = await recordTerms(tx, { companyId: actor.companyId!, kind: "post", jobId: out.jobId, byPersonId: actor.personId, terms: termsOf(body) });
      await emit({ name: "job.terms_confirmed", subjectType: "job", subjectId: out.jobId, data: { code: out.code, version: tick.version, studioPlanId: p.id } });
      if (direct) { const note = await writeOffer(tx, actor, emit, { ...out, title: body.title }, direct.id); offers.push(`${out.code} is offered to ${direct.name}.${note}`); }
      await emit({ name: "job.posted", subjectType: "job", subjectId: out.jobId, data: { code: out.code, fieldId: body.fieldId, price: body.price.toString(), currency: body.currency, visibility: body.visibility, hold: contest ? "on_post" : body.paymentTerms.hold, studioPlanId: p.id, ...(contest && { competition: true }) } });
      posted.push({ seq: r.seq, ...out, title: body.title, route });
    }
    // rows posted earlier, on their own, join the project when several rows are later posted together as one: nothing stranded
    const rowsAfter = all.map((r) => { const hit = posted.find((x) => x.seq === r.seq); return { ...r, price: r.price?.toString() ?? null, postedJobId: hit?.jobId ?? r.postedJobId ?? null }; });
    const allPosted = rowsAfter.filter((r) => r.postedJobId);
    let project: { id: string; code: string } | null = null;
    if (p.project_id && posted.length > 0) {
      project = await tx.selectFrom("projects").select(["id", "code"]).where("id", "=", p.project_id).executeTakeFirstOrThrow();
      await intoProject(tx, actor.companyId!, p.project_id); // rows going out into a project whose jobs had all closed re-open it (review W3-close)
      // the project already exists: the rows posted now join it after the ones already there
      const last = await tx.selectFrom("project_jobs").select((eb) => eb.fn.max("position").as("m")).where("project_id", "=", p.project_id).executeTakeFirst();
      const position = Number(last?.m ?? 0);
      await tx.insertInto("project_jobs").values(posted.map((x, i) => ({ project_id: p.project_id!, job_id: x.jobId, position: position + i + 1 }))).onConflict((oc) => oc.doNothing()).execute(); // one insert, not one per row (25 F-17)
      await tx.updateTable("jobs").set({ project_id: p.project_id }).where("id", "in", posted.map((x) => x.jobId)).execute();
      const bySeq = new Map(allPosted.map((r) => [r.seq, r.postedJobId!]));
      await dependOn(tx, p.project_id, allPosted, bySeq);
    }
    // a project is made only when more than one row is posted together: a single row posted on its own stays a job on its own, even
    // when another row went out alone before it, and a one-row plan never becomes a project (SPEC §Studio 177-178; gap P2-1)
    if (!p.project_id && posted.length > 1) {
      project = await createProject(tx, actor, { title: input.title ?? headline(p.objective), objective: p.objective, jobIds: allPosted.map((r) => r.postedJobId!) });
      const bySeq = new Map(allPosted.map((r) => [r.seq, r.postedJobId!]));
      await dependOn(tx, project.id, allPosted, bySeq);
      await emit({ name: "project.created", subjectType: "project", subjectId: project.id, data: { code: project.code, jobs: allPosted.length, studioPlanId: p.id } });
    }
    // each brick routed on its own (Checklist 50.2): a step that waits on one not yet done is held, and offered when that finishes
    for (const x of posted) {
      const waits = await tx.selectFrom("project_dependencies as d").innerJoin("jobs as w", "w.id", "d.depends_on_job_id").select("w.id").where("d.job_id", "=", x.jobId).where("w.state", "not in", ["confirmed", "paid"]).executeTakeFirst();
      const r = await startRoute(tx, actor, emit, x, x.route, { held: !!waits });
      if (r.held) offers.push(`${x.code} is offered to ${ROUTE_WORDS[r.step].label.toLowerCase()} once the step before it is done.`);
      else if (r.step === "team" || r.step === "known") offers.push(`${x.code} is offered to ${r.step === "team" ? "your team" : r.offered.join(", ")} first, for ${ROUTE_WAIT_HOURS} hours.`);
    }
    const everyRowPosted = rowsAfter.every((r) => r.postedJobId || r.by === "you" || (r.by === "ai" && aiMode(r.fieldId, r.title, factsOf(r)) === "full"));
    // "I'm happy with this, let's send off": what was sent is kept as this company's own trade, unless the poster said not to (item 34)
    const kept = input.keep ? await keepAsTemplate(tx, actor, { objective: p.objective, rows: rowsAfter.filter((r) => r.postedJobId) }, (input.title ?? headline(p.objective)).slice(0, 160)).catch((e) => { if (e instanceof Refused) return null; throw e; }) : null;
    await tx.updateTable("studio_plans").set({ rows: JSON.stringify(rowsAfter), state: everyRowPosted ? "posted" : p.state, project_id: project?.id ?? p.project_id ?? null }).where("id", "=", p.id).execute();
    // the website or logo Pantara AI already made for this goal sits in its project as work done (client call 2026-11-24, 01:51:27)
    const home = project?.id ?? p.project_id;
    if (home && input.pieces?.length) await tx.updateTable("studio_plans").set({ project_id: home }).where("id", "in", input.pieces).where("company_id", "=", actor.companyId!).where("person_id", "=", actor.personId).where("path", "=", "piece").where("project_id", "is", null).execute();
    await emit({ name: "studio.posted", subjectType: "studio_plan", subjectId: p.id, data: { jobs: posted.map((x) => x.code), project: project?.code ?? null } });
    const keptWords = `${offers.length ? ` ${offers.join(" ")}` : ""}${kept ? " Kept as your trade for next time." : ""}`;
    return did(project ? `Posted ${posted.length} job${posted.length === 1 ? "" : "s"} as project ${project.code}.${keptWords}` : `Posted ${posted[0]!.code}.${keptWords}`, { href: project ? `/projects/${project.code}` : `/jobs/${posted[0]!.code}`, shows: { jobs: posted, project } });
  },
});

/** studio.postAfterAi — market rows that wait on a Pantara AI piece, posted by the server as soon as it is done (design/35): the member
 *  confirms them now, at the price and dates shown, and need not keep the page open. The job posts them as this member, through postPlan,
 *  so every check a press makes is made then. */
export const postAfterAi = defineAct({
  name: "studio.postAfterAi",
  input: PostAfterAiInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const p = await ownPlan(tx, actor, input.planId);
    if (p.state === "posted") throw new Refused("Already posted.", "posted");
    const h = heldNow(p.rows as HeldRow[], () => undefined, input.seqs);
    const seqs = input.seqs.filter((s) => !h.gone.includes(s));
    if (!seqs.length) throw new Refused("Those rows are posted already or made by Pantara AI, so there is nothing to wait for.", "none");
    if (!input.confirmed) throw new Refused(UNTICKED, "unconfirmed", { href: `/studio/${p.id}` }); // ticked now, posted when the piece is done (Checklist 54)
    const to = (input.__to ?? []).filter((t) => seqs.includes(t.seq));
    await enqueue("studio.postHeld", { planId: p.id, companyId: actor.companyId!, personId: actor.personId, seqs, confirmed: true, ...(input.hold && { hold: input.hold }), ...(to.length && { to }), since: new Date().toISOString() }, { tx });
    await emit({ name: "studio.post_waiting", subjectType: "studio_plan", subjectId: p.id, data: { seqs } });
    return did(`${RowWord(seqs)} ${they(seqs, "posts", "post")} once ${they(seqs, "its", "their")} Pantara AI piece is done; you can leave this page.`, { href: `/studio/${p.id}`, shows: { seqs } });
  },
});

/** Why this company cannot post a capital row, or null when it can: only an accepted raiser (a passed raiser check, 0090) posts one (client call 2026-11-07, Capital Tab). */
export async function capitalLock(q: Tx | Db, companyId: string): Promise<string | null> {
  return (await trustOf(q, null, companyId)).raiserPassed ? null : "Capital jobs are posted only by an accepted raiser: pass the raiser check for your company first (Settings → Verification).";
}

/** What a stored row says besides its title, for the AI rules (core/engine/cut.ts RowFacts): its type code and whether it is marked code. */
const factsOf = (r: { typeCode?: string | null; ai?: { kind?: string } | null; scope?: string | null; workTitle?: string | null }) => rowFacts(r);
// a job added by hand is offered to Pantara AI by the same rule as a cut's (client call 2026-11-07)
const aiMarkOf = (title: string, fieldId: string, typeCode?: string | null) => { const kind = aiKindOf(title, fieldId, { typeCode }); return kind ? { ai: { kind, what: null, aiHours: null, marketWeeks: null }, by: aiMode(fieldId, title, { typeCode }) === "full" ? "ai" as const : "market" as const } : {}; };

/** studio.setBy — one row done by a supplier on the market or by Pantara AI (client call 2026-11-07, Path A / Path B). */
/** studio.markYours — the owner says they did their own job, or takes that back (Checklist 23). Only a "you" row; the plan's other rows
 *  are untouched. */
export const markYours = defineAct({
  name: "studio.markYours",
  input: MarkYoursInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const p = await ownPlan(tx, actor, input.planId);
    const rows = p.rows as (Omit<PlanRow, "price"> & { price: string | null })[];
    const r = rows.find((x) => x.seq === input.seq);
    if (!r) throw new Refused(`There is no row ${input.seq} in this plan.`, "not-found");
    if (r.by !== "you") throw new Refused(`Row ${r.seq} is not yours to do: it is ${r.by === "ai" ? "Pantara AI's" : "for the market"}.`, "not-yours");
    if (!!r.doneAt === input.done) throw new Refused(input.done ? `${r.title} is marked done already.` : `${r.title} is not marked done.`, "empty");
    const doneAt = input.done ? new Date().toISOString() : null;
    await tx.updateTable("studio_plans").set({ rows: JSON.stringify(rows.map((x) => (x.seq === r.seq ? { ...x, doneAt } : x))), updated_at: new Date() }).where("id", "=", p.id).execute();
    await emit({ name: input.done ? "studio.yours_done" : "studio.yours_undone", subjectType: "studio_plan", subjectId: p.id, data: { seq: r.seq } });
    return did(input.done ? `${r.title}: done.` : `${r.title} is back on your to-do list.`, { shows: { seq: r.seq, done: input.done } });
  },
});

export const setBy = defineAct({
  name: "studio.setBy",
  input: SetByInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const p = await ownPlan(tx, actor, input.planId);
    if (p.state === "posted") throw new Refused("This plan is posted; it is not changed here.", "posted");
    const rows = p.rows as (Omit<PlanRow, "price"> & { price: string | null })[];
    const r = rows.find((x) => x.seq === input.seq);
    if (!r) throw new Refused(`There is no row ${input.seq} in this plan.`, "not-found");
    if (r.postedJobId) throw new Refused(`Row ${r.seq} is posted already, so it stays with the market.`, "posted-row");
    if (r.by === "you") throw new Refused(`Row ${r.seq} is yours to do: only the owner can, so it stays on your to-do list.`, "yours");
    if (input.by === "ai" && r.ai && aiMode(r.fieldId, r.title, factsOf(r)) === "preview") throw new Refused(`Row ${r.seq} is built on the market; ask Pantara AI for a preview of it for your developer instead.`, "preview-only");
    const code = !r.ai && isCodeRow(r.fieldId, r.title, factsOf(r)); // a code row cut before Pantara AI wrote code (client 2026-11-30)
    const unmarked = !r.ai && !code && namesPiece(r.workTitle ?? r.title) && aiAllowed(r.fieldId, r.title, factsOf(r)); // stored before today's rules allowed it (aiRowOf)
    if (input.by === "ai" && ((!r.ai && !code && !unmarked) || !aiAllowed(r.fieldId, r.title, factsOf(r)))) throw new Refused(`Pantara AI cannot build row ${r.seq}; it goes to the market.`, "not-ai");
    if ((r.by ?? "market") === input.by) throw new Refused(`Row ${r.seq} is set to ${input.by === "ai" ? "Pantara AI" : "Market"} already.`, "empty");
    if (input.by === "market" && await tx.selectFrom("studio_ai_works").select("id").where("plan_id", "=", p.id).where("seq", "=", r.seq).where("state", "=", "running").executeTakeFirst()) throw new Refused(`Pantara AI is making row ${r.seq} now; switch it once that is done.`, "ai-running");
    const saved = await tx.updateTable("studio_plans").set({ rows: JSON.stringify(rows.map((x) => (x.seq === r.seq ? { ...x, by: input.by, byPicked: input.by === "market" || undefined, ...(code && input.by === "ai" ? { ai: { kind: "code", what: null, aiHours: null, marketWeeks: null } } : {}), ...(unmarked && input.by === "ai" ? { ai: { kind: aiKindOf(r.title, r.fieldId, factsOf(r)) ?? "document", what: null, aiHours: null, marketWeeks: null } } : {}) } : x))) }).where("id", "=", p.id).returning("updated_at").executeTakeFirstOrThrow();
    await emit({ name: "studio.row_by", subjectType: "studio_plan", subjectId: p.id, data: { seq: r.seq, by: input.by } });
    return did(`Row ${r.seq} is now ${input.by === "ai" ? "made by Pantara AI" : "for the market"}.`, { href: `/studio/${p.id}`, shows: { at: new Date(saved.updated_at).toISOString(), seq: r.seq, by: input.by } });
  },
});

/** studio.setRoute — the owner changes where a brick is offered before it is posted (Checklist 51): start at the team, people they know,
 *  one company they name, or the whole Market; null puts it back to the company's switches. Steps 1-3 (a raise, a "You" job, Pantara
 *  AI's) are never offered, so their route does not change. */
export const setRoute = defineAct({
  name: "studio.setRoute",
  input: SetRouteInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const p = await ownPlan(tx, actor, input.planId);
    const rows = p.rows as (Omit<PlanRow, "price"> & { price: string | null })[];
    const r = rows.find((x) => x.seq === input.seq);
    if (!r) throw new Refused(`There is no row ${input.seq} in this plan.`, "not-found");
    if (r.postedJobId) throw new Refused(`Row ${r.seq} is posted already: change where it is offered on the job itself.`, "posted-row");
    const fixed = brickRoute({ fieldId: r.fieldId, by: r.by, aiFull: r.by === "ai" && aiMode(r.fieldId, r.title, factsOf(r)) === "full" });
    if (fixed) throw new Refused(`Row ${r.seq} goes to ${ROUTE_WORDS[fixed].label.toLowerCase()}, so it is not offered to anybody.`, "not-offered");
    if (input.pick === "chosen" && !input.companyId) throw new Refused("Name the company it goes to.", "route-no-choice", { field: "companyId" });
    const named = input.pick === "chosen" ? await offeredTo(tx, actor, input.companyId!) : null;
    if (input.pick && input.pick !== "chosen") await planRoute(tx, actor.companyId!, { fieldId: r.fieldId, chosen: false }, { pick: input.pick }); // refused in words when nobody is at that step
    const route = input.pick ? { pick: input.pick, ...(named && { companyId: named.id }), ...(input.movesOn !== undefined && { movesOn: input.movesOn }) } : null;
    await tx.updateTable("studio_plans").set({ rows: JSON.stringify(rows.map((x) => (x.seq === r.seq ? { ...x, route } : x))) }).where("id", "=", p.id).execute();
    await emit({ name: "studio.row_routed", subjectType: "studio_plan", subjectId: p.id, data: { seq: r.seq, pick: input.pick } });
    return did(route ? `Row ${r.seq} is offered to ${named ? named.name : ROUTE_WORDS[input.pick!].label.toLowerCase()} first when it is posted.` : `Row ${r.seq} follows your switches: your team, then people you know, then the Market.`, { href: `/studio/${p.id}`, shows: { seq: r.seq, pick: input.pick } });
  },
});

/** Pure: estimated rows scaled so what the plan's jobs are paid, Pantara's fee on each in it, comes within the budget (capital rows, the
 *  owner's own and Pantara AI's aside, as every total counts them: studio/money, Checklist 28); settled and member prices stay. Null when
 *  those alone reach it, or leave less than one whole unit for each estimate. */
export function fitRows<R extends { seq: number; fieldId: string; currency: string; price: bigint | null; priceFrom?: string; priceSource?: string | null; by?: "market" | "ai" | "you"; ai?: unknown }>(rows: R[], budget: bigint, currency: string): R[] | null {
  const work = rows.filter((r) => r.currency === currency && r.price && paidInMoney(r)); // Pantara AI rows are paid in credits, not from the budget
  const scales = (r: R) => r.priceFrom === "estimate" && !isFixedFee(r.priceSource);
  const withFee = (n: bigint) => n + (noFeeOnTop(currency) ? 0n : takeRate(n));
  const fixed = work.filter((r) => !scales(r)).reduce((a, r) => a + withFee(r.price!), 0n);
  const est = work.filter(scales);
  const estTotal = est.reduce((a, r) => a + r.price!, 0n);
  if (fixed >= budget || !estTotal) return null;
  // each estimate keeps at least one whole unit, so a room smaller than that cannot be fitted: the largest row took the shortfall and went negative (PR 28 review)
  if (budget - fixed < withFee(100n) * BigInt(est.length)) return null;
  // whole units each (QA 2026-11-08: £392.92); what rounding leaves lands on the largest row, so the work is the room exactly
  const scale = (room: bigint) => {
    const scaled = new Map(est.map((r) => [r.seq, ((r.price! * room) / estTotal / 100n) * 100n || 100n])); // never below one whole unit: a job fitted to £0 read as unpriced
    const big = est.reduce((a, r) => (r.price! > a.price! ? r : a)); scaled.set(big.seq, scaled.get(big.seq)! + room - [...scaled.values()].reduce((a, v) => a + v, 0n));
    return scaled;
  };
  const paid = (m: Map<number, bigint>) => [...m.values()].reduce((a, v) => a + withFee(v), 0n);
  // the most work, in whole units, whose jobs with Pantara's fee on each still come within what the budget leaves (the fee is banded per job)
  let lo = 100n * BigInt(est.length), hi = budget - fixed;
  if (paid(scale(lo)) > budget - fixed) return null;
  while (hi - lo > 100n) { const mid = (lo + hi) / 2n / 100n * 100n; if (paid(scale(mid)) <= budget - fixed) lo = mid; else hi = mid; }
  const scaled = scale(paid(scale(hi)) <= budget - fixed ? hi : lo);
  return rows.map((r) => (scaled.has(r.seq) ? { ...r, price: scaled.get(r.seq)! } : r));
}

/** studio.fitBudget — the estimates scaled to the member's stated budget, after a cut came in over it (user decision 2026-11-08). Free; still estimates. */
export const fitBudget = defineAct({
  name: "studio.fitBudget",
  input: FitBudgetInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const p = await ownPlan(tx, actor, input.planId);
    if (p.state === "posted") throw new Refused("This plan is posted; it is not changed here.", "posted");
    if (!p.budget_minor || !p.budget_currency) throw new Refused("This plan has no budget to fit; say one and I will fit the estimates to it.", "no-budget");
    const budget = BigInt(p.budget_minor); const currency = p.budget_currency;
    const rows = (p.rows as (Omit<PlanRow, "price"> & { price: string | null })[]).map((r) => ({ ...r, price: r.price ? BigInt(r.price) : null }));
    if (new Set(rows.map((r) => r.seq)).size !== rows.length) throw new Refused("Two rows of this plan share a number, so nothing was fitted; renumber them on the board first.", "dup-seq");
    const apart = budgetOf({ ...p, budget_minor: String(p.budget_minor), rows })?.apart;
    if (apart) throw new Refused(`Your budget is in ${currency} and the work is priced in ${apart}, so nothing was fitted to it.`, "other-currency"); // never compared across currencies (QA 2026-12-12 #49)
    // what is posted already comes off the budget first, at its price with Pantara's fee, as the board counts it (Checklist 28)
    const spent = payIn(planMoney({ rows: rows.filter((r) => r.postedJobId) }).all, currency);
    const fitted = spent < budget ? fitRows(rows.filter((r) => !r.postedJobId), budget - spent, currency) : null;
    if (!fitted) throw new Refused(`The prices from settled work and your own leave too little of your ${fmt(budget, currency)} budget to give each estimated job at least a whole unit, so nothing was fitted. Raise the budget, or set those prices yourself.`, "over-fixed");
    const bySeq = new Map(fitted.map((r) => [r.seq, r]));
    const out = rows.map((r) => bySeq.get(r.seq) ?? r);
    const est = await estimate(out as PlanRow[], actor, false, false);
    await tx.updateTable("studio_plans").set({ rows: JSON.stringify(est.rows.map(serialise)), estimate: JSON.stringify(est.estimate) }).where("id", "=", p.id).execute();
    await emit({ name: "studio.budget_fitted", subjectType: "studio_plan", subjectId: p.id, data: { budget: budget.toString(), currency } });
    return did(`Fitted to your ${fmt(budget, currency)} budget: the estimated jobs were scaled down together; prices from settled work and your own stay as they were. They are still estimates.`, { href: `/studio/${p.id}`, shows: { planId: p.id } });
  },
});

export const deletePlan = defineAct({
  name: "studio.deletePlan",
  input: PlanIdInput,
  requires: "company",
  async run({ input, actor, tx }) {
    const p = await ownPlan(tx, actor, input.planId);
    if (p.state === "posted") throw new Refused("A posted plan stays as the record of what was posted.", "posted");
    // the work row cascades with the plan, and a running one still owes its refund
    if (await tx.selectFrom("studio_ai_works").select("id").where("plan_id", "=", p.id).where("state", "=", "running").executeTakeFirst()) throw new Refused("Pantara AI is still making part of this plan; discard it once that is done.", "ai-running");
    await tx.deleteFrom("studio_plans").where("id", "=", p.id).execute();
    return did("Plan discarded.", { href: "/studio" });
  },
});
