// What others read of the Trust Score (client call 2026-10-19, item 10; 0047): the score with how it is made, or the figure alone.
// The company always reads its own in full; nothing else that names another company's parts may hand them over either.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import "../events";
import { setScoreDetail, setScoreAudience } from "../acts/looks";
import { recordFor } from "../queries";
import { recomputeScore } from "../acts/score";
import { shortlist } from "@/modules/directory/acts/shortlist";
import { shortlistOf } from "@/modules/directory/queries";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

async function company() {
  const p = await makePerson(); const co = await makeCompany(p.id);
  await db().transaction().execute((t) => recomputeScore(t, co.id, null)); // a counted score, with its parts and a first change
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}

describe("records.setScoreDetail", () => {
  it("shows others the parts and the changes by default, the figure alone once the company chooses, and always all of it to the company", async () => {
    const me = await company(); const other = await company();
    const before = (await recordFor(me.co.handle, other.actor))!;
    expect(before.score?.components).not.toBeNull();
    expect(before.scoreHistory.length).toBeGreaterThan(0);

    expect(await setScoreDetail({ detail: "score" }, { actor: me.actor })).toMatchObject({ ok: true, says: expect.stringMatching(/figure only/) });
    const after = (await recordFor(me.co.handle, other.actor))!;
    expect(after.score?.value).toBe(before.score?.value); // the figure still shows
    expect(after.score?.components).toBeNull();
    expect(after.scoreHistory).toEqual([]);
    expect((await recordFor(me.co.handle, null))?.score?.components ?? null).toBeNull(); // signed out, the same

    const own = (await recordFor(me.co.handle, me.actor))!;
    expect(own.score?.components).not.toBeNull();
    expect(own.scoreHistory.length).toBeGreaterThan(0);
    expect(own.company.score_detail).toBe("score");

    // who reads the figure at all is still its own choice: counterparties only hides the score itself from a stranger
    await setScoreAudience({ audience: "counterparties" }, { actor: me.actor });
    expect((await recordFor(me.co.handle, other.actor))!.score).toBeNull();
  });

  it("keeps the parts out of another company's shortlist, and refuses a viewer or an unknown choice", async () => {
    const me = await company(); const them = await company();
    expect((await shortlist({ companyId: them.co.id }, { actor: me.actor })).ok).toBe(true);
    expect((await shortlistOf(me.co.id, me.p.id, me.actor)).find((x) => x.id === them.co.id)?.components).not.toBeNull();
    await setScoreDetail({ detail: "score" }, { actor: them.actor });
    expect((await shortlistOf(me.co.id, me.p.id, me.actor)).find((x) => x.id === them.co.id)?.components ?? null).toBeNull();

    expect(await setScoreDetail({ detail: "some" }, { actor: me.actor })).toMatchObject({ ok: false });
    const viewer = await makePerson();
    await db().insertInto("memberships").values({ id: crypto.randomUUID(), person_id: viewer.id, company_id: me.co.id, role: "viewer" }).execute();
    expect(await setScoreDetail({ detail: "score" }, { actor: await actorFor(viewer.id, me.co.id, "viewer") })).toMatchObject({ ok: false });
  });
});
