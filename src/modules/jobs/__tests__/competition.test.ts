// A competition (client call 2026-11-07, 20:25; 0081): the prize is paid in at posting, companies enter until the deadline, the poster picks
// one entry, and the prize is released to the winner when they confirm, the same money path as any job, Pantara's fee on top.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { runOnce, enqueue } from "@/core/jobs";
import "@/modules/money/events";
import "@/modules/money/jobs";
import "../jobs";
import { post, withdraw } from "../acts/post";
import { accept, counterOffer } from "../acts/accept";
import { confirm } from "../acts/move";
import { enter, withdrawEntry, pickWinner } from "../acts/competition";
import { entriesFor } from "../competition-queries";
import { fundHold, confirmReceipt } from "@/modules/money/acts/fund";
import { holdForJob } from "@/modules/money/queries";
import { watchList, UNPICKED_DAYS } from "@/modules/admin/watch-queries";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

async function company() {
  const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" });
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
async function fields() {
  await db().insertInto("fields").values([{ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }]).onConflict((oc) => oc.doNothing()).execute();
}
const operator = async () => actorFor((await makePerson({ operator: true })).id);
const prize = (over: Record<string, unknown> = {}) => ({ title: "Best indexer for the bridge", description: "Index every event.", fieldId: "PR", price: "1000000", currency: "GBP", deadline: new Date(Date.now() + 7 * 86400_000), criteria: [{ text: "Indexes every event" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public", competition: true, ...over });
const ENTRY = "An indexer in Rust that reads every bridge event, with a dashboard.";
async function fund(jobId: string, poster: Awaited<ReturnType<typeof company>>) {
  const h = (await holdForJob(jobId))!;
  const ref = (shows(await fundHold({ holdId: h.id }, { actor: poster.actor })) as { reference: string }).reference;
  shows(await confirmReceipt({ holdId: h.id, reference: ref }, { actor: await operator() }));
}

describe("a competition", () => {
  it("holds the prize from posting, takes entries, never an Accept or an offer, and pays the picked winner when they confirm", async () => {
    await fields();
    const poster = await company(); const a = await company(); const b = await company();
    const c = shows(await post(prize(), { actor: poster.actor }));
    const job = await db().selectFrom("jobs").select(["kind", "payment_terms", "state"]).where("id", "=", c.jobId).executeTakeFirstOrThrow();
    expect(job).toMatchObject({ kind: "competition", state: "open" });
    expect((job.payment_terms as { hold: string }).hold).toBe("on_post"); // "paid outside" is never a prize
    expect((await holdForJob(c.jobId))!).toMatchObject({ state: "pending", payee_company_id: null });

    expect(await accept({ jobId: c.jobId }, { actor: a.actor })).toMatchObject({ ok: false, code: "competition" });
    expect(await counterOffer({ jobId: c.jobId, price: "500000" }, { actor: a.actor })).toMatchObject({ ok: false, code: "competition" });
    const ea = shows(await enter({ jobId: c.jobId, body: ENTRY, link: "https://example.com/indexer" }, { actor: a.actor }));
    shows(await enter({ jobId: c.jobId, body: `${ENTRY} Version two.` }, { actor: a.actor })); // an entrant changes its entry, never sends two
    const eb = shows(await enter({ jobId: c.jobId, body: "A Go indexer with alerts for every failed transfer." }, { actor: b.actor }));
    expect(await enter({ jobId: c.jobId, body: ENTRY }, { actor: poster.actor })).toMatchObject({ ok: false });

    // who reads what: the poster every entry, an entrant its own, anyone else the count
    const jobRow = { id: c.jobId, company_id: poster.co.id, kind: "competition" };
    expect((await entriesFor(jobRow, poster.actor))!.entries.map((e) => e.id).sort()).toEqual([ea.entryId, eb.entryId].sort());
    const mine = (await entriesFor(jobRow, a.actor))!;
    expect(mine).toMatchObject({ count: 2, entries: [] });
    expect(mine.mine).toMatchObject({ id: ea.entryId, body: `${ENTRY} Version two.` });
    const stranger = await company();
    expect(await entriesFor(jobRow, stranger.actor)).toMatchObject({ count: 2, entries: [], mine: null });

    expect(await withdraw({ jobId: c.jobId, reason: "Changed our mind" }, { actor: poster.actor })).toMatchObject({ ok: false, code: "has-entries" });
    expect(await pickWinner({ jobId: c.jobId, entryId: ea.entryId }, { actor: poster.actor })).toMatchObject({ ok: false, code: "not-funded" });
    await fund(c.jobId, poster);
    expect(await pickWinner({ jobId: c.jobId, entryId: ea.entryId }, { actor: a.actor })).toMatchObject({ ok: false, code: "not-allowed" });
    shows(await pickWinner({ jobId: c.jobId, entryId: ea.entryId }, { actor: poster.actor }));
    const picked = await db().selectFrom("jobs").select(["state", "holder_company_id"]).where("id", "=", c.jobId).executeTakeFirstOrThrow();
    expect(picked).toEqual({ state: "delivered", holder_company_id: a.co.id });
    expect((await holdForJob(c.jobId))!).toMatchObject({ state: "held", payee_company_id: a.co.id });
    expect(await db().selectFrom("competition_entries").select(["id", "state"]).where("job_id", "=", c.jobId).orderBy("state").execute()).toEqual(expect.arrayContaining([{ id: ea.entryId, state: "won" }, { id: eb.entryId, state: "in" }]));
    expect(await pickWinner({ jobId: c.jobId, entryId: eb.entryId }, { actor: poster.actor })).toMatchObject({ ok: false, code: "already-held" });
    expect(await db().selectFrom("notifications").select("kind").where("person_id", "=", b.p.id).where("kind", "=", "job.competition_closed").executeTakeFirst()).toBeDefined();

    shows(await confirm({ jobId: c.jobId }, { actor: a.actor })); // the winner's tick settles it: the poster's was the pick
    const released = (await holdForJob(c.jobId))!;
    expect(released).toMatchObject({ state: "released", job_state: "confirmed" });
    expect(BigInt(released.payee_minor!)).toBe(1000000n); // the winner keeps the whole prize; the fee was on top
  });

  it("needs a prize and a deadline, and cannot be offered to one company or be a raise", async () => {
    await fields();
    const poster = await company(); const other = await company();
    expect(await post(prize({ price: "0" }), { actor: poster.actor })).toMatchObject({ ok: false });
    expect(await post(prize({ deadline: null }), { actor: poster.actor })).toMatchObject({ ok: false, code: "no-deadline" });
    expect(await post(prize({ inviteCompanyId: other.co.id }), { actor: poster.actor })).toMatchObject({ ok: false, code: "competition-direct" });
  });

  it("waits for its winner past the deadline once entries are in; one nobody entered expires as any job does", async () => {
    await fields();
    const poster = await company(); const a = await company();
    const withEntry = shows(await post(prize(), { actor: poster.actor }));
    const empty = shows(await post(prize({ title: "Nobody comes" }), { actor: poster.actor }));
    const e = shows(await enter({ jobId: withEntry.jobId, body: ENTRY }, { actor: a.actor }));
    await db().updateTable("jobs").set({ deadline: new Date(Date.now() - 3600_000) }).where("id", "in", [withEntry.jobId, empty.jobId]).execute();
    expect(await enter({ jobId: withEntry.jobId, body: ENTRY }, { actor: (await company()).actor })).toMatchObject({ ok: false, code: "past-deadline" });
    expect(await withdrawEntry({ entryId: e.entryId }, { actor: poster.actor })).toMatchObject({ ok: false, code: "not-found" });
    await enqueue("jobs.expire"); await runOnce(10_000, "t");
    const states = Object.fromEntries((await db().selectFrom("jobs").select(["id", "state"]).where("id", "in", [withEntry.jobId, empty.jobId]).execute()).map((r) => [r.id, r.state]));
    expect(states).toEqual({ [withEntry.jobId]: "open", [empty.jobId]: "expired" });
    const code = (await db().selectFrom("jobs").select("code").where("id", "=", withEntry.jobId).executeTakeFirstOrThrow()).code;
    expect((await watchList()).unpicked.map((u) => u.code)).not.toContain(code);
    await db().updateTable("jobs").set({ deadline: new Date(Date.now() - (UNPICKED_DAYS + 1) * 86400_000) }).where("id", "=", withEntry.jobId).execute();
    expect((await watchList()).unpicked.find((u) => u.code === code)).toMatchObject({ n: 1 }); // the operator asks the poster to pick
    await fund(withEntry.jobId, poster);
    shows(await pickWinner({ jobId: withEntry.jobId, entryId: e.entryId }, { actor: poster.actor })); // picked after the close, as intended
  });
});
