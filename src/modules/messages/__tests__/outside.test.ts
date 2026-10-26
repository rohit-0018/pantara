import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import "../events";
import { open, send } from "../acts/conversations";
import { release, dismiss } from "../acts/held";
import { thread, heldFor, heldForMe, unreadMessages } from "../queries";
import { updateSettings } from "@/modules/accounts/acts/settings";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

async function company() {
  const p = await makePerson(); const co = await makeCompany(p.id);
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}

describe("the Outside tab: held messages read, released or dismissed by the recipient (Week 3 close F2)", () => {
  it("only the recipient lists and releases a held message; released, it is delivered into the thread", async () => {
    // @spec §Messages · 8, U2
    const a = await company(); const b = await company(); const c = await company();
    await updateSettings({ contactRule: "worked_with" }, { actor: b.actor });
    const { conversationId } = shows(await open({ toCompanyId: b.co.id, body: "Can we talk about the audit?" }, { actor: a.actor })) as { conversationId: string };
    const [held] = (await heldFor(b.co.id)).rows;
    expect(held).toMatchObject({ conversation_id: conversationId, body: "Can we talk about the audit?", company_handle: a.co.handle });
    expect(await heldFor(a.co.id)).toEqual({ rows: [], older: null }); // the sender's own held message is not "outside" to it
    expect(await heldFor(c.co.id)).toEqual({ rows: [], older: null });
    expect(await release({ messageId: held!.id }, { actor: c.actor })).toMatchObject({ ok: false, code: "not-found" }); // a stranger learns nothing
    expect(await release({ messageId: held!.id }, { actor: a.actor })).toMatchObject({ ok: false, code: "not-found" });
    expect((await release({ messageId: held!.id }, { actor: b.actor })).ok).toBe(true);
    expect((await thread(conversationId, b.co.id))!.messages).toEqual([expect.objectContaining({ id: held!.id, state: "released" })]);
    expect(await unreadMessages(b.co.id)).toBe(1);
    expect(await heldFor(b.co.id)).toEqual({ rows: [], older: null });
    expect(await release({ messageId: held!.id }, { actor: b.actor })).toMatchObject({ ok: false, code: "not-held" });
    // the rule still stands for the next one: releasing one message does not open the door
    expect((await send({ conversationId, body: "And the second part?" }, { actor: a.actor })).says).toContain("Held");
    expect(await heldForMe(b.co.id)).toBe(1);
  });

  it("a dismissed message stays out, even when the recipient opens up, and still reads as held to its sender", async () => {
    // @spec §Messages · 8
    const a = await company(); const b = await company();
    await updateSettings({ contactRule: "nobody" }, { actor: b.actor });
    const { conversationId } = shows(await open({ toCompanyId: b.co.id, body: "Buy our list of leads" }, { actor: a.actor })) as { conversationId: string };
    const [held] = (await heldFor(b.co.id)).rows;
    const out = await dismiss({ messageId: held!.id }, { actor: b.actor });
    expect(out.ok).toBe(true); if (out.ok) expect(out.says).toContain("not told");
    expect(await heldFor(b.co.id)).toEqual({ rows: [], older: null });
    expect(await heldForMe(b.co.id)).toBe(0);
    expect((await thread(conversationId, a.co.id))!.messages[0]).toMatchObject({ state: "held" }); // the sender is not told it was dismissed
    await updateSettings({ contactRule: "anyone" }, { actor: b.actor });
    expect((await db().selectFrom("messages").select("state").where("id", "=", held!.id).executeTakeFirstOrThrow()).state).toBe("held");
    expect((await thread(conversationId, b.co.id))!.messages).toEqual([]);
    expect(await release({ messageId: held!.id }, { actor: b.actor })).toMatchObject({ ok: false, code: "not-held" });
  });
});
