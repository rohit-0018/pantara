// A rail saying a plan payment arrived (money writes `plan.payment_received` from the Stripe webhook) switches the plan on,
// through the same path the operator's act uses. Money never imports premium; this listener is how the two meet.
import { onEvent, writeEvent } from "@/core/events";
import { activateNow } from "./acts/plans";

onEvent("plan.payment_received", async (e, tx) => {
  const d = e.data as { subscriptionId?: string; ref?: string };
  if (!d.subscriptionId) return;
  await activateNow(tx, d.subscriptionId, d.ref ?? null, (ev) => writeEvent(tx, null, ev, null, null), null);
});
