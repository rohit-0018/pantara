// The cards a change leaves in the thread, worked out by the server from what is stored now, never from the model's words (design/29 §Job cards).
import type { Actor } from "@/core/session";
import type { BoardData, Part, PlanCard } from "@/core/agent/turns";
import { planById, postedJobs } from "@/modules/studio/queries";
import { fieldHues } from "@/modules/studio/studio-queries";
import { boardOf, budgetOf } from "@/modules/studio/board";
import { fmt } from "@/core/money";
import { boardExtras } from "@/modules/studio/insights";
import { jobTypes } from "@/modules/jobs/queries";
import { ongoingCards } from "@/modules/assistant/job-cards";
import { propose } from "@/core/agent/proposals";
import { log } from "@/core/log";
import { db } from "@/core/db/client";
import { sql } from "kysely";
import { isPicture } from "@/modules/studio/ai-work";
import { locksOf } from "@/modules/studio/locks";

type Plan = NonNullable<Awaited<ReturnType<typeof planById>>>;

/** The plan's board with the field colours and job-type names the canvas uses. */
export async function boardFor(p: Plan): Promise<BoardData> {
  const [hues, types, extras, locks] = await Promise.all([fieldHues(), jobTypes(), boardExtras(p), locksOf(db(), p.company_id, p)]);
  const b = boardOf(p, hues, Object.fromEntries(types.map((t) => [t.code, t.name])), extras);
  return locks.locked.size ? { ...b, locks: locks.says, bricks: b.bricks.map((c) => (locks.locked.has(c.seq) ? { ...c, locked: true } : c)) } : b;
}

export async function planCardsOf(p: Plan, seqs: Set<number>): Promise<PlanCard[] | undefined> {
  const plan = (await boardFor(p)).bricks.filter((b) => seqs.has(b.seq));
  return plan.length ? plan : undefined;
}

/** The compact summary strip a change to a plan leaves under it, worked out from the plan as stored now. */
export async function planStrip(planId: string, actor: Actor): Promise<Part | null> {
  const p = /^[0-9a-f-]{36}$/.test(planId) ? await planById(planId, actor.companyId!) : null;
  return p ? { type: "board", sections: ["summary"], compact: true, board: { ...(await boardFor(p)), bricks: [] } } : null;
}

const nums = (v: unknown) => (Array.isArray(v) ? v.map(Number).filter(Number.isInteger) : []);

/** After an act that went through: the rows or jobs it changed, as cards of how they stand now. */
export async function cardsAfter(act: string, input: Record<string, unknown>, shows: unknown, actor: Actor): Promise<Part | null> {
  const name = act.replace(".", "_"); const s = (shows ?? {}) as Record<string, unknown>;
  if (name === "studio_editRows") {
    const p = await planById(String(input.planId), actor.companyId!);
    const plan = p && await planCardsOf(p, new Set([...nums(s.changed), ...nums(s.added)]));
    return plan ? { type: "tool", name: "studio_plan", line: "the changed jobs, as they stand now", rows: plan.length, sources: [], plan } : null;
  }
  if (name === "studio_planFromDeals") {
    const p = await planById(String(s.planId), actor.companyId!);
    const plan = p && await planCardsOf(p, new Set(p.rows.map((r) => r.seq)));
    return plan ? { type: "tool", name: "studio_plan", line: "the bricks, ready for fees and posting", rows: plan.length, sources: [], plan } : null;
  }
  const ids = name === "jobs_edit" ? [String(input.jobId)] : undefined;
  const codes = name === "projects_repriceJobs" ? ((s.changed as { code: string }[] | undefined) ?? []).map((c) => c.code) : undefined;
  if (!ids && !codes?.length) return null;
  const jobs = await ongoingCards(actor.companyId!, { ids, codes });
  return jobs.length ? { type: "tool", name: "my_jobs", line: "the changed jobs, as they stand now", rows: jobs.length, sources: [], jobs } : null;
}

const PLAN_CHANGES = new Set(["studio_fitBudget", "studio_planFromDeals", "studio_editRows", "studio_savePlan", "studio_decompose", "studio_tailorPlan", "studio_postPlan"]);

/** Everything a change leaves in the thread: its cards, and for a plan the summary strip of how it stands now. */
export async function partsAfter(act: string, input: Record<string, unknown>, shows: unknown, actor: Actor, /** the conversation, for a card a cut leaves to decide */ threadId?: string): Promise<Part[]> {
  const name = act.replace(".", "_");
  const planId = String(input.planId ?? (shows as { planId?: string } | undefined)?.planId ?? "");
  const [card, strip, budget] = await Promise.all([cardsAfter(act, input, shows, actor).catch(() => null), PLAN_CHANGES.has(name) ? planStrip(planId, actor).catch(() => null) : null,
    name === "studio_decompose" && threadId ? overBudget(planId, actor, threadId).catch(() => null) : name === "studio_quoteAiWork" && threadId ? runCard(input, shows, actor, threadId).catch((e) => { log.error({ err: String(e), act: name }, "Studio card not drawn"); return null; })
    : name === "studio_sizeAiChange" && threadId ? changeCard(input, shows, actor, threadId).catch((e) => { log.error({ err: String(e), act: name }, "Studio card not drawn"); return null; }) : null]);
  const work = (act === "studio.runAiWork" || act === "studio.changeAiWork") && typeof (shows as { workId?: unknown } | undefined)?.workId === "string" ? { type: "work" as const, workId: (shows as { workId: string }).workId } : null;
  return [card, strip, budget, work].filter((x): x is Part => !!x);
}

/** The credits cards still waiting in this conversation for the same piece (plan and row), which a newer one replaces. */
async function waitingRuns(threadId: string, planId: string, seq: number, actor: Actor): Promise<string[]> {
  if (!planId || !Number.isInteger(seq)) return [];
  const rows = await db().selectFrom("agent_proposals as a").innerJoin("studio_ai_works as w", (j) => j.on(sql<boolean>`w.id::text = a.input->>'quoteId'`)).select("a.id")
    .where("a.thread_id", "=", threadId).where("a.person_id", "=", actor.personId).where("a.act", "=", "studio.runAiWork").where("a.state", "=", "pending")
    .where("w.company_id", "=", actor.companyId!).where("w.plan_id", "=", planId).where("w.seq", "=", seq).execute();
  return rows.map((r) => r.id);
}

/** After Pantara AI's free check: the card that spends the checked credits, so a request in the conversation ends in work (client call 2026-11-13). */
async function runCard(input: Record<string, unknown>, shows: unknown, actor: Actor, threadId: string): Promise<Part | null> {
  const s = (shows ?? {}) as { quoteId?: string; state?: string; credits?: number; delivers?: string; model?: string };
  if (s.state !== "quoted" || !s.quoteId) return null;
  const n = s.credits ?? 0; const credits = `${n} credit${n === 1 ? "" : "s"}`;
  const pr = await propose(actor, threadId, { act: "studio.runAiWork", tier: "commit", intent: `Make job ${String(input.seq)} with Pantara AI`, input: { quoteId: s.quoteId }, replaces: await waitingRuns(threadId, String(input.planId ?? ""), Number(input.seq), actor) });
  // a new logo's card says how many directions it draws, and lets the member pick (call 2026-11-26, 17:39: "how many copies should I make?")
  const q = await db().selectFrom("studio_ai_works").select(["kind", "title", "versions"]).where("id", "=", s.quoteId).executeTakeFirst();
  const versions = q?.kind === "visual" && !isPicture(q.title) ? { quoteId: s.quoteId, n: q.versions ?? 3 } : undefined;
  return { type: "proposal", id: pr.id, act: pr.act, tier: pr.tier, ...(versions && { versions }), title: `Pantara AI makes job ${String(input.seq)} for ${credits}`, lines: [s.delivers ?? "", s.model ?? ""].filter(Boolean) /* the title says the credits; less said (call 2026-11-26, 17:15) */, yes: `Make it (${credits})`, no: "Not now" };
}

/** After a change was priced for free: the card that spends it and makes the next version (client call 2026-11-24, 01:43:19). */
async function changeCard(input: Record<string, unknown>, shows: unknown, actor: Actor, threadId: string): Promise<Part | null> {
  const s = (shows ?? {}) as { quoteId?: string; size?: string; credits?: number; why?: string };
  if (!s.quoteId) return null;
  const n = s.credits ?? 0; const credits = `${n} credit${n === 1 ? "" : "s"}`;
  const pr = await propose(actor, threadId, { act: "studio.changeAiWork", tier: "commit", intent: String(input.ask ?? "Change the result"), input: { quoteId: s.quoteId } });
  return { type: "proposal", id: pr.id, act: pr.act, tier: pr.tier, title: `Change it for ${credits}`, lines: [s.why ?? "", "The new version lands beside the old one, which stays. Credits come back if it fails."].filter(Boolean), yes: `Change it (${credits})`, no: "Not now" };
}

const sourceWords = (b: PlanCard) => b.priceFrom === "settled" ? b.priceSource ?? "settled work" : b.priceSource ? `source: ${b.priceSource}` : "AI estimate";

/** After a cut that came in over the member's budget, always (user decision 2026-11-08): the overrun said, with its biggest lines as the proof,
 *  and one card to fit the estimates to the budget; Not now keeps the real estimates. */
export async function overBudget(planId: string, actor: Actor, threadId: string): Promise<Part | null> {
  const p = /^[0-9a-f-]{36}$/.test(planId) ? await planById(planId, actor.companyId!) : null;
  const b = p ? budgetOf(p, await postedJobs(p)) : null; // the board's own total, fee in it (Checklist 28)
  if (!p || !b?.over) return null;
  const board = await boardFor(p);
  const big = board.bricks.filter((x) => x.fieldId !== "CP" && x.price && x.currency === b.currency).sort((a, z) => (BigInt(z.price!) > BigInt(a.price!) ? 1 : -1)).slice(0, 2);
  const proof = big.map((x) => `${x.title} ${fmt(BigInt(x.price!), x.currency)} (${sourceWords(x)})`).join("; ");
  const total = fmt(BigInt(b.totalMinor), b.currency); const budget = fmt(BigInt(b.minor), b.currency);
  const pr = await propose(actor, threadId, { act: "studio.fitBudget", tier: "commit", intent: "Fit the estimates to my budget", input: { planId: p.id } });
  return { type: "proposal", id: pr.id, act: pr.act, tier: pr.tier, title: `The jobs come to ${total} with Pantara's fee, over your ${budget} budget`, lines: [`The biggest: ${proof}.`, "Fitting scales the estimated jobs down together, Pantara's fee on each inside the budget; prices from settled work and your own stay."], yes: `Fit to my budget (${budget})`, no: `Keep the real estimates (${total})` };
}

/** The Undo of a plan edit: a proposal that sets the changed rows back, refused if the plan moved since. */
export async function undoFor(input: Record<string, unknown>, shows: unknown, actor: Actor, threadId: string): Promise<string | null> {
  const s = (shows ?? {}) as { at?: string; before?: unknown[]; added?: number[]; dropped?: number[]; orderBefore?: number[] };
  if (!s.at || s.dropped?.length || !(s.before?.length || s.added?.length || s.orderBefore?.length)) return null;
  const p = await propose(actor, threadId, { act: "studio.editRows", tier: "commit", intent: "Undo the last change", input: { planId: String(input.planId), at: s.at, __exact: true, set: s.before ?? [], add: [], drop: s.added ?? [], ...(s.orderBefore?.length ? { order: s.orderBefore } : {}) } });
  return p.id;
}
