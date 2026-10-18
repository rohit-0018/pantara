import { db } from "@/core/db/client";
import { creditsAvailable, type Source } from "@/core/ports/engine";

/** Each person's conversation, inside their company, readable by nobody else (SPEC §The assistant · 10, U4). */
export async function threads(companyId: string, personId: string) {
  return db().selectFrom("assistant_threads").select(["id", "title", "created_at"]).where("company_id", "=", companyId).where("person_id", "=", personId).orderBy("created_at", "desc").limit(50).execute();
}
export async function thread(id: string, companyId: string, personId: string) {
  const t = await db().selectFrom("assistant_threads").selectAll().where("id", "=", id).where("company_id", "=", companyId).where("person_id", "=", personId).executeTakeFirst();
  if (!t) return null;
  const turns = await db().selectFrom("assistant_turns").selectAll().where("thread_id", "=", id).orderBy("created_at").orderBy("id").execute() // a question and its answer share a transaction time: the id (uuidv7) keeps their order;
  return { ...t, turns: turns.map((u) => ({ ...u, sources: (u.sources ?? []) as Source[] })) };
}
/** What each kind of question costs, said before it is asked (SPEC §The assistant · 11): an answer, a drafted job, and a cut, which
 *  is the Studio's own price because it goes through the Studio. */
export async function quote(companyId: string) {
  const [prices, balance] = await Promise.all([db().selectFrom("credit_prices").select(["kind", "credits"]).where("kind", "in", ["answer", "draft", "decompose"]).execute(), creditsAvailable(db(), companyId)]);
  const of = (k: string) => prices.find((p) => p.kind === k)?.credits ?? 0;
  return { credits: of("answer"), draft: of("draft"), cut: of("decompose"), balance };
}

/** "1 credit", "4 credits", "free". */
export const creditWords = (n: number) => (n ? `${n} credit${n === 1 ? "" : "s"}` : "free");
