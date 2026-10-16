// What one hold waits on, in a member's words, and whether that move is the viewer's own. Read from the hold and its job; nothing guessed.
import type { HoldRow } from "../../queries";

export type Waiting = { text: string; mine: boolean };
const of = (name: string) => (name.endsWith("s") ? `${name}'` : `${name}'s`);

export function waitingOn(h: HoldRow): Waiting | null {
  const them = (h.iAmPayer ? h.payee_name : h.payer_name) ?? "the other side";
  if (h.state === "pending") return h.iAmPayer ? (h.rail_ref ? { text: "an operator to see your transfer arrive", mine: false } : { text: "your payment", mine: true }) : { text: `${of(them)} payment`, mine: false };
  if (h.state === "frozen" || h.job_state === "disputed") return { text: "an operator to decide the dispute", mine: false };
  if (h.releasePending) return { text: "the transfer to be sent", mine: false };
  if (h.refundPending) return { text: "the refund to be sent", mine: false };
  if (h.state === "held") {
    if (h.job_state === "accepted") return h.iAmPayer ? { text: `${of(them)} delivery`, mine: false } : { text: "your delivery", mine: true };
    if (h.job_state === "delivered") return h.iAmPayer ? { text: "your tick that it is done", mine: true } : { text: `${of(them)} tick`, mine: false };
    return { text: "the release", mine: false };
  }
  return null;
}
