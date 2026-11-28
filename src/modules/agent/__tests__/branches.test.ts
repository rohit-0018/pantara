// Versions of a conversation (design/31 G9, branching as in Claude): editing any of the member's messages, or Retry, sets that message and
// everything after it aside as a version, never deleted; ‹ › puts a version back, the one in use set aside in its turn; only the person's
// own conversation, and never while an answer is coming.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { keepAnswer } from "@/core/agent/turns";
import { say } from "../acts/say";
import { switchBranch } from "../acts/branch";
import { conversation } from "../queries";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

type Actor = Awaited<ReturnType<typeof actorFor>>;
async function member() { const p = await makePerson(); const co = await makeCompany(p.id); return actorFor(p.id, co.id, "owner"); }
/** A message and its answer, as the turn route keeps them. */
async function exchange(actor: Actor, message: string, threadId: string | null, redo?: string | boolean) {
  const s = shows(await say({ threadId, message, ...(redo !== undefined && { redo }) }, { actor })) as { threadId: string; turnId: string };
  await keepAnswer(s.threadId, { body: `Answer to: ${message}`, parts: [{ type: "text", text: `Answer to: ${message}` }], sources: [], engineCallId: null, credits: 0 });
  return s;
}
const bodies = async (threadId: string, actor: Actor) => (await conversation(threadId, actor))!.turns.map((t) => t.body);
const versionsAt = async (threadId: string, actor: Actor, body: string) => (await conversation(threadId, actor))!.turns.find((t) => t.body === body)?.versions;

describe("versions of a conversation", () => {
  it("editing an earlier message keeps the old one and what followed as a version; ‹ › switches back and forth, nothing deleted", async () => {
    const a = await member();
    const one = await exchange(a, "Plan a bakery", null);
    const two = await exchange(a, "Make it vegan", one.threadId);
    await exchange(a, "Add a cafe", one.threadId);
    // @spec design/31 G9
    await exchange(a, "Make it gluten free", one.threadId, two.turnId); // Edit on the second message
    expect(await bodies(one.threadId, a)).toEqual(["Plan a bakery", "Answer to: Plan a bakery", "Make it gluten free", "Answer to: Make it gluten free"]);
    const v = (await versionsAt(one.threadId, a, "Make it gluten free"))!;
    expect(v).toMatchObject({ at: 1, of: 2 });
    expect(v.ids[1]).toBeNull();
    expect(await versionsAt(one.threadId, a, "Plan a bakery")).toBeUndefined(); // the first message has one version

    // back to the first version: the vegan branch, with its later message, in place; the gluten-free one set aside
    expect((await switchBranch({ threadId: one.threadId, branchId: v.ids[0]! }, { actor: a })).ok).toBe(true);
    expect(await bodies(one.threadId, a)).toEqual(["Plan a bakery", "Answer to: Plan a bakery", "Make it vegan", "Answer to: Make it vegan", "Add a cafe", "Answer to: Add a cafe"]);
    const back = (await versionsAt(one.threadId, a, "Make it vegan"))!;
    expect(back).toMatchObject({ at: 0, of: 2 });
    // and forward again
    expect((await switchBranch({ threadId: one.threadId, branchId: back.ids[1]! }, { actor: a })).ok).toBe(true);
    expect((await bodies(one.threadId, a)).at(-2)).toBe("Make it gluten free");
    const rows = await db().selectFrom("assistant_turn_branches").select("id").where("thread_id", "=", one.threadId).execute();
    expect(rows).toHaveLength(1); // always one set aside of the two
  });

  it("Retry keeps the old answer as a version too, and a version set aside inside another comes back with it", async () => {
    const a = await member();
    const one = await exchange(a, "Name my shop", null);
    await exchange(a, "Name my shop", one.threadId, true); // Retry
    const v = (await versionsAt(one.threadId, a, "Name my shop"))!;
    expect(v).toMatchObject({ at: 1, of: 2 });
    const two = await exchange(a, "Shorter names", one.threadId);
    await exchange(a, "Even shorter", one.threadId, two.turnId); // a version inside the second version of the first message
    expect((await versionsAt(one.threadId, a, "Even shorter"))!).toMatchObject({ at: 1, of: 2 });
    // switching the first message back hides the inner versions with their branch; switching forward brings them back
    await switchBranch({ threadId: one.threadId, branchId: v.ids[0]! }, { actor: a });
    expect(await bodies(one.threadId, a)).toEqual(["Name my shop", "Answer to: Name my shop"]);
    const now = (await versionsAt(one.threadId, a, "Name my shop"))!;
    await switchBranch({ threadId: one.threadId, branchId: now.ids[1]! }, { actor: a });
    expect(await bodies(one.threadId, a)).toEqual(["Name my shop", "Answer to: Name my shop", "Even shorter", "Answer to: Even shorter"]);
    expect((await versionsAt(one.threadId, a, "Even shorter"))!).toMatchObject({ at: 1, of: 2 });
  });

  it("only the person's own conversation, never a message of another, and the history the model reads is the version in use", async () => {
    const a = await member(); const b = await member();
    const one = await exchange(a, "Plan a launch", null);
    const two = await exchange(a, "Budget £5k", one.threadId);
    await exchange(a, "Budget £50k", one.threadId, two.turnId);
    const v = (await versionsAt(one.threadId, a, "Budget £50k"))!;
    expect(await switchBranch({ threadId: one.threadId, branchId: v.ids[0]! }, { actor: b })).toMatchObject({ ok: false, code: "not-found" });
    const other = await exchange(b, "Something else", null);
    expect(await say({ threadId: one.threadId, message: "Something new", redo: other.turnId }, { actor: a })).toMatchObject({ ok: false, code: "not-found" });
    // the next turn's read-back holds only the version in use
    const next = shows(await say({ threadId: one.threadId, message: "And the timing?" }, { actor: a })) as { history: { body: string }[] };
    expect(next.history.map((h) => h.body)).toContain("Budget £50k");
    expect(next.history.map((h) => h.body)).not.toContain("Budget £5k");
  });
});
