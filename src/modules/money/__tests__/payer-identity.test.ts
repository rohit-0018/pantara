// Take-Rate §8: one verified identity per person before money moves. The person paying a hold in has passed the identity check, as the
// person taking work has; refused before any payment page or transfer details are made, and fine once they pass.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import "../jobs";
import { post } from "@/modules/jobs/acts/post";
import { fundHold, markSent, NEED_IDENTITY } from "../acts/fund";
import { holdForJob } from "../queries";
import { actorFor, makeCompany, makePerson, shows, acceptNow } from "../../../../tests/setup/helpers";

const pass = (personId: string) => db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: personId, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();

describe("the payer's identity check (Take-Rate §8)", () => {
  it("refuses a payer who has not passed it, on every way to pay in, and lets them once they have", async () => {
    // @spec §Money · Take-Rate 8 one verified identity per person before money moves
    await db().insertInto("fields").values([{ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }]).onConflict((oc) => oc.doNothing()).execute();
    const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" }); const poster = await actorFor(p.id, co.id, "owner");
    const w = await makePerson(); const wco = await makeCompany(w.id, { plan: "house" }); await pass(w.id); const holder = await actorFor(w.id, wco.id, "owner");
    const { jobId } = shows(await post({ title: "Index the bridge", description: "", fieldId: "PR", price: "100000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "on_accept", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: poster })) as { jobId: string };
    expect((await acceptNow({ jobId }, { actor: holder })).ok).toBe(true);
    const hold = (await holdForJob(jobId))!;
    expect(await fundHold({ holdId: hold.id }, { actor: poster })).toMatchObject({ ok: false, code: "identity", says: NEED_IDENTITY });
    expect(await markSent({ holdId: hold.id }, { actor: poster })).toMatchObject({ ok: false, code: "no-reference" }); // saying it is sent is a claim, not a gate (review of #68)
    expect((await holdForJob(jobId))!.rail_ref).toBeNull(); // no payment details were made
    // money paid in at posting: a job held from posting, or a competition's prize, is refused before it goes live (review of #68)
    const onPost = { title: "Prize pot", description: "", fieldId: "PR", price: "50000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "on_post" as const, kinds: ["fiat" as const], upfrontPct: 0 }, visibility: "public" as const };
    expect(await post(onPost as never, { actor: poster })).toMatchObject({ ok: false, code: "identity" });
    expect(await post({ ...onPost, paymentTerms: { ...onPost.paymentTerms, hold: "on_accept" }, competition: true } as never, { actor: poster })).toMatchObject({ ok: false, code: "identity" });
    expect(await db().selectFrom("jobs").select("id").where("title", "=", "Prize pot").executeTakeFirst()).toBeUndefined();
    await pass(p.id);
    expect(await fundHold({ holdId: hold.id }, { actor: poster })).toMatchObject({ ok: true });
    expect(await post(onPost as never, { actor: poster })).toMatchObject({ ok: true });
  });
});
