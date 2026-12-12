// @spec client call 2026-12-07 · a builder is told why confirmed work did not move their score: the company that posted it is not verified
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import "@/modules/money/events";
import "@/modules/records/events";
import { post } from "../acts/post";
import { deliver, confirm } from "../acts/move";
import { unscoredJob } from "../queries";
import { computeScore } from "@/modules/records/score";
import { actorFor, makeCompany, makePerson, shows, acceptNow } from "../../../../tests/setup/helpers";

const check = (o: { person_id?: string; company_id?: string; kind: "person" | "entity" }) => db().insertInto("identity_checks").values({ id: uuidv7(), provider: "manual", state: "passed", checked_by: "test", checked_at: new Date(), ...o }).execute();
async function company(verified: boolean) {
  const p = await makePerson(), co = await makeCompany(p.id, { plan: "house" });
  await check({ person_id: p.id, kind: "person" });
  if (verified) await check({ company_id: co.id, kind: "entity" });
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
async function done(posterVerified: boolean) {
  await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
  const poster = await company(posterVerified), holder = await company(true);
  const j = shows(await post({ title: "Index the bridge events", description: "Subgraph plus a dashboard.", fieldId: "PR", price: "80000", currency: "GBP", deadline: new Date(Date.now() + 864e5), criteria: [{ text: "Subgraph deployed" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 } }, { actor: poster.actor }));
  shows(await acceptNow({ jobId: j.jobId }, { actor: holder.actor }));
  shows(await deliver({ jobId: j.jobId, note: "Done" }, { actor: holder.actor }));
  shows(await confirm({ jobId: j.jobId }, { actor: holder.actor }));
  const last = await confirm({ jobId: j.jobId }, { actor: poster.actor });
  const told = await db().selectFrom("notifications").select("body").where("person_id", "=", holder.p.id).where("kind", "=", "job.confirmed").executeTakeFirstOrThrow();
  return { poster, holder, jobId: j.jobId, last, told: told.body! };
}

describe("work for a company that is not verified", () => {
  it("is said to the builder, not the poster, and stops being said once the poster passes", async () => {
    const d = await done(false), name = (await db().selectFrom("companies").select("name").where("id", "=", d.poster.co.id).executeTakeFirstOrThrow()).name;
    expect(d.told).toBe(`It is on both records now. It counts in your score once ${name} is verified.`);
    expect(d.last.says).not.toContain("score");
    expect(await unscoredJob(d.jobId)).toBe(true);
    expect((await computeScore(db(), d.holder.co.id)).components.delivery).toMatchObject({ confirmed: 0, unverified: 1 }); // the reason given is the score's own
    await check({ company_id: d.poster.co.id, kind: "entity" });
    expect(await unscoredJob(d.jobId)).toBe(false);
    expect((await computeScore(db(), d.holder.co.id)).components.delivery).toMatchObject({ confirmed: 1, unverified: 0 });
  });
  it("is not said where the work counted", async () => {
    const d = await done(true);
    expect(d.told).toBe("It is on both records now.");
    expect(await unscoredJob(d.jobId)).toBe(false);
  });
});
