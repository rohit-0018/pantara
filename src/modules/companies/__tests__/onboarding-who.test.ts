// Stage 3 after joining: your own record, a company you set up, or a request to one already here (Kirill 2026-10-21).
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { handleVerdict, HANDLE_TAKEN } from "../names";
import { createCompany } from "../acts/create";
import { changeHandle } from "../acts/company";
import { handleCheck } from "../queries";
import { requestToJoin, decideJoinRequest } from "../acts/join-requests";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

const fresh = () => `ow${uuidv7().slice(-8).replace(/[^a-z0-9]/g, "a")}`;
async function tagged(name = "Ada Okafor") {
  const p = await makePerson();
  const handle = fresh();
  await db().updateTable("persons").set({ handle, name }).where("id", "=", p.id).execute();
  return { ...p, handle, actor: await actorFor(p.id) };
}

describe("a handle is one space for people and companies", () => {
  it("is taken when a person holds it, except by that person", async () => {
    const p = await tagged();
    expect(await handleVerdict(db(), p.handle, null)).toBe(HANDLE_TAKEN);
    expect(await handleVerdict(db(), p.handle, null, p.id)).toBeNull();
  });
});

describe("companies.create", () => {
  it("just me: the person's own record from their @tag and name, with them as owner", async () => {
    const p = await tagged("Wren Okoro");
    const out = await createCompany({ kind: "individual" }, { actor: p.actor });
    expect(out).toMatchObject({ ok: true, href: "/start?step=sectors" });
    const c = await db().selectFrom("companies").selectAll().where("handle", "=", p.handle).executeTakeFirstOrThrow();
    expect(c).toMatchObject({ name: "Wren Okoro", kind: "individual" });
    expect((await db().selectFrom("memberships").select("role").where("company_id", "=", c.id).where("person_id", "=", p.id).executeTakeFirstOrThrow()).role).toBe("owner");
    expect(await createCompany({ kind: "company", name: "Second Co", handle: fresh() }, { actor: p.actor })).toMatchObject({ ok: false, code: "already-member" });
  });

  it("a company: its own name, handle and registration, never a person's handle or a company's look-alike name", async () => {
    const p = await tagged();
    const other = await tagged();
    expect(await createCompany({ kind: "company", name: "Fresh Co", handle: other.handle }, { actor: p.actor })).toMatchObject({ ok: false, code: "handle-taken" });
    const owner = await makePerson();
    await makeCompany(owner.id, { name: "Harbor Mint Labs" });
    expect(await createCompany({ kind: "company", name: "Ηarbor Mint Labs", handle: fresh() }, { actor: p.actor })).toMatchObject({ ok: false, code: "name" });
    const h = fresh();
    expect((await createCompany({ kind: "company", name: `Fresh ${h}`, handle: h, registeredIn: "England and Wales", website: "https://fresh.example", registrationNumber: "12345678", size: "2-10" }, { actor: p.actor })).ok).toBe(true);
    expect(await db().selectFrom("companies").select(["registered_in", "website", "registration_number", "size", "kind"]).where("handle", "=", h).executeTakeFirstOrThrow())
      .toEqual({ registered_in: "England and Wales", website: "https://fresh.example", registration_number: "12345678", size: "2-10", kind: "company" });
  });

  it("a company number not confirmed yet is kept as that, not as a blank", async () => {
    const p = await tagged(); const h = fresh();
    expect((await createCompany({ kind: "company", name: `Pending ${h}`, handle: h, registrationNumber: "999", registrationPending: true }, { actor: p.actor })).ok).toBe(true);
    expect(await db().selectFrom("companies").select(["registration_number", "registration_pending"]).where("handle", "=", h).executeTakeFirstOrThrow()).toEqual({ registration_number: null, registration_pending: true });
  });
});

describe("join requests", () => {
  it("a request reaches the owner only; accepted, the person is on the company as manager", async () => {
    const owner = await makePerson();
    const co = await makeCompany(owner.id, { name: `Joinable ${fresh()}` });
    const p = await tagged();
    const asked = await requestToJoin({ companyId: co.id }, { actor: p.actor });
    expect(asked).toMatchObject({ ok: true, href: "/start?step=sectors" });
    expect((await requestToJoin({ companyId: co.id }, { actor: p.actor })).ok).toBe(true); // asking twice keeps one open request
    const open = await db().selectFrom("join_requests").selectAll().where("person_id", "=", p.id).execute();
    expect(open).toHaveLength(1);
    expect(await db().selectFrom("memberships").select("id").where("person_id", "=", p.id).execute()).toEqual([]); // a person until accepted
    const manager = await makePerson();
    await db().insertInto("memberships").values({ id: uuidv7(), person_id: manager.id, company_id: co.id, role: "manager" }).execute();
    expect(await decideJoinRequest({ requestId: open[0]!.id, accept: true, role: "manager" }, { actor: await actorFor(manager.id, co.id, "manager") })).toMatchObject({ ok: false, code: "not-allowed" });
    const stranger = await makePerson();
    const theirs = await makeCompany(stranger.id);
    expect(await decideJoinRequest({ requestId: open[0]!.id, accept: true, role: "manager" }, { actor: await actorFor(stranger.id, theirs.id) })).toMatchObject({ ok: false, code: "not-found" });
    expect((await decideJoinRequest({ requestId: open[0]!.id, accept: true, role: "manager" }, { actor: await actorFor(owner.id, co.id) })).ok).toBe(true);
    expect((await db().selectFrom("memberships").select("role").where("person_id", "=", p.id).where("company_id", "=", co.id).executeTakeFirstOrThrow()).role).toBe("manager");
    expect((await db().selectFrom("join_requests").select(["state", "decided_by"]).where("id", "=", open[0]!.id).executeTakeFirstOrThrow())).toEqual({ state: "accepted", decided_by: owner.id });
  });

  it("declined, nothing is added; a company not found keeps what was typed", async () => {
    const owner = await makePerson();
    const co = await makeCompany(owner.id);
    const p = await tagged();
    await requestToJoin({ companyId: co.id }, { actor: p.actor });
    const r = await db().selectFrom("join_requests").select("id").where("person_id", "=", p.id).executeTakeFirstOrThrow();
    expect((await decideJoinRequest({ requestId: r.id, accept: false, role: "manager" }, { actor: await actorFor(owner.id, co.id) })).ok).toBe(true);
    expect(await db().selectFrom("memberships").select("id").where("person_id", "=", p.id).execute()).toEqual([]);
    expect((await requestToJoin({ typedName: "Not Here Yet Ltd", typedWebsite: "https://nothere.example" }, { actor: p.actor })).ok).toBe(true);
    expect(await db().selectFrom("join_requests").select(["company_id", "typed_name", "typed_website", "state"]).where("person_id", "=", p.id).where("company_id", "is", null).executeTakeFirstOrThrow())
      .toEqual({ company_id: null, typed_name: "Not Here Yet Ltd", typed_website: "https://nothere.example", state: "open" });
  });

  it("a person's own @tag stays theirs: their record can leave it and come back, and the live check says so", async () => {
    const p = await tagged();
    expect((await createCompany({ kind: "individual" }, { actor: p.actor })).ok).toBe(true);
    const co = await db().selectFrom("companies").select("id").where("handle", "=", p.handle).executeTakeFirstOrThrow();
    const owner = await actorFor(p.id, co.id);
    const away = fresh();
    expect((await changeHandle({ handle: away }, { actor: owner })).ok).toBe(true);
    expect(await handleCheck(p.handle, co.id, p.id)).toEqual({ ok: true });
    expect((await handleCheck(p.handle, null, null)).ok).toBe(false); // to anyone else it is taken
    expect((await changeHandle({ handle: p.handle }, { actor: await actorFor(p.id, co.id) })).ok).toBe(true);
  });
});
