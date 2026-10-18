import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { reportCompany, appeal, decideAppeal } from "../acts/appeals";
import { myCases, suspendedToAppeal, caseCompanyOf } from "../queries";
import { decideReport } from "@/modules/admin/acts/reports";
import { setMemberState } from "@/modules/admin/acts/members";
import { allowed } from "@/core/authz";
import { shortRef } from "@/core/ids";
import { post } from "@/modules/feed/acts/feed";
import { report as reportPost } from "@/modules/feed/acts/feed";
import { postWithReplies } from "@/modules/feed/queries";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

async function company(name = "Co") {
  const p = await makePerson(); const co = await makeCompany(p.id, { name });
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}

describe("reports and appeals", () => {
  it("one queue with states, owners and decisions; the reporter follows it; an appeal can reverse a removal; every decision is audited", async () => {
    // @spec §A company record · 10, 11, U5; §Administration · 4, U3, U5
    const a = await company("A"); const b = await company("B");
    const op = await actorFor((await makePerson({ operator: true })).id);
    expect(await reportCompany({ companyId: a.co.id, reason: "Reporting myself here" }, { actor: a.actor })).toMatchObject({ ok: false, code: "self" });
    const r = shows(await reportCompany({ companyId: b.co.id, reason: "Invoices that were never real work.", evidence: "INV-2026-00001" }, { actor: a.actor }));
    expect((await myCases(a.co.id)).reports[0]).toMatchObject({ id: r.reportId, kind: "company", state: "open" });
    expect((await decideReport({ reportId: r.reportId, decision: "dismissed", reason: "The invoices match confirmed jobs." }, { actor: op })).ok).toBe(true);
    expect((await myCases(a.co.id)).reports[0]).toMatchObject({ state: "decided", decision: "dismissed", decision_reason: "The invoices match confirmed jobs." });
    expect((await db().selectFrom("notifications").select("kind").where("person_id", "=", a.p.id).execute()).map((n) => n.kind)).toContain("report.decided");

    const pid = shows(await post({ body: "A perfectly fine post." }, { actor: b.actor })).postId;
    const pr = shows(await reportPost({ postId: pid, reason: "Spam" }, { actor: a.actor }));
    await decideReport({ reportId: pr.reportId, decision: "upheld", reason: "Looked like spam." }, { actor: op });
    expect((await postWithReplies(pid, null))!.tombstone).toBe(true);
    // the company the decision went against sees it on Help and is told, so it can appeal (SPEC §Help and support); the reporter's list does not call it "against"
    expect((await myCases(b.co.id)).reports.find((x) => x.id === pr.reportId)).toMatchObject({ against: true, decision: "upheld" });
    expect((await myCases(a.co.id)).reports.find((x) => x.id === pr.reportId)).toMatchObject({ against: false });
    expect((await db().selectFrom("notifications").select("kind").where("person_id", "=", b.p.id).execute()).map((n) => n.kind)).toContain("report.upheld_against");
    expect(await appeal({ reportId: pr.reportId, about: "Not mine to appeal", body: "The reporter cannot flip a decision about somebody else's post." }, { actor: a.actor })).toMatchObject({ ok: false, code: "not-found" }); // security review L1
    const ap = shows(await appeal({ reportId: pr.reportId, about: "My removed post", body: "It was a real post about real work, not spam at all." }, { actor: b.actor }));
    expect((await myCases(b.co.id)).appeals[0]).toMatchObject({ id: ap.appealId, state: "open" });
    expect(await decideAppeal({ appealId: ap.appealId, decision: "upheld", reason: "On review it is not spam." }, { actor: b.actor })).toMatchObject({ ok: false, code: "not-found" });
    expect((await decideAppeal({ appealId: ap.appealId, decision: "upheld", reason: "On review it is not spam." }, { actor: op })).ok).toBe(true);
    expect((await postWithReplies(pid, null))!.tombstone).toBe(false);
    expect((await myCases(b.co.id)).appeals[0]).toMatchObject({ state: "decided", decision: "upheld" });
    expect((await db().selectFrom("notifications").select("kind").where("person_id", "=", b.p.id).execute()).map((n) => n.kind)).toContain("appeal.decided");
    // each decision opens its own case on Help (gap P4-8)
    expect((await db().selectFrom("notifications").select("href").where("person_id", "=", b.p.id).where("kind", "=", "appeal.decided").executeTakeFirstOrThrow()).href).toBe(`/help?for=${b.co.id}#${shortRef("AP", ap.appealId)}`); // names the company, so Help shows its cases whichever company the session acts as (24 T-4)
    expect((await db().selectFrom("notifications").select("href").where("person_id", "=", a.p.id).where("kind", "=", "report.decided").orderBy("created_at").executeTakeFirstOrThrow()).href).toBe(`/help?for=${a.co.id}#${shortRef("RP", r.reportId)}`);
    expect((await db().selectFrom("admin_actions").select("action").execute()).map((x) => x.action)).toEqual(expect.arrayContaining(["admin.decideReport", "admin.decideAppeal"]));
    // ?for= resolves only to a company the person belongs to (24 T-4)
    expect(await caseCompanyOf(b.p.id, b.co.id)).toMatchObject({ id: b.co.id, name: "B" });
    expect(await caseCompanyOf(a.p.id, b.co.id)).toBeNull();
    expect(await caseCompanyOf(a.p.id, "not-a-uuid")).toBeNull();
  });

  it("upholding an appeal against a company restriction lifts it, records why, tells the owners and audits the change", async () => {
    // regression G.md D1: the appeal flipped to upheld and the company stayed restricted with the old reason
    const a = await company("Reporter"); const b = await company("Target");
    const op = await actorFor((await makePerson({ operator: true })).id);
    const r = shows(await reportCompany({ companyId: b.co.id, reason: "They never delivered the work we paid for." }, { actor: a.actor }));
    expect((await decideReport({ reportId: r.reportId, decision: "upheld", reason: "Invoices with no delivery behind them, pending appeal." }, { actor: op })).ok).toBe(true);
    const restricted = await actorFor(b.p.id, b.co.id, "owner");
    expect(restricted.companyState).toBe("restricted");
    // the notice says it is restricted and what that stops; a decision with an appeal window is always told (security), and its link opens
    // this company's appeal whatever its place on Help (26 N-9, N-10, N-27)
    expect(await db().selectFrom("notifications").select(["title", "body", "category", "href"]).where("person_id", "=", b.p.id).where("kind", "=", "report.upheld_against").executeTakeFirstOrThrow()).toEqual({
      title: "A report about your company was upheld: it is restricted", category: "security", href: `/help?appeal=${r.reportId}&for=${b.co.id}#appeal-${b.co.id}`,
      body: expect.stringMatching(/^Invoices with no delivery behind them, pending appeal\. While it is restricted .* cannot post jobs or Wire posts\. .*You can appeal it from Help \(report RP-/),
    });
    const refusal = allowed(restricted, "job.post", null);
    expect(refusal.ok).toBe(false);
    if (!refusal.ok) { expect(refusal.why).toContain("pending appeal. Posting is off"); expect(refusal.why).not.toContain(".."); } // G.md D12: one full stop

    const ap = shows(await appeal({ reportId: r.reportId, about: "The restriction", body: "Every invoice matches a delivered and confirmed job." }, { actor: restricted }));
    const out = await decideAppeal({ appealId: ap.appealId, decision: "upheld", reason: "The deliveries are on record." }, { actor: op });
    expect(out).toMatchObject({ ok: true, says: expect.stringContaining("Target is active again") });
    expect(await db().selectFrom("companies").select(["state", "state_reason"]).where("id", "=", b.co.id).executeTakeFirstOrThrow()).toEqual({ state: "active", state_reason: "The deliveries are on record." });
    expect(allowed(await actorFor(b.p.id, b.co.id, "owner"), "job.post", null).ok).toBe(true);
    const kinds = (await db().selectFrom("notifications").select("kind").where("person_id", "=", b.p.id).execute()).map((n) => n.kind);
    expect(kinds).toEqual(expect.arrayContaining(["appeal.decided", "company.active"]));
    const lift = await db().selectFrom("admin_actions").select(["action", "reason", "data"]).where("subject_id", "=", b.co.id).where("action", "=", "admin.setMemberState").executeTakeFirstOrThrow();
    expect(lift).toMatchObject({ reason: "The deliveries are on record.", data: { from: "restricted", to: "active", appealId: ap.appealId } });
  });

  it("an appeal tied to no report lifts an operator's restriction when upheld; a dismissed one leaves it", async () => {
    const b = await company("Held");
    const op = await actorFor((await makePerson({ operator: true })).id);
    await setMemberState({ companyId: b.co.id, state: "restricted", reason: "Chargebacks under review." }, { actor: op });
    const me = await actorFor(b.p.id, b.co.id, "owner");
    const first = shows(await appeal({ about: "Our restriction", body: "The chargebacks were the bank's error, letter attached." }, { actor: me }));
    expect((await decideAppeal({ appealId: first.appealId, decision: "dismissed", reason: "The letter does not cover them all." }, { actor: op })).ok).toBe(true);
    expect((await db().selectFrom("companies").select("state").where("id", "=", b.co.id).executeTakeFirstOrThrow()).state).toBe("restricted");
    const second = shows(await appeal({ about: "Our restriction", body: "Here is the second letter covering the rest of them." }, { actor: me }));
    expect((await decideAppeal({ appealId: second.appealId, decision: "upheld", reason: "Both letters cover every chargeback." }, { actor: op })).ok).toBe(true);
    expect((await db().selectFrom("companies").select("state").where("id", "=", b.co.id).executeTakeFirstOrThrow()).state).toBe("active");
  });

  it("a report says it carries evidence only when it does, and keeps the evidence for the operator", async () => {
    // regression G.md D12: "Reported with your reason and evidence" from a form with no evidence field
    const a = await company("Says"); const b = await company("About");
    const bare = await reportCompany({ companyId: b.co.id, reason: "They asked to be paid off the platform." }, { actor: a.actor });
    expect(bare).toMatchObject({ ok: true });
    if (bare.ok) expect(bare.says).not.toMatch(/evidence/);
    const withProof = await reportCompany({ companyId: b.co.id, reason: "They asked to be paid off the platform.", evidence: "https://example.test/screenshot.png" }, { actor: a.actor });
    expect(withProof).toMatchObject({ ok: true, says: expect.stringContaining("and evidence") });
    const row = await db().selectFrom("reports").select("evidence").where("id", "=", shows(withProof).reportId).executeTakeFirstOrThrow();
    expect(row.evidence).toEqual({ evidence: "https://example.test/screenshot.png" });
  });

  it("a suspended company appeals its suspension from its detached session, and an upheld appeal lifts it", async () => {
    // @spec §A company record · 11 (gap P1-8): the company gate refused every act and pointed at a support ticket
    const b = await company("Suspended"); const other = await company("Bystander");
    const viewer = await makePerson();
    await db().insertInto("memberships").values({ id: crypto.randomUUID(), person_id: viewer.id, company_id: b.co.id, role: "viewer" }).execute();
    const op = await actorFor((await makePerson({ operator: true })).id);
    expect((await setMemberState({ companyId: b.co.id, state: "suspended", reason: "Identity documents under review." }, { actor: op })).ok).toBe(true);
    const detached = await actorFor(b.p.id); // a suspension takes the company off the person's sessions
    const body = "The documents were renewed last week; the new ones are attached.";
    expect(await appeal({ about: "Our suspension", body }, { actor: detached })).toMatchObject({ ok: false, code: "no-company" });
    expect(await appeal({ companyId: other.co.id, about: "Their suspension", body }, { actor: detached })).toMatchObject({ ok: false, code: "not-yours" });
    expect(await appeal({ companyId: b.co.id, about: "Our suspension", body }, { actor: await actorFor(viewer.id) })).toMatchObject({ ok: false, code: "not-allowed" });
    expect(await appeal({ companyId: other.co.id, about: "Not suspended", body }, { actor: await actorFor(other.p.id) })).toMatchObject({ ok: false, code: "not-acting" }); // an active company appeals as itself
    const ap = shows(await appeal({ companyId: b.co.id, about: "Our suspension", body }, { actor: detached }));
    expect((await myCases(b.co.id)).appeals[0]).toMatchObject({ id: ap.appealId, state: "open" });
    expect((await decideAppeal({ appealId: ap.appealId, decision: "upheld", reason: "The renewed documents check out." }, { actor: op })).ok).toBe(true);
    expect((await db().selectFrom("companies").select("state").where("id", "=", b.co.id).executeTakeFirstOrThrow()).state).toBe("active");
  });

  it("a person whose session is on an active company still finds and appeals for a suspended one they run (review 23 R-1)", async () => {
    const live = await company("Live"); const off = await company("Off"); const seen = await company("Seen only");
    await db().insertInto("memberships").values([{ id: crypto.randomUUID(), person_id: live.p.id, company_id: off.co.id, role: "manager" }, { id: crypto.randomUUID(), person_id: live.p.id, company_id: seen.co.id, role: "viewer" }]).execute();
    const op = await actorFor((await makePerson({ operator: true })).id);
    for (const c of [off, seen]) expect((await setMemberState({ companyId: c.co.id, state: "suspended", reason: "Under review." }, { actor: op })).ok).toBe(true);
    const onLive = await actorFor(live.p.id, live.co.id, "owner"); // sign-in attaches the active company
    expect((await suspendedToAppeal(live.p.id, live.co.id)).map((c) => c.id)).toEqual([off.co.id]); // a viewer seat is not one to appeal from
    expect(await suspendedToAppeal(live.p.id, off.co.id)).toEqual([]);
    // the Help form for that company carries its id, so the appeal lands on it and not on the session's company
    const ap = shows(await appeal({ companyId: off.co.id, about: "Our suspension", body: "The review is finished; here is why." }, { actor: onLive }));
    expect((await myCases(off.co.id)).appeals.map((a) => a.id)).toEqual([ap.appealId]);
    expect((await myCases(live.co.id)).appeals).toEqual([]);
  });
});
