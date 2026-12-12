// What one hold waits on, in a member's words, and whether that move is the viewer's own. Read from the hold and its job; nothing guessed.
import { saysItIsSent } from "../../escrow-config";
import type { HoldRow } from "../../queries";
import { possessive } from "@/ui/labels";
import { saidSent } from "./stage";

export type Waiting = { text: string; mine: boolean };
const of = possessive;

export function waitingOn(h: HoldRow): Waiting | null {
  const them = (h.iAmPayer ? h.payee_name : h.payer_name) ?? "the other side";
  if (h.state === "pending") {
    // a reference is only the details; the payer's word that it is sent is what hands the step to the operator
    const sent = saidSent(h), what = h.rail === "usdc" ? "USDC" : "transfer";
    if (h.iAmPayer) return sent ? { text: `an operator to see your ${what} arrive`, mine: false } : saysItIsSent(h) ? { text: `your ${what}`, mine: true } /* the row shows the reference to quote just above */ : { text: "your payment", mine: true };
    return sent ? { text: `an operator to see ${of(them)} ${what} arrive`, mine: false } : { text: `${of(them)} payment`, mine: false };
  }
  if (h.state === "frozen" || h.job_state === "disputed") return { text: "an operator to decide the dispute", mine: false };
  if (h.releasePending && h.needs_account) return h.iAmPayer ? { text: `${h.payee_name ?? "the payee"} to set up Stripe`, mine: false } : { text: "you to set up Stripe under Money → Payouts", mine: true };
  if (h.releasePending) return { text: h.byStripe ? "Stripe to send it" : "an operator to confirm the release", mine: false };
  if (h.refundPending) return { text: h.byStripe ? "Stripe to return it to the card" : "an operator to send the refund", mine: false };
  if (h.state === "held") {
    if (h.job_state === "open") return { text: "somebody to take the job", mine: false }; // funded from posting, nobody holds it yet
    if (h.job_state === "accepted") return h.iAmPayer ? { text: `${of(them)} delivery`, mine: false } : { text: "your delivery", mine: true };
    if (h.job_state === "delivered") {
      // the release waits on whichever tick is missing; it may be the viewer's own
      const me = h.iAmPayer ? h.payer_company_id : h.payee_company_id;
      const other = h.iAmPayer ? h.payee_company_id : h.payer_company_id;
      const ticked = h.ticked_by ?? [];
      if (!ticked.includes(me ?? "")) return { text: h.iAmPayer ? "your tick that it is done" : "your tick that it was delivered", mine: true };
      if (!ticked.includes(other ?? "")) return { text: `${of(them)} tick`, mine: false };
    }
    return { text: "the release", mine: false };
  }
  return null;
}
