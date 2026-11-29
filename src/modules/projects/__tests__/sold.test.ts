// Bricks you sell inside your own project (client call 2026-11-26, 40:14): only jobs your company holds, only by the project's company;
// the money per brick, the customers, and what can still be added.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { addSold, removeSold } from "../acts/sold";
import { soldOverview } from "../sold-queries";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

async function company(name: string) { const p = await makePerson(); const co = await makeCompany(p.id, { name }); return { co, actor: await actorFor(p.id, co.id, "owner") }; }

describe("bricks you sell", () => {
  it("adds jobs the company holds to its own project, sums their money by where it is, names the customers, and refuses the rest", async () => {
    // @spec design/calls/2026-11-26-call-transcript 40:14 · overview what you sell
    await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
    const me = await company("Plumbing Co"); const a = await company("Harbor Mint"); const b = await company("Blue Pipe");
    const project = uuidv7();
    await db().insertInto("projects").values({ id: project, company_id: me.co.id, title: "Plumbing business", code: "P-PLMB1" } as never).execute();
    const now = new Date();
    const job = (code: string, poster: string, holder: string | null, price: number) => ({ id: crypto.randomUUID(), code, company_id: poster, holder_company_id: holder, title: code, field_id: "PR", price, currency: "GBP", state: "accepted", posted_at: now, accepted_at: now });
    const paid = job("J-SOLD001", a.co.id, me.co.id, 120_000), held = job("J-SOLD002", a.co.id, me.co.id, 80_000), unfunded = job("J-SOLD003", b.co.id, me.co.id, 30_000), notMine = job("J-SOLD004", b.co.id, a.co.id, 9_000);
    await db().insertInto("jobs").values([paid, held, unfunded, notMine] as never).execute();
    await db().insertInto("holds").values([
      { id: crypto.randomUUID(), job_id: paid.id, payer_company_id: a.co.id, payee_company_id: me.co.id, amount: 120_000, currency: "GBP", rail: "manual", state: "released", payee_minor: 120_000, fee_minor: 0 },
      { id: crypto.randomUUID(), job_id: held.id, payer_company_id: a.co.id, payee_company_id: me.co.id, amount: 80_000, currency: "GBP", rail: "manual", state: "held" },
    ] as never).execute();
    expect((await soldOverview(project, me.co.id)).candidates.map((c) => c.code).sort()).toEqual(["J-SOLD001", "J-SOLD002", "J-SOLD003"]);
    for (const j of [paid, held, unfunded]) expect(await addSold({ projectId: project, jobId: j.id }, { actor: me.actor })).toMatchObject({ ok: true });
    expect(await addSold({ projectId: project, jobId: notMine.id }, { actor: me.actor })).toMatchObject({ ok: false, code: "not-yours" });
    expect(await addSold({ projectId: project, jobId: paid.id }, { actor: a.actor })).toMatchObject({ ok: false, code: "not-found" }); // not their project
    const o = await soldOverview(project, me.co.id);
    expect(o.bricks.map((x) => [x.code, x.money])).toEqual(expect.arrayContaining([["J-SOLD001", "paid"], ["J-SOLD002", "held"], ["J-SOLD003", "not funded"]]));
    expect(o.payments).toEqual([{ currency: "GBP", paid: 120_000n, held: 80_000n, toPayIn: 0n, unfunded: 30_000n }]); // never funded is said apart from a hold to pay in (design/38 #14)
    expect(o.customers.map((c) => [c.name, c.jobs])).toEqual([["Harbor Mint", 2], ["Blue Pipe", 1]]);
    expect(o.candidates).toEqual([]);
    expect(await soldOverview(project, a.co.id)).toEqual({ bricks: [], payments: [], customers: [], candidates: [] }); // another company reads nothing
    await removeSold({ projectId: project, jobId: unfunded.id }, { actor: me.actor });
    expect((await soldOverview(project, me.co.id)).bricks).toHaveLength(2);
  });
});
