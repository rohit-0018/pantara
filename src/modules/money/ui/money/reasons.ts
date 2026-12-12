// One chip per job behind a money figure: where its money is, in a few words, and whose move it is (the tone). Read from the hold and
// its job; nothing guessed. 2026-12-08 (the owner: the views read as sentences): the reasons are short chips, never a line of prose.
import { saysItIsSent } from "../../escrow-config";
import type { MoneyState, StateRow } from "../../queries";
import type { OutsideJob } from "../../state-queries";
import { TONE, type Reason, type ReasonTone } from "./tones";
import type { IconName } from "@/ui/icons";
import { saidSent } from "./stage";

export const STATE_META: Record<MoneyState, { name: string; icon: IconName; tone: { solid: string; deep: string; room: string } }> = {
  owed: { name: "Owed to you", icon: "money", tone: TONE.heldForYou },
  owing: { name: "You owe", icon: "card", tone: TONE.toFund },
  held: { name: "Held", icon: "lock", tone: TONE.paidIn },
  settled: { name: "Settled", icon: "check", tone: TONE.received },
};

const r = (say: string, tone: ReasonTone): Reason => ({ say, tone });

export function reasonFor(state: MoneyState, h: StateRow): Reason {
  const me = h.iAmPayer ? h.payer_company_id : h.payee_company_id;
  const ticked = h.ticked_by ?? [];
  if (state === "settled" && h.state === "split" && h.job_state === "withdrawn") return r(h.iAmPayer ? "Cancelled, fee kept" : "Cancelled, half the fee", "done"); // as the job page says it (QA 2026-12-12 #44)
  if (state === "settled") return r(h.iAmPayer ? (h.state === "split" ? "Split, their part" : "You paid") : (h.state === "split" ? "Split, your share" : "Paid to you"), "done");
  if (h.releasePending) return r("Being confirmed", "wait");
  if (h.state === "frozen" || h.job_state === "disputed") return r("In dispute", "late");
  if (state === "owed") {
    if (h.job_state === "confirmed") return r("Being released", "wait");
    return ticked.includes(me ?? "") ? r("Awaiting their tick", "wait") : r("Needs your tick", "you");
  }
  if (state === "owing") {
    if (h.state === "pending") return saidSent(h) ? r("Sent, being checked", "wait") : saysItIsSent(h) ? r("Ready to send", "you") : r("Not paid in", "you");
    return ticked.includes(me ?? "") ? r("Awaiting their tick", "wait") : r("Needs your tick", "you");
  }
  if (h.job_state === "open") return r("No taker yet", "wait");
  if (h.job_state === "confirmed") return r("Being released", "wait");
  return h.iAmPayer ? r("Work under way", "wait") : r("Held for your work", "wait");
}

export function outsideReason(o: OutsideJob): Reason {
  if (o.state === "disputed") return r("In dispute", "late");
  if (o.state === "confirmed") return o.iAmPoster ? r("Pay them directly", "you") : r("They pay you directly", "wait");
  if (o.state === "delivered") return o.iAmPoster ? r("Needs your tick", "you") : r("Awaiting their tick", "wait");
  return o.iAmPoster ? r("Work under way", "wait") : r("You hold it", "wait");
}
