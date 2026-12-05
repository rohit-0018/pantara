// agent.say — the member's turn in the Studio's conversation (design/29 §The agent loop). Short: it keeps the words and opens the
// conversation when new; the model runs after it, outside any transaction, and its answer is kept by core (core/agent/turns.ts).
import { setAsideFrom } from "@/core/agent/branches";
import { sql } from "kysely";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { SayInput } from "../schema";
import { earlierDigest } from "../context";
import { PIECE_ACTS } from "../bookmarks";
import { ANSWER_GAP } from "../ask";
import type { Tx } from "@/core/db/client";

/** The last forty turns the model reads back, oldest first. */
export { HISTORY } from "../context";
import { HISTORY } from "../context";

/** Whether the message is only answers to the questions the Studio asked last ("question\nanswer" blocks, agent/ask.ts answerMessage). */
async function answersOnly(tx: Tx, threadId: string, message: string): Promise<boolean> {
  const last = await tx.selectFrom("assistant_turns").select("parts").where("thread_id", "=", threadId).where("role", "=", "assistant").orderBy("created_at", "desc").orderBy("id", "desc").limit(1).executeTakeFirst();
  const asked = new Set((Array.isArray(last?.parts) ? last.parts as { type?: string; questions?: { q?: string }[] }[] : []).flatMap((p) => (p?.type === "ask" ? p.questions ?? [] : []).map((x) => String(x.q ?? ""))));
  const blocks = message.split(ANSWER_GAP).map((b) => b.split("\n")[0]!.trim()).filter(Boolean);
  return asked.size > 0 && blocks.length > 0 && blocks.every((q) => asked.has(q));
}

/** A draft the member sent from its card says so in the read-back, or the model denies a mail the member sent (owner 2026-12-05). */
async function withSent(tx: Tx, turns: { role: string; body: string; parts: unknown }[], personId: string) {
  const mails = (t: { parts: unknown }) => (Array.isArray(t.parts) ? t.parts as { type?: string; id?: string }[] : []).filter((p) => p?.type === "mail" && p.id);
  const drafts = turns.flatMap((t) => mails(t).map((p) => p.id!));
  const sent = !drafts.length ? new Set<string>() : new Set((await tx.selectFrom("events").select(sql<string>`data->>'draft'`.as("draft")).where("name", "=", "mail.sent").where("subject_id", "=", personId).where(sql<boolean>`data->>'draft' = any(${drafts})`).execute()).map((r) => r.draft));
  return turns.map((t) => {
    const done = mails(t).filter((p) => sent.has(p.id!));
    return { role: t.role, body: done.length ? `${t.body}\n(The member pressed Send on this draft: it was sent from their Gmail.)` : t.body };
  });
}

export const say = defineAct({
  name: "agent.say",
  input: SayInput,
  requires: "company",
  rate: { gate: "assistant.ask", subject: (_, a) => a.personId },
  async run({ input, actor, tx }) {
    may(actor, "company.act", null);
    let threadId = input.threadId ?? null;
    if (threadId) {
      const t = await tx.selectFrom("assistant_threads").select("id").where("id", "=", threadId).where("company_id", "=", actor.companyId!).where("person_id", "=", actor.personId).executeTakeFirst();
      if (!t) throw new Refused("No such conversation.", "not-found");
    } else {
      threadId = uuidv7();
      await tx.insertInto("assistant_threads").values({ id: threadId, company_id: actor.companyId!, person_id: actor.personId, title: titleOf(input.message), screen: input.screen ?? "/studio", surface: "studio", goal: input.goal ?? null }).execute();
    }
    // Retry and Edit (design/31 G9): the last message and everything after it go, so the conversation reads as if these words were sent
    // instead; what that answer already did (a plan saved, a card confirmed) stays done, as in Claude. A card it drew is declined below.
    // Set aside, not deleted: the old words and their answer stay a version the member can switch back to (branching, as in Claude).
    if (input.redo && input.threadId) {
      const last = typeof input.redo === "string" ? { id: input.redo } : await tx.selectFrom("assistant_turns").select(["id"]).where("thread_id", "=", threadId).where("role", "=", "member").orderBy("created_at", "desc").orderBy("id", "desc").limit(1).executeTakeFirst();
      if (last && !(await setAsideFrom(tx, threadId, last.id)) && typeof input.redo === "string") throw new Refused("That message is not in this conversation any more.", "not-found");
    }
    const read = (await tx.selectFrom("assistant_turns").select(["role", "body", "parts"]).where("thread_id", "=", threadId).orderBy("created_at", "desc").orderBy("id", "desc").limit(HISTORY).execute()).reverse();
    const history = await withSent(tx, read, actor.personId);
    // turns older than the read-back are not dropped: what the member said and what was done stay as a digest (agent/context.ts, client call 2026-11-24)
    const older = history.length < HISTORY ? [] : (await tx.selectFrom("assistant_turns").select(["role", "body"]).where("thread_id", "=", threadId).orderBy("created_at", "desc").orderBy("id", "desc").offset(HISTORY).limit(400).execute()).reverse();
    const earlier = earlierDigest(older);
    const turnId = uuidv7();
    await tx.insertInto("assistant_turns").values({ id: turnId, thread_id: threadId, role: "member", body: input.message }).execute();
    // a card still waiting is passed over by the member's next words; answers to the Studio's questions leave a Pantara AI piece's waiting (design/29)
    const answering = await answersOnly(tx, threadId, input.message);
    await tx.updateTable("agent_proposals").set({ state: "declined", decided_at: sql`now()` }).where("thread_id", "=", threadId).where("person_id", "=", actor.personId).where("state", "=", "pending")
      .$if(answering, (q) => q.where("act", "not in", PIECE_ACTS)).execute();
    return did("Said.", { shows: { threadId, turnId, history: history.map((h) => ({ role: h.role as "member" | "assistant", body: h.body })), earlier } });
  },
});

/** A new conversation's title: the member's words, without the line naming attached files (core/documents attachedLine) and without
 *  "What I am doing" context, cut at a word within 80 characters (screen walk 2026-11-29: "… what I am building. (Attach"). */
export function titleOf(message: string): string {
  const words = message.replace(/\n*\(Attached to this message[^)]*\)\s*$/i, "").replace(/\n\nWhat I am doing:[\s\S]*$/, "").replace(/\s+/g, " ").trim() || message.trim();
  if (words.length <= 80) return words;
  const cut = words.slice(0, 80); const sp = cut.lastIndexOf(" ");
  return `${(sp > 40 ? cut.slice(0, sp) : cut).replace(/[\s,.;:–-]+$/, "")}…`;
}

