import { describe, it, expect } from "vitest";
import { db, tx } from "@/core/db/client";
import { create, setDoor, apply, decideApplication, vote, removeMember, readmit, transferRunning, leave, inviteCompany, declineInvite, post as roomPost } from "../acts/society";
import { societies, societyBySlug, roomCap } from "../queries";
import { evaluateDoor } from "../doors";
import { post } from "@/modules/jobs/acts/post";
import { accept } from "@/modules/jobs/acts/accept";
import { deliver, confirm } from "@/modules/jobs/acts/move";
import { market, jobByCode } from "@/modules/jobs/queries";
import { ask } from "@/modules/jobs/acts/questions";
import { saveJob } from "@/modules/jobs/acts/saved";
import { send } from "@/modules/messages/acts/conversations";
import { thread, conversationsFor, searchMessages } from "@/modules/messages/queries";
import { search } from "@/modules/search/queries";
import { setMemberState } from "@/modules/admin/acts/members";
import { transferRoom } from "@/modules/admin/acts/rooms";
import { roomsAdrift, auditLog } from "@/modules/admin/queries";
import { passRunning } from "../events";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

async function company(name = "Co", score = 0, plan = "house") {
  const p = await makePerson(); const co = await makeCompany(p.id, { name });
  await db().updateTable("companies").set({ plan }).where("id", "=", co.id).execute(); // seats per plan are week3-close.test.tsx's
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  if (score) await db().updateTable("companies").set({ score }).where("id", "=", co.id).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
async function fields() { await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute(); }
const tomorrow = () => new Date(Date.now() + 86400_000);

describe("societies", () => {
  it("doors are data: open admits at once, score_min refuses with what would pass and the gauge shows the same number, field needs confirmed work, invite needs an invitation, vote needs a threshold", async () => {
    // @spec §Societies · 1–6, U1, U2, U3
    await fields();
    const owner = await company("Owner", 80); const low = await company("Low", 20); const high = await company("High", 70);
    const room = shows(await create({ slug: "serious-builders", name: "Serious builders", purpose: "Teams that ship to mainnet and say so.", door: { kind: "score_min", min: 50 } }, { actor: owner.actor }));
    const refused = await apply({ societyId: room.societyId }, { actor: low.actor });
    expect(refused).toMatchObject({ ok: false, code: "door" });
    if (!refused.ok) { expect(refused.says).toContain("Your score is 20; the door needs 50"); expect(refused.says).toContain("30 more points"); }
    const gauge = await evaluateDoor(db(), "score_min", low.co.id, room.societyId, { min: 50 });
    expect(gauge.gauge).toEqual({ value: 20, needs: 50 });
    expect((await societies(low.actor)).rows.find((s) => s.slug === "serious-builders")!.verdict!.clears).toBe(false);
    expect((await apply({ societyId: room.societyId }, { actor: high.actor })).says).toContain("You are in");
    expect(await db().selectFrom("notifications").select("id").where("person_id", "=", high.p.id).where("kind", "=", "society.admitted").execute()).toEqual([]); // their own press let them in; not told again (26 N-23)
    expect((await societyBySlug("serious-builders", high.actor))!.me).toBe("member");
    expect(await apply({ societyId: room.societyId }, { actor: high.actor })).toMatchObject({ ok: false, code: "already-member" });

    await setDoor({ societyId: room.societyId, door: { kind: "field", fieldId: "PR" } }, { actor: owner.actor });
    const f = await apply({ societyId: room.societyId }, { actor: low.actor });
    if (!f.ok) expect(f.says).toContain("confirmed work in Protocol Engineering");
    const j = shows(await post({ title: "Work", description: "", fieldId: "PR", price: "1000", currency: "GBP", deadline: tomorrow(), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: owner.actor }));
    await accept({ jobId: j.jobId }, { actor: low.actor }); await deliver({ jobId: j.jobId }, { actor: low.actor }); await confirm({ jobId: j.jobId }, { actor: low.actor }); await confirm({ jobId: j.jobId }, { actor: owner.actor });
    expect((await apply({ societyId: room.societyId }, { actor: low.actor })).ok).toBe(true);

    await setDoor({ societyId: room.societyId, door: { kind: "invite" } }, { actor: owner.actor });
    const guest = await company("Guest");
    expect(await apply({ societyId: room.societyId }, { actor: guest.actor })).toMatchObject({ ok: false, code: "door" });
    await inviteCompany({ societyId: room.societyId, companyId: guest.co.id }, { actor: owner.actor });
    const queued = shows(await apply({ societyId: room.societyId }, { actor: guest.actor })) as { applicationId: string };
    expect((await societyBySlug("serious-builders", owner.actor))!.queue.map((q) => q.name)).toEqual(["Guest"]);
    expect(await decideApplication({ applicationId: queued.applicationId, decision: "refuse", reason: "Not this quarter" }, { actor: guest.actor })).toMatchObject({ ok: false, code: "not-runner" });
    expect(await decideApplication({ applicationId: queued.applicationId, decision: "refuse" }, { actor: owner.actor })).toMatchObject({ ok: false, code: "input" }); // a refusal says why (S-9)
    expect((await decideApplication({ applicationId: queued.applicationId, decision: "refuse", reason: "Not this quarter" }, { actor: owner.actor })).ok).toBe(true);
    expect((await societyBySlug("serious-builders", guest.actor))!.myApplication).toMatchObject({ state: "refused", reason: "Not this quarter" });
    expect((await db().selectFrom("notifications").select("kind").where("person_id", "=", guest.p.id).execute()).map((n) => n.kind)).toContain("society.refused");
    // the refusal spends the invitation, as the notice says: applying again takes a fresh one (walkthrough 22 F, S-9)
    expect(await db().selectFrom("society_invites").select("state").where("society_id", "=", room.societyId).where("company_id", "=", guest.co.id).executeTakeFirst()).toEqual({ state: "withdrawn" });
    expect(await apply({ societyId: room.societyId }, { actor: guest.actor })).toMatchObject({ ok: false, code: "door" });

    await setDoor({ societyId: room.societyId, door: { kind: "vote", threshold: 2 } }, { actor: owner.actor });
    expect((await societyBySlug("serious-builders", guest.actor))!.myApplication).toBeNull(); // the door changed: the old refusal no longer stands on the page
    expect((await evaluateDoor(db(), "vote", guest.co.id, room.societyId, { threshold: 2 })).says).toBe("Members vote; 2 votes in favour admit you.");
    expect((await evaluateDoor(db(), "vote", guest.co.id, room.societyId, { threshold: 1 })).says).toBe("Members vote; one vote in favour admits you.");
    const voter = await company("Voter");
    const app = shows(await apply({ societyId: room.societyId }, { actor: voter.actor })) as { applicationId: string };
    // behind a vote door every member company is asked for its vote, not only the runners (26 N-14)
    expect((await db().selectFrom("notifications").select("title").where("person_id", "=", high.p.id).where("kind", "=", "society.applied").execute()).map((n) => n.title)).toEqual(["Voter asks to join Serious builders: your vote"]);
    expect(await vote({ applicationId: app.applicationId, vote: true }, { actor: voter.actor })).toMatchObject({ ok: false, code: "not-member" });
    expect((await vote({ applicationId: app.applicationId, vote: true }, { actor: owner.actor })).says).toContain("1 of 2");
    expect((await vote({ applicationId: app.applicationId, vote: true }, { actor: high.actor })).says).toContain("admitted");
    expect((await societyBySlug("serious-builders", voter.actor))!.me).toBe("member");
  });

  it("running can be handed over and a room is never ownerless; room posts are for members; a scoped job is invisible outside the room, in the query", async () => {
    // @spec §Societies · 8, 9, 10, 11, 12, 13, 14, U4, U5, U6, U7
    await fields();
    const owner = await company("Owner"); const member = await company("Member"); const outsider = await company("Outsider");
    const room = shows(await create({ slug: "indexers", name: "Indexers", purpose: "Companies that run subgraphs for a living.", door: { kind: "open" } }, { actor: owner.actor }));
    await apply({ societyId: room.societyId }, { actor: member.actor });
    expect(await leave({ societyId: room.societyId }, { actor: owner.actor })).toMatchObject({ ok: false, code: "last-owner" });
    expect(await removeMember({ societyId: room.societyId, companyId: owner.co.id, reason: "Testing self." }, { actor: owner.actor })).toMatchObject({ ok: false, code: "self" });
    expect(await roomPost({ societyId: room.societyId, body: "hello" }, { actor: outsider.actor })).toMatchObject({ ok: false, code: "not-member" });
    expect((await roomPost({ societyId: room.societyId, body: "Welcome, everyone." }, { actor: owner.actor })).ok).toBe(true);
    expect((await societyBySlug("indexers", member.actor))!.room.map((m) => m.body)).toEqual(["Welcome, everyone."]);
    expect((await societyBySlug("indexers", outsider.actor))!.room).toEqual([]);
    const scopedOut = await post({ title: "Room-only job", description: "", fieldId: "PR", price: "700", currency: "GBP", deadline: tomorrow(), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "society", societyId: room.societyId }, { actor: owner.actor });
    const scoped = shows(scopedOut);
    if (scopedOut.ok) expect(scopedOut.says).toContain("to the room"); // not "on the market" (S-1)
    expect(await post({ title: "Not mine", description: "", fieldId: "PR", price: "700", currency: "GBP", deadline: tomorrow(), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "society", societyId: room.societyId }, { actor: outsider.actor })).toMatchObject({ ok: false, code: "not-member" });
    expect((await market({ q: "Room-only" }, outsider.actor)).rows.length).toBe(0);
    expect((await market({ q: "Room-only" }, null)).rows.length).toBe(0);
    expect((await market({ q: "Room-only" }, member.actor)).rows.length).toBe(0); // a room's job stays off the open market, even for members (25 T-4)
    expect((await market({ q: "Room-only", societyId: room.societyId }, member.actor)).rows.map((r) => r.code)).toEqual([scoped.code]); // the room's filter shows it
    expect((await market({ q: "Room-only", societyId: room.societyId }, outsider.actor)).rows.length).toBe(0);
    expect(await jobByCode(scoped.code, outsider.actor)).toBeNull();
    expect(await accept({ jobId: scoped.jobId }, { actor: outsider.actor })).toMatchObject({ ok: false, code: "not-found" });
    expect((await societyBySlug("indexers", member.actor))!.jobs.map((j) => j.code)).toEqual([scoped.code]);
    expect((await accept({ jobId: scoped.jobId }, { actor: member.actor })).ok).toBe(true);
    await deliver({ jobId: scoped.jobId }, { actor: member.actor }); await confirm({ jobId: scoped.jobId }, { actor: member.actor }); await confirm({ jobId: scoped.jobId }, { actor: owner.actor });
    expect((await societyBySlug("indexers", member.actor))!.produced).toMatchObject({ jobs: 1, companies: 1, gbp: 700n }); // a member reads the room's own work
    expect((await societyBySlug("indexers", null))!.produced).toMatchObject({ jobs: 0, gbp: 0n }); // a stranger never reads a room-only job's price (24 E-11)
    expect((await societyBySlug("indexers", outsider.actor))!.produced).toMatchObject({ jobs: 0, gbp: 0n });
    expect((await transferRunning({ societyId: room.societyId, companyId: member.co.id }, { actor: owner.actor })).ok).toBe(true);
    expect((await db().selectFrom("notifications").select("kind").where("person_id", "=", member.p.id).execute()).map((n) => n.kind)).toContain("society.owner"); // the new owner is told (C-9)
    expect((await societyBySlug("indexers", owner.actor))!.me).toBe("admin");
    expect((await leave({ societyId: room.societyId }, { actor: owner.actor })).ok).toBe(true);
    expect((await societyBySlug("indexers", null))!.member_count).toBe(1);
    await expect(db().updateTable("society_members").set({ left_at: new Date() }).where("society_id", "=", room.societyId).where("company_id", "=", member.co.id).execute()).rejects.toThrow(/at least one owner/);
  });

  it("a member who left is a stranger to the room; room members ask and save on room-only jobs, outsiders are told there is no such job", async () => {
    // @spec §Societies · U4, 11, 12; §A job · 3; §The market · 6
    await fields();
    const owner = await company("Owner", 80); const member = await company("Member", 70); const outsider = await company("Out", 70);
    const room = shows(await create({ slug: "indexers-two", name: "Indexers", purpose: "Indexing work, between people who do it.", door: { kind: "open" } }, { actor: owner.actor }));
    shows(await apply({ societyId: room.societyId }, { actor: member.actor }));
    const conv = (await db().selectFrom("societies").select("conversation_id").where("id", "=", room.societyId).executeTakeFirstOrThrow()).conversation_id!;
    expect((await send({ conversationId: conv, body: "Hello room." }, { actor: member.actor })).ok).toBe(true);
    const j = shows(await post({ title: "Room job", description: "", fieldId: "PR", price: "1000", currency: "GBP", deadline: tomorrow(), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "society", societyId: room.societyId }, { actor: owner.actor }));
    expect((await ask({ jobId: j.jobId, body: "Which chain?" }, { actor: member.actor })).ok).toBe(true);
    expect((await saveJob({ jobId: j.jobId }, { actor: member.actor })).ok).toBe(true);
    expect(await ask({ jobId: j.jobId, body: "Which chain?" }, { actor: outsider.actor })).toMatchObject({ ok: false, code: "not-found" });
    expect(await saveJob({ jobId: j.jobId }, { actor: outsider.actor })).toMatchObject({ ok: false, code: "not-found" });
    expect((await leave({ societyId: room.societyId }, { actor: member.actor })).ok).toBe(true);
    expect(await thread(conv, member.co.id)).toBeNull();
    expect(await send({ conversationId: conv, body: "Still here?" }, { actor: member.actor })).toMatchObject({ ok: false, code: "not-found" });
    expect((await conversationsFor(member.co.id, { archived: true })).some((c) => c.id === conv)).toBe(false);
    expect(await ask({ jobId: j.jobId, body: "And now?" }, { actor: member.actor })).toMatchObject({ ok: false, code: "not-found" });
    // readmitted: the door is open, so applying again puts them back in the room with their access restored
    expect((await apply({ societyId: room.societyId }, { actor: member.actor })).ok).toBe(true);
    expect((await send({ conversationId: conv, body: "Back." }, { actor: member.actor })).ok).toBe(true);
    expect((await thread(conv, member.co.id))!.messages.at(-1)!.body).toBe("Back.");
    // removed by a runner: out again, same as leaving
    expect((await removeMember({ societyId: room.societyId, companyId: member.co.id, reason: "Off topic." }, { actor: owner.actor })).ok).toBe(true);
    expect((await removeMember({ societyId: room.societyId, companyId: member.co.id, reason: "Again." }, { actor: owner.actor }))).toMatchObject({ ok: false, code: "not-member" });
    expect(await thread(conv, member.co.id)).toBeNull();
    expect((await db().selectFrom("notifications").select("kind").where("person_id", "=", member.p.id).execute()).map((n) => n.kind)).toContain("society.removed"); // told, with the reason (C-9)
    // a removed company no longer finds the room's messages, in the Inbox or the global search (walkthrough 22 F, M-2)
    expect((await searchMessages("Hello room", owner.co.id)).length).toBe(1);
    expect(await searchMessages("Hello room", member.co.id)).toEqual([]);
    expect((await search("Hello room", member.actor)).messages).toEqual([]);
    expect(await send({ conversationId: conv, body: "Hello?" }, { actor: member.actor })).toMatchObject({ ok: false, code: "not-found" });
  });

  it("a society invitation can be declined, with who and when written; it stops waiting and a runner can invite again", async () => {
    // @spec §Messages · 4; §Societies · 3 (walkthrough 22 F, S-2)
    const owner = await company("Owner"); const guest = await company("Guest"); const other = await company("Other");
    const room = shows(await create({ slug: "invite-only", name: "Invite only", purpose: "A room you enter by invitation only.", door: { kind: "invite" } }, { actor: owner.actor }));
    await inviteCompany({ societyId: room.societyId, companyId: guest.co.id }, { actor: owner.actor });
    const inv = await db().selectFrom("society_invites").select("id").where("society_id", "=", room.societyId).where("company_id", "=", guest.co.id).executeTakeFirstOrThrow();
    expect(await declineInvite({ inviteId: inv.id }, { actor: other.actor })).toMatchObject({ ok: false, code: "not-found" });
    expect((await declineInvite({ inviteId: inv.id }, { actor: guest.actor })).ok).toBe(true);
    expect(await db().selectFrom("society_invites").select(["state", "decided_by"]).where("id", "=", inv.id).executeTakeFirst()).toEqual({ state: "declined", decided_by: guest.p.id });
    expect(await declineInvite({ inviteId: inv.id }, { actor: guest.actor })).toMatchObject({ ok: false, code: "already-decided" });
    expect(await apply({ societyId: room.societyId }, { actor: guest.actor })).toMatchObject({ ok: false, code: "door" });
    await inviteCompany({ societyId: room.societyId, companyId: guest.co.id }, { actor: owner.actor });
    expect((await apply({ societyId: room.societyId }, { actor: guest.actor })).ok).toBe(true);
  });

  it("a vote door counts only current members, and refuses with the reason once the votes against make admission impossible or are a majority", async () => {
    // @spec §Societies L309, L311 (gap P3-6)
    const owner = await company("Owner"); const [m1, m2, m3] = [await company("M1"), await company("M2"), await company("M3")];
    const room = shows(await create({ slug: "vote-room", name: "Vote room", purpose: "A room whose members vote people in.", door: { kind: "open" } }, { actor: owner.actor }));
    for (const m of [m1, m2, m3]) expect((await apply({ societyId: room.societyId }, { actor: m.actor })).ok).toBe(true);
    await setDoor({ societyId: room.societyId, door: { kind: "vote", threshold: 3 } }, { actor: owner.actor });
    const x = await company("Applicant");
    const app = shows(await apply({ societyId: room.societyId }, { actor: x.actor })) as { applicationId: string };
    expect((await vote({ applicationId: app.applicationId, vote: true }, { actor: m1.actor })).says).toContain("1 of 3");
    expect((await leave({ societyId: room.societyId }, { actor: m1.actor })).ok).toBe(true);
    // m1's vote left with m1: the tally and the queue both say 1, not 2
    expect((await vote({ applicationId: app.applicationId, vote: true }, { actor: m2.actor })).says).toContain("1 of 3");
    expect((await societyBySlug("vote-room", owner.actor))!.queue.find((q) => q.id === app.applicationId)).toMatchObject({ yes: 1, n: 1 });
    // three in the room, one for, one against: the third cannot make three, so it is refused now, with the reason and what would change it
    expect((await vote({ applicationId: app.applicationId, vote: false }, { actor: m3.actor })).says).toContain("refused");
    expect(await db().selectFrom("society_applications").select(["state", "decided_by"]).where("id", "=", app.applicationId).executeTakeFirstOrThrow()).toEqual({ state: "refused", decided_by: m3.p.id });
    const told = await db().selectFrom("notifications").select(["kind", "body"]).where("person_id", "=", x.p.id).where("kind", "=", "society.refused").executeTakeFirstOrThrow();
    expect(told.body).toContain("1 against and 1 for; 3 votes in favour were needed");
    expect(told.body).toContain("You can apply again when");
    expect(await vote({ applicationId: app.applicationId, vote: true }, { actor: owner.actor })).toMatchObject({ ok: false, code: "not-found" });

    // a majority against refuses even where the remaining votes could still reach the threshold
    await setDoor({ societyId: room.societyId, door: { kind: "vote", threshold: 1 } }, { actor: owner.actor });
    const y = await company("Second");
    const app2 = shows(await apply({ societyId: room.societyId }, { actor: y.actor })) as { applicationId: string };
    expect((await vote({ applicationId: app2.applicationId, vote: false }, { actor: m2.actor })).says).toContain("0 of 1");
    expect((await vote({ applicationId: app2.applicationId, vote: false }, { actor: m3.actor })).says).toContain("refused");
    expect((await db().selectFrom("society_applications").select("state").where("id", "=", app2.applicationId).executeTakeFirstOrThrow()).state).toBe("refused");
  });

  it("a yes vote never refuses, and a threshold above the room's size leaves the application to a runner (review 23 R-4)", async () => {
    // @spec §Societies L309, L311
    const owner = await company("Lone owner");
    const room = shows(await create({ slug: "small-vote-room", name: "Small vote room", purpose: "A room with fewer members than votes needed.", door: { kind: "vote", threshold: 2 } }, { actor: owner.actor }));
    const x = await company("Small applicant");
    const app = shows(await apply({ societyId: room.societyId }, { actor: x.actor })) as { applicationId: string };
    // the runner alone votes yes: 1 of 2 with one member is not a refusal
    expect((await vote({ applicationId: app.applicationId, vote: true }, { actor: owner.actor })).says).toContain("a runner decides");
    expect((await db().selectFrom("society_applications").select("state").where("id", "=", app.applicationId).executeTakeFirstOrThrow()).state).toBe("waiting");
    const m1 = await company("Small member");
    await setDoor({ societyId: room.societyId, door: { kind: "open" } }, { actor: owner.actor });
    expect((await apply({ societyId: room.societyId }, { actor: m1.actor })).ok).toBe(true);
    await setDoor({ societyId: room.societyId, door: { kind: "vote", threshold: 3 } }, { actor: owner.actor });
    const y = await company("Small applicant two");
    const app2 = shows(await apply({ societyId: room.societyId }, { actor: y.actor })) as { applicationId: string };
    // two members, three needed, one against: not a majority, and the vote could never decide it, so it waits for the runner
    expect((await vote({ applicationId: app2.applicationId, vote: false }, { actor: m1.actor })).says).toContain("a runner decides");
    expect((await vote({ applicationId: app2.applicationId, vote: true }, { actor: owner.actor })).says).toContain("a runner decides");
    expect((await db().selectFrom("society_applications").select("state").where("id", "=", app2.applicationId).executeTakeFirstOrThrow()).state).toBe("waiting");
    const page = (await societyBySlug("small-vote-room", owner.actor))!;
    expect(page.members.length < page.threshold && page.queue.some((q) => q.id === app2.applicationId)).toBe(true); // the queue tells the runner (Running.tsx)
    expect((await decideApplication({ applicationId: app2.applicationId, decision: "admit" }, { actor: owner.actor })).ok).toBe(true);
  });

  it("the owner of a one-member vote room votes, and one vote in favour admits at threshold 1 (QA W3-6)", async () => {
    // @spec §Societies L309
    const owner = await company("Solo voter");
    const slug = `solo-${crypto.randomUUID().slice(0, 8)}`;
    const room = shows(await create({ slug, name: "Solo vote room", purpose: "A new vote room whose only member is its owner.", door: { kind: "vote" } }, { actor: owner.actor }));
    const x = await company("Solo applicant");
    const app = shows(await apply({ societyId: room.societyId }, { actor: x.actor })) as { applicationId: string };
    expect((await vote({ applicationId: app.applicationId, vote: true }, { actor: owner.actor })).says).toContain("1 of 1 vote: admitted");
    expect((await societyBySlug(slug, x.actor))!.me).toBe("member");
  });

  it("running is handed only to a live company (QA W3-7)", async () => {
    const owner = await company("Handing owner"); const gone = await company("Suspended heir"); const live = await company("Live heir");
    const room = shows(await create({ slug: `hand-${crypto.randomUUID().slice(0, 8)}`, name: "Handover room", purpose: "A room to test who running can be handed to.", door: { kind: "open" } }, { actor: owner.actor }));
    for (const m of [gone, live]) shows(await apply({ societyId: room.societyId }, { actor: m.actor }));
    expect(await transferRunning({ societyId: room.societyId, companyId: owner.co.id }, { actor: owner.actor })).toMatchObject({ ok: false, code: "self" });
    expect((await db().selectFrom("society_members").select("role").where("society_id", "=", room.societyId).where("company_id", "=", owner.co.id).executeTakeFirstOrThrow()).role).toBe("owner");
    await db().updateTable("companies").set({ state: "suspended" }).where("id", "=", gone.co.id).execute();
    expect(await transferRunning({ societyId: room.societyId, companyId: gone.co.id }, { actor: owner.actor })).toMatchObject({ ok: false, code: "not-active" });
    expect((await db().selectFrom("societies").select("owner_company_id").where("id", "=", room.societyId).executeTakeFirstOrThrow()).owner_company_id).toBe(owner.co.id);
    await db().updateTable("companies").set({ state: "restricted" }).where("id", "=", live.co.id).execute(); // restricted is still live
    expect((await transferRunning({ societyId: room.societyId, companyId: live.co.id }, { actor: owner.actor })).ok).toBe(true);
    expect((await db().selectFrom("societies").select("owner_company_id").where("id", "=", room.societyId).executeTakeFirstOrThrow()).owner_company_id).toBe(live.co.id);
  });

  it("the room list pages by keyset, most members first then by name, so every room can be reached (P3-8)", async () => {
    // @spec §Societies · 306
    const tag = `pg${Date.now().toString(36)}`;
    for (let i = 0; i < 5; i++) shows(await create({ slug: `${tag}-${i}`, name: `${tag} ${i}`, purpose: "A room that exists to be paged through.", door: { kind: "open" } }, { actor: (await company(`Pager ${i}`)).actor })); // the plan caps the rooms one company runs
    const whole = (await societies(null)).rows.map((s) => s.id);
    const seen: string[] = []; let after: string | undefined;
    for (let i = 0; i < 20; i++) { const p = await societies(null, { limit: 2, after }); seen.push(...p.rows.map((s) => s.id)); if (!p.next) break; after = p.next; }
    expect(seen).toEqual(whole);
    expect(seen.filter((id, i) => seen.indexOf(id) === i).length).toBe(seen.length);
  });

  it("a company that left a room is spoken of as one that left, its people unnamed (24 E-15)", async () => {
    const owner = await company("Stays"); const goer = await company("Goes");
    await db().updateTable("persons").set({ name: "Gail Goer" }).where("id", "=", goer.p.id).execute();
    const slug = `left-${crypto.randomUUID().slice(0, 8)}`;
    const room = shows(await create({ slug, name: "Leavers", purpose: "A room some companies leave again.", door: { kind: "open" } }, { actor: owner.actor }));
    shows(await apply({ societyId: room.societyId }, { actor: goer.actor }));
    shows(await roomPost({ societyId: room.societyId, body: "Hello from the goer." }, { actor: goer.actor }));
    expect((await societyBySlug(slug, owner.actor))!.room.find((m) => m.body === "Hello from the goer.")).toMatchObject({ company_name: "Goes", person_name: "Gail Goer" });
    shows(await leave({ societyId: room.societyId }, { actor: goer.actor }));
    expect((await societyBySlug(slug, owner.actor))!.room.find((m) => m.body === "Hello from the goer.")).toMatchObject({ company_name: "A company that left", person_name: null, handle: null });
  });

  it("a removed company stays out until a runner lets it back in; remove needs a reason; the room card says an application is waiting (25 T-1, T-2, T-7)", async () => {
    // @spec §Societies L311–315
    const owner = await company("Runner", 60); const kicked = await company("Kicked", 60); const waiter = await company("Waiter");
    const slug = `rm-${crypto.randomUUID().slice(0, 8)}`;
    const room = shows(await create({ slug, name: "Score room", purpose: "A score-bar room for the removal test.", door: { kind: "score_min", min: 20 } }, { actor: owner.actor }));
    expect((await apply({ societyId: room.societyId }, { actor: kicked.actor })).says).toContain("You are in");
    // no reason, no removal: they are told why, so the runner must say it
    expect(await removeMember({ societyId: room.societyId, companyId: kicked.co.id }, { actor: owner.actor })).toMatchObject({ ok: false });
    expect(await removeMember({ societyId: room.societyId, companyId: kicked.co.id, reason: "" }, { actor: owner.actor })).toMatchObject({ ok: false });
    expect((await removeMember({ societyId: room.societyId, companyId: kicked.co.id, reason: "Spam in the room." }, { actor: owner.actor })).ok).toBe(true);
    const seat = await db().selectFrom("society_members").select(["left_at", "removed_at", "removed_by", "removed_reason"]).where("society_id", "=", room.societyId).where("company_id", "=", kicked.co.id).executeTakeFirstOrThrow();
    expect(seat).toMatchObject({ removed_by: owner.p.id, removed_reason: "Spam in the room." });
    expect(seat.left_at && seat.removed_at).toBeTruthy();
    const told = await db().selectFrom("notifications").select("body").where("person_id", "=", kicked.p.id).where("kind", "=", "society.removed").executeTakeFirstOrThrow();
    expect(told.body).toContain("The reason given: Spam in the room.");
    // the score door would let them through; the removal keeps them out, with the reason
    const back = await apply({ societyId: room.societyId }, { actor: kicked.actor });
    expect(back).toMatchObject({ ok: false, code: "door" });
    if (!back.ok) { expect(back.says).toContain("A runner removed you from this room: Spam in the room."); expect(back.says).toContain("Only a runner can let you back in"); }
    expect((await societies(kicked.actor)).rows.find((r) => r.slug === slug)!.verdict).toMatchObject({ clears: false, removed: true });
    expect((await societyBySlug(slug, kicked.actor))!.me).toBeNull();
    const runnerView = (await societyBySlug(slug, owner.actor))!;
    expect(runnerView.removed.map((r) => r.company_id)).toEqual([kicked.co.id]);
    expect((await societyBySlug(slug, kicked.actor))!.removed).toEqual([]); // the list is the runners'
    // an invitation from a runner lets them past the door again
    expect((await inviteCompany({ societyId: room.societyId, companyId: kicked.co.id }, { actor: owner.actor })).ok).toBe(true);
    expect((await apply({ societyId: room.societyId }, { actor: kicked.actor })).says).toContain("You are in");
    expect(await db().selectFrom("society_members").select(["left_at", "removed_at", "removed_reason"]).where("society_id", "=", room.societyId).where("company_id", "=", kicked.co.id).executeTakeFirstOrThrow()).toEqual({ left_at: null, removed_at: null, removed_reason: null });
    // or a runner lets them back in directly
    shows(await removeMember({ societyId: room.societyId, companyId: kicked.co.id, reason: "Second time." }, { actor: owner.actor }));
    expect(await readmit({ societyId: room.societyId, companyId: kicked.co.id }, { actor: kicked.actor })).toMatchObject({ ok: false, code: "not-runner" });
    expect(await readmit({ societyId: room.societyId, companyId: waiter.co.id }, { actor: owner.actor })).toMatchObject({ ok: false, code: "not-removed" });
    // the re-admit is an invitation: nothing changes until the company says yes, which puts it straight in (28 K-7)
    expect((await readmit({ societyId: room.societyId, companyId: kicked.co.id }, { actor: owner.actor })).ok).toBe(true);
    expect((await societyBySlug(slug, kicked.actor))!.me).toBeNull();
    expect((await societies(kicked.actor)).rows.find((r) => r.slug === slug)!.verdict).toMatchObject({ clears: true, auto: true });
    expect((await db().selectFrom("notifications").select("title").where("person_id", "=", kicked.p.id).where("kind", "=", "society.invited").orderBy("created_at", "desc").executeTakeFirstOrThrow()).title).toContain("lets you back in");
    expect((await apply({ societyId: room.societyId }, { actor: kicked.actor })).says).toContain("You are back in");
    expect((await societyBySlug(slug, kicked.actor))!.me).toBe("member");
    // a company that is no longer live cannot be let back in
    shows(await removeMember({ societyId: room.societyId, companyId: kicked.co.id, reason: "Third time." }, { actor: owner.actor }));
    await db().updateTable("companies").set({ state: "suspended" }).where("id", "=", kicked.co.id).execute();
    expect(await readmit({ societyId: room.societyId, companyId: kicked.co.id }, { actor: owner.actor })).toMatchObject({ ok: false, code: "not-active", says: "Kicked is suspended; it cannot be let back in now." });
    await db().updateTable("companies").set({ state: "active" }).where("id", "=", kicked.co.id).execute();
    // T-2: an application waiting in a vote room is said on the directory card, not offered again
    const vslug = `vq-${crypto.randomUUID().slice(0, 8)}`;
    const vroom = shows(await create({ slug: vslug, name: "Vote queue", purpose: "A vote room to test the waiting card.", door: { kind: "vote", threshold: 2 } }, { actor: (await company("Voter")).actor }));
    expect((await societies(waiter.actor)).rows.find((r) => r.id === vroom.societyId)!.waiting).toBe(false);
    shows(await apply({ societyId: vroom.societyId }, { actor: waiter.actor }));
    expect((await societies(waiter.actor)).rows.find((r) => r.id === vroom.societyId)!.waiting).toBe(true);
    // T-7: a refusal's reason and what would change it are two sentences
    const islug = `ir-${crypto.randomUUID().slice(0, 8)}`;
    const iroom = shows(await create({ slug: islug, name: "Invite room", purpose: "An invitation room to test the refusal notice.", door: { kind: "invite" } }, { actor: owner.actor }));
    shows(await inviteCompany({ societyId: iroom.societyId, companyId: waiter.co.id }, { actor: owner.actor }));
    const app = shows(await apply({ societyId: iroom.societyId }, { actor: waiter.actor })) as { applicationId: string };
    shows(await decideApplication({ applicationId: app.applicationId, decision: "refuse", reason: "We need two confirmed audits first" }, { actor: owner.actor }));
    const no = await db().selectFrom("notifications").select("body").where("person_id", "=", waiter.p.id).where("kind", "=", "society.refused").executeTakeFirstOrThrow();
    expect(no.body).toBe("We need two confirmed audits first. You can apply again when a runner invites you or the room changes its door.");
  });

  it("room posts take replies, threaded under the post they answer, one level deep (25 T-3)", async () => {
    // @spec §Societies L317
    const owner = await company("Host"); const guest = await company("Guest"); const outsider = await company("Outsider");
    const slug = `th-${crypto.randomUUID().slice(0, 8)}`;
    const room = shows(await create({ slug, name: "Threads", purpose: "A room to test replies to posts.", door: { kind: "open" } }, { actor: owner.actor }));
    shows(await apply({ societyId: room.societyId }, { actor: guest.actor }));
    const first = shows(await roomPost({ societyId: room.societyId, body: "Who audits bridges?" }, { actor: guest.actor })) as { messageId: string };
    const r1 = shows(await roomPost({ societyId: room.societyId, body: "We do.", replyTo: first.messageId }, { actor: owner.actor })) as { messageId: string };
    shows(await roomPost({ societyId: room.societyId, body: "Since when?", replyTo: r1.messageId }, { actor: guest.actor })); // a reply to a reply sits under the post
    shows(await roomPost({ societyId: room.societyId, body: "Another topic." }, { actor: owner.actor }));
    expect(await roomPost({ societyId: room.societyId, body: "Sneaky", replyTo: first.messageId }, { actor: outsider.actor })).toMatchObject({ ok: false, code: "not-member" });
    expect(await roomPost({ societyId: room.societyId, body: "Nowhere", replyTo: crypto.randomUUID() }, { actor: owner.actor })).toMatchObject({ ok: false, code: "no-parent" });
    const page = (await societyBySlug(slug, guest.actor))!;
    expect(page.room.map((m) => [m.body, m.replies.map((r) => r.body)])).toEqual([["Who audits bridges?", ["We do.", "Since when?"]], ["Another topic.", []]]);
  });

  it("at the plan's cap, the room form is replaced by the cap sentence, naming the plan that lifts it, never \"Premium\" (25 T-6)", async () => {
    const owner = await company("Capped", 0, "standard");
    expect(await roomCap(owner.co.id)).toBeNull();
    for (let i = 0; i < 1; i++) shows(await create({ slug: `cap-${crypto.randomUUID().slice(0, 8)}`, name: `Cap ${i}`, purpose: "A room that fills the plan's cap.", door: { kind: "open" } }, { actor: owner.actor }));
    const says = await roomCap(owner.co.id);
    expect(says).toMatch(/^Free lets a company belong to 1 society, joined or created, and you are in 1\. Leave one, or move to [A-Z][a-z]+ on Plans\.$/);
    const refused = await create({ slug: `cap-${crypto.randomUUID().slice(0, 8)}`, name: "Cap 3", purpose: "One room too many for the plan.", door: { kind: "open" } }, { actor: owner.actor });
    expect(refused).toMatchObject({ ok: false, code: "cap" });
    if (!refused.ok) { expect(refused.says).toBe(says); expect(refused.says).not.toContain("Premium"); }
  });

  it("a room run by a demo company is marked as a demonstration in the directory and on its page (25 T-20)", async () => {
    const fake = await company("Demo runner");
    await db().updateTable("companies").set({ demo: true }).where("id", "=", fake.co.id).execute();
    const slug = `dm-${crypto.randomUUID().slice(0, 8)}`;
    const room = shows(await create({ slug, name: "Demo room", purpose: "A room run by a demonstration company.", door: { kind: "open" } }, { actor: fake.actor }));
    expect((await societies(null)).rows.find((r) => r.id === room.societyId)!.demo).toBe(true);
    expect((await societyBySlug(slug, null))!.demo).toBe(true);
  });
});

describe("a room outlives the company running it (27 S-6)", () => {
  async function room(slug: string) {
    const owner = await company("Owner"); const early = await company("Early admin"); const late = await company("Late admin"); const plain = await company("Plain");
    const r = shows(await create({ slug, name: `Room ${slug}`, purpose: "A room that must never be left ownerless.", door: { kind: "invite" } }, { actor: owner.actor }));
    for (const [c, role, ago] of [[early, "admin", 3], [late, "admin", 2], [plain, "member", 4]] as const) await db().insertInto("society_members").values({ society_id: r.societyId, company_id: c.co.id, role, joined_at: new Date(Date.now() - ago * 86400_000) }).execute();
    return { owner, early, late, plain, id: r.societyId };
  }
  const seat = (societyId: string, companyId: string) => db().selectFrom("society_members").select("role").where("society_id", "=", societyId).where("company_id", "=", companyId).executeTakeFirstOrThrow();

  it("an operator suspends the owner: the longest-standing live admin runs the room, is told what waits, and decides the queue", async () => {
    // @spec §Societies L311-312, L331 × §Administration · 5
    const op = await actorFor((await makePerson({ operator: true })).id);
    const x = await room(`succ-${crypto.randomUUID().slice(0, 6)}`);
    const applicant = await company("Applicant");
    await db().insertInto("society_invites").values({ id: crypto.randomUUID(), society_id: x.id, company_id: applicant.co.id, invited_by: x.owner.p.id, state: "sent" }).execute();
    const app = shows(await apply({ societyId: x.id }, { actor: applicant.actor })) as { applicationId: string };
    expect((await setMemberState({ companyId: x.owner.co.id, state: "suspended", reason: "Fraud under review" }, { actor: op })).ok).toBe(true);
    expect((await db().selectFrom("societies").select("owner_company_id").where("id", "=", x.id).executeTakeFirstOrThrow()).owner_company_id).toBe(x.early.co.id);
    expect(await seat(x.id, x.early.co.id)).toEqual({ role: "owner" });
    expect(await seat(x.id, x.owner.co.id)).toEqual({ role: "member" });
    expect(await seat(x.id, x.late.co.id)).toEqual({ role: "admin" });
    const told = await db().selectFrom("notifications").select(["kind", "body"]).where("person_id", "=", x.early.p.id).where("kind", "=", "society.owner").executeTakeFirstOrThrow();
    expect(told.body).toContain("is suspended"); expect(told.body).toContain("1 application waits");
    expect((await decideApplication({ applicationId: app.applicationId, decision: "admit" }, { actor: x.early.actor })).ok).toBe(true); // not stuck
    expect((await roomsAdrift()).map((r) => r.id)).not.toContain(x.id);
  });

  it("with no live admin the room waits for an operator, who is told and hands it to a member, audited; a live owner's room is not theirs to move", async () => {
    const opP = await makePerson({ operator: true }); const op = await actorFor(opP.id);
    const x = await room(`drift-${crypto.randomUUID().slice(0, 6)}`);
    expect(await transferRoom({ societyId: x.id, companyId: x.plain.co.id, reason: "Tidy up" }, { actor: op })).toMatchObject({ ok: false, code: "owner-live" });
    await db().updateTable("companies").set({ state: "suspended" }).where("id", "in", [x.early.co.id, x.late.co.id]).execute(); // both admins already out
    expect(await tx((t) => passRunning(t, null, x.owner.co.id, "closed"))).toEqual([x.id]); // as closing the owner's account does
    await db().updateTable("companies").set({ state: "closed" }).where("id", "=", x.owner.co.id).execute();
    expect((await db().selectFrom("societies").select("owner_company_id").where("id", "=", x.id).executeTakeFirstOrThrow()).owner_company_id).toBe(x.owner.co.id);
    expect(await db().selectFrom("notifications").select("href").where("person_id", "=", opP.id).where("kind", "=", "society.adrift").execute()).toEqual([{ href: "/ops/rooms" }]);
    const adrift = (await roomsAdrift()).find((r) => r.id === x.id)!;
    expect(adrift.members.map((m) => m.company_id)).toEqual([x.plain.co.id]); // only a live member can take it
    expect(await transferRoom({ societyId: x.id, companyId: x.late.co.id, reason: "Hand it on" }, { actor: op })).toMatchObject({ ok: false, code: "heir-not-live" });
    expect(await transferRoom({ societyId: x.id, companyId: (await company("Outsider")).co.id, reason: "Hand it on" }, { actor: op })).toMatchObject({ ok: false, code: "not-member" });
    expect(await transferRoom({ societyId: x.id, companyId: x.plain.co.id, reason: "Hand it on" }, { actor: x.plain.actor })).toMatchObject({ ok: false });
    expect((await transferRoom({ societyId: x.id, companyId: x.plain.co.id, reason: "The owner closed its account" }, { actor: op })).ok).toBe(true);
    expect(await seat(x.id, x.plain.co.id)).toEqual({ role: "owner" });
    expect((await auditLog()).find((a) => a.action === "admin.transferRoom" && a.subject_id === x.id)).toMatchObject({ reason: "The owner closed its account" });
    expect((await db().selectFrom("notifications").select("body").where("person_id", "=", x.plain.p.id).where("kind", "=", "society.owner").executeTakeFirstOrThrow()).body).toContain("The owner closed its account");
    expect((await setDoor({ societyId: x.id, door: { kind: "open" } }, { actor: x.plain.actor })).ok).toBe(true); // it runs the room now
    expect((await roomsAdrift()).map((r) => r.id)).not.toContain(x.id);
  });
});
