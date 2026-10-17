// What one hold waits on, in a member's words, and whether that move is the viewer's own. Read from the hold and its job; nothing guessed.
import type { HoldRow } from "../../queries";

export type Waiting = { text: string; mine: boolean };
const of = (name: string) => (name.endsWith("s") ? `${name}'` : `${name}'s`);

export function waitingOn(h: HoldRow): Waiting | null {
  const them = (h.iAmPayer ? h.payee_name : h.payer_name) ?? "the other side";
  if (h.state === "pending") return h.iAmPayer ? (h.rail_ref ? { text: "an operator to see your transfer arrive", mine: false } : { text: "your payment", mine: true }) : { text: `${of(them)} payment`, mine: false };
  if (h.state === "frozen" || h.job_state === "disputed") return { text: "an operator to decide the dispute", mine: false };
  if (h.releasePending) return { text: "an operator to confirm the release", mine: false };
  if (h.refundPending) return { text: "the refund to be sent", mine: false };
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
