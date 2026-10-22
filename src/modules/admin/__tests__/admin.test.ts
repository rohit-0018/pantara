import { describe, it, expect } from "vitest";
import { Kysely, PostgresDialect } from "kysely";
import { Pool } from "pg";
import { queueMail } from "@/core/ports/mailer";
import { enqueue, runOnce } from "@/core/jobs";
import "@/core/jobs-core";
import { db, tx } from "@/core/db/client";
import type { DB } from "@/core/db/types";
import { recordFault } from "@/core/faults";
import { markFaultSeen, clearFault } from "../acts/faults";
import { setMemberState } from "../acts/members";
import { makeInviteLink, revokeInviteLink } from "../acts/invites";
import { setPlatformText } from "../acts/settings";
import { takeReport } from "../acts/reports";
import { updateProfile } from "@/modules/accounts/acts/settings";
import { faults, platformText, dbReachable, hostSettings, inviteLinks, auditLog, auditPage, companiesPage, companyForOps, opsCounts, platformStatus } from "../queries";
import { updateCompany } from "@/modules/companies/acts/company";
import { join } from "@/modules/accounts/acts/join";
import { createCompany } from "@/modules/companies/acts/create";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

const device = { ua: "test", ip: "10.9.0.1", country: null };

describe("faults", () => {
  it("a crash writes a row the quoted code finds; operators are told once; seen and clear are audited", async () => {
    // @spec §Administration · 1, 2, U1, U5
    const op = await makePerson({ operator: true });
    const code = await recordFault({ route: "page", message: "boom at /x" });
    const again = await recordFault({ route: "page", message: "boom at /x" });
    expect(code).toMatch(/^PT-[A-Z2-9]{6}$/);
    expect((await faults({ code })).map((f) => f.code)).toEqual([code]);
    expect((await faults({ code })).map((f) => f.count)).toEqual([2]); // G.md D13: the searched fault shows the repeats seen and clear will act on
    expect((await faults()).map((f) => f.code)).toContain(again);
    expect((await faults()).find((f) => f.code === again)).toMatchObject({ count: 2, codes: [again, code] }); // the repeat is one row with a count
    const alerts = await db().selectFrom("notifications").selectAll().where("person_id", "=", op.id).where("kind", "=", "fault.new").execute();
    expect(alerts.length).toBe(1);
    expect(alerts[0]!.href).toBe(`/ops/faults?code=${code}`);

    const opActor = await actorFor(op.id);
    expect((await markFaultSeen({ code }, { actor: opActor })).ok).toBe(true);
    expect((await clearFault({ code }, { actor: opActor })).ok).toBe(true);
    const row = await db().selectFrom("faults").selectAll().where("code", "=", code).executeTakeFirstOrThrow();
    expect(row.seen_at).toBeInstanceOf(Date);
    expect(row.cleared_by).toBe(op.id);
    expect((await faults()).map((f) => f.code)).not.toContain(code);
    expect((await faults({ includeCleared: true })).flatMap((f) => f.codes)).toContain(code);
    expect((await db().selectFrom("faults").select("cleared_by").where("code", "=", again).executeTakeFirstOrThrow()).cleared_by).toBe(op.id); // clearing one clears its repeats
    expect((await auditLog()).map((a) => a.action)).toEqual(expect.arrayContaining(["admin.markFaultSeen", "admin.clearFault"]));
    expect(await clearFault({ code: "PT-ZZZZZZ" }, { actor: opActor })).toMatchObject({ ok: false, code: "not-found" });
  });

  it("an operator publishes the bank details payers are shown, and it is audited", async () => {
    // regression: the audit took the key as a uuid and every save threw (fault PT-GF8K78 on the host, 2026-10-16)
    const op = await actorFor((await makePerson({ operator: true })).id);
    expect(await setPlatformText({ key: "bank_details", value: "Pantara Ltd · 12-34-56 · 12345678" }, { actor: op })).toMatchObject({ ok: true });
    expect(await platformText("bank_details")).toBe("Pantara Ltd · 12-34-56 · 12345678");
    expect((await auditLog()).map((a) => a.action)).toContain("admin.setPlatformText");
    const row = await db().selectFrom("admin_actions").select(["reason", "data"]).where("action", "=", "admin.setPlatformText").where("actor_person_id", "=", op.personId).orderBy("at", "desc").executeTakeFirstOrThrow();
    expect(row.reason).toBe("updated"); expect(JSON.stringify(row.data)).not.toContain("12345678"); // the immutable audit keeps a fingerprint, never the account (26 Q-37)
  });

  it("a NUL byte pasted into a field is dropped, not a fault", async () => {
    // regression: Postgres refused the byte and the save threw (fault PT-K6YUZM on the host, 2026-10-16)
    const me = await makePerson();
    expect(await updateProfile({ name: "Ada\u0000 Lane", headline: "x\u0000y" }, { actor: await actorFor(me.id) })).toMatchObject({ ok: true });
    expect((await db().selectFrom("persons").select(["name", "headline"]).where("id", "=", me.id).executeTakeFirstOrThrow())).toEqual({ name: "Ada Lane", headline: "xy" });
  });

  it("a member cannot touch faults and is told 'Not found'", async () => {
    // @spec §Administration · 8, U6
    const me = await actorFor((await makePerson()).id);
    expect(await markFaultSeen({ code: "PT-AAAAAA" }, { actor: me })).toMatchObject({ ok: false, code: "not-found", says: "Not found." });
  });
});

describe("host", () => {
  it("an unreachable database is an explicit failure, never an empty list", async () => {
    // @spec §Administration · 3, U2
    const dead = new Kysely<DB>({ dialect: new PostgresDialect({ pool: new Pool({ connectionString: "postgres://nobody:nothing@127.0.0.1:1/none", connectionTimeoutMillis: 500 }) }) });
    const r = await dbReachable(dead);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.length).toBeGreaterThan(3);
    await dead.destroy();
    const ok = await dbReachable();
    expect(ok.ok).toBe(true);
    expect(hostSettings().map((s) => s.name)).toContain("DATABASE_URL");
    expect(await opsCounts()).toMatchObject({ openFaults: expect.any(Number) });
  });
});

describe("member states", () => {
  it("suspending records the reason, tells the owners, stops acts for the company, and restoring reopens them", async () => {
    // @spec §Administration · 5, U4
    const owner = await makePerson();
    const co = await makeCompany(owner.id);
    const op = await actorFor((await makePerson({ operator: true })).id);
    expect(await setMemberState({ companyId: co.id, state: "suspended", reason: "" }, { actor: op })).toMatchObject({ ok: false, code: "input" });
    expect((await setMemberState({ companyId: co.id, state: "suspended", reason: "Fake invoices reported twice" }, { actor: op })).ok).toBe(true);
    const detail = await companyForOps(co.id);
    expect(detail).toMatchObject({ state: "suspended", state_reason: "Fake invoices reported twice" });
    expect(detail!.actions[0]).toMatchObject({ action: "admin.setMemberState", reason: "Fake invoices reported twice" });
    const told = await db().selectFrom("notifications").selectAll().where("person_id", "=", owner.id).executeTakeFirstOrThrow();
    expect(told.body).toBe("Fake invoices reported twice. While it is suspended nobody can act as it. You can appeal from Help."); // what the state stops, said with it (26 N-10)
    expect(told.href).toBe(`/help?for=${co.id}#appeal-${co.id}`); // this company's appeal, wherever it sits on Help (26 N-27)

    const asOwner = await actorFor(owner.id, co.id, "owner");
    const blocked = await updateCompany({ name: "New name" }, { actor: asOwner });
    expect(blocked).toMatchObject({ ok: false, code: "company-suspended" });
    if (!blocked.ok) expect(blocked.says).toContain("Fake invoices reported twice");

    expect(await setMemberState({ companyId: co.id, state: "suspended", reason: "again" }, { actor: op })).toMatchObject({ ok: false, code: "same-state" });
    expect((await setMemberState({ companyId: co.id, state: "removed", reason: "Gone" }, { actor: op })).ok).toBe(true);
    expect(await setMemberState({ companyId: co.id, state: "restricted", reason: "cannot go here" }, { actor: op })).toMatchObject({ ok: false, code: "bad-transition" });
    expect((await setMemberState({ companyId: co.id, state: "active", reason: "Appeal upheld" }, { actor: op })).ok).toBe(true);
    expect((await updateCompany({ name: "New name" }, { actor: await actorFor(owner.id, co.id, "owner") })).ok).toBe(true);
    expect(await setMemberState({ companyId: co.id, state: "active", reason: "member trying" }, { actor: await actorFor(owner.id) })).toMatchObject({ ok: false, code: "not-found" });
  });
});

describe("invite links", () => {
  it("a link is capped and countable, shows the companies it produced, and a withdrawn link stops working", async () => {
    // @spec §Administration · 6; §Account · 9, U3
    const op = await actorFor((await makePerson({ operator: true })).id);
    const made = await makeInviteLink({ cap: 1, note: "For the pilot" }, { actor: op });
    expect(made.ok).toBe(true);
    if (!made.ok) throw new Error(made.says);
    const { id, code } = made.shows as { id: string; code: string };
    const suffix = id.slice(-8);
    const j1 = await join({ acceptTerms: true, email: `inv-${suffix}@example.test`, password: "correct-horse-battery-staple", handle: `inv-${suffix}`, personName: "Test Person", inviteCode: code, device }, { actor: null });
    expect(j1.ok).toBe(true);
    // the company comes after joining, on /start?step=who (Kirill 2026-10-21); the link still counts it
    const p1 = (j1.ok ? j1.shows : null) as { personId: string };
    await db().updateTable("persons").set({ verified_at: new Date() }).where("id", "=", p1.personId).execute();
    expect((await createCompany({ kind: "company", name: "Invited Co", handle: `inv-${suffix}` }, { actor: await actorFor(p1.personId) })).ok).toBe(true);
    const j2 = await join({ acceptTerms: true, email: `inv2-${suffix}@example.test`, password: "correct-horse-battery-staple", handle: `inv2-${suffix}`, personName: "Test Person", inviteCode: code, device: { ...device, ip: "10.9.0.2" } }, { actor: null });
    expect(j2).toMatchObject({ ok: false, code: "invite-full" });
    const links = await inviteLinks();
    const link = links.find((l) => l.id === id)!;
    expect(link).toMatchObject({ used: 1, cap: 1, note: "For the pilot" });
    expect(link.uses.map((u) => u.name)).toEqual(["Invited Co"]);
    expect(link.uses[0]!.acts).toBeGreaterThanOrEqual(1);

    const two = await makeInviteLink({ cap: 5 }, { actor: op });
    if (!two.ok) throw new Error(two.says);
    const twoShows = two.shows as { id: string; code: string };
    expect((await revokeInviteLink({ linkId: twoShows.id }, { actor: op })).ok).toBe(true);
    const j3 = await join({ acceptTerms: true, email: `inv3-${suffix}@example.test`, password: "correct-horse-battery-staple", handle: `inv3-${suffix}`, personName: "Test Person", inviteCode: twoShows.code, device: { ...device, ip: "10.9.0.3" } }, { actor: null });
    expect(j3).toMatchObject({ ok: false, code: "invite" });
    if (!j3.ok) { expect(j3.says).toMatch(/withdrawn/); expect(j3.says).not.toMatch(/invite-only/); } // G.md D8: the reason, not invite-only on a host that is open
    const j4 = await join({ acceptTerms: true, email: `inv4-${suffix}@example.test`, password: "correct-horse-battery-staple", handle: `inv4-${suffix}`, personName: "Test Person", inviteCode: "no-such-code", device: { ...device, ip: "10.9.0.4" } }, { actor: null });
    expect(j4).toMatchObject({ ok: false, code: "invite" });
    if (!j4.ok) expect(j4.says).toMatch(/does not match/);
    expect((await auditLog()).map((a) => a.action)).toEqual(expect.arrayContaining(["admin.makeInviteLink", "admin.revokeInviteLink"]));
    // the audit row is immutable for whatever role the app connects as (SPEC §Administration · U5; 0023)
    await expect(db().updateTable("admin_actions").set({ reason: "rewritten" }).where("action", "=", "admin.makeInviteLink").execute()).rejects.toThrow(/never edited or deleted/);
    await expect(db().deleteFrom("admin_actions").where("action", "=", "admin.makeInviteLink").execute()).rejects.toThrow(/never edited or deleted/);
  });

  it("a mail that cannot be sent is a failed row the operator sees on the platform page", async () => {
    // @spec §Account and access · U2; a missing template is permanent, so it fails at once rather than after five tries (24 L-6)
    await tx((t) => queueMail(t, { to: "nobody@example.test", template: "no-such-template", data: {} }));
    for (let i = 0; i < 2; i++) { await enqueue("core.mail"); await runOnce(10_000, "test"); }
    const status = await platformStatus();
    expect(status.failedMail.map((m) => [m.to_email, m.template, m.attempts])).toContainEqual(["nobody@example.test", "no-such-template", 1]);
    expect(status.failedMail[0]!.error).toContain("no mail template");
  });

  it("a drill note stored before the redactor existed never shows a connection string's password on the platform page", async () => {
    const raw = { at: new Date().toISOString(), ok: false, seconds: 1, tables: {}, note: "Error: pg_restore -d postgresql://pantara:s3cretPassw0rd@db-host/pantara_drill failed" };
    await db().insertInto("settings_kv").values({ scope: "ops", key: "last_restore_drill", value: JSON.stringify(raw) }).onConflict((oc) => oc.columns(["scope", "key"]).doUpdateSet({ value: JSON.stringify(raw) })).execute();
    const note = (await platformStatus()).drill?.note ?? "";
    expect(note).toContain("postgresql://pantara:***@db-host");
    expect(note).not.toContain("s3cretPassw0rd");
  });
});

describe("admin.takeReport (26 Q-24)", () => {
  it("an operator takes an open or appealed report into review, named as its owner and audited; a taken, unknown or member's take is refused", async () => {
    // @spec §Administration · 5, 7; GUIDELINES §66
    const op = await actorFor((await makePerson({ operator: true })).id);
    const p = await makePerson(); const co = await makeCompany(p.id); const member = await actorFor(p.id, co.id, "owner");
    const report = async (state = "open") => { const id = crypto.randomUUID(); await db().insertInto("reports").values({ id, kind: "company", subject_id: co.id, by_company_id: co.id, by_person_id: p.id, reason: "Looks off.", state }).execute(); return id; };
    const r = await report();
    expect(await takeReport({ reportId: r }, { actor: member })).toMatchObject({ ok: false, code: "not-found" });
    expect(await takeReport({ reportId: crypto.randomUUID() }, { actor: op })).toMatchObject({ ok: false, code: "not-found" });
    expect(await takeReport({ reportId: r }, { actor: op })).toMatchObject({ ok: true, says: "Yours to review." });
    expect(await db().selectFrom("reports").select(["state", "owner_person_id"]).where("id", "=", r).executeTakeFirstOrThrow()).toEqual({ state: "in_review", owner_person_id: op.personId });
    expect(await db().selectFrom("admin_actions").select(["actor_person_id"]).where("action", "=", "admin.takeReport").where("subject_id", "=", r).execute()).toEqual([{ actor_person_id: op.personId }]);
    expect(await takeReport({ reportId: r }, { actor: op })).toMatchObject({ ok: false, code: "not-open", says: "Already in review." });
    expect((await takeReport({ reportId: await report("appealed") }, { actor: op })).ok).toBe(true); // an appeal is taken the same way
    expect(await takeReport({ reportId: await report("decided") }, { actor: op })).toMatchObject({ ok: false, code: "not-open" });
  });
});

describe("ops paging (27 S-15)", () => {
  it("the audit log pages by (at, id) to its oldest row and filters by who, action and subject", async () => {
    // @spec §Administration L522
    const op = await makePerson({ operator: true }); const other = await makePerson({ operator: true });
    await db().updateTable("persons").set({ name: "Paging Operator" }).where("id", "=", op.id).execute();
    const subject = crypto.randomUUID(); const t0 = Date.now() - 86400_000;
    await db().insertInto("admin_actions").values(Array.from({ length: 7 }, (_, i) => ({ id: crypto.randomUUID(), actor_person_id: i === 6 ? other.id : op.id, action: i % 2 ? "admin.pagingOdd" : "admin.pagingEven", subject_type: "company", subject_id: i === 3 ? subject : crypto.randomUUID(), at: new Date(t0 + (i < 2 ? 0 : i) * 1000) /* two share a moment */ }))).execute();
    const seen: string[] = []; let before: string | undefined;
    for (let n = 0; n < 10; n++) { const pg = await auditPage({ action: "admin.paging", limit: 2, before }); seen.push(...pg.rows.map((r) => r.id)); if (!pg.next) break; before = pg.next; }
    expect(seen.length).toBe(7); expect(new Set(seen).size).toBe(7); // every row once, the tie included
    expect((await auditPage({ action: "pagingodd" })).rows.length).toBe(3);
    expect((await auditPage({ action: "admin.paging", who: "paging operator" })).rows.length).toBe(6);
    expect((await auditPage({ action: "admin.paging", who: other.email })).rows.length).toBe(1);
    expect((await auditPage({ subject })).rows.map((r) => r.subject_id)).toEqual([subject]);
    expect((await auditPage({ action: "100%_" })).rows).toEqual([]); // a wildcard typed is a character, not a pattern
    expect((await auditPage({ before: "not-an-id", action: "admin.paging" })).rows.length).toBe(7);
  });

  it("members page past the first screen and are found by name or handle", async () => {
    // @spec §Administration L519
    const p = await makePerson(); const ids: string[] = [];
    for (let i = 0; i < 5; i++) ids.push((await makeCompany(p.id, { name: `Pagewell ${i}`, handle: `pagewell-${i}-${crypto.randomUUID().slice(0, 4)}` })).id);
    const seen: string[] = []; let before: string | undefined;
    for (let n = 0; n < 10; n++) { const pg = await companiesPage({ q: "pagewell", limit: 2, before }); seen.push(...pg.rows.map((r) => r.id)); if (!pg.next) break; before = pg.next; }
    expect(seen.sort()).toEqual([...ids].sort());
    expect((await companiesPage({ q: "@pagewell-3" })).rows.map((r) => r.name)).toEqual(["Pagewell 3"]);
    expect((await companiesPage({ q: "Pagewell", state: "suspended" })).rows).toEqual([]);
  });
});
