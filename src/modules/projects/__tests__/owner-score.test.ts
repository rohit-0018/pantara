import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import "../events";
import { post } from "@/modules/jobs/acts/post";
import { accept } from "@/modules/jobs/acts/accept";
import { deliver, confirm } from "@/modules/jobs/acts/move";
import { ownerScore } from "../project-queries";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

async function company() {
  const p = await makePerson(); const co = await makeCompany(p.id);
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}

describe("the trust score on a project's head", () => {
  it("is shown to whoever the owner's score audience allows, and is nothing to the rest", async () => {
    // @spec §How a record looks · 5, U2 (the score follows its own audience) · Kirill 2026-11-22: the project's head shows the trust score
    await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
    const owner = await company(), worked = await company(), outsider = await company();
    await db().updateTable("companies").set({ score: 47, score_audience: "counterparties" }).where("id", "=", owner.co.id).execute();
    const j = shows(await post({ title: "Audit", description: "", fieldId: "PR", price: "1000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: owner.actor }));
    await db().updateTable("jobs").set({ approval: false }).where("id", "=", j.jobId).execute(); // first-come, as posted before 0082 (request to take)
    await accept({ jobId: j.jobId }, { actor: worked.actor }); await deliver({ jobId: j.jobId }, { actor: worked.actor });
    await confirm({ jobId: j.jobId }, { actor: worked.actor }); await confirm({ jobId: j.jobId }, { actor: owner.actor });

    expect(await ownerScore(owner.co.id, owner.actor)).toBe(47); // the owner itself
    expect(await ownerScore(owner.co.id, worked.actor)).toBe(47); // a counterparty: confirmed work together
    expect(await ownerScore(owner.co.id, outsider.actor)).toBeNull(); // a member who never worked with them
    expect(await ownerScore(owner.co.id, null)).toBeNull();
    await db().updateTable("companies").set({ score_audience: "public" }).where("id", "=", owner.co.id).execute();
    expect(await ownerScore(owner.co.id, outsider.actor)).toBe(47);
    expect(await ownerScore(crypto.randomUUID(), owner.actor)).toBeNull();
  });
});
