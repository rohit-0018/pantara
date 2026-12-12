import { db } from "@/core/db/client";
import { sql } from "kysely";
import { creditsAvailable, ownKeyPays, type Source } from "@/core/ports/engine";
import type { ChartData } from "@/core/agent/turns";

/** The charts kept on an answer (assistant.ask writes them as chart parts); anything else in parts is not this page's to draw. */
const chartParts = (parts: unknown): ChartData[] => (Array.isArray(parts) ? parts : []).flatMap((p) => p && typeof p === "object" && (p as { type?: string }).type === "chart" ? [(p as { chart: ChartData }).chart] : []);

/** Each person's conversation, inside their company, readable by nobody else (SPEC §The assistant · 10, U4). */
export async function threads(companyId: string, personId: string) {
  return db().selectFrom("assistant_threads").select(["id", "title", "created_at"]).where("company_id", "=", companyId).where("person_id", "=", personId).orderBy("created_at", "desc").limit(50).execute();
}
export async function thread(id: string, companyId: string, personId: string) {
  const t = await db().selectFrom("assistant_threads").selectAll().where("id", "=", id).where("company_id", "=", companyId).where("person_id", "=", personId).executeTakeFirst();
  if (!t) return null;
  const turns = await db().selectFrom("assistant_turns").selectAll().where("thread_id", "=", id).orderBy("created_at").orderBy("id").execute() // a question and its answer share a transaction time: the id (uuidv7) keeps their order;
  return { ...t, turns: turns.map((u) => ({ ...u, sources: (u.sources ?? []) as Source[], charts: chartParts(u.parts) })) };
}
/** What each kind of question costs, said before it is asked (SPEC §The assistant · 11): an answer, a drafted job, and a cut, which
 *  is the Studio's own price because it goes through the Studio. */
export async function quote(companyId: string) {
  const [prices, balance] = await Promise.all([db().selectFrom("credit_prices").select(["kind", "credits"]).where("kind", "in", ["answer", "draft", "decompose", "answer_doc"]).execute(), creditsAvailable(db(), companyId)]);
  const own = await ownKeyPays(db(), companyId); // the company's own key: no credits (user 2026-11-17)
  const of = (k: string) => (own ? 0 : prices.find((p) => p.kind === k)?.credits ?? 0);
  return { credits: of("answer"), draft: of("draft"), cut: of("decompose"), doc: of("answer_doc"), balance };
}

/** "1 credit", "4 credits", "free". */
export const creditWords = (n: number) => (n ? `${n} credit${n === 1 ? "" : "s"}` : "free");

/** The working of the person's last answer (legacy/src/components/Working.tsx "THE WORKING"): the rows it read, grouped by what they are, in
 *  the order first read, beside the question it answered. Only an answer that read rows; nothing before the first question. */
export async function lastWorking(companyId: string, personId: string) {
  const a = await db().selectFrom("assistant_turns as u").innerJoin("assistant_threads as t", "t.id", "u.thread_id")
    .select(["u.id", "u.thread_id", "u.sources", "u.parts", "u.credits", "u.created_at", "t.title"])
    .where("t.company_id", "=", companyId).where("t.person_id", "=", personId).where("u.role", "=", "assistant")
    .where(sql<boolean>`jsonb_array_length(coalesce(u.sources, '[]'::jsonb)) > 0`)
    .orderBy("u.created_at", "desc").orderBy("u.id", "desc").limit(1).executeTakeFirst();
  if (!a) return null;
  const q = await db().selectFrom("assistant_turns").select("body").where("thread_id", "=", a.thread_id).where("role", "=", "member").where("created_at", "<=", a.created_at)
    .orderBy("created_at", "desc").orderBy("id", "desc").limit(1).executeTakeFirst();
  const steps: { table: string; rows: Source[]; n: number }[] = [];
  for (const s of (a.sources ?? []) as Source[]) { const g = steps.find((x) => x.table === s.table); if (g) { g.rows.push(s); g.n++; } else steps.push({ table: s.table, rows: [s], n: 1 }); }
  // a count over more rows than the chips carry is what was read (QA 2026-12-12 #50)
  for (const p of (Array.isArray(a.parts) ? a.parts : []) as { type?: string; table?: string; n?: number }[]) { const g = p?.type === "read" ? steps.find((x) => x.table === p.table) : undefined; if (g && typeof p.n === "number") g.n = Math.max(g.n, p.n); }
  return { threadId: a.thread_id, question: q?.body ?? a.title, credits: a.credits, at: a.created_at, rows: steps.reduce((t, g) => t + g.n, 0), steps };
}
