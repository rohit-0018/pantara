// Mutuals (client call 2026-10-19, item 8): the companies two companies have both worked with, from work any member could already see on
// the other side, naming only companies in the directory.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { mutualsWith } from "../queries";
import { post } from "@/modules/jobs/acts/post";
import { accept } from "@/modules/jobs/acts/accept";
import { deliver, confirm } from "@/modules/jobs/acts/move";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

async function company(name: string) {
  const p = await makePerson(); const co = await makeCompany(p.id, { name });
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
async function fields() { await db().insertInto("fields").values([{ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }]).onConflict((oc) => oc.doNothing()).execute(); }
async function job(poster: Awaited<ReturnType<typeof company>>, holder: Awaited<ReturnType<typeof company>>) {
  const j = shows(await post({ title: "Work", description: "", fieldId: "PR", price: "1000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: poster.actor })) as { jobId: string };
  await accept({ jobId: j.jobId }, { actor: holder.actor });
  await deliver({ jobId: j.jobId }, { actor: holder.actor }); await confirm({ jobId: j.jobId }, { actor: holder.actor }); await confirm({ jobId: j.jobId }, { actor: poster.actor });
  return j.jobId;
}

describe("mutualsWith", () => {
  it("names the companies both have worked with, counts an unlisted one, and never uses the other side's private work", async () => {
    await fields();
    const me = await company("Me"); const them = await company("Them");
    const both = await company("Both Worked"); const hidden = await company("Quiet Co"); const secret = await company("Direct Only"); const mineOnly = await company("Only Mine");
    await job(me, both); await job(them, both);
    await job(hidden, me); await job(hidden, them);
    await db().updateTable("companies").set({ in_directory: false }).where("id", "=", hidden.co.id).execute();
    await job(me, secret); const direct = await job(them, secret);
    await db().updateTable("jobs").set({ direct: true }).where("id", "=", direct).execute(); // a direct offer between them and another: not anyone's to read
    await job(me, mineOnly);

    const m = await mutualsWith(me.co.id, them.co.id);
    expect(m.named.map((c) => c.name)).toEqual(["Both Worked"]);
    expect(m.unlisted).toBe(1); // Quiet Co, counted and not named
    expect(await mutualsWith(me.co.id, me.co.id)).toEqual({ named: [], unlisted: 0 });
  });
});
