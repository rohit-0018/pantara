// The agent's writes as proposals (design/29 §A proposal, end to end). The model never runs a commit or money act: it leaves a proposal,
// the member reads it on a card, and Confirm runs the stored input, checked against its hash, as that person for that company, before it
// expires, through the act's own gates (its may(), rate, op id and refusals unchanged). The proposal's id is the op id, so a double press
// runs the act once. Core writes the proposal rows in its own tx, as it does the event log; the write the member asked for is the act's.
import { createHash } from "node:crypto";
import { sql } from "kysely";
import { db, tx } from "../db/client";
import { uuidv7 } from "../ids";
import type { Act, Outcome } from "../act";
import type { Actor } from "../session";
import { keepConfirmed, type Part } from "./turns";
import { log } from "../log";
import { guardYes } from "./guard";
import { logAiAction, undoOf } from "./ai-log";

export const PROPOSAL_TTL_MS = 30 * 60_000;
// a cut writes a draft plan only and moves no money, so its card waits a day (QA 2026-11-14)
const LONG_LIVED: Record<string, number> = { "studio.decompose": 24 * 60 * 60_000 };
/** A refusal that leaves the card to be pressed again: nothing was written and nothing was charged. */
export const RETRY_CODE = "cannot-cut-retry";
// past any act's own time limit: a press whose server died mid-run can be made again (QA 2026-11-14)
const STALE_RUN = sql<boolean>`(outcome->>'started')::timestamptz < now() - interval '10 minutes'`; // well past the cut's six (studio/acts/plan CUT_MS)

/** The same hash for the same input, whatever order its keys were written in. */
export function hashInput(input: unknown): string {
  const canon = (v: unknown): unknown => Array.isArray(v) ? v.map(canon)
    : v && typeof v === "object" ? Object.fromEntries(Object.keys(v as object).sort().map((k) => [k, canon((v as Record<string, unknown>)[k])])) : v;
  return createHash("sha256").update(JSON.stringify(canon(input))).digest("hex");
}

const plain = (s: string) => s.toLowerCase().replace(/[‘’“”"'`]/g, "").replace(/[–—]/g, "-").replace(/\s+/g, " ").trim();

/** Whether the member said it: the intent quoted with a write must occur in one of the member's own turns. A write suggested by text the
 *  agent read (another company's job, a message) has no such quote, and is refused before any card is drawn (design/29 §Intent). */
export function intentHeard(intent: string, memberSaid: string[]): boolean {
  const q = plain(intent).replace(/^[.,;:!?\s]+|[.,;:!?\s]+$/g, "");
  if (q.length < 3) return false;
  return memberSaid.some((t) => plain(t).includes(q));
}

export type Proposal = { id: string; act: string; input: Record<string, unknown>; tier: "commit" | "money"; intent: string; state: string; expiresAt: Date };

/** Leave a proposal in a conversation of this person and this company. The caller has checked the input parses and the intent was heard. */
/** A card of one of these acts stands alone in a conversation: drawing a new one marks the one still waiting as replaced, so two "Break
 *  this into jobs" cards never wait side by side (2026-11-25). */
const REPLACES = new Set(["studio.decompose", "studio.postPlan", "studio.fitBudget"]);
export const REPLACED = "replaced";

export async function propose(actor: Actor, threadId: string, p: { act: string; input: Record<string, unknown>; tier: "commit" | "money"; intent: string; /** cards still waiting this one stands in for */ replaces?: string[] }): Promise<Proposal> {
  const id = uuidv7();
  const expiresAt = new Date(Date.now() + (LONG_LIVED[p.act] ?? PROPOSAL_TTL_MS));
  await tx(async (t) => {
    const thread = await t.selectFrom("assistant_threads").select("id").where("id", "=", threadId).where("person_id", "=", actor.personId).where("company_id", "=", actor.companyId!).executeTakeFirst();
    if (!thread) throw new Error("proposal for a conversation that is not this person's");
    if (REPLACES.has(p.act)) await t.updateTable("agent_proposals").set({ state: "expired", decided_at: sql`now()`, outcome: JSON.stringify({ code: REPLACED, says: "Replaced by the newer card below." }) })
      .where("thread_id", "=", threadId).where("act", "=", p.act).where("state", "=", "pending").execute();
    const same = p.act === "studio.quoteAiWork" ? sql<boolean>`input_hash = ${hashInput(p.input)}` : p.replaces?.length ? sql<boolean>`id = any(${p.replaces}::uuid[])` : null; // one card waits per piece
    if (same) await t.updateTable("agent_proposals").set({ state: "expired", decided_at: sql`now()`, outcome: JSON.stringify({ code: REPLACED, says: "Replaced by the newer card below." }) })
      .where("thread_id", "=", threadId).where("act", "=", p.act).where("state", "=", "pending").where(same).execute();
    await t.insertInto("agent_proposals").values({ id, thread_id: threadId, company_id: actor.companyId!, person_id: actor.personId, act: p.act, input: JSON.stringify(p.input), input_hash: hashInput(p.input), tier: p.tier, intent: p.intent, expires_at: expiresAt }).execute();
  });
  return { id, ...p, state: "pending", expiresAt };
}

const refused = (says: string, code: string): Outcome => ({ ok: false, refused: true, says, code });

/** The member's press. `actOf` finds the act by name in the agent's catalogue; an act that is not there is never run. */
export async function confirmProposal(id: string, actor: Actor, actOf: (name: string) => Act<unknown, unknown> | null, after?: (act: string, input: Record<string, unknown>, out: Outcome, threadId: string) => Promise<Part | Part[] | null>): Promise<Outcome> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return refused("No such proposal.", "not-found");
  if (!actor.personId || !actor.companyId) return refused("Sign in and act for a company to confirm this.", "auth");
  const row = await tx(async (t) => {
    const r = await t.updateTable("agent_proposals").set({ state: "running", outcome: sql`jsonb_build_object('started', now())` })
      .where("id", "=", id).where("person_id", "=", actor.personId).where("company_id", "=", actor.companyId!).where((eb) => eb.or([eb("state", "=", "pending"), eb.and([eb("state", "=", "running"), STALE_RUN])])).where("expires_at", ">", sql<Date>`now()`)
      .returning(["id", "act", "input", "input_hash", "tier", "thread_id"]).executeTakeFirst();
    if (r) return r;
    // say why, and mark one that ran out; another person's or another company's proposal is simply not there
    const seen = await t.selectFrom("agent_proposals").select(["state", "expires_at", "act", "outcome"]).where("id", "=", id).where("person_id", "=", actor.personId).where("company_id", "=", actor.companyId!).executeTakeFirst();
    if (seen?.state === "pending") await t.updateTable("agent_proposals").set({ state: "expired", decided_at: sql`now()` }).where("id", "=", id).execute();
    return seen ? { gone: seen.state === "pending" ? "expired" : (seen.outcome as { code?: string } | null)?.code === REPLACED ? REPLACED : seen.state, life: LONG_LIVED[seen.act] ? "24 hours" : "30 minutes" } : null;
  });
  if (!row) return refused("No such proposal.", "not-found");
  if ("gone" in row) return refused(row.gone === REPLACED ? "A newer card replaced this one: use the card below." : row.gone === "expired" ? `This proposal ran out after ${row.life}. Ask again and a fresh one is drawn.` : row.gone === "declined" ? "Not now: this one was passed over. Ask again and a fresh one is drawn." : row.gone === "running" ? "This is still running. Give it a moment before pressing again." : "This proposal was already decided.", `proposal-${row.gone}`);
  const finish = (state: "done" | "refused", outcome: Outcome) => db().updateTable("agent_proposals").set({ state, outcome: JSON.stringify(outcome, (_, v) => typeof v === "bigint" ? v.toString() : v), decided_at: sql`now()` }).where("id", "=", id).execute();
  const input = row.input as Record<string, unknown>;
  if (hashInput(input) !== row.input_hash) { const o = refused("This proposal changed after it was drawn, so it was not run.", "proposal-changed"); await finish("refused", o); return o; }
  const act = actOf(row.act);
  if (!act) { const o = refused("The agent cannot do that.", "not-a-tool"); await finish("refused", o); return o; }
  // the server's own check of what Pantara AI never does, on this press (Checklist Part 5 item 62): who pressed, and for money the owner's limits
  const v = await guardYes(row.act, input, actor);
  if (!v.ok) { const o = refused(v.says, `never-${v.kind}`); await finish("refused", o); return o; }
  const out = await act(input, { actor, opId: row.id });
  if (out.ok) await keptWithYes(row, input, out, actor); // in Pantara AI's log with the yes that allowed it
  if (!out.ok && out.code === RETRY_CODE) { await db().updateTable("agent_proposals").set({ state: "pending", outcome: JSON.stringify(out) }).where("id", "=", id).execute(); return out; } // the same card is pressed again, and no note is kept per press
  await finish(out.ok ? "done" : "refused", out);
  const cards = out.ok && after ? await after(row.act, input, out, row.thread_id).catch((e) => { log.error({ err: String(e), act: row.act }, "cards after a confirm failed"); return null; }) : null; // cards are a courtesy: the act has run
  await keepConfirmed(row.thread_id, row.act, out, row.id, cards ? [cards].flat() : []);
  return out;
}

/** A confirmed card in Pantara AI's log: what it did, the person whose yes allowed it, the undo where there is one. A courtesy to the act. */
async function keptWithYes(row: { id: string; act: string; thread_id: string }, input: Record<string, unknown>, out: Outcome, actor: Actor) {
  if (!out.ok) return;
  await tx(async (t) => {
    const th = await t.selectFrom("assistant_threads").select("project_id").where("id", "=", row.thread_id).executeTakeFirst();
    await logAiAction(t, { companyId: actor.companyId!, projectId: th?.project_id ?? null, act: row.act, says: out.says, href: out.href ?? null, proposalId: row.id,
      allowed: { by: "yes", personId: actor.personId }, undo: undoOf(row.act, input, out.shows) });
  }).catch((e: unknown) => log.error({ act: row.act, err: String(e) }, "Pantara AI's action not logged"));
}

/** "Not now": the proposal is closed, and the agent is told so it does not draw it again unasked. */
export async function declineProposal(id: string, actor: Actor): Promise<boolean> {
  if (!actor.companyId) return false;
  const r = await db().updateTable("agent_proposals").set({ state: "declined", decided_at: sql`now()` })
    .where("id", "=", id).where("person_id", "=", actor.personId).where("company_id", "=", actor.companyId).where("state", "=", "pending").executeTakeFirst();
  return Number(r.numUpdatedRows) === 1;
}

/** The proposals of one conversation, for its cards: only this person's, for this company. */
export async function proposalsOf(threadId: string, actor: Actor) {
  if (!actor.companyId) return [];
  return db().selectFrom("agent_proposals").select(["id", "act", "input", "tier", "intent", "state", "outcome", "expires_at", "created_at"])
    .where("thread_id", "=", threadId).where("person_id", "=", actor.personId).where("company_id", "=", actor.companyId).orderBy("created_at").execute();
}
