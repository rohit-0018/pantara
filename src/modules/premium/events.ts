// A rail saying a plan payment arrived (money writes `plan.payment_received` from the Stripe webhook) switches the plan on,
// through the same path the operator's act uses. Money never imports premium; this listener is how the two meet.
import { onEvent, emitEvent } from "@/core/events";
import { activateNow } from "./acts/plans";
import { activateInvestorNow } from "./acts/investor";

onEvent("plan.payment_received", "premium.activate", async (e, tx) => {
  const d = e.data as { subscriptionId?: string; ref?: string };
  if (!d.subscriptionId) return;
  if (await activateInvestorNow(tx, d.subscriptionId, d.ref ?? null, (ev) => emitEvent(tx, null, ev), null)) return; // an investor plan (0091)
  await activateNow(tx, d.subscriptionId, d.ref ?? null, (ev) => emitEvent(tx, null, ev), null);
});
