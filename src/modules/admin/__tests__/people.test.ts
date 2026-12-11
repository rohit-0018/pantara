// @spec §Administration · 5, U4 · status report 2026-12-11, B11: a person on no company is found, reviewed, suspended with a reason, and let back
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { actorForToken, suspendedFor } from "@/core/session";
import { actionWords } from "@/ui/labels";
import { signIn } from "@/modules/accounts/acts/sign-in";
import { setPersonState } from "../acts/people";
import { peoplePage, personForOps } from "../queries";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

const PW = "correct-horse-battery-staple";
const device = { ua: "test", ip: "10.9.3.1", country: null };

describe("people, for an operator", () => {
  it("finds a person by address whether or not they are on a company, and narrows to those on none, unconfirmed or suspended", async () => {
    const tag = `pp${Date.now().toString(36)}`;
    const lone = await makePerson({ email: `${tag}-lone@example.test`, verified: false });
    const owner = await makePerson({ email: `${tag}-owner@example.test` });
    await makeCompany(owner.id, { name: `${tag} Ltd` });
    const ids = async (o: Parameters<typeof peoplePage>[0]) => (await peoplePage({ q: tag, ...o })).rows.map((r) => r.id);
    expect(await ids({})).toEqual([owner.id, lone.id]); // newest first
    expect(await ids({ only: "none" })).toEqual([lone.id]);
    expect(await ids({ only: "unconfirmed" })).toEqual([lone.id]);
    expect(await ids({ only: "suspended" })).toEqual([]);
    const first = await peoplePage({ q: tag, limit: 1 });
    expect(first.next).toBe(owner.id);
    expect((await peoplePage({ q: tag, limit: 1, before: first.next! })).rows.map((r) => r.id)).toEqual([lone.id]);
    expect((await personForOps(owner.id))!.companies.map((c) => c.name)).toEqual([`${tag} Ltd`]);
    expect((await personForOps(lone.id))!.companies).toEqual([]);
  });

  it("suspends with a reason: signed out everywhere, refused at sign-in with the reason, told by notice and mail, audited; restored, they sign in again", async () => {
    const op = await makePerson({ operator: true }); const p = await makePerson({ password: PW });
    const asOp = { actor: await actorFor(op.id) };
    const enter = () => signIn({ email: p.email, password: PW, device }, { actor: null });
    const before = shows(await enter());
    if (!("sessionToken" in before)) throw new Error("expected a session");
    expect((await actorForToken(before.sessionToken))?.personId).toBe(p.id);

    expect(await setPersonState({ personId: p.id, state: "suspended", reason: "" }, asOp)).toMatchObject({ ok: false });
    const stop = await setPersonState({ personId: p.id, state: "suspended", reason: "Sent the same advert to forty rooms." }, asOp);
    expect(stop.ok, JSON.stringify(stop)).toBe(true);
    expect(await actorForToken(before.sessionToken)).toBeNull();
    expect(await suspendedFor(before.sessionToken)).toContain("Sent the same advert to forty rooms.");
    const shut = await enter();
    expect(shut).toMatchObject({ ok: false, code: "suspended" });
    if (!shut.ok) expect(shut.says).toContain("Sent the same advert to forty rooms.");
    expect((await peoplePage({ q: p.email, only: "suspended" })).rows.map((r) => r.id)).toEqual([p.id]);
    const seen = (await personForOps(p.id))!;
    expect(seen.sessions).toEqual([]);
    expect(seen.actions.map((a) => [a.action, a.reason])).toEqual([["admin.setPersonState", "Sent the same advert to forty rooms."]]);
    expect(actionWords(seen.actions[0]!.action, seen.actions[0]!.data)).toBe("Suspended a person");
    const told = await db().selectFrom("notifications").select(["kind", "body"]).where("person_id", "=", p.id).where("kind", "=", "person.suspended").execute();
    expect(told).toHaveLength(1);
    expect(told[0]!.body).toContain("forty rooms");
    expect(await setPersonState({ personId: p.id, state: "suspended", reason: "Again" }, asOp)).toMatchObject({ ok: false, code: "same-state" });

    expect((await setPersonState({ personId: p.id, state: "active", reason: "They wrote in and it is settled." }, asOp)).ok).toBe(true);
    expect((await enter()).ok).toBe(true);
    expect(await suspendedFor(before.sessionToken)).toBeNull();
    expect((await personForOps(p.id))!.actions.map((a) => actionWords(a.action, a.data))).toEqual(["Restored a person", "Suspended a person"]);
  });

  it("a member cannot do it, and an operator's own account is not suspended from here", async () => {
    const op = await makePerson({ operator: true }); const other = await makePerson({ operator: true }); const p = await makePerson();
    const input = { personId: p.id, state: "suspended" as const, reason: "No reason given" };
    expect((await setPersonState(input, { actor: await actorFor((await makePerson()).id) })).ok).toBe(false);
    expect((await db().selectFrom("persons").select("suspended_at").where("id", "=", p.id).executeTakeFirstOrThrow()).suspended_at).toBeNull();
    expect(await setPersonState({ ...input, personId: other.id }, { actor: await actorFor(op.id) })).toMatchObject({ ok: false, code: "is-operator" });
  });
});
