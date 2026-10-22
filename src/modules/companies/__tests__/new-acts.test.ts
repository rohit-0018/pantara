import { describe, it, expect } from "vitest";
import { db, tx } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { actorForToken, openSession } from "@/core/session";
import { createCompany } from "../acts/create";
import { requestJoin, decideJoinRequest, withdrawJoinRequest } from "../acts/join-requests";
import { membersOf, joinRequestsFor, myJoinRequests } from "../queries";
import { actorFor, makePerson, makeCompany, shows } from "../../../../tests/setup/helpers";

const fresh = () => `na${uuidv7().slice(-8).replace(/[^a-z0-9]/g, "a")}`;

describe("companies.create", () => {
  it("creates a company with legal details, makes creator owner, and switches session", async () => {
    const p = await makePerson({ verified: true });
    const session = await tx((t) => openSession(t, p.id, null, { ua: "Test browser", ip: null, country: "GB" }));
    const actor = (await actorForToken(session.token))!;
    const handle = fresh();
    const res = await createCompany({
      kind: "company",
      name: `Entity ${handle}`,
      handle,
      registeredIn: "United Kingdom",
      registrationNumber: "12345678",
      website: "https://example.com",
      location: "London",
      trade: "DeFi Audits",
    }, { actor });

    expect(res.ok).toBe(true);
    const coId = shows(res).companyId;
    expect(coId).toBeDefined();

    const co = await db().selectFrom("companies").selectAll().where("id", "=", coId).executeTakeFirstOrThrow();
    expect(co.name).toBe(`Entity ${handle}`);
    expect(co.handle).toBe(handle);
    expect(co.kind).toBe("company");
    expect(co.registered_in).toBe("United Kingdom");
    expect(co.registration_number).toBe("12345678");
    expect(co.website).toBe("https://example.com");
    expect(co.location).toBe("London");
    expect(co.trade).toBe("DeFi Audits");

    const members = await membersOf(coId);
    expect(members).toHaveLength(1);
    expect(members[0]!.person_id).toBe(p.id);
    expect(members[0]!.role).toBe("owner");

    // session updated to the company
    const sess = await db().selectFrom("sessions").select("company_id").where("id", "=", actor.sessionId).executeTakeFirst();
    expect(sess?.company_id).toBe(coId);
  });

  it("creates an individual record", async () => {
    const p = await makePerson({ verified: true });
    const actor = await actorFor(p.id, null, null);
    const handle = fresh();
    const res = await createCompany({
      kind: "individual",
      name: "Solomon Developer",
      handle,
      country: "Germany",
      contractLaw: "German law",
      location: "Berlin",
      trade: "Full-stack Solidity & React",
    }, { actor });

    expect(res.ok).toBe(true);
    const coId = shows(res).companyId;
    const co = await db().selectFrom("companies").selectAll().where("id", "=", coId).executeTakeFirstOrThrow();
    expect(co.kind).toBe("individual");
    expect(co.location).toBe("Berlin");

    const person = await db().selectFrom("persons").selectAll().where("id", "=", p.id).executeTakeFirstOrThrow();
    expect(person.country).toBe("Germany");
    expect(person.contract_law).toBe("German law");
  });

  it("refuses if handle is already taken by a person or company", async () => {
    const p1 = await makePerson({ verified: true });
    const personHandle = fresh();
    await db().updateTable("persons").set({ handle: personHandle }).where("id", "=", p1.id).execute();

    const p2 = await makePerson({ verified: true });
    const actor = await actorFor(p2.id, null, null);

    const res = await createCompany({
      kind: "company",
      name: "Conflicting Co",
      handle: personHandle,
    }, { actor });

    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.code).toBe("handle-taken");
  });

  it("refuses a company name that reads as Pantara or an existing company", async () => {
    const existingOwner = await makePerson({ verified: true });
    await makeCompany(existingOwner.id, { handle: fresh(), name: "Harbor Mint Labs" });
    const owner = await makePerson({ verified: true });
    const actor = await actorFor(owner.id, null, null);

    expect(await createCompany({ kind: "company", name: "Pantara Support", handle: fresh() }, { actor }))
      .toMatchObject({ ok: false, code: "name", says: expect.stringContaining("Pantara") });
    expect(await createCompany({ kind: "company", name: "Ηarbor Mint Labs", handle: fresh() }, { actor }))
      .toMatchObject({ ok: false, code: "name", says: expect.stringContaining("Harbor Mint Labs") });
    expect(await createCompany({ kind: "company", name: "Harbor​ Mint Labs", handle: fresh() }, { actor }))
      .toMatchObject({ ok: false, code: "name" });
  });

  it("allows individual records to share a person's name, but not a company's name", async () => {
    const companyOwner = await makePerson({ verified: true });
    await makeCompany(companyOwner.id, { handle: fresh(), name: "Harbor Mint Labs" });

    for (let i = 0; i < 2; i += 1) {
      const person = await makePerson({ verified: true });
      const actor = await actorFor(person.id, null, null);
      expect((await createCompany({ kind: "individual", name: "Wren Okoro", handle: fresh() }, { actor })).ok).toBe(true);
    }

    const person = await makePerson({ verified: true });
    const actor = await actorFor(person.id, null, null);
    expect(await createCompany({ kind: "individual", name: "Harbor Mint Labs", handle: fresh() }, { actor }))
      .toMatchObject({ ok: false, code: "name" });
  });
});

describe("companies.join-requests", () => {
  it("requests to join a company, owner accepts with role, and requester becomes member", async () => {
    const owner = await makePerson({ verified: true });
    const co = await makeCompany(owner.id);
    const ownerActor = await actorFor(owner.id, co.id, "owner");

    const applicant = await makePerson({ verified: true });
    const applicantActor = await actorFor(applicant.id, null, null);

    // applicant sends join request
    const reqRes = await requestJoin({ companyId: co.id }, { actor: applicantActor });
    expect(reqRes.ok).toBe(true);
    const requestId = shows<{ requestId: string }>(reqRes).requestId;

    // check in queries
    const requests = await joinRequestsFor(co.id);
    expect(requests.some((r) => r.id === requestId)).toBe(true);

    const myRequests = await myJoinRequests(applicant.id);
    expect(myRequests.some((r) => r.id === requestId && r.state === "pending")).toBe(true);

    // cannot send duplicate request while pending
    const dupRes = await requestJoin({ companyId: co.id }, { actor: applicantActor });
    expect(dupRes.ok).toBe(false);

    // owner accepts as manager
    const decideRes = await decideJoinRequest({ requestId, decision: "accept", role: "manager" }, { actor: ownerActor });
    expect(decideRes.ok).toBe(true);

    const members = await membersOf(co.id);
    const newMember = members.find((m) => m.person_id === applicant.id);
    expect(newMember).toBeDefined();
    expect(newMember?.role).toBe("manager");

    const reqRow = await db().selectFrom("join_requests").selectAll().where("id", "=", requestId).executeTakeFirstOrThrow();
    expect(reqRow.state).toBe("accepted");
    expect(reqRow.decided_by).toBe(owner.id);
  });

  it("owner declines request", async () => {
    const owner = await makePerson({ verified: true });
    const co = await makeCompany(owner.id);
    const ownerActor = await actorFor(owner.id, co.id, "owner");

    const applicant = await makePerson({ verified: true });
    const applicantActor = await actorFor(applicant.id, null, null);

    const reqRes = await requestJoin({ companyId: co.id }, { actor: applicantActor });
    expect(reqRes.ok).toBe(true);
    const requestId = shows<{ requestId: string }>(reqRes).requestId;

    const decideRes = await decideJoinRequest({ requestId, decision: "decline" }, { actor: ownerActor });
    expect(decideRes.ok).toBe(true);

    const reqRow = await db().selectFrom("join_requests").selectAll().where("id", "=", requestId).executeTakeFirstOrThrow();
    expect(reqRow.state).toBe("declined");
  });

  it("requester withdraws their pending request", async () => {
    const owner = await makePerson({ verified: true });
    const co = await makeCompany(owner.id);

    const applicant = await makePerson({ verified: true });
    const applicantActor = await actorFor(applicant.id, null, null);

    const reqRes = await requestJoin({ companyId: co.id }, { actor: applicantActor });
    expect(reqRes.ok).toBe(true);
    const requestId = shows<{ requestId: string }>(reqRes).requestId;

    const wRes = await withdrawJoinRequest({ requestId }, { actor: applicantActor });
    expect(wRes.ok).toBe(true);

    const reqRow = await db().selectFrom("join_requests").selectAll().where("id", "=", requestId).executeTakeFirstOrThrow();
    expect(reqRow.state).toBe("withdrawn");
  });
});
