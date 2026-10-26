import { describe, it, expect, vi } from "vitest";
import { isValidElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("not found"); }, redirect: () => { throw new Error("redirect"); }, usePathname: () => "/", useRouter: () => ({ push: () => {}, refresh: () => {} }) }));

import { db } from "@/core/db/client";
import { capsOf } from "@/core/plan-shape";
import { create, setDoor, apply, decideApplication, vote, removeMember, readmit, inviteCompany, setRole, leave } from "../acts/society";
import { societies, societyBySlug, roomCap, suggestedRooms } from "../queries";
import { evaluateDoor, seatsFull, DOORS, DOOR_KINDS, DOOR_ASKS } from "../doors";
import { DoorInput } from "../schema";
import { DoorFields, doorWord, doorSpec } from "../ui/door";
import { SuggestedRooms } from "../ui/Suggested";
import { ActForm } from "@/ui/ActForm";
import { post } from "@/modules/jobs/acts/post";
import { accept } from "@/modules/jobs/acts/accept";
import { deliver, confirm } from "@/modules/jobs/acts/move";
import { setMemberState } from "@/modules/admin/acts/members";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

async function company(name = "Co", opts: { score?: number; plan?: string } = {}) {
  const p = await makePerson(); const co = await makeCompany(p.id, { name });
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  await db().updateTable("companies").set({ score: opts.score ?? 0, plan: opts.plan ?? "standard" }).where("id", "=", co.id).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
async function fields() { await db().insertInto("fields").values([{ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }, { id: "FE", name: "Front end", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 2 }]).onConflict((oc) => oc.doNothing()).execute(); }
const slug = (p: string) => `${p}-${crypto.randomUUID().slice(0, 8)}`;
const room = async (actor: Awaited<ReturnType<typeof company>>["actor"], door: { kind: string } & Record<string, unknown> = { kind: "open" }, name = "A room") => {
  const s = slug("r");
  return { slug: s, ...(shows(await create({ slug: s, name, purpose: "A room made for the Week 3 close tests.", door }, { actor })) as { societyId: string }) };
};
const tomorrow = () => new Date(Date.now() + 86400_000);
async function confirmedJob(poster: Awaited<ReturnType<typeof company>>, holder: Awaited<ReturnType<typeof company>>, fieldId = "PR") {
  const j = shows(await post({ title: "Work", description: "", fieldId, price: "1000", currency: "GBP", deadline: tomorrow(), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: poster.actor })) as { jobId: string };
  await accept({ jobId: j.jobId }, { actor: holder.actor }); await deliver({ jobId: j.jobId }, { actor: holder.actor }); await confirm({ jobId: j.jobId }, { actor: holder.actor }); await confirm({ jobId: j.jobId }, { actor: poster.actor });
  return j.jobId;
}
const has = (n: ReactNode, type: unknown): boolean => Array.isArray(n) ? n.some((c) => has(c, type)) : isValidElement(n) && (n.type === type || has((n.props as { children?: ReactNode }).children, type));

describe("societies you belong to, joined or created (Pantara-Plans.pdf p3: Free 1, Operator 7, House no limit)", () => {
  it("the plans carry 1 / 7 / no limit, and House reads as no limit", async () => {
    const rows = await db().selectFrom("plans").select(["code", "caps"]).execute();
    expect(Object.fromEntries(rows.map((r) => [r.code, capsOf(r.caps).rooms]))).toEqual({ standard: 1, operator: 7, house: Infinity });
  });

  it("a Free company in one room is refused a second, whether it creates, applies, is admitted by a runner or accepts a re-admit; the directory says why in place of Apply", async () => {
    const free = await company("Free co");
    const other = await company("Runner co", { plan: "house" });
    const open = await room(other.actor, { kind: "open" }, "Open room");
    const mine = await room(free.actor, { kind: "open" }, "My room");
    const sentence = "Free lets a company belong to 1 society, joined or created, and you are in 1. Leave one, or move to Operator on Plans.";
    expect(await roomCap(free.co.id)).toBe(sentence);
    expect(await create({ slug: slug("x"), name: "Second", purpose: "One room too many for the plan.", door: { kind: "open" } }, { actor: free.actor })).toMatchObject({ ok: false, code: "cap", says: sentence });
    expect(await apply({ societyId: open.societyId }, { actor: free.actor })).toMatchObject({ ok: false, code: "cap", says: sentence });
    const row = (await societies(free.actor)).rows.find((r) => r.id === open.societyId)!;
    expect(row.verdict!.clears).toBe(true); expect(row.full).toBe(sentence);
    expect((await societies(free.actor)).rows.find((r) => r.id === mine.societyId)!.full).toBeNull(); // its own room says nothing of the cap
    expect((await societyBySlug(open.slug, free.actor))!.full).toBe(sentence);

    // a runner admitting a full company is told so, in the third person
    const inv = await room(other.actor, { kind: "invite" }, "Invite room");
    const joiner = await company("Joiner");
    await inviteCompany({ societyId: inv.societyId, companyId: joiner.co.id }, { actor: other.actor });
    const app = shows(await apply({ societyId: inv.societyId }, { actor: joiner.actor })) as { applicationId: string };
    shows(await apply({ societyId: open.societyId }, { actor: joiner.actor })); // its one seat, while it waits
    const admit = await decideApplication({ applicationId: app.applicationId, decision: "admit" }, { actor: other.actor });
    expect(admit).toMatchObject({ ok: false, code: "cap" });
    if (!admit.ok) expect(admit.says).toBe("Joiner already belongs to 1 society, all its Free plan allows. It can come in once it leaves one or moves to Operator.");

    // a re-admit is accepted through apply: the same cap
    await removeMember({ societyId: open.societyId, companyId: joiner.co.id, reason: "Testing the re-admit." }, { actor: other.actor });
    shows(await apply({ societyId: mine.societyId }, { actor: joiner.actor })); // free's room is open: its one seat again
    shows(await readmit({ societyId: open.societyId, companyId: joiner.co.id }, { actor: other.actor }));
    expect(await apply({ societyId: open.societyId }, { actor: joiner.actor })).toMatchObject({ ok: false, code: "cap" });

    // leaving frees the seat
    shows(await leave({ societyId: mine.societyId }, { actor: joiner.actor }));
    expect((await apply({ societyId: open.societyId }, { actor: joiner.actor })).ok).toBe(true);
  });

  it("a deciding vote for a full applicant is kept and the application waits, saying why to the room and the applicant; once a seat is free the next vote admits", async () => {
    const owner = await company("Vote owner", { plan: "house" });
    const vr = await room(owner.actor, { kind: "vote", threshold: 1 }, "Vote room");
    const open = await room(owner.actor, { kind: "open" }, "Open room");
    const joiner = await company("Full joiner");
    const app = shows(await apply({ societyId: vr.societyId }, { actor: joiner.actor })) as { applicationId: string };
    shows(await apply({ societyId: open.societyId }, { actor: joiner.actor })); // its one seat, while it waits
    const said = "Full joiner already belongs to 1 society, all its Free plan allows. It can come in once it leaves one or moves to Operator.";
    expect(await vote({ applicationId: app.applicationId, vote: true }, { actor: owner.actor })).toMatchObject({ ok: true, says: `Vote recorded: 1 of 1. ${said}` });
    expect((await db().selectFrom("society_applications").select("state").where("id", "=", app.applicationId).executeTakeFirstOrThrow()).state).toBe("waiting");
    expect(await db().selectFrom("society_votes").select("vote").where("application_id", "=", app.applicationId).execute()).toEqual([{ vote: true }]);
    expect((await societyBySlug(vr.slug, owner.actor))!.queue[0]!.full).toBe(said);
    expect((await societyBySlug(vr.slug, joiner.actor))!.full).toMatch(/^Free lets a company belong to 1 society/);
    shows(await leave({ societyId: open.societyId }, { actor: joiner.actor }));
    expect((await societyBySlug(vr.slug, owner.actor))!.queue[0]!.full).toBeNull();
    expect(await vote({ applicationId: app.applicationId, vote: true }, { actor: owner.actor })).toMatchObject({ ok: true, says: "1 of 1 vote: admitted." });
  });

  it("a seat count taken for an admission waits for one already under way, so two at once cannot pass the cap", async () => {
    const owner = await company("Race owner", { plan: "house" });
    const r = await room(owner.actor, { kind: "open" }, "Room A");
    const free = await company("Racer");
    let release!: () => void; const held = new Promise<void>((res) => (release = res));
    const first = db().transaction().execute(async (t) => { expect(await seatsFull(t, free.co.id, true)).toBeNull(); await held; await t.insertInto("society_members").values({ society_id: r.societyId, company_id: free.co.id }).execute(); });
    await new Promise((res) => setTimeout(res, 100));
    const second = db().transaction().execute((t) => seatsFull(t, free.co.id, true));
    await new Promise((res) => setTimeout(res, 100));
    release(); await first;
    expect(await second).toMatchObject({ n: 1, max: 1 });
  });

  it("Operator holds 7 and House has no limit", async () => {
    const op = await company("Operator co", { plan: "operator" }); const house = await company("House co", { plan: "house" });
    for (let i = 0; i < 7; i++) await room(op.actor);
    expect(await create({ slug: slug("x"), name: "Eighth", purpose: "One room too many for the plan.", door: { kind: "open" } }, { actor: op.actor })).toMatchObject({ ok: false, code: "cap" });
    expect(await roomCap(op.co.id)).toMatch(/^Operator lets a company belong to 7 societies, joined or created, and you are in 7\. Leave one, or move to House on Plans\.$/);
    for (let i = 0; i < 9; i++) await room(house.actor);
    expect(await roomCap(house.co.id)).toBeNull();
  });
});

describe("the door after a refusal (SPEC L313, L315)", () => {
  it("a company refused by the runner or by the vote cannot apply again until a runner invites it or the door changes, and the door says so", async () => {
    const owner = await company("Owner", { plan: "house" }); const member = await company("Member", { plan: "house" }); const asker = await company("Asker", { plan: "house" });
    const r = await room(owner.actor, { kind: "open" });
    shows(await apply({ societyId: r.societyId }, { actor: member.actor }));
    await setDoor({ societyId: r.societyId, door: { kind: "vote", threshold: 2 } }, { actor: owner.actor });
    const a1 = shows(await apply({ societyId: r.societyId }, { actor: asker.actor })) as { applicationId: string };
    shows(await decideApplication({ applicationId: a1.applicationId, decision: "refuse", reason: "Not yet." }, { actor: owner.actor }));
    const again = await apply({ societyId: r.societyId }, { actor: asker.actor });
    expect(again).toMatchObject({ ok: false, code: "door" });
    if (!again.ok) expect(again.says).toBe("The room refused you: Not yet. You can apply again when a runner invites you or the room changes its door.");
    expect((await societies(asker.actor)).rows.find((x) => x.id === r.societyId)!.verdict).toMatchObject({ clears: false, refused: true });
    expect((await db().selectFrom("notifications").select("body").where("person_id", "=", asker.p.id).where("kind", "=", "society.refused").executeTakeFirstOrThrow()).body).toBe("Not yet. You can apply again when a runner invites you or the room changes its door.");

    // a runner's invitation lifts it
    await inviteCompany({ societyId: r.societyId, companyId: asker.co.id }, { actor: owner.actor });
    const a2 = shows(await apply({ societyId: r.societyId }, { actor: asker.actor })) as { applicationId: string };
    // refused by the vote: one against in a room of two that needs two for
    shows(await vote({ applicationId: a2.applicationId, vote: false }, { actor: owner.actor }));
    expect((await db().selectFrom("society_applications").select("state").where("id", "=", a2.applicationId).executeTakeFirstOrThrow()).state).toBe("refused");
    expect(await apply({ societyId: r.societyId }, { actor: asker.actor })).toMatchObject({ ok: false, code: "door" });
    // the door changing lifts it
    await setDoor({ societyId: r.societyId, door: { kind: "vote", threshold: 1 } }, { actor: owner.actor });
    expect((await apply({ societyId: r.societyId }, { actor: asker.actor })).ok).toBe(true);
  });

  it("on a vote door the runner keeps Admit and Refuse", async () => {
    const owner = await company("Owner", { plan: "house" }); const a = await company("A", { plan: "house" }); const b = await company("B", { plan: "house" });
    const r = await room(owner.actor, { kind: "vote", threshold: 3 });
    const x = shows(await apply({ societyId: r.societyId }, { actor: a.actor })) as { applicationId: string };
    const y = shows(await apply({ societyId: r.societyId }, { actor: b.actor })) as { applicationId: string };
    expect((await decideApplication({ applicationId: x.applicationId, decision: "admit" }, { actor: owner.actor })).ok).toBe(true);
    expect((await societyBySlug(r.slug, a.actor))!.me).toBe("member");
    expect((await decideApplication({ applicationId: y.applicationId, decision: "refuse", reason: "Not for this room." }, { actor: owner.actor })).ok).toBe(true);
    expect((await db().selectFrom("society_applications").select("state").where("id", "=", y.applicationId).executeTakeFirstOrThrow()).state).toBe("refused");
  });
});

describe("admins (SPEC L331 \"a room cannot be left ownerless\")", () => {
  it("the owner makes a member an admin and unmakes it; an admin runs the queue and the roster but names no admins; and takes the room on when the owner is suspended", async () => {
    const owner = await company("Owner", { plan: "house" }); const helper = await company("Helper", { plan: "house" }); const other = await company("Other", { plan: "house" }); const asker = await company("Asker", { plan: "house" });
    const r = await room(owner.actor, { kind: "open" });
    for (const c of [helper, other]) shows(await apply({ societyId: r.societyId }, { actor: c.actor }));
    expect(await setRole({ societyId: r.societyId, companyId: helper.co.id, admin: true }, { actor: other.actor })).toMatchObject({ ok: false, code: "not-runner" });
    expect(await setRole({ societyId: r.societyId, companyId: owner.co.id, admin: true }, { actor: owner.actor })).toMatchObject({ ok: false, code: "self" });
    expect(await setRole({ societyId: r.societyId, companyId: asker.co.id, admin: true }, { actor: owner.actor })).toMatchObject({ ok: false, code: "not-member" });
    expect((await setRole({ societyId: r.societyId, companyId: helper.co.id, admin: true }, { actor: owner.actor })).ok).toBe(true);
    expect(await setRole({ societyId: r.societyId, companyId: helper.co.id, admin: true }, { actor: owner.actor })).toMatchObject({ ok: false, code: "unchanged" });
    expect((await db().selectFrom("notifications").select("kind").where("person_id", "=", helper.p.id).where("kind", "=", "society.role").execute()).length).toBe(1);
    expect(await setRole({ societyId: r.societyId, companyId: other.co.id, admin: true }, { actor: helper.actor })).toMatchObject({ ok: false, code: "not-owner" });
    expect((await societyBySlug(r.slug, helper.actor))!.runner).toBe(true);
    // what an admin does: the door, the queue, removing
    shows(await setDoor({ societyId: r.societyId, door: { kind: "invite" } }, { actor: helper.actor }));
    shows(await inviteCompany({ societyId: r.societyId, companyId: asker.co.id }, { actor: helper.actor }));
    const app = shows(await apply({ societyId: r.societyId }, { actor: asker.actor })) as { applicationId: string };
    shows(await decideApplication({ applicationId: app.applicationId, decision: "admit" }, { actor: helper.actor }));
    shows(await removeMember({ societyId: r.societyId, companyId: asker.co.id, reason: "Testing an admin's removal." }, { actor: helper.actor }));
    expect(await removeMember({ societyId: r.societyId, companyId: owner.co.id, reason: "An admin cannot oust the owner." }, { actor: helper.actor })).toMatchObject({ ok: false, code: "last-owner" });
    // unmade, then made again, and the owner suspended: the admin runs the room
    shows(await setRole({ societyId: r.societyId, companyId: helper.co.id, admin: false }, { actor: owner.actor }));
    expect((await societyBySlug(r.slug, helper.actor))!.me).toBe("member");
    shows(await setRole({ societyId: r.societyId, companyId: helper.co.id, admin: true }, { actor: owner.actor }));
    const op = await actorFor((await makePerson({ operator: true })).id);
    shows(await setMemberState({ companyId: owner.co.id, state: "suspended", reason: "Under review" }, { actor: op }));
    expect((await db().selectFrom("societies").select("owner_company_id").where("id", "=", r.societyId).executeTakeFirstOrThrow()).owner_company_id).toBe(helper.co.id);
    expect((await societyBySlug(r.slug, helper.actor))!.me).toBe("owner");
  });
});

describe("what the room has produced (SPEC L320, L332)", () => {
  it("counts a member's work confirmed after it joined, not before", async () => {
    await fields();
    const owner = await company("Owner", { plan: "house" }); const poster = await company("Poster", { plan: "house" }); const late = await company("Late", { plan: "house" });
    const r = await room(owner.actor, { kind: "open" });
    await confirmedJob(poster, late); // before it joins
    shows(await apply({ societyId: r.societyId }, { actor: late.actor }));
    expect((await societyBySlug(r.slug, null))!.produced.jobs).toBe(0);
    await confirmedJob(poster, late); // after
    expect((await societyBySlug(r.slug, null))!.produced).toMatchObject({ jobs: 1, companies: 1 });
  });
});

describe("the field door has a field (Q14)", () => {
  it("create and set-door refuse a field door without a field, or with one not on Pantara", async () => {
    await fields();
    const owner = await company("Owner", { plan: "house" });
    expect(await create({ slug: slug("f"), name: "Field room", purpose: "A field door with no field chosen.", door: { kind: "field" } }, { actor: owner.actor })).toMatchObject({ ok: false, code: "input", says: "This door needs a field: choose one." });
    expect(await create({ slug: slug("f"), name: "Field room", purpose: "A field door on a field not on Pantara.", door: { kind: "field", fieldId: "ZZ" } }, { actor: owner.actor })).toMatchObject({ ok: false, code: "input" });
    const r = await room(owner.actor, { kind: "open" });
    expect(await setDoor({ societyId: r.societyId, door: { kind: "field" } }, { actor: owner.actor })).toMatchObject({ ok: false, code: "input" });
    shows(await setDoor({ societyId: r.societyId, door: { kind: "field", fieldId: "FE" } }, { actor: owner.actor }));
    expect((await db().selectFrom("societies").select("door_params").where("id", "=", r.societyId).executeTakeFirstOrThrow()).door_params).toEqual({ fieldId: "FE" });
  });
});

describe("invite and re-admit, one rule (Q15)", () => {
  it("a restricted company can be invited as it can be let back in; a suspended one cannot", async () => {
    const owner = await company("Owner", { plan: "house" }); const r = await room(owner.actor, { kind: "invite" });
    const restricted = await company("Restricted"); const suspended = await company("Suspended");
    await db().updateTable("companies").set({ state: "restricted" }).where("id", "=", restricted.co.id).execute();
    await db().updateTable("companies").set({ state: "suspended" }).where("id", "=", suspended.co.id).execute();
    expect((await inviteCompany({ societyId: r.societyId, companyId: restricted.co.id }, { actor: owner.actor })).ok).toBe(true);
    expect(await inviteCompany({ societyId: r.societyId, companyId: suspended.co.id }, { actor: owner.actor })).toMatchObject({ ok: false, code: "not-active", says: "Suspended is suspended; it cannot be invited now." });
  });
});

describe("the vote door's words", () => {
  it("say one vote and two votes, and the door reads as English", async () => {
    expect(doorSpec("vote", { threshold: 1 })).toBe(" (1 vote)");
    expect(doorSpec("vote", { threshold: 2 })).toBe(" (2 votes)");
    expect((await db().selectFrom("door_kinds").select("description").where("kind", "=", "vote").executeTakeFirstOrThrow()).description).toBe("Members vote; admitted when votes for it reach the threshold.");
  });
});

describe("door types are data (SPEC L326)", () => {
  it("one registry drives the kinds the database knows, the input, create, the apply check, the gauge and the words, for every kind", async () => {
    await fields();
    expect((await db().selectFrom("door_kinds").select("kind").execute()).map((k) => k.kind).sort()).toEqual([...DOOR_KINDS].sort());
    const owner = await company("Owner", { plan: "house" }); const outsider = await company("Outsider", { score: 60, plan: "house" });
    const html = renderToStaticMarkup(<DoorFields fields={[{ id: "PR", name: "Protocol Engineering" }]} />);
    for (const a of DOOR_ASKS) expect(html).toContain(`name="${a.key}"`);
    for (const [kind, d] of Object.entries(DOORS)) {
      expect(html).toMatch(new RegExp(`<option value="${kind}"[^>]*>${d.choose}</option>`));
      const door = { kind, ...Object.fromEntries(d.asks.map((a) => [a.key, a.type === "field" ? "PR" : a.default])) };
      expect(DoorInput.safeParse(door).success).toBe(true);
      const r = await room(owner.actor, door, `Room ${kind}`);
      const s = (await societies(outsider.actor)).rows.find((x) => x.id === r.societyId)!;
      expect(doorWord(s.door_kind)).toBe(d.word);
      const v = await evaluateDoor(db(), kind, outsider.co.id, r.societyId, s.door_params as Record<string, unknown>);
      expect(v.auto).toBe(d.auto);
      expect(s.verdict).toEqual(v); // the card and the door read one verdict
      if (v.gauge) expect(v.gauge.value).toBe(60); // the number the door tests
      const out = await apply({ societyId: r.societyId }, { actor: outsider.actor });
      expect(out.ok).toBe(v.clears);
      if (out.ok) expect(out.says).toContain(d.auto ? "You are in" : "You are in the queue");
      expect((await societyBySlug(r.slug, owner.actor))!.votes).toBe(d.votes);
    }
  });
});

describe("societies suggested at sign-up (Milestones p1 §5)", () => {
  it("suggests rooms in the chosen fields whose door the company clears, with Join in place; at the cap it says why instead", async () => {
    await fields();
    const runner = await company("Runner", { plan: "house" });
    await db().insertInto("company_fields").values({ company_id: runner.co.id, field_id: "PR", kind: "worked" }).execute();
    const fits = await room(runner.actor, { kind: "open" }, "Protocol people");
    await room(runner.actor, { kind: "score_min", min: 90 }, "High bar");
    await room(runner.actor, { kind: "field", fieldId: "FE" }, "Front end only");
    const fresh = await company("Fresh", { score: 50 });
    const got = await suggestedRooms(fresh.actor, ["PR"]);
    expect(got.rooms.map((r) => r.name)).toEqual(["Protocol people"]);
    expect(got.full).toBeNull();
    expect((await suggestedRooms(fresh.actor, [])).rooms).toEqual([]); // nothing chosen, nothing on the record: no suggestion
    const panel = await SuggestedRooms({ actor: fresh.actor, fields: ["PR"] });
    expect(has(panel, ActForm)).toBe(true);
    shows(await apply({ societyId: fits.societyId }, { actor: fresh.actor }));
    const other = await room(runner.actor, { kind: "open" }, "Protocol two");
    const full = await suggestedRooms(fresh.actor, ["PR"]);
    expect(full.rooms.map((r) => r.id)).toEqual([other.societyId]);
    expect(full.full).toMatch(/^Free lets a company belong to 1 society/);
    expect(has(await SuggestedRooms({ actor: fresh.actor, fields: ["PR"] }), ActForm)).toBe(false);
  });
});
