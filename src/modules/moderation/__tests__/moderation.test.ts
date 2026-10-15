import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { reportCompany, appeal, decideAppeal } from "../acts/appeals";
import { myCases } from "../queries";
import { decideReport } from "@/modules/admin/acts/reports";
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
    expect((await db().selectFrom("admin_actions").select("action").execute()).map((x) => x.action)).toEqual(expect.arrayContaining(["admin.decideReport", "admin.decideAppeal"]));
  });
});
