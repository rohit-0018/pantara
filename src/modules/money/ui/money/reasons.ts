// One line per job behind a money figure: why its money is where it is, in a member's words (legacy linesFor's `why`). Read from the
// hold and its job; nothing guessed. The four states, their names and what each one means.
import { saysItIsSent } from "../../escrow-config";
import type { MoneyState, StateRow } from "../../queries";
import type { OutsideJob } from "../../state-queries";
import { TONE } from "./tones";
import type { TileRow } from "./Tiles";
import { possessive } from "@/ui/labels";
import { saidSent } from "./stage";

export const STATE_META: Record<MoneyState, { name: string; why: string; title: string; fact: string; tone: { solid: string; deep: string; room: string } }> = {
  owed: { name: "Owed to you", why: "Delivered, not yet released", title: "Delivered, not yet released", fact: "You finished it. The money is still on the other side of a tick, or being confirmed.", tone: TONE.heldForYou },
  owing: { name: "You owe", why: "Not paid in, or delivered to you and not ticked", title: "Asked of you, or yours to release", fact: "Pay in what you owe, and tick what was delivered. Releasing is a decision only you take.", tone: TONE.toFund },
  held: { name: "Held", why: "Paid in, the work not delivered yet", title: "Committed, and out of everybody's reach", fact: "Locked against the criteria on the job until both sides tick it done.", tone: TONE.paidIn },
  settled: { name: "Settled", why: "Actually moved, netted both ways", title: "Money that actually moved", fact: "Netted both ways: what came to you, less what you paid out.", tone: TONE.received },
};

const of = possessive;

export function reasonFor(state: MoneyState, h: StateRow): string {
  const me = h.iAmPayer ? h.payer_company_id : h.payee_company_id;
  const ticked = h.ticked_by ?? [];
  const them = (h.iAmPayer ? h.payee_name : h.payer_name) ?? "the other side";
  if (state === "settled") return h.iAmPayer ? (h.state === "split" ? `Split by an operator; this part went to ${them}` : `You paid ${them}`) : (h.state === "split" ? "Split by an operator; your share, after the fee" : "Paid to you, after the fee");
  if (h.releasePending) return "Both ticked, released; Pantara is confirming it";
  if (h.state === "frozen" || h.job_state === "disputed") return "Frozen while the dispute runs";
  if (state === "owed") {
    if (h.job_state === "confirmed") return "Confirmed, awaiting release";
    return ticked.includes(me ?? "") ? `Delivered, awaiting ${of(them)} tick` : "Delivered, awaiting your tick";
  }
  if (state === "owing") {
    if (h.state === "pending") return saidSent(h) ? "You said it is sent; an operator confirms it arrived" : saysItIsSent(h) ? `Details given; send it quoting ${h.rail_ref}` : h.job_state === "open" ? "Posted, not paid in yet" : "Taken, not paid in yet";
    return ticked.includes(me ?? "") ? `You ticked; awaiting ${of(them)} tick` : "Delivered to you; yours to tick";
  }
  if (h.job_state === "open") return "Paid in from posting; nobody holds it yet";
  if (h.job_state === "confirmed") return "Both ticked; being released";
  return h.iAmPayer ? `Locked while ${them} does the work` : "You hold it; locked against the criteria";
}

export function outsideReason(o: OutsideJob): string {
  const them = (o.iAmPoster ? o.holder_name : o.poster_name) ?? "the other side";
  if (o.state === "disputed") return "Disputed; an operator decides";
  if (o.state === "confirmed") return o.iAmPoster ? `Both ticked; pay ${them} outside Pantara, as agreed` : `Both ticked; ${them} pays you outside Pantara, as agreed`;
  const up = o.upfrontPct > 0 ? `${o.upfrontPct}% up front, ` : "";
  if (o.state === "delivered") return o.iAmPoster ? `Delivered to you; ${up}paid outside Pantara when you both tick` : `Delivered; ${up}paid outside Pantara when you both tick`;
  return o.iAmPoster ? `Taken by ${them}; ${up}paid outside Pantara, nothing held` : `You hold it; ${up}paid outside Pantara, nothing held`;
}

/** A state's rows as tiles: the amount is the one the state's figure sums. */
export const stateTiles = (state: MoneyState, rows: StateRow[]): TileRow[] =>
  rows.map((h) => ({ key: h.id, code: h.code, title: h.title, jobState: h.job_state, amount: h.shown, currency: h.currency, why: reasonFor(state, h), jobId: h.job_id }));
export const outsideTiles = (rows: OutsideJob[]): TileRow[] =>
  rows.map((o) => ({ key: o.job_id, code: o.code, title: o.title, jobState: o.state, amount: o.price, currency: o.currency, why: outsideReason(o), jobId: o.job_id }));
