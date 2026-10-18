// Round 27 multi-company QA (design/27-gaps/multi.md): a form carries the company it was drawn for, leaving a company, notices across companies.
import { describe, it, expect } from "vitest";
import { db, tx } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { opFrom } from "@/core/op";
import { AS_FIELD } from "@/core/op-field";
import { notify, unreadByCompany } from "@/core/notify";
import { actorForToken, openSession } from "@/core/session";
import { switchCompany, dismissMoved } from "@/modules/accounts/acts/sessions";
import { read } from "@/modules/notifications/acts/read";
import { switchedWords, newsOf } from "@/ui/said";
import { removeMember, changeRole, leaveCompany } from "../acts/members";
import { updateCompany } from "../acts/company";
import { membersOf } from "../queries";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

const device = { ua: "test", ip: null, country: null };
/** A form as ActForm sends it: drawn for `companyId`, or for no company with "". */
const sent = (companyId: string) => { const d = new FormData(); d.set(AS_FIELD, companyId); opFrom(d); };
const trade = async (companyId: string) => (await db().selectFrom("companies").select("trade").where("id", "=", companyId).executeTakeFirstOrThrow()).trade;

async function twoCompanies() {
  const n = uuidv7().slice(-6);
  const owner = await makePerson();
  const multi = await makePerson();
  const alpha = await makeCompany(owner.id, { name: `Alpha Works ${n}` });
  const beta = await makeCompany(multi.id, { name: `Beta Builders ${n}` });
  await db().insertInto("memberships").values({ id: uuidv7(), person_id: multi.id, company_id: alpha.id, role: "manager" }).execute();
  const s = await tx((t) => openSession(t, multi.id, alpha.id, device));
  return { n, owner, multi, alpha, beta, s, A: `Alpha Works ${n}`, B: `Beta Builders ${n}` };
}

describe("a form carries the company it was drawn for (27 P-1, P-2)", () => {
  it("a form opened for A is refused once the device switched to B, saying both; sent for B, or drawn for no company, it is done", async () => {
    const { alpha, beta, s, A, B } = await twoCompanies();
    const onA = (await actorForToken(s.token))!;
    expect((await switchCompany({ companyId: beta.id }, { actor: onA })).ok).toBe(true); // another tab, or a notice link
    const onB = (await actorForToken(s.token))!;
    expect(onB.companyId).toBe(beta.id);
    sent(alpha.id);
    expect(await updateCompany({ trade: "Stale tab" }, { actor: onB })).toEqual({ ok: false, refused: true, code: "company-changed",
      says: `This page was opened for ${A}; you are now acting as ${B}. Reload the page to continue as ${B}, or switch back.` });
    expect(await trade(beta.id)).not.toBe("Stale tab"); // nothing was done as B
    expect(await trade(alpha.id)).not.toBe("Stale tab");
    sent(beta.id);
    expect((await updateCompany({ trade: "Fresh tab" }, { actor: onB })).ok).toBe(true);
    expect(await trade(beta.id)).toBe("Fresh tab");
    sent(""); // a form drawn with no company (signed out, a personal page) is not checked
    expect((await updateCompany({ trade: "No company" }, { actor: onB })).ok).toBe(true);
    // Switch itself is never held to it: a menu drawn for A can still move the device
    sent(alpha.id);
    expect((await switchCompany({ companyId: alpha.id }, { actor: onB })).ok).toBe(true);
    expect((await actorForToken(s.token))!.companyId).toBe(alpha.id);
  });

  it("after removal from A the device acts as B; a form still open for A is refused, and every page says the device moved until read", async () => {
    const { owner, multi, alpha, beta, s, A, B } = await twoCompanies();
    expect((await removeMember({ personId: multi.id }, { actor: await actorFor(owner.id, alpha.id, "owner") })).ok).toBe(true);
    const moved = (await actorForToken(s.token))!;
    expect(moved.companyId).toBe(beta.id);
    expect(moved.movedFrom).toBe(A);
    sent(alpha.id);
    expect(await updateCompany({ trade: "Posted as the wrong company" }, { actor: moved })).toMatchObject({ ok: false, code: "company-changed",
      says: `You are no longer on ${A}; this device acts as ${B} now. Reload the page to continue as ${B}.` });
    expect(await trade(beta.id)).not.toBe("Posted as the wrong company");
    sent("");
    expect((await dismissMoved({}, { actor: moved })).ok).toBe(true);
    expect((await actorForToken(s.token))!.movedFrom).toBeNull();
  });
});

describe("the refusal names only a company the person sat on (28 K-4)", () => {
  it("an id of a company the person never joined (closed, or a person's own account) is said as another company", async () => {
    const { beta, s, B } = await twoCompanies();
    const stranger = await makeCompany((await makePerson()).id, { name: `Hidden Closed Co ${uuidv7().slice(-6)}` });
    await db().updateTable("companies").set({ state: "closed" }).where("id", "=", stranger.id).execute();
    const onA = (await actorForToken(s.token))!;
    expect((await switchCompany({ companyId: beta.id }, { actor: onA })).ok).toBe(true);
    const onB = (await actorForToken(s.token))!;
    sent(stranger.id);
    const out = await updateCompany({ trade: "Probe" }, { actor: onB });
    expect(out).toEqual({ ok: false, refused: true, code: "company-changed", says: `This page was opened for another company; you are now acting as ${B}. Reload the page to continue as ${B}, or switch back.` });
    expect(JSON.stringify(out)).not.toContain("Hidden Closed Co");
    sent(uuidv7()); // no such company at all reads the same
    expect(await updateCompany({ trade: "Probe" }, { actor: onB })).toEqual(out);
  });
});

describe("leaving a company (27 P-3)", () => {
  it("a manager leaves; the owners hear it; the device moves to the next company; with nothing left the person stays signed in on none", async () => {
    const { owner, multi, alpha, beta, s, A, B } = await twoCompanies();
    const out = await leaveCompany({}, { actor: (await actorForToken(s.token))! });
    expect(out).toMatchObject({ ok: true, says: `You left ${A}. This device acts as ${B} now.`, href: "/" });
    expect((await membersOf(alpha.id)).map((m) => m.person_id)).not.toContain(multi.id);
    const after = (await actorForToken(s.token))!;
    expect(after.companyId).toBe(beta.id);
    expect(after.movedFrom).toBeNull(); // this device was told by the act itself
    expect(await db().selectFrom("notifications").select(["kind", "title"]).where("person_id", "=", owner.id).where("kind", "=", "member.left").execute()).toHaveLength(1);
    // a viewer on one company only: left, still signed in, on no company
    const viewer = await makePerson();
    await db().insertInto("memberships").values({ id: uuidv7(), person_id: viewer.id, company_id: alpha.id, role: "viewer" }).execute();
    const vs = await tx((t) => openSession(t, viewer.id, alpha.id, device));
    expect(await leaveCompany({}, { actor: (await actorForToken(vs.token))! })).toMatchObject({ ok: true, says: `You left ${A}. You are on no company now; your account stays.` });
    const v = await actorForToken(vs.token);
    expect(v).not.toBeNull(); expect(v!.companyId).toBeNull();
  });

  it("the last owner cannot leave or step down; with a second owner an owner may step down to manager, or leave", async () => {
    const owner = await makePerson();
    const co = await makeCompany(owner.id, { name: `Solo Owner ${uuidv7().slice(-6)}` });
    const ownerActor = await actorFor(owner.id, co.id, "owner");
    expect(await leaveCompany({}, { actor: ownerActor })).toMatchObject({ ok: false, code: "last-owner" });
    expect(await changeRole({ personId: owner.id, role: "manager" }, { actor: ownerActor })).toMatchObject({ ok: false, code: "last-owner" });
    const second = await makePerson();
    await db().insertInto("memberships").values({ id: uuidv7(), person_id: second.id, company_id: co.id, role: "owner" }).execute();
    expect((await changeRole({ personId: owner.id, role: "manager" }, { actor: ownerActor })).ok).toBe(true); // stepping down, another owner remains
    expect((await membersOf(co.id)).find((m) => m.person_id === owner.id)?.role).toBe("manager");
    expect((await leaveCompany({}, { actor: await actorFor(second.id, co.id, "owner") }))).toMatchObject({ ok: false, code: "last-owner" }); // the only owner now
    expect((await leaveCompany({}, { actor: await actorFor(owner.id, co.id, "manager") })).ok).toBe(true);
  });
});

describe("notices across companies (27 P-6, P-7)", () => {
  it("opening a notice for another company says the switch, and the switcher counts each other company's unread", async () => {
    const { multi, alpha, beta, s, B } = await twoCompanies();
    const forB = await tx((t) => notify(t, { personId: multi.id, companyId: beta.id, category: "messages", kind: "message.received", title: "Somebody wrote to you", href: "/inbox" }));
    await tx((t) => notify(t, { personId: multi.id, companyId: beta.id, category: "jobs", kind: "job.invited", title: "An offer", href: "/work" }));
    await tx((t) => notify(t, { personId: multi.id, companyId: alpha.id, category: "jobs", kind: "job.invited", title: "Another offer", href: "/work" }));
    expect(await unreadByCompany(multi.id)).toEqual({ [alpha.id]: 1, [beta.id]: 2 });
    expect(newsOf({ unread: 2, messages: 1 })).toBe(" · 2 unread notices, 1 new message");
    expect(newsOf({ unread: 0, messages: 0 })).toBe("");
    const out = await read({ id: forB }, { actor: (await actorForToken(s.token))! });
    expect(out).toMatchObject({ ok: true, shows: { switched: B } }); // the /n route sets it in a cookie the landing page reads
    expect(switchedWords(B)).toContain(`You are acting as ${B} now`);
    expect((await unreadByCompany(multi.id))[beta.id]).toBe(1);
  });
});
