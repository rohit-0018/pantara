// Checklist 16-17 (2026-12-14): Stripe checks who a person is, once, before money moves; a payee's Stripe sign-up to get paid is that
// check; a person at Pantara steps in only when Stripe cannot decide.
import { describe, it, expect } from "vitest";
import { db, tx } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { emitEvent } from "@/core/events";
import { storeWebhook } from "@/modules/money/acts/webhooks";
import { processWebhook } from "@/modules/money/jobs";
import { stripeReady } from "@/modules/money/acts/connect";
import { recordResult } from "../acts/record";
import { pendingChecks } from "../queries";
import "../events";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

const hook = async (id: string, kind: string, obj: Record<string, unknown>) => { const w = await storeWebhook("stripe", id, kind, JSON.stringify({ id, type: kind, data: { object: obj } })); await processWebhook(w.id); };
const op = async () => actorFor((await makePerson({ operator: true })).id);

describe("a person at Pantara steps in only when Stripe cannot decide", () => {
  it("an undecided result waits for an operator; a clear failure still fails; the operator list holds only what needs a person", async () => {
    // @spec Checklist 17 · Stop checking documents by hand. A person at Pantara only steps in when Stripe can't decide.
    const p = await makePerson(); const q = await makePerson(); const r = await makePerson();
    const unsure = uuidv7(), wrong = uuidv7(), busy = uuidv7(), manual = uuidv7();
    await db().insertInto("identity_checks").values([
      { id: unsure, person_id: p.id, kind: "person", provider: "stripe", provider_ref: "vs_unsure", state: "started" },
      { id: wrong, person_id: q.id, kind: "person", provider: "stripe", provider_ref: "vs_wrong", state: "started" },
      { id: busy, person_id: r.id, kind: "person", provider: "stripe", provider_ref: "vs_busy", state: "started" },
      { id: manual, person_id: r.id, kind: "investor", provider: "manual", state: "started" },
    ] as never).execute();
    await hook("evt_u", "identity.verification_session.requires_input", { id: "vs_unsure", last_error: { code: "document_unverified_other" } });
    await hook("evt_u2", "identity.verification_session.requires_input", { id: "vs_unsure", last_error: { code: "document_unverified_other" } }); // told once
    await hook("evt_w", "identity.verification_session.requires_input", { id: "vs_wrong", last_error: { code: "document_expired" } });
    const rows = await db().selectFrom("identity_checks").select(["id", "state", "needs_review", "notes"]).where("id", "in", [unsure, wrong]).execute();
    expect(rows.find((x) => x.id === unsure)).toMatchObject({ state: "started", needs_review: true, notes: expect.stringMatching(/^Stripe could not decide: the document could not be verified\./) });
    expect(rows.find((x) => x.id === wrong)).toMatchObject({ state: "failed", needs_review: false });
    expect(await db().selectFrom("notifications").select("kind").where("person_id", "=", p.id).execute()).toEqual([{ kind: "identity.review" }]);
    const listed = (await pendingChecks()).map((c) => c.id);
    expect(listed).toContain(unsure); expect(listed).toContain(manual);
    expect(listed).not.toContain(busy); // still with Stripe
    const who = await op();
    expect(await recordResult({ checkId: busy, result: "passed" }, { actor: who })).toMatchObject({ ok: false, code: "with-stripe" });
    expect((await recordResult({ checkId: unsure, result: "passed" }, { actor: who })).ok).toBe(true);
  });
});

describe("a payee's Stripe sign-up to get paid is their identity check", () => {
  it("passes the person who opened the account, once, and closes the check they had started", async () => {
    // @spec Checklist 16.1 · Stripe checks who they are when they sign up to get paid; that counts as their Pantara identity check
    const p = await makePerson(); const co = await makeCompany(p.id); const actor = await actorFor(p.id, co.id, "owner");
    const started = uuidv7();
    await db().insertInto("identity_checks").values({ id: started, person_id: p.id, company_id: co.id, kind: "person", provider: "manual", state: "started" } as never).execute();
    const dest = uuidv7();
    await db().insertInto("payout_destinations").values({ id: dest, company_id: co.id, rail: "stripe", label: "Stripe, United Kingdom", masked: "…abcd", rail_ref: "x", currency: "GBP" } as never).execute();
    await tx((t) => emitEvent(t, actor, { name: "payout_destination.added", subjectType: "company", subjectId: co.id, data: { destinationId: dest, rail: "stripe", country: "GB" } }));
    await tx((t) => stripeReady(t, { id: dest, company_id: co.id }));
    await tx((t) => stripeReady(t, { id: dest, company_id: co.id })); // once
    const mine = await db().selectFrom("identity_checks").select(["id", "state", "checked_by", "provider"]).where("person_id", "=", p.id).where("kind", "=", "person").orderBy("created_at").execute();
    expect(mine.find((c) => c.id === started)).toMatchObject({ state: "expired" });
    expect(mine.filter((c) => c.state === "passed")).toEqual([expect.objectContaining({ provider: "stripe", checked_by: "stripe" })]);
    expect(await db().selectFrom("notifications").select("kind").where("person_id", "=", p.id).where("kind", "=", "identity.passed").execute()).toHaveLength(1);
  });
  it("does nothing for someone who passed already", async () => {
    const p = await makePerson(); const co = await makeCompany(p.id); const actor = await actorFor(p.id, co.id, "owner");
    await db().insertInto("identity_checks").values({ id: uuidv7(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "x", checked_at: new Date() } as never).execute();
    const dest = uuidv7();
    await db().insertInto("payout_destinations").values({ id: dest, company_id: co.id, rail: "stripe", label: "Stripe, United Kingdom", masked: "…abcd", rail_ref: "x", currency: "GBP" } as never).execute();
    await tx((t) => emitEvent(t, actor, { name: "payout_destination.added", subjectType: "company", subjectId: co.id, data: { destinationId: dest, rail: "stripe", country: "GB" } }));
    await tx((t) => stripeReady(t, { id: dest, company_id: co.id }));
    expect(await db().selectFrom("identity_checks").select("id").where("person_id", "=", p.id).execute()).toHaveLength(1);
  });
});
