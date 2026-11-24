// agent.say — the member's turn in the Studio's conversation (design/29 §The agent loop). Short: it keeps the words and opens the
// conversation when new; the model runs after it, outside any transaction, and its answer is kept by core (core/agent/turns.ts).
import { sql } from "kysely";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { SayInput } from "../schema";
import { earlierDigest } from "../context";

/** The last forty turns the model reads back, oldest first. */
export const HISTORY = 40;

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
      await tx.insertInto("assistant_threads").values({ id: threadId, company_id: actor.companyId!, person_id: actor.personId, title: input.message.slice(0, 80), screen: "/studio", surface: "studio", goal: input.goal ?? null }).execute();
    }
    const history = (await tx.selectFrom("assistant_turns").select(["role", "body"]).where("thread_id", "=", threadId).orderBy("created_at", "desc").orderBy("id", "desc").limit(HISTORY).execute()).reverse();
    // turns older than the read-back are not dropped: what the member said and what was done stay as a digest (agent/context.ts, client call 2026-11-24)
    const older = history.length < HISTORY ? [] : (await tx.selectFrom("assistant_turns").select(["role", "body"]).where("thread_id", "=", threadId).orderBy("created_at", "desc").orderBy("id", "desc").offset(HISTORY).limit(400).execute()).reverse();
    const earlier = earlierDigest(older);
    const turnId = uuidv7();
    await tx.insertInto("assistant_turns").values({ id: turnId, thread_id: threadId, role: "member", body: input.message }).execute();
    // a card still waiting is passed over by the member's next words (design/29)
    await tx.updateTable("agent_proposals").set({ state: "declined", decided_at: sql`now()` }).where("thread_id", "=", threadId).where("person_id", "=", actor.personId).where("state", "=", "pending").execute();
    return did("Said.", { shows: { threadId, turnId, history: history.map((h) => ({ role: h.role as "member" | "assistant", body: h.body })), earlier } });
  },
});
