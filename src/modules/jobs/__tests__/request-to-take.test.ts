// Request to take (Take-Rate §5.2: "Taking a brick is a request. The poster is notified and approves one requester."; 0082). Accept on a job
// posted since is an ask at the posted terms, after every check Accept makes; the poster approves one on the offer board and the rest are
// told. A job offered to one company is the poster's choice already, so its invitee takes it at once.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { post } from "../acts/post";
import { accept, decideCounterOffer, withdrawCounterOffer, respondToInvitation } from "../acts/accept";
import { myAskOn } from "../ask-queries";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

async function company(checked = true) {
  const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" });
  if (checked) await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
async function fields() {
  await db().insertInto("fields").values([{ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }]).onConflict((oc) => oc.doNothing()).execute();
}
const body = (over: Record<string, unknown> = {}) => ({ title: "Index the bridge events", description: "", fieldId: "PR", price: "300000", currency: "GBP", deadline: new Date(Date.now() + 7 * 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public", ...over });
const told = async (personId: string, kind: string) => (await db().selectFrom("notifications").select("kind").where("person_id", "=", personId).where("kind", "=", kind).execute()).length;

describe("request to take", () => {
  it("makes Accept an ask: the job stays open, the poster approves one, the others are told and their asks close", async () => {
    await fields();
    const poster = await company(); const a = await company(); const b = await company();
    const j = shows(await post(body(), { actor: poster.actor }));
    expect((await db().selectFrom("jobs").select("approval").where("id", "=", j.jobId).executeTakeFirstOrThrow()).approval).toBe(true);

    const asked = await accept({ jobId: j.jobId, note: "We built the last one." }, { actor: a.actor });
    expect(asked).toMatchObject({ ok: true, shows: { requested: true } });
    expect(await db().selectFrom("jobs").select(["state", "holder_company_id"]).where("id", "=", j.jobId).executeTakeFirstOrThrow()).toEqual({ state: "open", holder_company_id: null });
    expect(await told(poster.p.id, "job.take_requested")).toBe(1);
    expect(await accept({ jobId: j.jobId }, { actor: a.actor })).toMatchObject({ ok: true, says: expect.stringMatching(/already asked/) }); // one standing ask
    shows(await accept({ jobId: j.jobId }, { actor: b.actor }));
    const askA = (await myAskOn(j.jobId, a.co.id))!; const askB = (await myAskOn(j.jobId, b.co.id))!;
    expect(askA).toBeTruthy();

    expect(await decideCounterOffer({ offerId: askB, decision: "accept" }, { actor: a.actor })).toMatchObject({ ok: false, code: "not-allowed" });
    expect(await decideCounterOffer({ offerId: askB, decision: "accept" }, { actor: poster.actor })).toMatchObject({ ok: true, says: expect.stringMatching(/^Approved/) });
    expect(await db().selectFrom("jobs").select(["state", "holder_company_id"]).where("id", "=", j.jobId).executeTakeFirstOrThrow()).toEqual({ state: "accepted", holder_company_id: b.co.id });
    expect(await told(a.p.id, "job.taken")).toBe(1);
    expect(await myAskOn(j.jobId, a.co.id)).toBeNull();
    expect(await told(b.p.id, "job.counter_accepted")).toBe(1);
  });

  it("checks the asker as Accept does, lets an ask be withdrawn or declined, and keeps the job open for others", async () => {
    await fields();
    const poster = await company(); const unchecked = await company(false); const a = await company();
    const j = shows(await post(body(), { actor: poster.actor }));
    expect(await accept({ jobId: j.jobId }, { actor: unchecked.actor })).toMatchObject({ ok: false, code: "not-allowed" }); // no identity check: no ask either
    expect(await myAskOn(j.jobId, unchecked.co.id)).toBeNull();
    shows(await accept({ jobId: j.jobId }, { actor: a.actor }));
    shows(await withdrawCounterOffer({ offerId: (await myAskOn(j.jobId, a.co.id))! }, { actor: a.actor }));
    expect(await myAskOn(j.jobId, a.co.id)).toBeNull();
    shows(await accept({ jobId: j.jobId }, { actor: a.actor }));
    expect(await decideCounterOffer({ offerId: (await myAskOn(j.jobId, a.co.id))!, decision: "refuse" }, { actor: poster.actor })).toMatchObject({ ok: true, says: expect.stringMatching(/^Declined/) });
    expect((await db().selectFrom("jobs").select("state").where("id", "=", j.jobId).executeTakeFirstOrThrow()).state).toBe("open");
  });

  it("an invitation is the poster's choice already: the invitee takes it at once; a job offered to one company is never an ask", async () => {
    await fields();
    const poster = await company(); const named = await company();
    const j = shows(await post(body({ inviteCompanyId: named.co.id }), { actor: poster.actor }));
    expect((await db().selectFrom("jobs").select("approval").where("id", "=", j.jobId).executeTakeFirstOrThrow()).approval).toBe(false);
    const inv = (await db().selectFrom("job_invitations").select("id").where("job_id", "=", j.jobId).executeTakeFirstOrThrow()).id;
    shows(await respondToInvitation({ invitationId: inv, decision: "accept" }, { actor: named.actor }));
    expect((await db().selectFrom("jobs").select("holder_company_id").where("id", "=", j.jobId).executeTakeFirstOrThrow()).holder_company_id).toBe(named.co.id);
  });
});
