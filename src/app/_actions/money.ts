"use server";
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { toMinor } from "@/core/money";
import { fundHold, markSent, unmarkSent, confirmReceipt, receiveLate, dismissLate } from "@/modules/money/acts/fund";
import { escrowTerms, escrowFunded } from "@/modules/money/acts/escrow";
import type { EscrowShows } from "@/modules/money/ui/money/escrow-shows";
import { recordRelease, recordRefund, decideDispute } from "@/modules/money/acts/settle";
import { addPayoutDestination, removePayoutDestination, requestPayout, recordPayout } from "@/modules/money/acts/payouts";
import { connectStripe } from "@/modules/money/acts/connect";
import { opFrom } from "@/core/op";
import { recordOwedPaid, voidOwed } from "@/modules/money/acts/owed"; // every form's op id reaches its act (24 L-18)

const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string) : undefined);
const opt = (d: FormData, k: string) => { const v = str(d, k); return v === undefined || v === "" ? undefined : v; };
const money = (d: FormData, k: string) => { const v = opt(d, k); if (v === undefined) return undefined; const m = toMinor(v); return m === null ? "x" : m.toString(); };

export async function fundHoldAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return fundHold({ holdId: str(d, "holdId") }); }
export async function markSentAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return markSent({ holdId: str(d, "holdId") }); }
export async function unmarkSentAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return unmarkSent({ holdId: str(d, "holdId") }); }
// the wallet's two steps (ADR-016): terms for the connected wallet to fund, then the funding transaction to check on chain
export async function escrowTermsAction(holdId: string, payer: string): Promise<Outcome<EscrowShows>> { return escrowTerms({ holdId, payer }) as Promise<Outcome<EscrowShows>>; }
export async function escrowFundedAction(holdId: string, txHash: string): Promise<Outcome> { return escrowFunded({ holdId, txHash }); }
export async function confirmReceiptAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return confirmReceipt({ holdId: str(d, "holdId"), reference: str(d, "reference") }); }
export async function receiveLateAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return receiveLate({ holdId: str(d, "holdId"), reference: str(d, "reference") }); }
export async function dismissLateAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return dismissLate({ holdId: str(d, "holdId") }); }
export async function recordReleaseAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return recordRelease({ holdId: str(d, "holdId"), reference: str(d, "reference") }); }
export async function recordRefundAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return recordRefund({ holdId: str(d, "holdId"), reference: str(d, "reference") }); }
export async function decideDisputeAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return decideDispute({ holdId: opt(d, "holdId"), jobId: opt(d, "jobId"), decision: str(d, "decision"), payeeMinor: money(d, "payee"), reason: str(d, "reason") }); }
export async function addDestinationAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return addPayoutDestination({ rail: str(d, "rail") ?? "manual", label: str(d, "label"), currency: str(d, "currency"), details: str(d, "details") }); }
export async function connectStripeAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return connectStripe({ country: str(d, "country") }); }
export async function removeDestinationAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return removePayoutDestination({ destinationId: str(d, "destinationId") }); }
export async function requestPayoutAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return requestPayout({ destinationId: str(d, "destinationId"), amount: money(d, "amount") }); }
export async function recordPayoutAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return recordPayout({ payoutId: str(d, "payoutId"), reference: str(d, "reference"), state: str(d, "state") }); }

export async function recordOwedPaidAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return recordOwedPaid({ invoiceId: str(d, "invoiceId"), reference: str(d, "reference") }); }
export async function voidOwedAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return voidOwed({ invoiceId: str(d, "invoiceId"), reason: str(d, "reason") }); }
