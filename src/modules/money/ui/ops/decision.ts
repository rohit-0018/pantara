// The dispute decision's words, out of the "use client" form so a server page may call it too (client-boundary.test.ts).
import { possessive } from "@/ui/labels";
import { fmt, takeRate } from "@/core/money";

export type Side = { name: string };
/** What a dispute decision does to the money, said before the press; amounts as decideDispute books them. */
export function decisionSays(decision: string, minor: bigint | null, o: { held: boolean; total: bigint; currency: string; payee: Side; payer: Side; card: boolean; feeHeld: string | null }) {
  const { held, total, currency, payee, payer, card } = o;
  const fee = o.feeHeld === null ? null : BigInt(o.feeHeld), price = total - (fee ?? 0n);
  const shareOk = minor !== null && minor > 0n && minor < price;
  // under the take rate the released part takes its fee and the rest goes back whole; by card Stripe returns it (QA 2026-12-12 #30)
  const back = shareOk ? total - minor! - (fee === null ? 0n : takeRate(minor!)) : 0n;
  const backTo = card ? "the card that paid; Stripe returns it" : `${possessive(payer.name)} Pantara balance`;
  const says = !decision ? null
    : !held ? (decision === "release" ? "The job closes as delivered. No money moves." : "The job closes as not delivered. No money moves.")
    : decision === "release" ? (fee === null ? `All ${fmt(total, currency)} goes to ${payee.name}, less Pantara's fee, ${card ? "to their Stripe account" : "into their balance"}.` : `${fmt(price, currency)} goes to ${payee.name} ${card ? "to their Stripe account" : "into their balance"}; Pantara keeps its ${fmt(fee, currency)} fee.`)
    : decision === "refund" ? (card ? `All ${fmt(total, currency)} goes back to the card ${payer.name} paid with; Stripe returns it by itself.` : `All ${fmt(total, currency)} goes back to ${payer.name}; you then send it under Refunds to send.`)
    : shareOk ? (fee === null ? `${payee.name} gets ${fmt(minor!, currency)} less Pantara's fee; the other ${fmt(back, currency)} goes back to ${backTo}.` : `${payee.name} gets ${fmt(minor!, currency)} and Pantara keeps its ${fmt(total - minor! - back, currency)} fee on it; the other ${fmt(back, currency)} goes back to ${backTo}.`)
    : `Say ${possessive(payee.name)} share: more than nothing and less than the ${fmt(price, currency)} ${fee === null ? "held" : "price"}.`;
  return { shareOk, says };
}
