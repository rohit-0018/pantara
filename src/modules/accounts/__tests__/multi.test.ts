// Round 27 multi-company QA (design/27-gaps/multi.md): sessions, the second factor, joining from an invitation, invite links, closing.
import { describe, it, expect } from "vitest";
import { TOTP } from "otpauth";
import { db, tx } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { actorForToken, openSession } from "@/core/session";
import { enable2fa, confirm2fa } from "../acts/credentials";
import { join } from "../acts/join";
import { verifyEmail } from "../acts/verify";
import { requestDeletion, cancelDeletion } from "../acts/data";
import { sessionPage } from "../queries";
import { inviteLinkWhy } from "../invite-link";
import { refuseWhileClosing } from "../closing";
import { inviteMember } from "@/modules/companies/acts/members";
import { post } from "@/modules/jobs/acts/post";
import { actorFor, lastCodeFor, makeCompany, makePerson, outbox } from "../../../../tests/setup/helpers";

const device = { ua: "Mozilla/5.0 (X11; Linux) Chrome/130", ip: null, country: null };
const PW = "correct-horse-battery-staple"; // makePerson's
const tomorrow = () => new Date(Date.now() + 86400_000);
const body = () => ({ title: "Audit the bridge contracts", description: "Two contracts, one week.", fieldId: "PR", price: "125000", currency: "GBP", deadline: tomorrow(), criteria: [{ text: "Report delivered" }, { text: "Findings triaged" }], paymentTerms: { hold: "on_accept", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" });

describe("sessions (27 P-4, P-5)", () => {
  it("every session is listed a page at a time, this device first, the page clamped to the pages there are", () => {
    const at = (m: number) => new Date(Date.UTC(2026, 9, 18, 12, m));
    const rows = Array.from({ length: 25 }, (_, i) => ({ id: `s${i}`, current: i === 20, last_seen_at: at(i) }));
    const one = sessionPage(rows, undefined, 10);
    expect(one).toMatchObject({ page: 1, pages: 3, total: 25, from: 1, to: 10 });
    expect(one.rows[0]!.id).toBe("s20"); // this device first
    expect(one.rows[1]!.id).toBe("s24"); // then the most recently seen
    const three = sessionPage(rows, 3, 10);
    expect(three).toMatchObject({ page: 3, from: 21, to: 25 });
    expect(three.rows.map((r) => r.id)).toEqual(["s4", "s3", "s2", "s1", "s0"]); // the oldest are reachable and each can be ended alone
    expect(sessionPage(rows, 99, 10).page).toBe(3);
    expect(sessionPage(rows, -2, 10).page).toBe(1);
    expect(new Set([1, 2, 3].flatMap((p) => sessionPage(rows, p, 10).rows.map((r) => r.id))).size).toBe(25);
    expect(sessionPage([], 1)).toMatchObject({ page: 1, pages: 1, total: 0, from: 0, to: 0 });
  });

  it("turning on a second factor signs every other device out and says so", async () => {
    const p = await makePerson();
    const here = await tx((t) => openSession(t, p.id, null, device));
    const there = await tx((t) => openSession(t, p.id, null, { ...device, ua: "Mozilla/5.0 (iPhone) Safari/604" }));
    const third = await tx((t) => openSession(t, p.id, null, device));
    const me = (await actorForToken(here.token))!;
    const setup = await enable2fa({}, { actor: me });
    if (!setup.ok) throw new Error(setup.says);
    const totp = new TOTP({ secret: (setup.shows as { secret: string }).secret, digits: 6, period: 30 });
    const out = await confirm2fa({ code: totp.generate(), password: PW }, { actor: me });
    expect(out).toMatchObject({ ok: true, says: expect.stringContaining("Your 2 other devices were signed out; signing in there now asks for a code.") });
    expect(await actorForToken(there.token)).toBeNull();
    expect(await actorForToken(third.token)).toBeNull();
    expect(await actorForToken(here.token)).not.toBeNull(); // the device that turned it on stays
  });
});

describe("joining from an invitation at sign-up (27 P-8)", () => {
  it("the owners hear who joined, as they do from a signed-in accept", async () => {
    const owner = await makePerson();
    const co = await makeCompany(owner.id, { name: `Inviting Works ${uuidv7().slice(-6)}` });
    const email = `inv-${uuidv7().slice(-10)}@example.test`;
    expect((await inviteMember({ email, role: "viewer" }, { actor: await actorFor(owner.id, co.id, "owner") })).ok).toBe(true);
    const token = ((await outbox(email)).find((m) => m.template === "member-invite")!.data as { token: string }).token;
    const out = await join({ acceptTerms: true, email, password: "a-long-enough-password-1", personName: "Vera Viewer", memberInviteToken: token, device }, { actor: null });
    if (!out.ok || !out.shows || !("sessionToken" in out.shows)) throw new Error(`join failed: ${JSON.stringify(out)}`);
    const before = (await actorForToken(out.shows.sessionToken))!;
    expect((await verifyEmail({ code: (await lastCodeFor(out.shows.personId, "verify"))! }, { actor: before })).ok).toBe(true);
    const told = await db().selectFrom("notifications").select(["title", "company_id", "category"]).where("person_id", "=", owner.id).where("kind", "=", "member.joined").execute();
    expect(told).toEqual([expect.objectContaining({ title: expect.stringMatching(/^Vera Viewer joined Inviting Works .+ as viewer$/), company_id: co.id, category: "security" })]);
  });
});

describe("joining as a manager from an emailed invitation (27 R-1)", () => {
  it("join then verify: every owner is told who joined and as what; the newcomer is not told about themselves", async () => {
    const owner = await makePerson(); const second = await makePerson();
    const co = await makeCompany(owner.id, { name: `R1 Works ${uuidv7().slice(-6)}` });
    await db().insertInto("memberships").values({ id: uuidv7(), person_id: second.id, company_id: co.id, role: "owner" }).execute();
    const email = `r1-${uuidv7().slice(-10)}@example.test`;
    expect((await inviteMember({ email, role: "manager" }, { actor: await actorFor(owner.id, co.id, "owner") })).ok).toBe(true);
    const token = ((await outbox(email)).find((m) => m.template === "member-invite")!.data as { token: string }).token;
    const out = await join({ acceptTerms: true, email, password: "a-long-enough-password-1", personName: "Mia Mate", memberInviteToken: token, device }, { actor: null });
    if (!out.ok || !out.shows || !("sessionToken" in out.shows)) throw new Error(`join failed: ${JSON.stringify(out)}`);
    // nothing is said before the address is proved: the seat is only held
    expect(await db().selectFrom("notifications").select("id").where("person_id", "=", owner.id).where("kind", "=", "member.joined").execute()).toEqual([]);
    const v = await verifyEmail({ code: (await lastCodeFor(out.shows.personId, "verify"))! }, { actor: (await actorForToken(out.shows.sessionToken))! });
    expect(v.ok && v.says).toContain("as manager");
    for (const who of [owner.id, second.id]) {
      const told = await db().selectFrom("notifications").select(["title", "href"]).where("person_id", "=", who).where("kind", "=", "member.joined").execute();
      expect(told).toEqual([{ title: expect.stringMatching(/^Mia Mate joined R1 Works .+ as manager$/), href: "/settings#people" }]);
    }
    expect(await db().selectFrom("notifications").select("id").where("person_id", "=", out.shows.personId).where("kind", "=", "member.joined").execute()).toEqual([]);
    expect(await db().selectFrom("memberships").select("role").where("person_id", "=", out.shows.personId).where("company_id", "=", co.id).executeTakeFirstOrThrow()).toEqual({ role: "manager" });
  });
});

describe("a dead invite link says so on load (27 P-10)", () => {
  it("used up, withdrawn and unknown codes each have their sentence before the form; a working one has none", async () => {
    const op = await makePerson({ operator: true });
    const code = `L${uuidv7().slice(-8)}`;
    await db().insertInto("invite_links").values([
      { id: uuidv7(), code: `${code}OK`, created_by: op.id, cap: 2 },
      { id: uuidv7(), code: `${code}FULL`, created_by: op.id, cap: 1, used: 1 },
      { id: uuidv7(), code: `${code}GONE`, created_by: op.id, cap: 5, revoked_at: new Date() },
    ]).execute();
    expect(await inviteLinkWhy(`${code}OK`)).toBeNull();
    expect(await inviteLinkWhy(`${code}FULL`)).toBe("That invite link has been used as many times as it allows.");
    expect(await inviteLinkWhy(`${code}GONE`)).toMatch(/^That invite link was withdrawn/);
    expect(await inviteLinkWhy(`${code}NOPE`)).toMatch(/^That invite code does not match any link/);
  });
});

describe("posting while the account waits to close (27 P-11)", () => {
  it("a company that closes with the account posts nothing until the close is cancelled; one owned with others carries on", async () => {
    const p = await makePerson();
    const co = await makeCompany(p.id, { name: `Close Co ${uuidv7().slice(-6)}` });
    await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
    const actor = await actorFor(p.id, co.id, "owner");
    expect((await requestDeletion({ password: PW, confirm: "delete my account" }, { actor })).ok).toBe(true);
    const refused = await post(body(), { actor });
    expect(refused).toMatchObject({ ok: false, code: "closing", href: "/settings#data", says: expect.stringContaining("closes with it, so it takes on no new work. Cancel the closing first") });
    expect(await db().selectFrom("jobs").select("id").where("company_id", "=", co.id).execute()).toEqual([]);
    // a company somebody else owns too does not close with them, so it may still post
    const shared = await makeCompany(p.id);
    await db().insertInto("memberships").values({ id: uuidv7(), person_id: (await makePerson()).id, company_id: shared.id, role: "owner" }).execute();
    await expect(refuseWhileClosing(db(), await actorFor(p.id, shared.id, "owner"))).resolves.toBeUndefined();
    expect((await cancelDeletion({}, { actor })).ok).toBe(true);
    expect((await post(body(), { actor })).ok).toBe(true);
  });
});
