// The Studio's conversations (design/29 §Data): each person's own, inside their company, readable by nobody else, as the assistant's are.
import { versionsOf } from "@/core/agent/branches";
import { sql } from "kysely";
import { db } from "@/core/db/client";
import type { Actor } from "@/core/session";
import type { Part } from "@/core/agent/turns";
import type { Source } from "@/core/ports/engine";
import { HISTORY, earlierDigest } from "./context"; // not via acts/say, which imports this file back
import { bookmarksOf } from "./bookmarks";
import { FACT_KINDS, type FounderFacts } from "./founder";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** `planId`: only the conversations that made that plan. Latest said in first (design/29 §Sidebar). */
export async function studioThreads(actor: Actor, planId?: string) {
  if (!actor.companyId) return [];
  return db().selectFrom("assistant_threads as t").select(["t.id", "t.title", "t.created_at", "t.plan_ids", sql<Date>`coalesce((select max(u.created_at) from assistant_turns u where u.thread_id = t.id), t.created_at)`.as("last_at")])
    .where("t.company_id", "=", actor.companyId).where("t.person_id", "=", actor.personId).where("t.surface", "=", "studio")
    .$if(!!planId, (q) => q.where(sql<boolean>`${planId}::uuid = any(t.plan_ids)`)).orderBy("last_at", "desc").limit(60).execute();
}

/** This person's own other Studio conversations and their plans, newest first, so context rolls across chats (client call 2026-11-24, 52:40). */
export async function elsewhere(actor: Actor, threadId: string, limit = 8, /** read as the project's own talk instead */ skip: string[] = []): Promise<string> {
  if (!actor.companyId) return "";
  const rows = await db().selectFrom("assistant_threads as t").select(["t.title", "t.goal",
    sql<{ objective: string; state: string }[]>`coalesce((select json_agg(json_build_object('objective', left(p.objective, 160), 'state', p.state) order by p.created_at) from studio_plans p where p.id = any(t.plan_ids) and p.company_id = t.company_id), '[]'::json)`.as("plans"),
    sql<Date>`coalesce((select max(u.created_at) from assistant_turns u where u.thread_id = t.id), t.created_at)`.as("last_at")])
    .where("t.company_id", "=", actor.companyId).where("t.person_id", "=", actor.personId).where("t.surface", "=", "studio").where("t.id", "<>", threadId)
    .$if(skip.length > 0, (q) => q.where("t.id", "not in", skip))
    .orderBy("last_at", "desc").limit(limit).execute();
  const plain = (t: string) => t.replace(/[<>]/g, " "); // read inside <record>: no tag of the member's own closes it
  return rows.map((r) => `- ${plain((r.title ?? "Untitled").slice(0, 80))}${r.goal ? ` (${r.goal})` : ""}${r.plans.length ? `: ${r.plans.map((p) => `${plain(p.objective)} [${p.state}]`).join("; ")}` : ""}`).join("\n").slice(0, 2400);
}

export const TALK_CHARS = 12_000;
const TALK_THREADS = 4, TALK_TURNS = 60, TALK_EACH = 6_000;
/** This person's other conversations about a project, the one it was planned in too, newest first: what was asked, what Pantara AI
 *  suggested and what was settled (plan review 2026-12-09; status report 2026-12-11, B06). */
export async function projectTalk(actor: Actor, projectId: string, threadId: string): Promise<{ text: string; ids: string[] }> {
  if (!actor.companyId || !UUID.test(projectId)) return { text: "", ids: [] };
  // index 0068 is partial on project_id, so the plan_ids branch scans one person's studio threads, as elsewhere() does
  const threads = await db().selectFrom("assistant_threads as t").select(["t.id", "t.title", "t.project_id", sql<Date>`coalesce((select max(u.created_at) from assistant_turns u where u.thread_id = t.id), t.created_at)`.as("last_at")])
    .where("t.company_id", "=", actor.companyId).where("t.person_id", "=", actor.personId).where("t.surface", "=", "studio").where("t.id", "<>", threadId)
    .where(sql<boolean>`exists (select 1 from projects pr where pr.id = ${projectId} and pr.company_id = ${actor.companyId})`)
    .where(sql<boolean>`(t.project_id = ${projectId} or exists (select 1 from studio_plans p where p.company_id = t.company_id and p.project_id = ${projectId} and p.id = any(t.plan_ids)))`)
    .orderBy("last_at", "desc").limit(TALK_THREADS).execute();
  if (!threads.length) return { text: "", ids: [] };
  const turns = await sql<{ thread_id: string; role: string; body: string }>`select t.id as thread_id, u.role, u.body from unnest(${threads.map((t) => t.id)}::uuid[]) as t(id)
    cross join lateral (select role, body, created_at, id from assistant_turns where thread_id = t.id order by created_at desc, id desc limit ${TALK_TURNS}) u order by u.created_at desc, u.id desc`.execute(db());
  const plain = (t: string) => t.replace(/[<>]/g, " ");
  const blocks: string[] = []; const ids: string[] = []; let n = 0;
  for (const t of threads) {
    const said = earlierDigest(turns.rows.filter((u) => u.thread_id === t.id).reverse(), TALK_EACH, true).text;
    if (!said) continue;
    const block = `- ${t.project_id === projectId ? "Earlier conversation" : "Planned in"} "${plain((t.title ?? "Untitled").slice(0, 80))}", last on ${new Date(t.last_at).toISOString().slice(0, 10)}:\n${plain(said)}`;
    if (n + block.length + 1 > TALK_CHARS) break;
    blocks.push(block); ids.push(t.id); n += block.length + 1;
  }
  return { text: blocks.join("\n"), ids };
}

/** The person's own Studio conversations whose title or a turn contains `q`, newest first. */
export async function searchThreads(actor: Actor, q: string) {
  const term = q.trim().slice(0, 80);
  if (!actor.companyId || !term) return [];
  const like = `%${term.replace(/[\\%_]/g, "\\$&")}%`;
  return db().selectFrom("assistant_threads as t").select(["t.id", "t.title", "t.created_at", sql<string | null>`(select p.state from studio_plans p where p.id = t.plan_ids[cardinality(t.plan_ids)] and p.company_id = ${actor.companyId})`.as("state")])
    .where("t.company_id", "=", actor.companyId).where("t.person_id", "=", actor.personId).where("t.surface", "=", "studio")
    .where(sql<boolean>`(t.title ilike ${like} or exists (select 1 from assistant_turns u where u.thread_id = t.id and u.body ilike ${like}))`)
    .orderBy("t.created_at", "desc").limit(20).execute();
}

export type Found = {
  threads: { id: string; title: string | null; created_at: Date; state: string | null }[];
  projects: { id: string; code: string; title: string }[];
  jobs: { id: string; code: string; title: string; held: boolean; projectId: string | null }[];
  plans: { id: string; objective: string; state: string }[];
};

/** The sidebar's one search: the person's own Studio conversations, and the company's projects, jobs (posted or held) and plans, newest first. */
export async function searchStudio(actor: Actor, q: string): Promise<Found> {
  const none: Found = { threads: [], projects: [], jobs: [], plans: [] };
  const term = q.trim().slice(0, 80);
  if (!actor.companyId || term.length < 2) return none;
  const co = actor.companyId;
  const like = `%${term.replace(/[\\%_]/g, "\\$&")}%`;
  const [threads, projects, jobs, plans] = await Promise.all([
    searchThreads(actor, term),
    db().selectFrom("projects").select(["id", "code", "title"]).where("company_id", "=", co).where((w) => w.or([w("title", "ilike", like), w("code", "ilike", like)])).orderBy("created_at", "desc").limit(8).execute(),
    db().selectFrom("jobs").select(["id", "code", "title", "project_id", "holder_company_id"]).where((w) => w.or([w("company_id", "=", co), w("holder_company_id", "=", co)]))
      .where((w) => w.or([w("title", "ilike", like), w("code", "ilike", like)])).orderBy("created_at", "desc").limit(8).execute(),
    db().selectFrom("studio_plans").select(["id", "objective", "state"]).where("company_id", "=", co).where("objective", "ilike", like).orderBy("updated_at", "desc").limit(8).execute(),
  ]);
  return { threads, projects, plans, jobs: jobs.map((j) => ({ id: j.id, code: j.code, title: j.title, held: j.holder_company_id === co, projectId: j.project_id })) };
}

/** Whether the conversation is this person's own, in the company they act for. */
export async function ownsThread(id: string, actor: Actor) {
  if (!actor.companyId || !UUID.test(id)) return false;
  return !!(await db().selectFrom("assistant_threads").select("id").where("id", "=", id).where("company_id", "=", actor.companyId).where("person_id", "=", actor.personId).where("surface", "=", "studio").executeTakeFirst());
}

/** The person's own Studio conversation, only when something has been said in it: what /studio comes back to. */
export async function spokenThread(id: string, actor: Actor) {
  if (!actor.companyId || !UUID.test(id)) return false;
  return !!(await db().selectFrom("assistant_threads as t").select("t.id").where("t.id", "=", id).where("t.company_id", "=", actor.companyId).where("t.person_id", "=", actor.personId).where("t.surface", "=", "studio")
    .where(sql<boolean>`exists (select 1 from assistant_turns u where u.thread_id = t.id)`).executeTakeFirst());
}

export type Pins = Record<"thread" | "project" | "job", string[]>;

/** The person's pins, latest first; a pin whose item is no longer theirs to see is left out in the query itself. */
export async function pinsOf(actor: Actor): Promise<Pins> {
  const out: Pins = { thread: [], project: [], job: [] };
  if (!actor.companyId) return out;
  const rows = await db().selectFrom("studio_pins as sp").select(["sp.kind", "sp.ref_id"]).where("sp.person_id", "=", actor.personId).where("sp.company_id", "=", actor.companyId)
    .where(sql<boolean>`(sp.kind = 'thread' and exists (select 1 from assistant_threads t where t.id = sp.ref_id and t.surface = 'studio' and t.company_id = ${actor.companyId} and t.person_id = ${actor.personId}))
      or (sp.kind = 'project' and exists (select 1 from projects p where p.id = sp.ref_id and p.company_id = ${actor.companyId}))
      or (sp.kind = 'job' and exists (select 1 from jobs j where j.id = sp.ref_id and j.holder_company_id = ${actor.companyId}))`)
    .orderBy("sp.pinned_at", "desc").orderBy("sp.id", "desc").execute();
  for (const r of rows) out[r.kind as keyof Pins].push(r.ref_id);
  return out;
}

export type ProposalState = { state: string; says: string | null; href: string | null; expiresAt: Date };
export type Convo = NonNullable<Awaited<ReturnType<typeof conversation>>>;

/** The drafts of these mail, chat and post cards this person has sent (connectors.sendMail's, sendTelegram's, postX's and sendXDm's events). */
export async function mailSent(drafts: string[], personId: string): Promise<Set<string>> {
  if (!drafts.length) return new Set();
  const rows = await db().selectFrom("events").select(sql<string>`data->>'draft'`.as("draft")).where("name", "in", ["mail.sent", "telegram.sent", "x.posted", "x.dm_sent", "whatsapp.sent"]).where("subject_id", "=", personId).where(sql<boolean>`data->>'draft' = any(${drafts})`).execute();
  return new Set(rows.map((r) => r.draft));
}

/** One conversation with its turns in order, each turn's parts (an older turn has only its words), and its proposals' states now. */
export async function conversation(id: string, actor: Actor) {
  if (!actor.companyId || !UUID.test(id)) return null;
  const t = await db().selectFrom("assistant_threads").select(["id", "title", "plan_ids", "project_id", "job_id", "goal", "screen", "created_at", "connectors_allowed"]).where("id", "=", id).where("company_id", "=", actor.companyId).where("person_id", "=", actor.personId).executeTakeFirst();
  if (!t) return null;
  const [turns, props] = await Promise.all([
    db().selectFrom("assistant_turns").select(["id", "role", "body", "parts", "sources", "credits", "created_at"]).where("thread_id", "=", id).orderBy("created_at").orderBy("id").execute(),
    db().selectFrom("agent_proposals").select(["id", "act", "state", "intent", "input", "outcome", "created_at", "expires_at"]).where("thread_id", "=", id).where("person_id", "=", actor.personId).where("company_id", "=", actor.companyId).execute(),
  ]);
  const now = Date.now();
  const proposals: Record<string, ProposalState> = Object.fromEntries(props.map((p) => {
    const o = p.outcome as { says?: string; href?: string; code?: string } | null;
    return [p.id, { state: p.state === "expired" && o?.code === "replaced" ? "replaced" : p.state === "pending" && +p.expires_at < now ? "expired" : p.state, says: o?.says ?? null, href: o?.href ?? null, expiresAt: p.expires_at }];
  }));
  const versions = await versionsOf(id, turns.map((u) => ({ id: u.id, role: u.role, at: u.created_at })));
  const sent = await mailSent(turns.flatMap((u) => ((u.parts as Part[] | null) ?? []).flatMap((p) => p.type === "mail" || p.type === "chat" || p.type === "post" ? [p.id] : [])), actor.personId);
  return {
    ...t,
    turns: turns.map((u) => ({ ...(versions[u.id] && { versions: versions[u.id] }), id: u.id, role: u.role as "member" | "assistant", body: u.body, credits: u.credits, at: u.created_at, sources: (u.sources ?? []) as Source[], parts: ((u.parts as Part[] | null) ?? (u.role === "assistant" ? [{ type: "text", text: u.body } as Part] : [])).map((p) => p.type === "allow" ? { ...p, allowed: t.connectors_allowed.includes(p.app) } : (p.type === "mail" || p.type === "chat" || p.type === "post") && sent.has(p.id) ? { ...p, sent: true } : p) })),
    proposals,
    bookmarks: bookmarksOf(props),
  };
}

/** The project a conversation is about, when it is this company's. */
export async function projectScope(projectId: string | null, actor: Actor) {
  if (!projectId || !actor.companyId) return null;
  // the address may carry the project's code, not its id (QA 2026-12-11)
  return (await db().selectFrom("projects").select(["id", "code", "title"]).where(UUID.test(projectId) ? "id" : "code", "=", projectId).where("company_id", "=", actor.companyId).executeTakeFirst()) ?? null;
}

/** What /studio says when its ?project= did not open: one line whether it is missing or another company's, so an address never tells which. */
export const projectMissingLine = (asked: string | undefined, found: unknown) => (asked && !found ? "That project is not one of yours to read." : null);

/** The person's own conversations about one project, the one last talked in first. */
export async function projectThreads(projectId: string, actor: Actor) {
  if (!actor.companyId || !UUID.test(projectId)) return [];
  return db().selectFrom("assistant_threads as t").select(["t.id", "t.title", "t.created_at", sql<Date | null>`(select max(u.created_at) from assistant_turns u where u.thread_id = t.id)`.as("last_at"), sql<string | null>`(select u.body from assistant_turns u where u.thread_id = t.id and u.role = 'member' order by u.created_at desc limit 1)`.as("last_said")])
    .where("t.project_id", "=", projectId).where("t.company_id", "=", actor.companyId).where("t.person_id", "=", actor.personId).where("t.surface", "=", "studio")
    .orderBy(sql`last_at desc nulls last`).orderBy("t.created_at", "desc").limit(40).execute();
}

/** The plans a project was posted from, oldest first, so a project's conversation opens with its board beside it. */
export async function projectPlanIds(projectId: string | null, actor: Pick<Actor, "companyId">): Promise<string[]> {
  if (!projectId || !actor.companyId) return [];
  // plans cut in the project's own conversations count before they are posted (client call 2026-11-07, P14)
  return (await db().selectFrom("studio_plans as p").select("p.id").where("p.company_id", "=", actor.companyId)
    .where((eb) => eb.or([eb("p.project_id", "=", projectId), eb.exists(eb.selectFrom("assistant_threads as t").select("t.id").whereRef("t.company_id", "=", "p.company_id").where("t.project_id", "=", projectId).where(sql<boolean>`p.id = any(t.plan_ids)`))]))
    .orderBy("p.updated_at", "desc").limit(12).execute()).map((r) => r.id).reverse(); // the newest 12, said oldest first (design/38 #26)
}

/** The job a conversation is about, while this company holds it. */
export async function jobScope(jobId: string | null, actor: Actor) {
  if (!jobId || !actor.companyId) return null;
  return (await db().selectFrom("jobs").select(["id", "code", "title", "state", "deadline", "price", "currency", sql<number | null>`(deadline::date - current_date)`.as("days")]).where("id", "=", jobId).where("holder_company_id", "=", actor.companyId).executeTakeFirst()) ?? null;
}

/** The conversation a proposal of this person's belongs to, and that conversation's plans, newest last. */
export async function proposalThread(id: string, actor: Actor) {
  if (!actor.companyId || !UUID.test(id)) return null;
  return (await db().selectFrom("agent_proposals as p").innerJoin("assistant_threads as t", "t.id", "p.thread_id").select(["t.id", "t.plan_ids", "p.act"])
    .where("p.id", "=", id).where("p.person_id", "=", actor.personId).where("p.company_id", "=", actor.companyId).executeTakeFirst()) ?? null;
}

/** What the member said in a conversation of theirs, the newest HISTORY turns as a turn reads them, so the chips after a Confirm match a turn's. */
export async function memberSaid(threadId: string, actor: Actor): Promise<string[]> {
  if (!actor.companyId || !UUID.test(threadId)) return [];
  return (await db().selectFrom("assistant_turns as u").innerJoin("assistant_threads as t", "t.id", "u.thread_id").select(["u.role", "u.body"])
    .where("u.thread_id", "=", threadId).where("t.person_id", "=", actor.personId).where("t.company_id", "=", actor.companyId)
    .orderBy("u.created_at", "desc").orderBy("u.id", "desc").limit(HISTORY).execute()).filter((u) => u.role === "member").map((u) => u.body);
}

/** A conversation's turns as the brief reads them, oldest first: the person's own conversation only (agent/brief.ts). */
export async function briefTurns(threadId: string, actor: Actor): Promise<{ role: string; body: string; parts: unknown }[]> {
  if (!actor.companyId || !UUID.test(threadId)) return [];
  return db().selectFrom("assistant_turns as u").innerJoin("assistant_threads as t", "t.id", "u.thread_id").select(["u.role", "u.body", "u.parts"])
    .where("u.thread_id", "=", threadId).where("t.person_id", "=", actor.personId).where("t.company_id", "=", actor.companyId).orderBy("u.created_at").orderBy("u.id").execute();
}

/** How many business-memory facts this person said here, memory on or off: what their Forget everything clears (QA 16 Dec 5). */
export async function ownBusinessMemory(actor: Pick<Actor, "personId" | "companyId">): Promise<number> {
  if (!actor.companyId) return 0;
  const r = await db().selectFrom("business_memory").select(db().fn.countAll<string>().as("n")).where("company_id", "=", actor.companyId).where("person_id", "=", actor.personId).executeTakeFirst();
  return Number(r?.n ?? 0);
}

/** The titles of the pieces this conversation already has. */
export async function pieceTitles(threadId: string, actor: Actor): Promise<string[]> {
  return (await piecesHere(threadId, actor)).map((r) => r.objective);
}

/** Of these piece plans, the ones Pantara AI has made: a piece only offered, declined or not run is not made (QA 2026-12-11 #5). */
export async function madePieces(planIds: string[], actor: Actor): Promise<string[]> {
  const ids = planIds.filter((id) => UUID.test(id));
  if (!actor.companyId || !ids.length) return [];
  const rows = await db().selectFrom("studio_ai_works").select("plan_id").distinct().where("plan_id", "in", ids).where("company_id", "=", actor.companyId).where("state", "=", "done").execute();
  return ids.filter((id) => rows.some((r) => r.plan_id === id));
}

/** The pieces this conversation already has, with their plans. */
export async function piecesHere(threadId: string, actor: Actor): Promise<{ id: string; objective: string }[]> {
  if (!actor.companyId || !UUID.test(threadId)) return [];
  return db().selectFrom("studio_plans as p").innerJoin("assistant_threads as t", (j) => j.on(sql<boolean>`p.id = any(t.plan_ids)`)).select(["p.id", "p.objective"])
    .where("t.id", "=", threadId).where("t.person_id", "=", actor.personId).where("t.company_id", "=", actor.companyId).where("p.company_id", "=", actor.companyId)
    .where("p.path", "=", "piece").limit(24).execute();
}

/** Whether a piece's credits card still waits in this conversation: pending, not expired. */
export async function liveRunCard(threadId: string, planId: string, actor: Actor): Promise<boolean> {
  if (!actor.companyId || !UUID.test(threadId) || !UUID.test(planId)) return false;
  const r = await db().selectFrom("agent_proposals as a").innerJoin("studio_ai_works as w", (j) => j.on(sql<boolean>`w.id::text = a.input->>'quoteId'`)).select("a.id")
    .where("a.thread_id", "=", threadId).where("a.person_id", "=", actor.personId).where("a.act", "=", "studio.runAiWork").where("a.state", "=", "pending").where("a.expires_at", ">", sql<Date>`now()`)
    .where("w.company_id", "=", actor.companyId).where("w.plan_id", "=", planId).limit(1).executeTakeFirst();
  return !!r;
}

/** The pieces Pantara AI made in this conversation that sit in no project yet, for the project its plan makes to keep. */
export async function piecePlans(threadId: string, actor: Actor): Promise<string[]> {
  if (!actor.companyId || !UUID.test(threadId)) return [];
  const rows = await db().selectFrom("studio_plans as p").innerJoin("assistant_threads as t", (j) => j.on(sql<boolean>`p.id = any(t.plan_ids)`)).select("p.id")
    .where("t.id", "=", threadId).where("t.person_id", "=", actor.personId).where("t.company_id", "=", actor.companyId).where("p.company_id", "=", actor.companyId)
    .where("p.path", "=", "piece").where("p.project_id", "is", null).orderBy("p.created_at", "desc").limit(12).execute();
  return rows.map((r) => r.id).reverse();
}

/** The one project that holds every one of these plans, when all are Pantara AI pieces (owner 2026-12-03: two pieces, one project); else null. */
export type PieceGroup = { id: string; code: string; title: string; planIds: string[] };
/** A conversation's pieces grouped per project holding two or more of them (owner 2026-12-03). */
export async function pieceGroups(planIds: string[], actor: Actor): Promise<PieceGroup[]> {
  if (!actor.companyId || planIds.length < 2 || !planIds.every((id) => UUID.test(id))) return [];
  const rows = await db().selectFrom("studio_plans as p").innerJoin("projects as j", (q) => q.onRef("j.id", "=", "p.project_id").on("j.company_id", "=", actor.companyId!))
    .select(["p.id as planId", "j.id", "j.code", "j.title"]).where("p.id", "in", planIds).where("p.company_id", "=", actor.companyId).where("p.path", "=", "piece").execute();
  const groups = new Map<string, PieceGroup>();
  for (const id of planIds) { const r = rows.find((x) => x.planId === id); if (!r?.code) continue; const g = groups.get(r.id) ?? { id: r.id, code: r.code, title: r.title ?? "", planIds: [] }; g.planIds.push(id); groups.set(r.id, g); }
  return [...groups.values()].filter((g) => g.planIds.length > 1);
}

/** How the Studio writes to this person: plain unless they chose operator in Settings (0120). */
export async function styleOf(personId: string): Promise<"plain" | "operator"> {
  const me = await db().selectFrom("persons").select("studio_style").where("id", "=", personId).executeTakeFirst();
  return me?.studio_style === "operator" ? "operator" : "plain";
}

/** What the Studio remembers about this person for this company, newest first (design/31 G5); empty when they switched memory off. */
export async function memoriesOf(actor: Pick<Actor, "personId" | "companyId">, o: { /** Settings lists what was kept even while memory is off, so it can be forgotten */ evenOff?: boolean } = {}): Promise<{ on: boolean; rows: { id: string; body: string; created_at: Date; thread_id: string | null }[] }> {
  if (!actor.companyId) return { on: false, rows: [] };
  const me = await db().selectFrom("persons").select("studio_memory").where("id", "=", actor.personId).executeTakeFirst();
  const on = !!me?.studio_memory;
  if (!on && !o.evenOff) return { on: false, rows: [] };
  const rows = await db().selectFrom("agent_memories").select(["id", "body", "created_at", "thread_id"]).where("person_id", "=", actor.personId).where("company_id", "=", actor.companyId)
    .where("forgotten_at", "is", null).orderBy("created_at", "desc").orderBy("id", "desc").limit(60).execute();
  return { on, rows };
}

/** The business memory (Checklist 26): the founder's own words on where, money, time and how hands-off, for this company; none when the
 *  person switched Studio memory off. Each with the conversation it was said in, so a turn tells what was said here from what was said before. */
export async function businessMemoryOf(actor: Pick<Actor, "personId" | "companyId">): Promise<{ facts: FounderFacts; threads: Partial<Record<keyof FounderFacts, string | null>>; notes: { id: string; kind: string; body: string; said: string | null; source: string; threadId: string | null }[] }> {
  if (!actor.companyId) return { facts: {}, threads: {}, notes: [] };
  const me = await db().selectFrom("persons").select("studio_memory").where("id", "=", actor.personId).executeTakeFirst();
  if (!me?.studio_memory) return { facts: {}, threads: {}, notes: [] };
  const rows = await db().selectFrom("business_memory").select(["kind", "value", "said", "thread_id"]).where("company_id", "=", actor.companyId).execute();
  const facts: FounderFacts = {}; const threads: Partial<Record<keyof FounderFacts, string | null>> = {};
  for (const r of rows) { const k = FACT_KINDS.find((x) => x === r.kind); if (k) { facts[k] = { value: r.value, said: r.said }; threads[k] = r.thread_id; } }
  // the notes (Checklist 51): preferences, rules and brand, newest first, the business's own; deleted ones never read again
  const notes = (await db().selectFrom("business_notes").select(["id", "kind", "body", "said", "source", "thread_id"]).where("company_id", "=", actor.companyId).where("deleted_at", "is", null).orderBy("updated_at", "desc").limit(40).execute())
    .map((n) => ({ id: n.id, kind: n.kind, body: n.body, said: n.said, source: n.source, threadId: n.thread_id }));
  return { facts, threads, notes };
}
