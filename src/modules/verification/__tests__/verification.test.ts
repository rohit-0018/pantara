import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { startCheck } from "../acts/start";
import { recordResult } from "../acts/record";
import { checksFor, passed, pendingChecks } from "../queries";
import { actorFor, makeCompany, makePerson, outbox } from "../../../../tests/setup/helpers";

describe("verification", () => {
  it("a company check is not started for a suspended or removed company, nor by a viewer (24 A-1)", async () => {
    // @spec §Account · 11, U4; §Security · U1
    const me = await makePerson(); const co = await makeCompany(me.id);
    await db().updateTable("companies").set({ state: "suspended", state_reason: "Fake invoices" }).where("id", "=", co.id).execute();
    for (const kind of ["entity", "investor"] as const) expect(await startCheck({ kind }, { actor: await actorFor(me.id, co.id, "owner") })).toMatchObject({ ok: false, code: "not-allowed" });
    await db().updateTable("companies").set({ state: "removed" }).where("id", "=", co.id).execute();
    expect(await startCheck({ kind: "entity" }, { actor: await actorFor(me.id, co.id, "owner") })).toMatchObject({ ok: false, code: "not-allowed" });
    expect(await db().selectFrom("identity_checks").select("id").where("company_id", "=", co.id).execute()).toEqual([]);
    expect((await startCheck({ kind: "person" }, { actor: await actorFor(me.id, co.id, "owner") })).ok).toBe(true); // the person's own check is theirs
  });

  it("starts a person check as a started row, refuses a second one, and the operator's decision is a dated row naming them", async () => {
    // @spec §Account · 11, U4
    const me = await makePerson();
    const actor = await actorFor(me.id);
    const a = await startCheck({ kind: "person" }, { actor });
    expect(a.ok).toBe(true);
    if (!a.ok) throw new Error(a.says);
    const again = await startCheck({ kind: "person" }, { actor });
    expect(again).toMatchObject({ ok: false, code: "already-started" });
    expect((await pendingChecks()).map((c) => c.id)).toContain((a.shows as { checkId: string }).checkId);
    expect(await passed(me.id, null)).toEqual({ person: false, entity: false, investor: false, raiser: false, raise_closed: false });

    const op = await makePerson({ operator: true });
    const opActor = await actorFor(op.id);
    const r = await recordResult({ checkId: (a.shows as { checkId: string }).checkId, result: "passed" }, { actor: opActor });
    expect(r.ok).toBe(true);
    const row = await db().selectFrom("identity_checks").selectAll().where("person_id", "=", me.id).executeTakeFirstOrThrow();
    expect(row.state).toBe("passed");
    expect(row.checked_by).toBe(op.id);
    expect(row.checked_at).toBeInstanceOf(Date);
    expect((await passed(me.id, null)).person).toBe(true);
    expect((await checksFor(me.id, null))[0]).toMatchObject({ checked_by_staff: true }); // said as Pantara (24 E-14)
    expect((await checksFor(me.id, null))[0]).not.toHaveProperty("checked_by_email");
    const audit = await db().selectFrom("admin_actions").selectAll().where("subject_id", "=", me.id).executeTakeFirstOrThrow();
    expect(audit.action).toBe("verification.recordResult");
    const notice = await db().selectFrom("notifications").selectAll().where("person_id", "=", me.id).executeTakeFirstOrThrow();
    expect(notice.kind).toBe("identity.passed");
    expect((await outbox(me.email)).map((m) => m.template)).toContain("notification");

    expect(await startCheck({ kind: "person" }, { actor })).toMatchObject({ ok: false, code: "already-passed" });
    expect(await recordResult({ checkId: row.id, result: "failed", notes: "Too late now" }, { actor: opActor })).toMatchObject({ ok: false, code: "already-decided" });
  });

  it("a failed check can be started again and the reason is kept", async () => {
    const me = await makePerson();
    const actor = await actorFor(me.id);
    const a = await startCheck({ kind: "person" }, { actor });
    if (!a.ok) throw new Error(a.says);
    const op = await actorFor((await makePerson({ operator: true })).id);
    // G.md D10: a fail needs the reason the member is shown; without one nothing is recorded
    expect(await recordResult({ checkId: (a.shows as { checkId: string }).checkId, result: "failed" }, { actor: op })).toMatchObject({ ok: false, code: "input", says: expect.stringMatching(/why it did not pass/) });
    expect(await recordResult({ checkId: (a.shows as { checkId: string }).checkId, result: "failed", notes: "  " }, { actor: op })).toMatchObject({ ok: false, code: "input" });
    expect((await checksFor(me.id, null))[0]).toMatchObject({ state: "started" });
    await recordResult({ checkId: (a.shows as { checkId: string }).checkId, result: "failed", notes: "Document expired", internal: "Looked forged; compare with case 41" }, { actor: op });
    // the notice and its mail carry a fixed sentence; the reason is read on Settings, and the operator's own remark only in the audit (26 N-11)
    const failed = await db().selectFrom("notifications").select("body").where("person_id", "=", me.id).where("kind", "=", "identity.failed").executeTakeFirstOrThrow();
    expect(failed.body).toContain("The reason is on your Settings page");
    expect(failed.body).not.toContain("Document expired");
    const mailed = (await outbox(me.email)).filter((m) => m.template === "notification").map((m) => JSON.stringify(m.data)).join(" ");
    expect(mailed).not.toContain("Document expired"); expect(mailed).not.toContain("forged");
    expect((await db().selectFrom("admin_actions").select("reason").where("subject_id", "=", me.id).orderBy("at", "desc").executeTakeFirstOrThrow()).reason).toBe("Looked forged; compare with case 41");
    const rows = await checksFor(me.id, null);
    expect(rows[0]).toMatchObject({ state: "failed", notes: "Document expired" });
    expect((await startCheck({ kind: "person" }, { actor })).ok).toBe(true);
    expect((await checksFor(me.id, null)).length).toBe(2);
  });

  it("company checks need a manager or owner and attach to the company; a viewer is refused", async () => {
    // SCOPE p4 "an investor check for capital bricks"
    const owner = await makePerson();
    const co = await makeCompany(owner.id);
    const viewer = await makePerson();
    await db().insertInto("memberships").values({ id: crypto.randomUUID(), person_id: viewer.id, company_id: co.id, role: "viewer" }).execute();
    const v = await startCheck({ kind: "investor" }, { actor: await actorFor(viewer.id, co.id, "viewer") });
    expect(v).toMatchObject({ ok: false, code: "not-allowed" });
    const o = await startCheck({ kind: "investor", note: "Fund LP" }, { actor: await actorFor(owner.id, co.id, "owner") });
    expect(o.ok).toBe(true);
    const row = await db().selectFrom("identity_checks").selectAll().where("company_id", "=", co.id).executeTakeFirstOrThrow();
    expect(row).toMatchObject({ kind: "investor", person_id: null, notes: "Fund LP" });
    const op = await actorFor((await makePerson({ operator: true })).id);
    await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: owner.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
    expect(await recordResult({ checkId: row.id, result: "passed" }, { actor: op })).toMatchObject({ ok: false, code: "investor-not-ready" }); // on what it rests must be said (0090)
    expect((await recordResult({ checkId: row.id, result: "passed", region: "UK", basis: "uk_sophisticated", statementAt: new Date().toISOString().slice(0, 10) }, { actor: op })).ok).toBe(true);
    expect(await passed(owner.id, co.id)).toEqual({ person: true, entity: false, investor: true, raiser: false, raise_closed: false });
    // a viewer on the company gets no notice; the owner does
    expect(await db().selectFrom("notifications").selectAll().where("person_id", "=", viewer.id).executeTakeFirst()).toBeUndefined();
    expect(await db().selectFrom("notifications").selectAll().where("person_id", "=", owner.id).executeTakeFirst()).toBeDefined();
  });

  it("a manager sees their own person check, never the owner's, and can start one", async () => {
    // @spec §People inside a company · 3; §Account · 11; QA row 22
    const owner = await makePerson();
    const co = await makeCompany(owner.id);
    await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: owner.id, company_id: co.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
    await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: null, company_id: co.id, kind: "entity", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
    await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: null, company_id: co.id, kind: "investor", provider: "manual", state: "started" }).execute();
    const manager = await makePerson();
    await db().insertInto("memberships").values({ id: crypto.randomUUID(), person_id: manager.id, company_id: co.id, role: "manager" }).execute();
    expect((await checksFor(manager.id, co.id)).map((c) => c.kind).sort()).toEqual(["entity", "investor"]);
    expect(await passed(manager.id, co.id)).toMatchObject({ person: false, entity: true });
    expect((await startCheck({ kind: "person" }, { actor: await actorFor(manager.id, co.id, "manager") })).ok).toBe(true);
    expect((await checksFor(manager.id, co.id)).filter((c) => c.kind === "person").map((c) => c.person_id)).toEqual([manager.id]);
    expect((await checksFor(owner.id, co.id)).filter((c) => c.kind === "person").map((c) => [c.person_id, c.state])).toEqual([[owner.id, "passed"]]);
  });

  it("recording a result is an operator act: a member gets 'Not found'", async () => {
    // @spec §Administration · U1
    const me = await makePerson();
    const r = await recordResult({ checkId: crypto.randomUUID(), result: "passed" }, { actor: await actorFor(me.id) });
    expect(r).toMatchObject({ ok: false, code: "not-found", says: "Not found." });
    const unverified = await makePerson({ verified: false });
    expect(await startCheck({ kind: "person" }, { actor: await actorFor(unverified.id) })).toMatchObject({ ok: false, code: "unverified" });
  });
});

describe("who checked it, by reference (26 C-17)", () => {
  it("a check's reference is short, stable and the same on the member's row and the operator's", async () => {
    const { checkRef } = await import("../schema");
    expect(checkRef("0192f0c4-1d2e-7a3b-8c4d-5e6f7a8b9c0d")).toBe("C-8B9C0D");
    expect(checkRef("0192f0c4-1d2e-7a3b-8c4d-5e6f7a8b9c0d")).toBe(checkRef("0192f0c4-1d2e-7a3b-8c4d-5e6f7a8b9c0d"));
  });
});
