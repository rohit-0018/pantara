// The monthly Capital report (Capital Tab, Investor and Investor Pro): new raises, raises closed and how ratings moved, over the raises the
// investor's plan reads; told on the first of the month, nothing in a quiet one.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { enqueue, runOnce } from "@/core/jobs";
import "../jobs";
import { post } from "../acts/post";
import { capitalMonth } from "../market-queries";
import { actorFor, makeCompany, makePerson, shows, passInvestorCheck, passRaiserCheck } from "../../../../tests/setup/helpers";

async function company(plan?: "house") { const p = await makePerson(); const co = await makeCompany(p.id, plan ? { plan } : {}); return { p, co, actor: await actorFor(p.id, co.id, "owner") }; }

describe("the monthly Capital report", () => {
  it("counts the month's raises and ratings the investor may read, names the most recommended, and tells each investor once", async () => {
    // @spec docs/Pantara-Capital-Tab.pdf · monthly Capital report
    await db().insertInto("fields").values({ id: "CP", name: "Capital", hue_solid: "#7c3aed", hue_room: "#ede9fe", hue_deep: "#4c1d95", position: 9 }).onConflict((oc) => oc.doNothing()).execute();
    const raiser = await company("house"); await passRaiserCheck(raiser.co.id);
    const pro = await company(); await passInvestorCheck(pro.co.id, "investor_pro");
    const quiet = await company(); await passInvestorCheck(quiet.co.id, "investor");
    const { jobId } = shows(await post({ title: "Seed round", description: "", fieldId: "CP", price: "6000000", currency: "GBP", deadline: new Date(Date.now() + 30 * 86400_000), criteria: [{ text: "Closed" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: raiser.actor })) as { jobId: string };
    await db().insertInto("raise_ratings").values({ job_id: jobId, company_id: pro.co.id, person_id: pro.p.id, verdict: "recommend", comment: "A clear plan and a sensible valuation." } as never).execute();
    const m = await capitalMonth(pro.co.id);
    expect(m).toMatchObject({ opened: 1, closed: 0, ratings: 1, recommend: 1, top: { title: "Seed round", recommend: 1 } });
    expect((await capitalMonth(quiet.co.id)).opened).toBe(0); // £60,000 is past the Investor plan's £50,000 raise cap: not one it reads
    await enqueue("capital.monthly", {}, { runAt: new Date(Date.now() - 60_000) }); await runOnce(10_000, "test");
    const told = (id: string) => db().selectFrom("notifications").select(["kind", "title", "body"]).where("company_id", "=", id).where("kind", "=", "capital.monthly").execute();
    expect(await told(pro.co.id)).toMatchObject([{ body: expect.stringMatching(/^1 new raise, 0 closed, 1 rating \(1 recommend\)\. Most recommended: Seed round\.$/) }]);
    expect(await told(quiet.co.id)).toEqual([]);
  });
});
