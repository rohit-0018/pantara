import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { recordFault } from "@/core/faults";
import { openTicket, reply, close } from "../acts/tickets";
import { ticketsOf, ticketsForOps, answersOn } from "../queries";
import { actorFor, makePerson, outbox } from "../../../../tests/setup/helpers";

describe("support", () => {
  it("anybody can reach a person and gets a reference; the fault code attaches when it matches a recorded fault", async () => {
    // @spec §Help and support · 2, 3, U1, U2
    const code = await recordFault({ route: "page", message: "x" });
    const email = `guest-${Date.now()}@example.test`;
    const a = await openTicket({ email, subject: "Page failed", body: "It showed a code and did not load again.", faultCode: code }, { actor: null });
    expect(a.ok).toBe(true);
    if (!a.ok) throw new Error(a.says);
    const ref = (a.shows as { reference: string }).reference;
    expect(ref).toMatch(/^S-\d{5}$/);
    expect(a.says).toContain(ref);
    const mails = await outbox();
    expect(mails.some((m) => m.to_email === email && m.template === "ticket-receipt")).toBe(true);
    expect(mails.some((m) => m.template === "ticket-to-support" && (m.data as { faultCode?: string }).faultCode === code)).toBe(true);
    expect((await ticketsOf(null, email))[0]).toMatchObject({ reference: ref, fault_code: code, state: "open" });

    const b = await openTicket({ email, subject: "Other", body: "A sentence about it that is long enough.", faultCode: "PT-ZZZZZZ" }, { actor: null });
    expect(b.ok).toBe(true);
    if (b.ok) expect(b.says).toContain("was not found");
    expect(await openTicket({ email: "nope", subject: "x", body: "short" }, { actor: null })).toMatchObject({ ok: false, code: "input" });
  });

  it("an operator answers (mailed, kept as an event) and closes; a member cannot", async () => {
    // @spec §Help and support · 4; §Administration · U5
    const me = await makePerson();
    const relay = await openTicket({ email: "somebody-else@example.test", subject: "Help me", body: "Something is wrong with my record page." }, { actor: await actorFor(me.id) });
    expect(relay.ok && relay.says).toContain(me.email); // a signed-in member cannot address the receipt elsewhere (security review M8)
    expect((await db().selectFrom("mail_outbox").select("to_email").where("template", "=", "ticket-receipt").orderBy("created_at", "desc").executeTakeFirst())?.to_email).toBe(me.email);
    const a = await openTicket({ email: me.email, subject: "Help me", body: "Something is wrong with my record page." }, { actor: await actorFor(me.id) });
    if (!a.ok) throw new Error(a.says);
    const { id } = a.shows as { id: string };
    expect(await reply({ ticketId: id, body: "no" }, { actor: await actorFor(me.id) })).toMatchObject({ ok: false, code: "not-found" });
    const op = await actorFor((await makePerson({ operator: true })).id);
    expect((await reply({ ticketId: id, body: "Fixed it, try again." }, { actor: op })).ok).toBe(true);
    expect((await ticketsOf(me.id, null))[0]).toMatchObject({ state: "answered", answers: [{ body: "Fixed it, try again." }] }); // the answer is on the ticket itself
    expect((await outbox(me.email)).map((m) => m.template)).toContain("ticket-answer");
    expect((await answersOn(id)).length).toBe(1);
    expect((await close({ ticketId: id }, { actor: op })).ok).toBe(true);
    expect((await ticketsForOps("closed")).map((t) => t.id)).toContain(id);
    expect((await ticketsForOps("open")).map((t) => t.id)).not.toContain(id);
  });
});
