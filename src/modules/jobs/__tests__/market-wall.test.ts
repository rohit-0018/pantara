// The Market's wall and door reads beyond the list (prototype parity, 2026-10-23): the readings and shapes as filters, how deep a step
// waits, the projects on the wall, why a job is matched, what a re-cut took off, and the settled tape.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import "@/modules/projects/events";
import { post } from "../acts/post";

import { market } from "../queries";
import { marketCount, cardFacts, wallProjects, matchReasons, recutTaken, settledTape } from "../market-queries";
import { create, setDependency } from "@/modules/projects/acts/project";
import { actorFor, makeCompany, makePerson, shows, acceptNow } from "../../../../tests/setup/helpers";

const day = 86400_000;
async function company() {
  const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" });
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { co, actor: await actorFor(p.id, co.id, "owner") };
}
async function fields() { await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute(); }
const job = async (actor: Awaited<ReturnType<typeof company>>["actor"], title: string, price = "1000", days = 1) => shows(await post({ title, description: "", fieldId: "PR", price, currency: "GBP", deadline: new Date(Date.now() + days * day), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor }));
const codes = async (params: Parameters<typeof market>[0], viewer: Parameters<typeof market>[1]) => (await market(params, viewer)).rows.map((r) => r.title).sort();

describe("the market's wall", () => {
  it("shapes and readings filter the list and its count alike; a step says what it waits on and how deep; its project is drawn for whoever may open it", async () => {
    // @spec §The market · 1, 2; §Projects · 2 (see which jobs are blocked)
    await fields();
    const me = await company(); const taker = await company();
    const tag = `wall${Date.now()}`;
    const a = await job(me.actor, `${tag} a`, "1000"), b = await job(me.actor, `${tag} b`, "2000"), c = await job(me.actor, `${tag} c`, "3000", 30);
    await job(me.actor, `${tag} d`, "500", 30);
    const p = shows(await create({ title: `${tag} project`, jobIds: [a.jobId, b.jobId, c.jobId] }, { actor: me.actor }));
    await setDependency({ projectId: p.id, jobId: b.jobId, dependsOnJobId: a.jobId }, { actor: me.actor });
    await setDependency({ projectId: p.id, jobId: c.jobId, dependsOnJobId: b.jobId }, { actor: me.actor });

    expect(await codes({ q: tag, shape: "project" }, taker.actor)).toEqual([`${tag} a`, `${tag} b`, `${tag} c`]);
    expect(await codes({ q: tag, shape: "solo" }, taker.actor)).toEqual([`${tag} d`]);
    expect(await codes({ q: tag, shape: "ready" }, taker.actor)).toEqual([`${tag} a`, `${tag} d`]);
    expect(await marketCount({ q: tag, shape: "ready" }, taker.actor)).toBe(2);
    expect(await codes({ q: tag, soon: true }, taker.actor)).toEqual([`${tag} a`, `${tag} b`]); // due within seven days, as the door counts
    await db().insertInto("job_looks").values({ job_id: a.jobId, company_id: taker.co.id }).execute();
    await db().insertInto("job_looks").values({ job_id: b.jobId, company_id: me.co.id }).execute(); // the poster's own look is not a look
    expect(await codes({ q: tag, quiet: true }, taker.actor)).toEqual([`${tag} b`, `${tag} c`, `${tag} d`]);

    const facts = await cardFacts([a.jobId, b.jobId, c.jobId], taker.actor);
    expect(facts.waits.get(c.jobId)).toEqual({ codes: [{ code: b.code, step: 2 }], unseen: 0, depth: 2 }); // the blocker named by its step number, so the card can say "waits for Step 2"
    expect(facts.waits.has(a.jobId)).toBe(false);
    expect(facts.steps.get(c.jobId)).toMatchObject({ projectId: p.id, step: 3, of: 3 });
    expect(facts.looks.get(a.jobId)).toBe(1);
    expect(facts.looks.has(b.jobId)).toBe(false);

    // the outsider reads the card and cannot open the project; the owner and the holder of a step can
    const [outside] = await wallProjects([p.id], null);
    expect(outside).toMatchObject({ code: p.code, opens: false, closed: 0, open: 3, money: { currency: "GBP", total: 6000n, more: 0 } });
    expect(outside!.steps).toEqual(["open", "open", "open"]);
    expect((await wallProjects([p.id], me.actor))[0]!.opens).toBe(true);
    expect((await wallProjects([p.id], taker.actor))[0]!.opens).toBe(false);
    expect((await acceptNow({ jobId: a.jobId }, { actor: taker.actor })).ok).toBe(true);
    expect((await wallProjects([p.id], taker.actor))[0]).toMatchObject({ opens: true, open: 2 });
    expect((await cardFacts([c.jobId], taker.actor)).waits.get(c.jobId)!.depth).toBe(2); // taken is not confirmed: the chain still waits
  });

  it("a match says why from the company's own record; a re-cut says what it took off; the tape carries what settled and nothing offered to one company", async () => {
    // @spec §The market · 5; §Prices and market data · 1
    await fields();
    const poster = await company(); const taker = await company();
    const tag = `why${Date.now()}`;
    const done = await job(poster.actor, `${tag} done`, "4000");
    const next = await job(poster.actor, `${tag} next`, "4000");
    expect((await matchReasons([{ id: next.jobId, field_id: "PR", company_id: poster.co.id }], taker.co.id)).get(next.jobId)).toEqual([]); // nothing on the record, nothing said
    await db().insertInto("company_fields").values({ company_id: taker.co.id, field_id: "PR", kind: "worked" }).execute();
    await db().updateTable("jobs").set({ state: "confirmed", holder_company_id: taker.co.id, accepted_at: new Date(Date.now() - day), confirmed_at: new Date() }).where("id", "=", done.jobId).execute();
    expect((await matchReasons([{ id: next.jobId, field_id: "PR", company_id: poster.co.id }], taker.co.id)).get(next.jobId)).toEqual(["Your field", "1 delivered in it", "Worked with them once"]);

    await db().updateTable("companies").set({ route_known_first: false }).where("id", "=", poster.co.id).execute(); // straight to the market: the taker is now someone the poster knows (design/52)
    const cut = await job(poster.actor, `${tag} cut`, "3000");
    await db().updateTable("jobs").set({ reposted_from: next.jobId }).where("id", "=", cut.jobId).execute();
    expect(await recutTaken({ q: tag }, null)).toEqual([{ currency: "GBP", off: 1000n, n: 1 }]);
    expect((await cardFacts([cut.jobId], null)).recut.get(cut.jobId)).toMatchObject({ from: 4000n, currency: "GBP" });

    expect((await settledTape(null, 200)).map((r) => r.code)).toContain(done.code);
    await db().updateTable("jobs").set({ direct: true }).where("id", "=", done.jobId).execute();
    expect((await settledTape(null, 200)).map((r) => r.code)).not.toContain(done.code);
  });
});
