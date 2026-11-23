// "Your Pantara" on Home (client call 2026-11-07): each figure counts the company's own stored rows, nothing of another company's.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { post } from "@/modules/jobs/acts/post";

import "@/modules/money/events";
import { overviewOf } from "../overview";
import { actorFor, makeCompany, makePerson, shows, acceptNow } from "../../../../tests/setup/helpers";

async function company() {
  const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" });
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
const job = (over: Record<string, unknown> = {}) => ({ title: "Audit the bridge", description: "Read the contracts.", fieldId: "PR", price: "500000", currency: "GBP", deadline: new Date(Date.now() + 7 * 86400_000), criteria: [{ text: "Report delivered" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public", ...over });

describe("Your Pantara", () => {
  it("counts the company's open jobs and their worth, the work it holds and what is late, its posts, views, credits and unread notices", async () => {
    await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
    const me = await company(); const them = await company();
    const empty = await overviewOf(me.co.id, me.p.id);
    expect(empty).toMatchObject({ open: 0, held: 0, late: 0, projects: 0, recordViews: 0, posts: 0, societies: 0, earned: [], owedToPantara: [] });
    expect(empty.credits).toBeGreaterThan(0);

    shows(await post(job(), { actor: me.actor }));
    shows(await post(job({ price: "250000" }), { actor: me.actor }));
    const theirs = shows(await post(job(), { actor: them.actor }));
    shows(await acceptNow({ jobId: theirs.jobId }, { actor: me.actor }));
    await db().updateTable("jobs").set({ deadline: new Date(Date.now() - 86400_000) }).where("id", "=", theirs.jobId).execute();
    await db().insertInto("posts").values({ id: uuidv7(), company_id: me.co.id, person_id: me.p.id, body: "Shipping the audit this week." }).execute();
    await db().insertInto("record_views").values({ company_id: me.co.id, viewer_kind: "member", viewer_person_id: them.p.id, viewer_company_id: them.co.id }).execute();

    const o = await overviewOf(me.co.id, me.p.id);
    expect(o).toMatchObject({ open: 2, openWorth: [{ currency: "GBP", minor: 750000n }], held: 1, late: 1, posts: 1, recordViews: 1 });
    expect(o.unread).toBeGreaterThanOrEqual(0);
    // the tiles' charts: one value a day for 30 days, today last; my own look at my job is not a view (client call 2026-11-07, 29:29)
    const mine = (await db().selectFrom("jobs").select("id").where("company_id", "=", me.co.id).executeTakeFirstOrThrow()).id;
    await db().insertInto("job_looks").values([{ job_id: mine, company_id: them.co.id }, { job_id: mine, company_id: me.co.id }]).execute();
    const { daily } = await overviewOf(me.co.id, me.p.id);
    expect([daily.views.length, daily.posts.length, daily.looks.length]).toEqual([30, 30, 30]);
    expect([daily.views.at(-1), daily.posts.at(-1), daily.looks.at(-1)]).toEqual([1, 1, 1]);
    expect((await overviewOf(them.co.id, them.p.id)).daily.looks.reduce((a, b) => a + b, 0)).toBe(0);
    // a view two days ago sits two slots back; a reply is not a post
    await db().insertInto("record_views").values({ company_id: me.co.id, viewer_kind: "member", viewer_person_id: them.p.id, viewer_company_id: them.co.id, at: new Date(Date.now() - 2 * 86400_000) } as never).execute();
    const top = (await db().selectFrom("posts").select("id").where("company_id", "=", me.co.id).executeTakeFirstOrThrow()).id;
    await db().insertInto("posts").values({ id: uuidv7(), company_id: me.co.id, person_id: me.p.id, body: "Thanks.", parent_id: top } as never).execute();
    const later = (await overviewOf(me.co.id, me.p.id)).daily;
    expect([later.views.at(-3), later.views.at(-1), later.posts.at(-1)]).toEqual([1, 1, 1]);
    // the other company's figures are its own: my posts and my held job are not theirs
    expect(await overviewOf(them.co.id, them.p.id)).toMatchObject({ open: 0, held: 0, posts: 0, recordViews: 0 });
    // the fee on the outside-paid job they posted is owed by them, never by me
    expect((await overviewOf(them.co.id, them.p.id)).owedToPantara).toEqual([{ currency: "GBP", minor: expect.any(BigInt) }]);
  });
});
