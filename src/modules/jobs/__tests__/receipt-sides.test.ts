// A finished job's receipt as each reader sees it: what was paid is each side's own figure, and a third company reads neither the money nor
// the poster's website scores (QA 18 Dec H2, H3).
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { receiptOf, paidFor } from "../receipt-queries";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

async function co(name: string) {
  const p = await makePerson(); const c = await makeCompany(p.id, { name });
  return { co: c, actor: await actorFor(p.id, c.id, "owner") };
}
const hold = (o: Partial<Parameters<typeof paidFor>[1] & object>) => ({ amount: "10000", currency: "GBP", state: "released", released_at: new Date("2026-10-23"), payee_minor: null, fee_minor: null, ...o });

describe("the receipt, by reader", () => {
  it("each side reads its own figure; a refund, a split and money never paid in say so, never held", () => {
    // @spec Checklist 50 · what was paid and when (QA 18 Dec H2)
    const job = { price: 10000n, currency: "GBP" };
    expect(paidFor("holder", hold({ payee_minor: "9000", fee_minor: "1000" }), job)).toMatchObject({ minor: 9000n, says: "to you, after the fee" }); // the older USDC fee, out of the pay
    expect(paidFor("holder", hold({ amount: "11200", payee_minor: "10000", fee_minor: "1200" }), job)).toMatchObject({ minor: 10000n, says: "to you" }); // the fee on top: the whole price
    expect(paidFor("poster", hold({ state: "frozen", released_at: null }), job)).toMatchObject({ held: false, says: "frozen while a dispute is decided" });
    expect(paidFor("poster", hold({ payee_minor: "9000", fee_minor: "1000" }), job)).toMatchObject({ minor: 10000n, held: false });
    expect(paidFor("holder", hold({ state: "split", payee_minor: "3900", fee_minor: "100" }), job)).toMatchObject({ minor: 3900n, held: false });
    expect(paidFor("poster", hold({ state: "split", payee_minor: "3900", fee_minor: "100" }), job).says).toContain("£60 came back to you");
    expect(paidFor("poster", hold({ state: "refunded", released_at: null }), job)).toMatchObject({ held: false, says: "refunded to you" });
    expect(paidFor("holder", hold({ state: "refunded", released_at: null }), job)).toMatchObject({ minor: 0n, held: false });
    expect(paidFor("poster", hold({ state: "cancelled", released_at: null }), job)).toMatchObject({ held: false, says: "never paid in" });
    expect(paidFor("poster", hold({ state: "held", released_at: null }), job)).toMatchObject({ held: true });
  });

  it("a third company sees the receipt without what was paid or the poster's website scores", async () => {
    // @spec Checklist 50 · a website check is private until shared (QA 18 Dec H3)
    const poster = await co("Receipt Poster"), holder = await co("Receipt Holder"), other = await co("Receipt Onlooker");
    await db().insertInto("fields").values({ id: "DS", name: "Design", hue_solid: "#000", hue_room: "#eee", hue_deep: "#111", position: 2 }).onConflict((oc) => oc.doNothing()).execute();
    const id = uuidv7(), code = `J-RC${id.slice(-5).toUpperCase().replace(/[^A-Z0-9]/g, "X")}`;
    const posted = new Date(Date.now() - 5 * 86400_000), confirmed = new Date(Date.now() - 2 * 86400_000);
    await db().insertInto("jobs").values({ id, code, company_id: poster.co.id, holder_company_id: holder.co.id, title: "Site speed", field_id: "DS", price: 10000, currency: "GBP", state: "paid", visibility: "public", posted_at: posted, accepted_at: posted, confirmed_at: confirmed }).execute();
    await db().insertInto("holds").values({ id: uuidv7(), job_id: id, amount: 10500, currency: "GBP", payer_company_id: poster.co.id, payee_company_id: holder.co.id, rail: "manual", state: "released", payee_minor: 10000, fee_minor: 500, released_at: confirmed }).execute();
    for (const [score, at] of [[30, new Date(posted.getTime() - 86400_000)], [60, new Date()]] as const)
      await db().insertInto("visibility_scans").values({ id: uuidv7(), company_id: poster.co.id, requested_by: poster.actor.personId, site: "https://example.test", state: "done", done_at: at, findings: JSON.stringify({ score }) }).execute();
    const mine = await receiptOf(code, poster.actor);
    expect(mine?.paid).toMatchObject({ minor: 10500n });
    expect(mine?.measured?.says).toContain("30/100 before");
    expect((await receiptOf(code, holder.actor))?.paid).toMatchObject({ minor: 10000n, says: "to you" });
    const theirs = await receiptOf(code, other.actor);
    expect(theirs).toMatchObject({ paid: null, measured: null, sidesOnly: true, title: "Site speed" });
  });

  it("a check reads passed when both sides or the poster ticked it, as the outcomes library counts it (QA 18 Dec E-OUT4)", async () => {
    // @spec Checklist 50 · which checks passed
    const poster = await co("Ticks Poster"), holder = await co("Ticks Holder");
    await db().insertInto("fields").values({ id: "DS", name: "Design", hue_solid: "#000", hue_room: "#eee", hue_deep: "#111", position: 2 }).onConflict((oc) => oc.doNothing()).execute();
    const id = uuidv7(), code = `J-TK${id.slice(-5).toUpperCase().replace(/[^A-Z0-9]/g, "X")}`;
    await db().insertInto("jobs").values({ id, code, company_id: poster.co.id, holder_company_id: holder.co.id, title: "Two checks", field_id: "DS", price: 10000, currency: "GBP", state: "confirmed", visibility: "public", criteria: JSON.stringify(["Loads fast", "Works on phones"]), posted_at: new Date(), accepted_at: new Date(), confirmed_at: new Date() }).execute();
    await db().insertInto("criterion_ticks").values([
      { job_id: id, criterion: 0, by_company_id: poster.co.id, by_person_id: poster.actor.personId },
      { job_id: id, criterion: 1, by_company_id: holder.co.id, by_person_id: holder.actor.personId },
    ]).execute();
    expect((await receiptOf(code, poster.actor))?.checks.map((c) => c.passed)).toEqual([true, false]);
  });
});
