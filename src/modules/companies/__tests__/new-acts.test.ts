import { describe, it, expect } from "vitest";
import { db, tx } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { actorForToken, openSession } from "@/core/session";
import { createCompany } from "../acts/create";
import { requestJoin, decideJoinRequest, withdrawJoinRequest } from "../acts/join-requests";
import { membersOf, joinRequestsFor, myJoinRequests } from "../queries";
import { actorFor, makePerson, makeCompany, shows, lastCodeFor } from "../../../../tests/setup/helpers";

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

  it("requests to join an unlisted company by typing its details", async () => {
    const applicant = await makePerson({ verified: true });
    const applicantActor = await actorFor(applicant.id, null, null);

    const res = await requestJoin(
      { companyName: "Hyperdrive Labs", companyWebsite: "https://hyperdrive.xyz" },
      { actor: applicantActor }
    );

    expect(res.ok).toBe(true);
    const requestId = shows<{ requestId: string }>(res).requestId;

    const reqRow = await db().selectFrom("join_requests").selectAll().where("id", "=", requestId).executeTakeFirstOrThrow();
    expect(reqRow.company_id).toBeNull();
    expect(reqRow.company_name).toBe("Hyperdrive Labs");
    expect(reqRow.company_website).toBe("https://hyperdrive.xyz");
    expect(reqRow.state).toBe("pending");

    // listed in myJoinRequests with typed name
    const myReqs = await myJoinRequests(applicant.id);
    const found = myReqs.find((r) => r.id === requestId);
    expect(found).toBeDefined();
    expect(found?.company_name).toBe("Hyperdrive Labs");

    // duplicate request for same typed company refused
    const dup = await requestJoin(
      { companyName: "Hyperdrive Labs" },
      { actor: applicantActor }
    );
    expect(dup.ok).toBe(false);
  });
});

describe("companies.create with full Stage 3 details", () => {
  it("creates individual using person's own @tag handle, updates contract law, currency, timezone, CV, and links", async () => {
    const myHandle = fresh();
    const p = await makePerson({ verified: true });
    await db().updateTable("persons").set({ name: "Ada Lovelace", handle: myHandle }).where("id", "=", p.id).execute();
    const actor = await actorFor(p.id, null, null);

    const dummyPdf = Buffer.from("%PDF-1.4\n% dummy content for CV upload test\n%%EOF");

    const res = await createCompany({
      kind: "individual",
      country: "United Kingdom",
      contractLaw: "English law",
      city: "London",
      currency: "GBP",
      timezone: "Europe/London",
      links: {
        website: "https://ada.dev",
        x: "https://x.com/adalovelace",
      },
      cvFile: dummyPdf,
      cvPublic: true,
    }, { actor });

    expect(res.ok).toBe(true);
    const coId = shows(res).companyId;

    const co = await db().selectFrom("companies").selectAll().where("id", "=", coId).executeTakeFirstOrThrow();
    expect(co.kind).toBe("individual");
    expect(co.handle).toBe(myHandle);
    expect(co.personal_profile_attached).toBe(true);
    expect(co.location).toBe("London");

    const person = await db().selectFrom("persons").selectAll().where("id", "=", p.id).executeTakeFirstOrThrow();
    expect(person.country).toBe("United Kingdom");
    expect(person.contract_law).toBe("English law");
    expect(person.currency).toBe("GBP");
    expect(person.timezone).toBe("Europe/London");
    expect(person.cv_file_id).not.toBeNull();
    expect(person.cv_public).toBe(true);

    const links = await db().selectFrom("social_links").selectAll().where("person_id", "=", p.id).execute();
    expect(links.length).toBe(2);
    expect(links.some((l) => l.kind === "website" && l.url === "https://ada.dev")).toBe(true);
    expect(links.some((l) => l.kind === "x" && l.url === "https://x.com/adalovelace")).toBe(true);
  });

  it("creates company with size and not-registered-yet number", async () => {
    const p = await makePerson({ verified: true });
    const actor = await actorFor(p.id, null, null);
    const handle = fresh();

    const res = await createCompany({
      kind: "company",
      name: `Kestrel ${handle}`,
      handle,
      registeredIn: "Delaware",
      size: "2–10",
      registrationNumber: "not registered yet",
      website: "https://kestrel.example",
    }, { actor });

    expect(res.ok).toBe(true);
    const coId = shows(res).companyId;

    const co = await db().selectFrom("companies").selectAll().where("id", "=", coId).executeTakeFirstOrThrow();
    expect(co.size).toBe("2-10");
    expect(co.registration_number).toBe("not registered yet");
  });

  it("verifies Stage 1 signup creates no company, and Stage 3 creates the right record", async () => {
    const { join } = await import("@/modules/accounts/acts/join");
    const tag = fresh();
    const email = `${tag}@example.test`;

    // 1. Stage 1: Signup creates person only
    const joinRes = await join({
      email,
      password: "correct-horse-battery-staple",
      handle: tag,
      personName: "Rishabh Dev",
      acceptTerms: true,
      consent: { analytics: false },
      to: "/start?step=who",
    }, { actor: null });

    expect(joinRes.ok).toBe(true);
    expect(joinRes.href).toBe("/verify?to=%2Fstart%3Fstep%3Dwho");
    const joinData = shows(joinRes) as { personId: string; companyId: string | null; handle: string | null; sessionToken: string };
    expect(joinData.companyId).toBeNull();
    expect(joinData.handle).toBe(tag);

    // Verify in database: person exists, but no company or membership
    const person = await db().selectFrom("persons").selectAll().where("id", "=", joinData.personId).executeTakeFirstOrThrow();
    expect(person.handle).toBe(tag);

    const initialMemberships = await db().selectFrom("memberships").where("person_id", "=", joinData.personId).execute();
    expect(initialMemberships).toHaveLength(0);

    // Verify email: confirms address and routes to /start?step=who
    const { verifyEmail } = await import("@/modules/accounts/acts/verify");
    const unverifiedActor = (await actorForToken(joinData.sessionToken))!;
    const code = (await lastCodeFor(person.id, "verify"))!;
    const verifyRes = await verifyEmail({ code }, { actor: unverifiedActor });
    expect(verifyRes.ok).toBe(true);
    expect(verifyRes.href).toBe("/start?step=who");

    // 2. Stage 3: Choose "Just me" -> creates individual record with own handle
    const actor = (await actorForToken(joinData.sessionToken))!;
    const createRes = await createCompany({
      kind: "individual",
      country: "United Kingdom",
      contractLaw: "English law",
      city: "London",
      currency: "GBP",
      timezone: "Europe/London",
    }, { actor });

    expect(createRes.ok).toBe(true);
    const coId = shows(createRes).companyId;

    const myCo = await db().selectFrom("companies").selectAll().where("id", "=", coId).executeTakeFirstOrThrow();
    expect(myCo.kind).toBe("individual");
    expect(myCo.handle).toBe(tag);
    expect(myCo.personal_profile_attached).toBe(true);

    const postMemberships = await db().selectFrom("memberships").selectAll().where("person_id", "=", joinData.personId).execute();
    expect(postMemberships).toHaveLength(1);
    expect(postMemberships[0]?.role).toBe("owner");

    // 3. Resubmitting cannot create a second company
    const dupRes = await createCompany({
      kind: "individual",
    }, { actor });
    expect(dupRes.ok).toBe(false);
    if (!dupRes.ok) {
      expect(dupRes.code).toBe("company-exists");
    }
  });

  it("handle changed on me updates persons.handle", async () => {
    const p = await makePerson({ verified: true });
    await db().updateTable("persons").set({ name: "Ada Test", handle: "old-handle-1" }).where("id", "=", p.id).execute();
    const actor = await actorFor(p.id, null, null);
    const newHandle = fresh();

    const res = await createCompany({
      kind: "individual",
      handle: newHandle,
    }, { actor });

    expect(res.ok).toBe(true);
    const updatedPerson = await db().selectFrom("persons").selectAll().where("id", "=", p.id).executeTakeFirstOrThrow();
    expect(updatedPerson.handle).toBe(newHandle);
  });

  it("keeps private links attached to person when unticked (company_id is null)", async () => {
    const p = await makePerson({ verified: true });
    await db().updateTable("persons").set({ name: "Ada Links", handle: "ada-links" }).where("id", "=", p.id).execute();
    const actor = await actorFor(p.id, null, null);

    const res = await createCompany({
      kind: "individual",
      links: {
        website: "https://my-private-site.dev",
        websitePublic: false,
        x: "https://x.com/public-handle",
        xPublic: true,
      },
    }, { actor });

    expect(res.ok).toBe(true);
    const coId = shows(res).companyId;

    const privateLink = await db().selectFrom("social_links").selectAll().where("person_id", "=", p.id).where("kind", "=", "website").executeTakeFirstOrThrow();
    expect(privateLink.company_id).toBeNull();
    expect(privateLink.url).toBe("https://my-private-site.dev");

    const publicLink = await db().selectFrom("social_links").selectAll().where("person_id", "=", p.id).where("kind", "=", "x").executeTakeFirstOrThrow();
    expect(publicLink.company_id).toBe(coId);
  });

  it("enforces join request cap of 5 and cooldown after decline", async () => {
    const requester = await makePerson({ verified: true });
    const actor = await actorFor(requester.id, null, null);

    // Create 5 target companies and request to join them
    const targetCos: string[] = [];
    for (let i = 0; i < 5; i++) {
      const owner = await makePerson({ verified: true });
      const co = await makeCompany(owner.id);
      targetCos.push(co.id);
      const req = await requestJoin({ companyId: co.id }, { actor });
      expect(req.ok).toBe(true);
    }

    // 6th request fails cap
    const owner6 = await makePerson({ verified: true });
    const co6 = await makeCompany(owner6.id);
    const req6 = await requestJoin({ companyId: co6.id }, { actor });
    expect(req6.ok).toBe(false);
    if (!req6.ok) {
      expect(req6.code).toBe("too-many-requests");
    }

    // Decline one request and test cooldown
    const firstReq = await db().selectFrom("join_requests").selectAll().where("company_id", "=", targetCos[0]!).where("person_id", "=", requester.id).executeTakeFirstOrThrow();
    const co1Owner = await db().selectFrom("memberships").selectAll().where("company_id", "=", targetCos[0]!).where("role", "=", "owner").executeTakeFirstOrThrow();
    const ownerActor = await actorFor(co1Owner.person_id, targetCos[0]!, "owner");
    const dec = await decideJoinRequest({ requestId: firstReq.id, decision: "decline" }, { actor: ownerActor });
    expect(dec.ok).toBe(true);

    // Now re-asking the same declined company triggers cooldown
    const reReq = await requestJoin({ companyId: targetCos[0]! }, { actor });
    expect(reReq.ok).toBe(false);
    if (!reReq.ok) {
      expect(reReq.code).toBe("too-soon");
    }
  });

  it("company search respects directory visibility", async () => {
    const { searchCompanies } = await import("../queries");
    const owner = await makePerson({ verified: true });
    const pubName = `Public ${fresh()}`;
    const hideName = `Hidden ${fresh()}`;
    const publicCo = await makeCompany(owner.id, { name: pubName });
    await db().updateTable("companies").set({ in_directory: true, state: "active" }).where("id", "=", publicCo.id).execute();
    const hiddenCo = await makeCompany(owner.id, { name: hideName });
    await db().updateTable("companies").set({ in_directory: false, state: "active" }).where("id", "=", hiddenCo.id).execute();

    const results = await searchCompanies(pubName);
    expect(results.some((c) => c.id === publicCo.id)).toBe(true);

    const hiddenResults = await searchCompanies(hideName);
    expect(hiddenResults.some((c) => c.id === hiddenCo.id)).toBe(false);
  });
});
