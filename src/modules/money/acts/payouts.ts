// money.addPayoutDestination / removePayoutDestination / requestPayout / recordPayout — design/08 §Rails, review 13 C3, C4
import { notifyCompany } from "@/core/notify";
import { encrypt } from "@/core/secret";
import { sql } from "kysely";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { audit } from "@/core/audit";
import { uuidv7 } from "@/core/ids";
import { fmt } from "@/core/money";
import { AddDestinationInput, DestinationIdInput, RequestPayoutInput, RecordPayoutInput } from "../schema";
import { book, ACCOUNT } from "./ledger";
import { cryptoOffSays } from "@/core/rail-words";
import { releasePendingSql } from "../release-rule";

export const addPayoutDestination = defineAct({
  name: "money.addPayoutDestination",
  input: AddDestinationInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.money", null);
    const noCrypto = cryptoOffSays(input.currency); if (noCrypto) throw new Refused(noCrypto, "rail-off"); // 26 Q-5
    const id = uuidv7();
    const masked = input.details.length > 4 ? `…${input.details.slice(-4)}` : "…";
    const railName = input.currency === "USDC" ? "usdc" : input.rail; // a wallet is not a bank account: the operator and the ledger must see USDC
    await tx.insertInto("payout_destinations").values({ id, company_id: actor.companyId!, rail: railName, label: input.label, masked, rail_ref: encrypt(input.details), currency: input.currency }).execute();
    await emit({ name: "payout_destination.added", subjectType: "company", subjectId: actor.companyId!, data: { destinationId: id, rail: railName, currency: input.currency, masked } });
    return did(`${input.label} (${masked}) added for ${input.currency} payouts.`, { href: "/money", shows: { destinationId: id } });
  },
});

export const removePayoutDestination = defineAct({
  name: "money.removePayoutDestination",
  input: DestinationIdInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.money", null);
    // only a live destination of this company, and never one an open payout is still being paid to (26 Q-26)
    const open = await tx.selectFrom("payouts").select("id").where("destination_id", "=", input.destinationId).where("company_id", "=", actor.companyId!).where("state", "in", ["requested", "sent"]).limit(1).executeTakeFirst();
    if (open) throw new Refused("A payout to this destination is still on its way. Remove it once that payout has settled or failed.", "payout-open");
    const gone = await tx.updateTable("payout_destinations").set({ removed_at: new Date() }).where("id", "=", input.destinationId).where("company_id", "=", actor.companyId!).where("removed_at", "is", null).executeTakeFirst();
    if (!Number(gone.numUpdatedRows)) throw new Refused("No such destination on your account.", "not-found");
    await emit({ name: "payout_destination.removed", subjectType: "company", subjectId: actor.companyId!, data: { destinationId: input.destinationId } });
    return did("Destination removed.", { href: "/money" });
  },
});

export async function availableBalance(tx: Parameters<typeof book>[0], companyId: string, currency: string): Promise<bigint> {
  const r = await sql<{ bal: string }>`select coalesce(sum(amount), 0)::text as bal from ledger_entries where company_id = ${companyId} and currency = ${currency}`.execute(tx);
  const pending = await sql<{ bal: string }>`select coalesce(sum(amount), 0)::text as bal from payouts where company_id = ${companyId} and currency = ${currency} and state in ('requested', 'sent')`.execute(tx);
  // released by both ticks but not yet confirmed into the balance (manual/USDC): shown as "being confirmed", not yet payable (design/22 E8)
  const unconfirmed = await sql<{ bal: string }>`select coalesce(sum(payee_minor), 0)::text as bal from holds where payee_company_id = ${companyId} and currency = ${currency} and ${releasePendingSql("holds")}`.execute(tx);
  return BigInt(r.rows[0]?.bal ?? "0") - BigInt(pending.rows[0]?.bal ?? "0") - BigInt(unconfirmed.rows[0]?.bal ?? "0");
}

export const requestPayout = defineAct({
  name: "money.requestPayout",
  input: RequestPayoutInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.money", null);
    const dest = await tx.selectFrom("payout_destinations").selectAll().where("id", "=", input.destinationId).where("company_id", "=", actor.companyId!).where("removed_at", "is", null).executeTakeFirst();
    if (!dest) throw new Refused("No such destination on your account.", "not-found");
    if (dest.rail === "stripe") throw new Refused("Stripe pays that account by itself when a job is released. Choose a bank account.", "stripe-pays");
    if (input.amount <= 0n) throw new Refused("Say how much.", "input");
    await sql`select pg_advisory_xact_lock(hashtext(${actor.companyId!}))`.execute(tx); // two requests at once cannot both pass the balance check
    const available = await availableBalance(tx, actor.companyId!, dest.currency);
    // below zero after a chargeback the company owes it: said so, and nothing pays out until the balance is back above zero (27 M-7)
    if (available < 0n) throw new Refused(`You owe ${fmt(-available, dest.currency)} after a chargeback. Payouts in ${dest.currency} start again once your balance is back above zero; work paid to you clears it first.`, "owes");
    if (input.amount > available) throw new Refused(`Only ${fmt(available, dest.currency)} is available in ${dest.currency}; a ${dest.currency} destination pays out only ${dest.currency} (no conversion).`, "insufficient");
    const id = uuidv7();
    await tx.insertInto("payouts").values({ id, company_id: actor.companyId!, amount: input.amount, currency: dest.currency, rail: dest.rail, destination_id: dest.id }).execute();
    await emit({ name: "payout.requested", subjectType: "company", subjectId: actor.companyId!, data: { payoutId: id, amount: input.amount.toString(), currency: dest.currency, rail: dest.rail } });
    return did(`${fmt(input.amount, dest.currency)} requested to ${dest.label}.`, { href: "/money", shows: { payoutId: id } });
  },
});

const PAYOUT_NEXT: Record<string, string[]> = { requested: ["sent", "settled", "failed"], sent: ["settled", "failed"] };

export const recordPayout = defineAct({
  name: "money.recordPayout",
  input: RecordPayoutInput,
  requires: "operator",
  async run({ input, actor, tx, emit }) {
    may(actor, "operator", null);
    const p = await tx.selectFrom("payouts").selectAll().where("id", "=", input.payoutId).forUpdate().executeTakeFirst();
    if (!p) throw new Refused("No such payout.", "not-found");
    if (p.state === "settled" || p.state === "failed") throw new Refused(`That payout is already ${p.state}.`, "already-decided");
    // forward only: a sent payout is not sent again over its reference. Requested → settled stays, the one step a bank transfer takes (24 L-20)
    if (!PAYOUT_NEXT[p.state]?.includes(input.state)) throw new Refused(`That payout is already ${p.state}${p.rail_ref ? ` with reference ${p.rail_ref}` : ""}; it can only be marked ${PAYOUT_NEXT[p.state]?.join(" or ") ?? "nothing"} now.`, "bad-transition");
    // nothing leaves for a company that owes after a chargeback: a request made before the chargeback waits too (27 M-9, I14). A sent
    // payout already left, so marking it settled stays allowed; the payout counts as pending in availableBalance, so 0 means fully covered
    if (p.state === "requested" && input.state !== "failed") {
      await sql`select pg_advisory_xact_lock(hashtext(${p.company_id}))`.execute(tx);
      const available = await availableBalance(tx, p.company_id, p.currency);
      if (available < 0n) throw new Refused(`This company owes ${fmt(-available, p.currency)} after a chargeback, so this payout cannot be sent. Mark it failed, or wait until its balance is back above zero.`, "owes");
    }
    await tx.updateTable("payouts").set({ state: input.state, rail_ref: input.reference, error: input.state === "failed" ? input.reference : null }).where("id", "=", p.id).execute();
    if (input.state === "settled") {
      await sql`select pg_advisory_xact_lock(hashtext(${p.company_id}))`.execute(tx); // every debit of a company account takes the payout lock (24 L-20)
      await book(tx, `payout:${p.id}`, p.currency, [
        { account: ACCOUNT.company(p.company_id), companyId: p.company_id, amount: -BigInt(p.amount), kind: "payout" },
        { account: ACCOUNT.external(p.rail), amount: BigInt(p.amount), kind: "payout" },
      ], { holdId: p.hold_id });
    }
    await audit(tx, actor, "money.recordPayout", "payout", p.id, input.reference, { state: input.state, amount: p.amount.toString() });
    const ev = await emit({ name: `payout.${input.state}`, subjectType: "company", subjectId: p.company_id, data: { payoutId: p.id, reference: input.reference } });
    // plain sentences, never the raw state word; a failure says the money stays on the balance (26 N-19)
    const amount = fmt(p.amount, p.currency);
    const said = input.state === "settled" ? { title: `Your payout of ${amount} was paid out`, body: `Reference ${input.reference}.` }
      : input.state === "failed" ? { title: `Your payout of ${amount} did not go through`, body: `${input.reference.replace(/[.!?]+$/, "")}. The money stays on your balance; check your payout details and ask again.` }
      : { title: `Your payout of ${amount} was sent`, body: `Reference ${input.reference}. It reaches your account on the bank's or the network's own time.` };
    await notifyCompany(tx, p.company_id, { category: "money", kind: `payout.${input.state}`, ...said, href: "/money?tab=payouts#payouts", eventId: ev.id });
    return did(`Payout ${input.state}.`, { href: "/ops/money" });
  },
});
