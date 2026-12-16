// Lines the job page's money section reads for its two sides: a payment that was not taken, and the fee on work paid outside (QA 15 Dec).
import { fmt } from "@/core/money";
import { fmtDate, type Fmt } from "@/core/when";
import type { Stray, OutsideFee } from "../../queries";
import { REISSUED } from "../../owed";

/** A payment for the job that was not taken, as its payer reads it on the money road (L-M2). */
export function strayLine(s: Stray): string {
  const what = `${s.amount !== null && s.currency ? fmt(s.amount, s.currency) : "A payment"} ${s.stale ? "paid on an old payment page" : "paid that was not taken"}`;
  return s.state === "returned" ? `${what} was returned to your card` : s.state === "operator" ? `${what} could not be returned automatically; an operator returns it to you` : `${what} is being returned to your card`;
}

/** The poster's fee line on a job paid outside Pantara, true in every state: before it is taken, invoiced, paid, voided (R-3). */
export function outsideFeeLine(o: { price: bigint; currency: string; fee: bigint; jobState: string; invoice: OutsideFee | null; tz: Fmt | string }): string {
  const inv = o.invoice, untaken = o.jobState === "open" || o.jobState === "draft";
  if (untaken && inv?.state !== "issued" && inv?.state !== "paid") return `Pantara's fee, ${fmt(o.fee, o.currency)}, is invoiced to you when it is taken`;
  if (!inv) return "No fee is owed: nobody took the job";
  const amount = fmt(inv.amount, inv.currency);
  if (inv.state === "paid") return `Pantara's fee, ${amount}, is paid: ${inv.number}`;
  if (inv.state === "void" && inv.void_reason === REISSUED) return `No fee is owed: ${inv.number} is void; the price both sides agreed leaves no fee`; // the live invoice shows first, so none replaced it (QA 16 Dec F-10a)
  if (inv.state === "void") return `No fee is owed: ${inv.number} is void${inv.void_reason ? ` (${inv.void_reason})` : ""}`;
  const due = inv.due_at ? fmtDate(inv.due_at, o.tz) : null;
  return `Pantara's fee, ${amount}, is invoiced to you: ${inv.number}${due ? (inv.due_at!.getTime() < Date.now() ? `, overdue since ${due}` : ` due ${due}`) : ""}`;
}
