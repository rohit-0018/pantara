// "If you can balance it and take on another brick" (client call 2026-11-26, 37:22): what is in hand, coming in and still to pay in.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { roomFor, fits } from "../room";
import { makeCompany, makePerson } from "../../../../tests/setup/helpers";

async function company(name: string) { const p = await makePerson(); return (await makeCompany(p.id, { name })).id; }

describe("room for another job", () => {
  it("counts money held for the company as coming in and its unfunded jobs as to pay in; a job fits now, after the money lands, or not", async () => {
    // @spec design/calls/2026-11-26-call-transcript 37:22 · afford another brick
    await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
    const me = await company("Plumbing Co"); const client = await company("Client Co"); const sub = await company("Sub Co");
    const now = new Date();
    const job = (code: string, poster: string, holder: string, state: string, deadline: Date | null = null) => ({ id: crypto.randomUUID(), code, company_id: poster, holder_company_id: holder, title: code, field_id: "PR", price: 0, currency: "GBP", state, posted_at: now, accepted_at: now, deadline });
    const owed = job("J-RMOWED1", client, me, "delivered", new Date(now.getTime() + 86_400_000));
    const later = job("J-RMLATE1", client, me, "accepted", new Date(now.getTime() + 7 * 86_400_000));
    const mine = job("J-RMMINE1", me, sub, "accepted");
    await db().insertInto("jobs").values([owed, later, mine] as never).execute();
    await db().insertInto("holds").values([
      { id: crypto.randomUUID(), job_id: owed.id, payer_company_id: client, payee_company_id: me, amount: 120_000, currency: "GBP", rail: "manual", state: "held" },
      { id: crypto.randomUUID(), job_id: later.id, payer_company_id: client, payee_company_id: me, amount: 80_000, currency: "GBP", rail: "manual", state: "held" },
      { id: crypto.randomUUID(), job_id: mine.id, payer_company_id: me, payee_company_id: sub, amount: 50_000, currency: "GBP", rail: "manual", state: "pending" },
    ] as never).execute();
    const r = await roomFor(me);
    expect(r.rooms).toEqual([{ currency: "GBP", inHand: 0n, comingIn: 200_000n, toPayIn: 50_000n, room: 150_000n, now: -50_000n }]);
    expect(r.landing.map((l) => [l.code, l.waits])).toEqual([["J-RMOWED1", "your client's confirmation"], ["J-RMLATE1", "your delivery"]]);
    expect(fits(r.rooms, 100_000n, "GBP")).toBe("after");
    expect(fits(r.rooms, 200_000n, "GBP")).toBe("no");
    expect(fits(r.rooms, 1n, "USD")).toBe("no");
    expect((await roomFor(client)).rooms).toEqual([]); // paid in already: nothing to pay in, nothing coming
    // a fee invoice owed to Pantara is money going out too, as Money's "you owe" counts it (screen walk 2026-11-29)
    await db().insertInto("invoices").values({ id: crypto.randomUUID(), job_id: owed.id, number: "INV-RM-FEE1", kind: "fee", amount: 10_000, currency: "GBP", to_company_id: me }).execute();
    expect((await roomFor(me)).rooms).toEqual([{ currency: "GBP", inHand: 0n, comingIn: 200_000n, toPayIn: 60_000n, room: 140_000n, now: -60_000n }]);
  });
});

describe("the Room card", () => {
  it("says the room today and once money lands, the three parts, and what lands next with its job", async () => {
    const { renderToStaticMarkup } = await import("react-dom/server");
    const { Room } = await import("../ui/money/Room");
    const html = renderToStaticMarkup(Room({ rooms: [{ currency: "GBP", inHand: 0n, comingIn: 200_000n, toPayIn: 50_000n, room: 150_000n, now: -50_000n }],
      landing: [{ code: "J-RMOWED1", title: "Bathroom refit", amount: 120_000n, currency: "GBP", waits: "your client's confirmation", due: new Date("2026-11-30") }] })!);
    expect(html).toContain("Room for another job"); expect(html).toContain("£1,500");
    expect(html).toContain("Nothing today; up to"); expect(html).toContain("Still to pay in");
    expect(html).toContain('href="/jobs/J-RMOWED1"'); expect(html).toContain("when your client confirms (due 30 Nov)");
    expect(Room({ rooms: [], landing: [] })).toBeNull();
  });
});
