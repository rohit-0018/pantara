// Retry and Edit (design/31 G9): the member's last message and its answer give way to the new words, so the model reads the conversation
// as if those had been sent instead; earlier turns stay, and another person's conversation is never touched.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { keepAnswer } from "@/core/agent/turns";
import { say } from "../acts/say";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

type Said = { threadId: string; history: { role: string; body: string }[] };

describe("agent.say with redo", () => {
  it("replaces the last message and its answer; the history read back is what came before", async () => {
    const p = await makePerson(); const co = await makeCompany(p.id); const actor = await actorFor(p.id, co.id, "owner");
    const first = shows(await say({ threadId: null, message: "Plan a cafe in Leeds" }, { actor })) as Said;
    await keepAnswer(first.threadId, { body: "What budget?", parts: [], sources: [], engineCallId: null, credits: 1 });
    shows(await say({ threadId: first.threadId, message: "About 40k" }, { actor }));
    await keepAnswer(first.threadId, { body: "A weak answer", parts: [], sources: [], engineCallId: null, credits: 1 });

    // @spec design/31 G9
    const again = shows(await say({ threadId: first.threadId, message: "About 60k, in Headingley", redo: true }, { actor })) as Said;
    expect(again.history).toEqual([{ role: "member", body: "Plan a cafe in Leeds" }, { role: "assistant", body: "What budget?" }]);
    const kept = await db().selectFrom("assistant_turns").select(["role", "body"]).where("thread_id", "=", first.threadId).orderBy("created_at").orderBy("id").execute();
    expect(kept).toEqual([
      { role: "member", body: "Plan a cafe in Leeds" }, { role: "assistant", body: "What budget?" }, { role: "member", body: "About 60k, in Headingley" },
    ]);
  });

  it("is refused on another person's conversation, which keeps every turn", async () => {
    const p = await makePerson(); const co = await makeCompany(p.id); const actor = await actorFor(p.id, co.id, "owner");
    const t = shows(await say({ threadId: null, message: "Mine alone" }, { actor })) as Said;
    const q = await makePerson(); const other = await actorFor(q.id, (await makeCompany(q.id)).id, "owner");
    expect(await say({ threadId: t.threadId, message: "Taken over", redo: true }, { actor: other })).toMatchObject({ ok: false });
    expect(await db().selectFrom("assistant_turns").select("body").where("thread_id", "=", t.threadId).execute()).toEqual([{ body: "Mine alone" }]);
  });
});
