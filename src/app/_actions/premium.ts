"use server";
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { subscribe, cancel, activateSubscription } from "@/modules/premium/acts/plans";
import { subscribeInvestor, cancelInvestor, showInvestorBadge, setBadgeShown } from "@/modules/premium/acts/investor";
import { setAutoTopUp } from "@/modules/premium/acts/top-up";
import { opFrom } from "@/core/op"; // every form's op id reaches its act (24 L-18)
const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string) : undefined);
export async function subscribeAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return subscribe({ plan: str(d, "plan"), months: str(d, "months") || "1" }); }
export async function cancelPlanAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return cancel({ subscriptionId: str(d, "subscriptionId") }); }
export async function activateSubscriptionAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return activateSubscription({ subscriptionId: str(d, "subscriptionId"), reference: str(d, "reference") || undefined }); }
/** The investor plans (Capital Tab; 0091): the buttons are the frontend's. */
export async function subscribeInvestorAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return subscribeInvestor({ plan: str(d, "plan"), months: str(d, "months") || "1" }); }
export async function cancelInvestorAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return cancelInvestor({ subscriptionId: str(d, "subscriptionId") }); }
export async function setBadgeShownAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return setBadgeShown({ badge: str(d, "badge") as never, show: str(d, "show") ?? "false" }); }
export async function showInvestorBadgeAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return showInvestorBadge({ show: str(d, "show") ?? "false" }); }
/** Automatic top-up after 80% of the month's credits (Checklist 43.3): on with a monthly cap, or off (the pause). */
export async function setAutoTopUpAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return setAutoTopUp({ on: str(d, "on") ?? "false", cap: str(d, "cap") || "0" }); }
