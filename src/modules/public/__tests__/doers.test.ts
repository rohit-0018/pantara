// /welcome?side=need: per field, the companies that finished settled work in it, from what the viewer may read.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import "@/modules/money/events";
import { post } from "@/modules/jobs/acts/post";
import { accept } from "@/modules/jobs/acts/accept";
import { deliver, confirm } from "@/modules/jobs/acts/move";
import { doersByField } from "../queries";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

async function company() {
  const p = await makePerson(); const co = await makeCompany(p.id);
  // taking work needs a passed identity check (SCOPE p4)
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { co, actor: await actorFor(p.id, co.id, "owner") };
}
const tomorrow = () => new Date(Date.now() + 86400_000);
async function job(poster: Awaited<ReturnType<typeof company>>, holder: Awaited<ReturnType<typeof company>>, done: boolean) {
  const j = shows(await post({ title: "Work", description: "", fieldId: "PR", price: "1000", currency: "GBP", deadline: tomorrow(), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: poster.actor })) as { jobId: string };
  await accept({ jobId: j.jobId }, { actor: holder.actor });
  if (done) { await deliver({ jobId: j.jobId }, { actor: holder.actor }); await confirm({ jobId: j.jobId }, { actor: holder.actor }); await confirm({ jobId: j.jobId }, { actor: poster.actor }); }
}

describe("who has finished work in a field", () => {
  it("counts the holders of settled jobs, once each; taken but unsettled work is not finished", async () => {
    await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
    const poster = await company(); const a = await company(); const b = await company();
    await job(poster, a, true); await job(poster, a, true); await job(poster, b, false);
    expect(await doersByField(null)).toEqual({ PR: { companies: 1, settled: 2 } });
  });
});
