import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { boards, standing, faceFor } from "../queries";
import { optIn, optOut } from "../acts/opt";
import { post } from "@/modules/jobs/acts/post";
import { accept } from "@/modules/jobs/acts/accept";
import { deliver, confirm } from "@/modules/jobs/acts/move";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

async function company(name: string) {
  const p = await makePerson(); const co = await makeCompany(p.id, { name });
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}

describe("the race", () => {
  it("a company with no confirmed work has no rank; opting in is required; only counterparty confirmations move it", async () => {
    await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
    const a = await company("A"); const b = await company("B");
    expect((await optIn({}, { actor: b.actor })).ok).toBe(true);
    expect((await boards()).height.map((r) => r.name)).not.toContain("B");
    expect(await standing(b.co.id)).toMatchObject({ optedIn: true, height: null });
    const j = shows(await post({ title: "Work", description: "", fieldId: "PR", price: "1000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: a.actor }));
    await accept({ jobId: j.jobId }, { actor: b.actor }); await deliver({ jobId: j.jobId }, { actor: b.actor }); await confirm({ jobId: j.jobId }, { actor: b.actor });
    expect((await boards()).height.map((r) => r.name)).not.toContain("B"); // one side confirmed: nothing moves
    await confirm({ jobId: j.jobId }, { actor: a.actor });
    expect((await boards()).height.map((r) => [r.name, r.height])).toContainEqual(["B", 1]);
    expect((await boards()).breadth.find((r) => r.name === "B")!.breadth).toBe(1);
    expect((await standing(b.co.id)).height).toBeGreaterThanOrEqual(1);
    await optOut({}, { actor: b.actor });
    expect((await boards()).height.map((r) => r.name)).not.toContain("B");
    expect(faceFor(74)).toBeNull(); expect(faceFor(75)).toBe("Cornerstone"); expect(faceFor(200)).toBe("Pillar");
  });
});
