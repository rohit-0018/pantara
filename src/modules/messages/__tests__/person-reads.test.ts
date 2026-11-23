// Read state is each person's own (SPEC §Messages L339, L355): one colleague opening a thread leaves it unread for the others, while the
// sending company's "seen" receipt still turns on when anyone at the other company reads it.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import "../events";
import { open, read, send } from "../acts/conversations";
import { conversationsFor, unreadMessages } from "../queries";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

async function company() {
  const p = await makePerson(); const co = await makeCompany(p.id);
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}

describe("read state per person", () => {
  it("a colleague's read does not clear mine; my own read and my own message do", async () => {
    const a = await company(); const b = await company();
    const colleague = await makePerson();
    await db().insertInto("memberships").values({ id: crypto.randomUUID(), person_id: colleague.id, company_id: b.co.id, role: "manager", created_at: new Date(Date.now() - 60_000) }).execute();
    const mate = await actorFor(colleague.id, b.co.id, "manager");
    const { conversationId } = shows(await open({ toCompanyId: b.co.id, body: "Can you quote for the audit?" }, { actor: a.actor })) as { conversationId: string };
    expect([await unreadMessages(b.co.id, b.p.id), await unreadMessages(b.co.id, colleague.id)]).toEqual([1, 1]);
    shows(await read({ conversationId }, { actor: b.actor }));
    expect([await unreadMessages(b.co.id, b.p.id), await unreadMessages(b.co.id, colleague.id)]).toEqual([0, 1]);
    expect((await conversationsFor(b.co.id, { personId: colleague.id }))[0]!.unread).toBe(1);
    expect(await unreadMessages(b.co.id)).toBe(0); // the company as a whole has read it: the receipt A sees
    shows(await send({ conversationId, body: "On it." }, { actor: mate }));
    expect(await unreadMessages(b.co.id, colleague.id)).toBe(0); // writing in the thread reads it
  });

  it("a person who joins later does not inherit every old message as unread", async () => {
    const a = await company(); const b = await company();
    shows(await open({ toCompanyId: b.co.id, body: "Old news." }, { actor: a.actor }));
    await new Promise((r) => setTimeout(r, 15));
    const late = await makePerson();
    await db().insertInto("memberships").values({ id: crypto.randomUUID(), person_id: late.id, company_id: b.co.id, role: "manager" }).execute();
    expect(await unreadMessages(b.co.id, late.id)).toBe(0);
  });
});
