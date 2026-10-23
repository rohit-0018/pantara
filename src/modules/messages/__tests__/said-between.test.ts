import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import "../events";
import { open, send } from "../acts/conversations";
import { saidBetween } from "../queries";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

async function company() {
  const p = await makePerson(); const co = await makeCompany(p.id);
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}

describe("what two companies have said to each other (the shared page)", () => {
  it("lists the conversations both are in, with the latest line and its count; a third company's thread and a held line are not in it", async () => {
    const a = await company(); const b = await company(); const c = await company();
    const { conversationId } = shows(await open({ toCompanyId: b.co.id, body: "First line" }, { actor: a.actor })) as { conversationId: string };
    shows(await send({ conversationId, body: "Second line, from B" }, { actor: b.actor }));
    shows(await open({ toCompanyId: c.co.id, body: "Not for B" }, { actor: a.actor }));
    const rows = await saidBetween(a.co.id, b.co.id);
    expect(rows.map((r) => [r.kind, r.lines, r.body, r.mine])).toEqual([["direct", 2, "Second line, from B", false]]);
    expect((await saidBetween(b.co.id, a.co.id))[0]).toMatchObject({ body: "Second line, from B", mine: true });
    // a held line is not a line anyone has read yet
    await db().updateTable("messages").set({ state: "held" }).where("conversation_id", "=", conversationId).where("company_id", "=", b.co.id).execute();
    expect((await saidBetween(a.co.id, b.co.id))[0]).toMatchObject({ body: "First line", lines: 1 });
    expect(await saidBetween(b.co.id, c.co.id)).toEqual([]);
  });
});
