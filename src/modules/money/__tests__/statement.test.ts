// Money for the company's accounts and the plan's history window (Plans "Data"; design/37 #20).
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { statementOf, accountingExport } from "../money-queries";
import { holdListPage } from "../queries";
import { makeCompany, makePerson } from "../../../../tests/setup/helpers";

async function company(name: string, plan?: "house") { const p = await makePerson(); return (await makeCompany(p.id, { name, ...(plan && { plan }) })).id; }

describe("the accounting export and the history window", () => {
  it("lists what was paid out (price and fee together), paid in (the share) and refunded; settled lists end at the plan's window", async () => {
    // @spec docs/Pantara-Plans.pdf · Data: history 90 days / 2 years / everything; House accounting export
    await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
    const me = await company("Books Co", "house"), them = await company("Client Co");
    const now = new Date(), old = new Date(Date.now() - 200 * 86_400_000);
    const job = (code: string, poster: string, holder: string) => ({ id: crypto.randomUUID(), code, company_id: poster, holder_company_id: holder, title: `Job ${code}`, field_id: "PR", price: 0, currency: "GBP", state: "confirmed", posted_at: now, accepted_at: now });
    const out = job("J-STOUT1", me, them), inn = job("J-STIN01", them, me), back = job("J-STBK01", me, them);
    await db().insertInto("jobs").values([out, inn, back] as never).execute();
    await db().insertInto("holds").values([
      { id: crypto.randomUUID(), job_id: out.id, payer_company_id: me, payee_company_id: them, amount: 112_000, currency: "GBP", rail: "manual", state: "released", fee_minor: 12_000, payee_minor: 100_000, released_at: now, created_at: now },
      { id: crypto.randomUUID(), job_id: inn.id, payer_company_id: them, payee_company_id: me, amount: 56_000, currency: "GBP", rail: "manual", state: "released", fee_minor: 6_000, payee_minor: 50_000, released_at: old, created_at: old },
      { id: crypto.randomUUID(), job_id: back.id, payer_company_id: me, payee_company_id: them, amount: 11_200, currency: "GBP", rail: "manual", state: "refunded", created_at: now },
    ] as never).execute();
    const lines = await statementOf(me);
    const by = (ref: string) => lines.find((l) => l.reference === ref)!;
    expect(by("J-STOUT1")).toMatchObject({ amount: -112_000n, fee: 12_000n, other: "Client Co" });
    expect(by("J-STIN01")).toMatchObject({ amount: 50_000n, fee: 0n });
    expect(by("J-STBK01")).toMatchObject({ amount: 11_200n, description: "Refund: Job J-STBK01" });
    expect(await accountingExport(me)).toBe(true); expect(await accountingExport(them)).toBe(false);
    // the window: a 90-day plan's settled list leaves out the payment from 200 days ago; everything without one
    const since = new Date(Date.now() - 90 * 86_400_000);
    expect((await holdListPage(me, "paid", { since })).rows.map((r) => r.code)).not.toContain("J-STIN01");
    expect((await holdListPage(me, "paid", {})).rows.map((r) => r.code)).toContain("J-STIN01");
  });
});
