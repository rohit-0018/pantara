// Trust & Safety's lists (pantara1 /trust): a dispute shows to its two sides only, with who raised it, what is held and who decided;
// a report shows to the company that filed it only.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import "@/modules/money/events"; // the hold a job creates on acceptance
import { post } from "../acts/post";
import { accept } from "../acts/accept";
import { confirm, deliver, dispute } from "../acts/move";
import { disputesOf } from "../dispute-queries";
import { decideDispute } from "@/modules/money/acts/settle";
import { reportCompany } from "@/modules/moderation/acts/appeals";
import { reportsFiledBy } from "@/modules/moderation/queries";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

async function company() {
  const p = await makePerson();
  const co = await makeCompany(p.id);
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}

describe("trust and safety lists", () => {
  it("a dispute: both sides see it, an outsider does not; decided by a person once decided", async () => {
    // @spec §A job · U5
    await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
    const poster = await company(), holder = await company(), outsider = await company();
    const { jobId, code } = shows(await post({ title: "Index the bridge events", description: "Subgraph plus a dashboard.", fieldId: "PR", price: "80000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Subgraph deployed" }], paymentTerms: { hold: "on_accept", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: poster.actor }));
    await accept({ jobId }, { actor: holder.actor });
    await deliver({ jobId }, { actor: holder.actor });
    expect(await disputesOf(poster.co.id)).toEqual([]);
    expect((await dispute({ jobId, reason: "The subgraph is not deployed" }, { actor: poster.actor })).ok).toBe(true);

    const [mine] = await disputesOf(poster.co.id);
    expect(mine).toMatchObject({ code, raisedByUs: true, other: { handle: holder.co.handle }, decidedAt: null, state: "disputed" });
    const [theirs] = await disputesOf(holder.co.id);
    expect(theirs).toMatchObject({ code, raisedByUs: false, other: { handle: poster.co.handle } });
    expect(await disputesOf(outsider.co.id)).toEqual([]);

    const op = await actorFor((await makePerson({ operator: true })).id);
    expect((await decideDispute({ jobId, decision: "refund", reason: "Not delivered as agreed" }, { actor: op })).ok).toBe(true);
    const [after] = await disputesOf(holder.co.id);
    expect(after!.decidedAt).toBeInstanceOf(Date);
    expect(after!.decision).toBe("refund");
  });

  it("a poster who confirmed cannot dispute after; the holder's side waiting does not reopen it", async () => {
    await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
    const poster = await company(), holder = await company();
    const { jobId } = shows(await post({ title: "Index the bridge events", description: "Subgraph plus a dashboard.", fieldId: "PR", price: "800", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Subgraph deployed" }], paymentTerms: { hold: "on_accept", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: poster.actor }));
    await accept({ jobId }, { actor: holder.actor });
    await deliver({ jobId }, { actor: holder.actor });
    expect((await confirm({ jobId }, { actor: poster.actor })).ok).toBe(true);
    expect(await dispute({ jobId, reason: "Changed my mind" }, { actor: poster.actor })).toMatchObject({ ok: false, code: "already-confirmed" });
    expect((await db().selectFrom("jobs").select("state").where("id", "=", jobId).executeTakeFirstOrThrow()).state).toBe("delivered");
  });

  it("a report shows to the company that filed it, with what it is about, and not to the company reported", async () => {
    const by = await company(), about = await company();
    expect((await reportCompany({ companyId: about.co.id, reason: "Asked to be paid outside Pantara" }, { actor: by.actor })).ok).toBe(true);
    const [r] = await reportsFiledBy(by.co.id);
    expect(r).toMatchObject({ kind: "company", state: "open", decision: null, subjectHandle: about.co.handle });
    expect(await reportsFiledBy(about.co.id)).toEqual([]);
  });
});
