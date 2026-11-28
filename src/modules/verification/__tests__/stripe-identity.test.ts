// Stripe Identity for the person check (Pantara-Money-Services.pdf, "Stripe Identity"; client call 2026-11-26, 08:30): the session asked
// for, the member sent to Stripe's page, and the result recorded once from the webhook.
import { describe, it, expect, vi, afterEach } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { stripeIdentity } from "@/core/ports/identity";
import { storeWebhook } from "@/modules/money/acts/webhooks";
import { processWebhook } from "@/modules/money/jobs";
import "../events";
import { makePerson } from "../../../../tests/setup/helpers";

afterEach(() => vi.unstubAllGlobals());

describe("Stripe Identity", () => {
  it("asks Stripe for a document-and-selfie session and sends the member to its page", async () => {
    // @spec design/calls/2026-11-26-call-transcript 08:30 · KYC third-party provider
    const calls: { url: string; body: string }[] = [];
    vi.stubGlobal("fetch", vi.fn(async (url: string, init: { body: URLSearchParams }) => { calls.push({ url, body: String(init.body) }); return new Response(JSON.stringify({ id: "vs_123", url: "https://verify.stripe.com/start/abc" }), { status: 200 }); }));
    const s = await stripeIdentity.start({ kind: "person", personId: "p1", companyId: null, email: "a@example.test" });
    expect(s).toEqual({ providerRef: "vs_123", href: "https://verify.stripe.com/start/abc" });
    expect(calls[0]!.url).toBe("https://api.stripe.com/v1/identity/verification_sessions");
    expect(calls[0]!.body).toContain("type=document"); expect(calls[0]!.body).toContain("require_matching_selfie%5D=true");
  });

  it("records verified as passed and requires_input as failed with a plain reason, once, from the webhook", async () => {
    const p = await makePerson(); const q = await makePerson();
    const ok = uuidv7(), bad = uuidv7();
    await db().insertInto("identity_checks").values([
      { id: ok, person_id: p.id, kind: "person", provider: "stripe", provider_ref: "vs_ok", state: "started" },
      { id: bad, person_id: q.id, kind: "person", provider: "stripe", provider_ref: "vs_bad", state: "started" },
    ] as never).execute();
    const hook = async (id: string, kind: string, obj: Record<string, unknown>) => { const w = await storeWebhook("stripe", id, kind, JSON.stringify({ id, type: kind, data: { object: obj } })); await processWebhook(w.id); };
    await hook("evt_1", "identity.verification_session.verified", { id: "vs_ok" });
    await hook("evt_2", "identity.verification_session.requires_input", { id: "vs_bad", last_error: { code: "selfie_face_mismatch" } });
    await hook("evt_3", "identity.verification_session.requires_input", { id: "vs_ok" }); // a later event on a decided check changes nothing
    const rows = await db().selectFrom("identity_checks").select(["id", "state", "checked_by", "notes"]).where("id", "in", [ok, bad]).execute();
    expect(rows.find((r) => r.id === ok)).toMatchObject({ state: "passed", checked_by: "stripe" });
    expect(rows.find((r) => r.id === bad)).toMatchObject({ state: "failed", checked_by: "stripe", notes: "Stripe could not verify it: the selfie did not match the document." });
    expect(await db().selectFrom("notifications").select("kind").where("person_id", "in", [p.id, q.id]).orderBy("kind").execute()).toEqual([{ kind: "identity.failed" }, { kind: "identity.passed" }]);
  });
});
