"use server";
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { subscribe, cancel, activateSubscription } from "@/modules/premium/acts/plans";
const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string) : undefined);
export async function subscribeAction(_: Outcome | null, d: FormData): Promise<Outcome> { return subscribe({ plan: str(d, "plan") }); }
export async function cancelPlanAction(_: Outcome | null, d: FormData): Promise<Outcome> { return cancel({ subscriptionId: str(d, "subscriptionId") }); }
export async function activateSubscriptionAction(_: Outcome | null, d: FormData): Promise<Outcome> { return activateSubscription({ subscriptionId: str(d, "subscriptionId"), reference: str(d, "reference") || undefined }); }
