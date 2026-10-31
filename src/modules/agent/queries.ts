// The Studio's conversations (design/29 §Data): each person's own, inside their company, readable by nobody else, as the assistant's are.
import { sql } from "kysely";
import { db } from "@/core/db/client";
import type { Actor } from "@/core/session";
import type { Part } from "@/core/agent/turns";
import type { Source } from "@/core/ports/engine";
import { HISTORY } from "./acts/say";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** `planId`: only the conversations that made that plan. */
export async function studioThreads(actor: Actor, planId?: string) {
  if (!actor.companyId) return [];
  return db().selectFrom("assistant_threads").select(["id", "title", "created_at", "plan_ids"]).where("company_id", "=", actor.companyId).where("person_id", "=", actor.personId)
    .where("surface", "=", "studio").$if(!!planId, (q) => q.where(sql<boolean>`${planId}::uuid = any(plan_ids)`)).orderBy("created_at", "desc").limit(60).execute();
}

export type ProposalState = { state: string; says: string | null; href: string | null; expiresAt: Date };
export type Convo = NonNullable<Awaited<ReturnType<typeof conversation>>>;

/** One conversation with its turns in order, each turn's parts (an older turn has only its words), and its proposals' states now. */
export async function conversation(id: string, actor: Actor) {
  if (!actor.companyId || !UUID.test(id)) return null;
  const t = await db().selectFrom("assistant_threads").select(["id", "title", "plan_ids", "project_id", "job_id", "created_at"]).where("id", "=", id).where("company_id", "=", actor.companyId).where("person_id", "=", actor.personId).executeTakeFirst();
  if (!t) return null;
  const [turns, props] = await Promise.all([
    db().selectFrom("assistant_turns").select(["id", "role", "body", "parts", "sources", "credits", "created_at"]).where("thread_id", "=", id).orderBy("created_at").orderBy("id").execute(),
    db().selectFrom("agent_proposals").select(["id", "state", "outcome", "expires_at"]).where("thread_id", "=", id).where("person_id", "=", actor.personId).where("company_id", "=", actor.companyId).execute(),
  ]);
  const now = Date.now();
  const proposals: Record<string, ProposalState> = Object.fromEntries(props.map((p) => {
    const o = p.outcome as { says?: string; href?: string } | null;
    return [p.id, { state: p.state === "pending" && +p.expires_at < now ? "expired" : p.state, says: o?.says ?? null, href: o?.href ?? null, expiresAt: p.expires_at }];
  }));
  return {
    ...t,
    turns: turns.map((u) => ({ id: u.id, role: u.role as "member" | "assistant", body: u.body, credits: u.credits, at: u.created_at, sources: (u.sources ?? []) as Source[], parts: (u.parts as Part[] | null) ?? (u.role === "assistant" ? [{ type: "text", text: u.body } as Part] : []) })),
    proposals,
  };
}

/** The project a conversation is about, when it is this company's. */
export async function projectScope(projectId: string | null, actor: Actor) {
  if (!projectId || !actor.companyId) return null;
  return (await db().selectFrom("projects").select(["id", "code", "title"]).where("id", "=", projectId).where("company_id", "=", actor.companyId).executeTakeFirst()) ?? null;
}

/** The job a conversation is about, while this company holds it. */
export async function jobScope(jobId: string | null, actor: Actor) {
  if (!jobId || !actor.companyId) return null;
  return (await db().selectFrom("jobs").select(["id", "code", "title", "state", "deadline", "price", "currency", sql<number | null>`(deadline::date - current_date)`.as("days")]).where("id", "=", jobId).where("holder_company_id", "=", actor.companyId).executeTakeFirst()) ?? null;
}

/** The conversation a proposal of this person's belongs to, and that conversation's plans, newest last. */
export async function proposalThread(id: string, actor: Actor) {
  if (!actor.companyId || !UUID.test(id)) return null;
  return (await db().selectFrom("agent_proposals as p").innerJoin("assistant_threads as t", "t.id", "p.thread_id").select(["t.id", "t.plan_ids"])
    .where("p.id", "=", id).where("p.person_id", "=", actor.personId).where("p.company_id", "=", actor.companyId).executeTakeFirst()) ?? null;
}

/** What the member said in a conversation of theirs, the newest HISTORY turns as a turn reads them, so the chips after a Confirm match a turn's. */
export async function memberSaid(threadId: string, actor: Actor): Promise<string[]> {
  if (!actor.companyId || !UUID.test(threadId)) return [];
  return (await db().selectFrom("assistant_turns as u").innerJoin("assistant_threads as t", "t.id", "u.thread_id").select(["u.role", "u.body"])
    .where("u.thread_id", "=", threadId).where("t.person_id", "=", actor.personId).where("t.company_id", "=", actor.companyId)
    .orderBy("u.created_at", "desc").orderBy("u.id", "desc").limit(HISTORY).execute()).filter((u) => u.role === "member").map((u) => u.body);
}
