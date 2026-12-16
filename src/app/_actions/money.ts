"use server";
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { toMinor } from "@/core/money";
import { fundHold, markSent, unmarkSent, confirmReceipt, receiveLate, dismissLate, recordStrayRefund } from "@/modules/money/acts/fund";
import { escrowTerms, escrowFunded } from "@/modules/money/acts/escrow";
import type { EscrowShows } from "@/modules/money/ui/money/escrow-shows";
import { recordRelease, recordRefund, decideDispute } from "@/modules/money/acts/settle";
import { addPayoutDestination, removePayoutDestination, requestPayout, recordPayout } from "@/modules/money/acts/payouts";
import { connectStripe } from "@/modules/money/acts/connect";
import { openSelling, makePaymentLink, endPaymentLink } from "@/modules/money/acts/links";
import { opFrom } from "@/core/op";
import { recordOwedPaid, voidOwed } from "@/modules/money/acts/owed";
import { fundExtra, addBonus, dropExtra, confirmExtraReceipt } from "@/modules/money/acts/extras"; // every form's op id reaches its act (24 L-18)

const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string) : undefined);
const opt = (d: FormData, k: string) => { const v = str(d, k); return v === undefined || v === "" ? undefined : v; };
const money = (d: FormData, k: string) => { const v = opt(d, k); if (v === undefined) return undefined; const m = toMinor(v); return m === null ? "x" : m.toString(); };

export async function fundHoldAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return fundHold({ holdId: str(d, "holdId") }); }
export async function markSentAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return markSent({ holdId: str(d, "holdId") }); }
export async function unmarkSentAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return unmarkSent({ holdId: str(d, "holdId") }); }
// the wallet's two steps (ADR-016): terms for the connected wallet to fund, then the funding transaction to check on chain
export async function escrowTermsAction(holdId: string, payer: string): Promise<Outcome<EscrowShows>> { return escrowTerms({ holdId, payer }) as Promise<Outcome<EscrowShows>>; }
export async function escrowFundedAction(holdId: string, txHash: string): Promise<Outcome> { return escrowFunded({ holdId, txHash }); }
// money on top of a held job: an agreed higher price, a bonus (Checklist 14)
export async function fundExtraAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return fundExtra({ extraId: str(d, "extraId") }); }
export async function dropExtraAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return dropExtra({ extraId: str(d, "extraId") }); }
export async function confirmExtraReceiptAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return confirmExtraReceipt({ extraId: str(d, "extraId"), reference: str(d, "reference") }); }
export async function addBonusAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const amount = toMinor(str(d, "amount") ?? "");
  if (amount === null) return { ok: false, refused: true, says: "amount: write a number with up to two decimals", code: "input", field: "amount" };
  return addBonus({ jobId: str(d, "jobId"), amount: amount.toString(), note: opt(d, "note") });
}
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

export async function recordStrayRefundAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return recordStrayRefund({ ref: str(d, "ref"), reference: str(d, "reference") }); }
export async function recordOwedPaidAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return recordOwedPaid({ invoiceId: str(d, "invoiceId"), reference: str(d, "reference"), amount: money(d, "amount") }); }
export async function voidOwedAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return voidOwed({ invoiceId: str(d, "invoiceId"), reason: str(d, "reason") }); }
/** Checklist 25: taking card payments from the company's own customers, on its own Stripe account. */
export async function openSellingAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return openSelling({ country: str(d, "country") }); }
export async function makePaymentLinkAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const minor = toMinor(str(d, "amount") ?? "");
  if (minor === null) return { ok: false, refused: true, says: "amount: write a number with up to two decimals", code: "input", field: "amount" };
  return makePaymentLink({ title: str(d, "title"), amount: minor.toString(), currency: str(d, "currency") });
}
export async function endPaymentLinkAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return endPaymentLink({ linkId: str(d, "linkId") }); }
