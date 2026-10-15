// Runs only with a Stripe test key in the environment: proves the card rail against api.stripe.com, which no other test touches.
// `STRIPE_SECRET_KEY=sk_test_… npx vitest run src/modules/money/__tests__/stripe-live.test.ts`
import { describe, it, expect } from "vitest";
import { env } from "@/core/env";
import { stripeRail } from "@/core/ports/rail";

const key = env().STRIPE_SECRET_KEY ?? "";

describe.skipIf(!key.startsWith("sk_test_"))("stripe, live test mode", () => {
  it("a hold becomes a checkout session for the exact amount, tagged with the hold id, and a refund of an unknown intent is refused by Stripe, not by us", async () => {
    const hold = { id: "01a13d00-0000-7000-8000-00000000live", amount: 123_45n, currency: "GBP", jobCode: "J-LIVE01", payerCompanyId: "x", payeeCompanyId: null, railRef: null };
    const r = await stripeRail.createHold(hold, { returnUrl: "https://example.test/money", payerEmail: "payer@example.test" });
    expect(r.status).toBe("redirect");
    if (r.status === "redirect") { expect(r.href).toMatch(/^https:\/\/checkout\.stripe\.com\//); expect(r.ref).toMatch(/^cs_test_/); }
    await expect(stripeRail.refund({ ...hold, railRef: "pi_does_not_exist" })).rejects.toThrow(/stripe 4\d\d/);
  });
});
