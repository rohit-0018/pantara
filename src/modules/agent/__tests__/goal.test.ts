// The choice before a new Studio conversation (client call 2026-11-03): found a business, scale one, or both, kept on the conversation and
// read into the prompt so the brief and the cut start from the right place.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { say } from "../acts/say";
import { systemFor, GOAL_LINE } from "../loop";
import { SayInput } from "../schema";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

async function company() {
  const p = await makePerson(); const co = await makeCompany(p.id, {});
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
const goalOf = async (id: string) => (await db().selectFrom("assistant_threads").select("goal").where("id", "=", id).executeTakeFirstOrThrow()).goal;

describe("a conversation's goal", () => {
  // @spec §The Studio · 1 (client call 2026-11-03: a choice up front)
  it("is kept on a new conversation, left unset when not picked, and not changed by a later turn", async () => {
    const me = await company();
    const a = shows(await say({ threadId: null, message: "A shop that sells coffee beans online", goal: "found" }, { actor: me.actor })) as { threadId: string };
    expect(await goalOf(a.threadId)).toBe("found");
    expect((await say({ threadId: a.threadId, message: "Make it bigger", goal: "scale" }, { actor: me.actor })).ok).toBe(true);
    expect(await goalOf(a.threadId)).toBe("found");
    const b = shows(await say({ threadId: null, message: "Something without a goal" }, { actor: me.actor })) as { threadId: string };
    expect(await goalOf(b.threadId)).toBeNull();
  });

  it("refuses a goal that is not one of the three", () => {
    expect(SayInput.safeParse({ message: "hello there", goal: "pivot" }).success).toBe(false);
    expect(SayInput.safeParse({ message: "hello there", goal: "both" }).success).toBe(true);
  });

  it("puts the goal's line in the prompt, and none in a project or job conversation", async () => {
    const me = await company();
    expect(systemFor(me.actor, [], null, null, false, "scale")).toContain(GOAL_LINE.scale);
    expect(systemFor(me.actor, [], null, null, false, "found")).toContain("FOUNDING a business: nothing exists yet");
    expect(systemFor(me.actor, [], null, null, false, null)).not.toMatch(/FOUNDING|SCALING/);
    expect(systemFor(me.actor, [], { id: "x", code: "P-1", title: "P" }, null, false, "both")).not.toMatch(/FOUNDING|SCALING/);
  });
});
