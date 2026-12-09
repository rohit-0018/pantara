// money.escrowTerms / money.escrowFunded — paying a USDC hold into the escrow from the payer's own wallet (ADR-016, design/08 §The USDC
// escrow contract). Pantara signs terms that fix the deal's two wallets and amount; the wallet funds; the hash is checked on chain.
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { sql } from "kysely";
import { openSecret, encrypt } from "@/core/secret";
import { fmt } from "@/core/money";
import { uuidv7 } from "@/core/ids";
import { emitEvent } from "@/core/events";
import { book, ACCOUNT } from "./ledger";
import { escrow, dealId, toUnits, walletAddress, type Terms } from "@/core/ports/chain";
import type { Tx } from "@/core/db/client";
import { EscrowTermsInput, EscrowFundedInput } from "../schema";
import { markHeld, payerChecked } from "./fund";

/** The contract caps the fee at 10%; a plan fee above it cannot be held there. */
const MAX_FEE_BPS = 1000;
/** If Pantara itself were gone, the payer could take back money for work never recorded delivered this long after the deadline. Pantara's
 *  own take-back (27 S-2) settles through the agent long before. */
const RECLAIM_AFTER_DAYS = 14;
const TERMS_GOOD_FOR_MS = 60 * 60_000;

/** The reference a hold funded in the escrow carries: the deal, never a transaction hash a later reorg could orphan. */
export const escrowRef = (holdId: string) => `escrow:${dealId(holdId)}`;
export const isEscrowRef = (ref: string | null | undefined) => !!ref?.startsWith("escrow:");

/** The company's USDC wallet: its newest live USDC payout destination, opened. */
export async function companyWallet(tx: Tx, companyId: string) {
  const rows = await tx.selectFrom("payout_destinations").select(["id", "rail_ref"]).where("company_id", "=", companyId).where("currency", "=", "USDC").where("removed_at", "is", null).orderBy("created_at", "desc").execute();
  for (const r of rows) { const a = walletAddress(openSecret(r.rail_ref) ?? ""); if (a) return { destinationId: r.id, address: a }; }
  return null;
}

async function payable(tx: Tx, holdId: string) {
  const h = await tx.selectFrom("holds").innerJoin("jobs", "jobs.id", "holds.job_id").selectAll("holds").select(["jobs.code", "jobs.deadline", "jobs.holder_company_id", "jobs.state as job_state"]).where("holds.id", "=", holdId).executeTakeFirst();
  if (!h) throw new Refused("No such hold.", "not-found");
  return h;
}

/** The escrow paid the wallets itself when it settled: the shares the release credited to the two companies' balances are recorded as
 *  payouts already settled to those wallets, so no balance shows money a second payout could send again. Once per hold. */
export async function paidToWallets(t: Tx, holdId: string, txRef: string, wallets: { payer: string; payee: string }) {
  const h = await t.selectFrom("holds").innerJoin("jobs", "jobs.id", "holds.job_id").selectAll("holds").select("jobs.code").where("holds.id", "=", holdId).executeTakeFirst();
  if (!h || !isEscrowRef(h.rail_ref) || !h.payee_company_id) return;
  if (await t.selectFrom("payouts").select("id").where("hold_id", "=", h.id).executeTakeFirst()) return;
  const payee = BigInt(h.payee_minor ?? 0), back = BigInt(h.amount) - payee - BigInt(h.fee_minor ?? 0);
  const toWallet = async (companyId: string, amount: bigint, address: string, label: string) => {
    if (amount <= 0n) return;
    await sql`select pg_advisory_xact_lock(hashtext(${companyId}))`.execute(t); // every debit of a company account takes its payout lock (24 L-20)
    const mine = await t.selectFrom("payout_destinations").select(["id", "rail_ref"]).where("company_id", "=", companyId).where("currency", "=", "USDC").execute();
    let destinationId = mine.find((d) => walletAddress(openSecret(d.rail_ref) ?? "") === walletAddress(address))?.id;
    if (!destinationId) {
      destinationId = uuidv7();
      await t.insertInto("payout_destinations").values({ id: destinationId, company_id: companyId, rail: "usdc", label, masked: `…${address.slice(-4)}`, rail_ref: encrypt(address), currency: "USDC" }).execute();
    }
    const id = uuidv7();
    await t.insertInto("payouts").values({ id, company_id: companyId, hold_id: h.id, amount, currency: h.currency, rail: "usdc", destination_id: destinationId, state: "settled", rail_ref: txRef }).execute();
    await book(t, `payout:${id}`, h.currency, [
      { account: ACCOUNT.company(companyId), companyId, amount: -amount, kind: "payout" },
      { account: ACCOUNT.external("usdc"), amount, kind: "payout" },
    ], { holdId: h.id, jobId: h.job_id });
    await emitEvent(t, null, { name: "payout.settled", subjectType: "company", subjectId: companyId, data: { payoutId: id, holdId: h.id, reference: txRef, wallet: address, escrow: true } });
  };
  await toWallet(h.payee_company_id, payee, wallets.payee, "USDC wallet");
  await toWallet(h.payer_company_id, back, wallets.payer, `The wallet that funded ${h.code}`); // a split's share goes back to the wallet that paid it in
}

export const escrowTerms = defineAct({
  name: "money.escrowTerms",
  input: EscrowTermsInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const chain = escrow();
    if (!chain) throw new Refused("USDC is not paid through the escrow on this host.", "escrow-off");
    const h = await payable(tx, input.holdId);
    may(actor, "job.poster", { companyId: h.payer_company_id });
    if (h.rail !== "usdc") throw new Refused("This job is not paid in USDC.", "not-usdc");
    if (h.state !== "pending") throw new Refused(h.state === "held" ? "It is already funded." : `That hold is ${h.state}.`, "not-pending");
    const id = dealId(h.id);
    // already paid in from a tab that closed before it said so: taken as held now, never funded twice
    const onChain = await chain.deal(id);
    if (onChain.state !== "none") {
      if (onChain.amount !== toUnits(BigInt(h.amount))) throw new Refused("A deposit for an earlier price of this job is in the escrow; an operator returns it. Ask support.", "amount-mismatch");
      const m = await markHeld(tx, h.id, escrowRef(h.id), emit, actor.personId);
      return did(m.already ? "It is already funded." : "It was already paid into the escrow; it now shows as held.", { href: "/money" });
    }
    await payerChecked(tx, actor.personId); // making new terms only: a deposit already on chain is recorded above whoever presses (review of #68)
    const payeeCompany = h.payee_company_id ?? h.holder_company_id;
    if (!payeeCompany) throw new Refused("It can be paid in once somebody takes the job: the escrow pays one named wallet.", "no-payee");
    const payee = await companyWallet(tx, payeeCompany);
    if (!payee) throw new Refused("The holder has not added a USDC wallet on their Money page yet, so there is nowhere to pay it to. They are told to add one.", "no-payee-wallet");
    const payer = walletAddress(input.payer);
    if (!payer) throw new Refused("That is not a wallet address.", "input");
    if (payer === payee.address) throw new Refused("The wallet paying in is the holder's own USDC wallet; pay from another one.", "same-wallet");
    if (h.fee_bps > MAX_FEE_BPS) throw new Refused(`The fee on this plan is above the escrow's 10% ceiling; an operator must change it before this can be held.`, "fee-too-high");
    const now = Date.now();
    const deadline = h.deadline ? new Date(h.deadline).getTime() : now;
    const terms: Terms = {
      id, payer, payee: payee.address, amount: toUnits(BigInt(h.amount)), feeBps: h.fee_bps,
      deliverBy: BigInt(Math.floor((Math.max(deadline, now) + RECLAIM_AFTER_DAYS * 86_400_000) / 1000)),
      expiresAt: BigInt(Math.floor((now + TERMS_GOOD_FOR_MS) / 1000)),
    };
    const signature = await chain.signTerms(terms);
    await emit({ name: "hold.escrow_terms", subjectType: "hold", subjectId: h.id, data: { code: h.code, deal: id, payer, payee: payee.address, amount: h.amount.toString() } });
    const c = chain.config()!;
    return did(`Approve ${fmt(h.amount, h.currency)} and fund the escrow in your wallet.`, { shows: {
      terms: { ...terms, amount: terms.amount.toString(), deliverBy: terms.deliverBy.toString(), expiresAt: terms.expiresAt.toString() },
      signature, contract: c.contract, token: c.token, chainId: c.chainId,
    } });
  },
});

export const escrowFunded = defineAct({
  name: "money.escrowFunded",
  input: EscrowFundedInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const chain = escrow();
    if (!chain) throw new Refused("USDC is not paid through the escrow on this host.", "escrow-off");
    const h = await payable(tx, input.holdId);
    may(actor, "job.poster", { companyId: h.payer_company_id });
    const id = dealId(h.id);
    // the hash is a claim; the receipt on chain is the proof: this contract, this deal, this amount
    const funded = await chain.fundedBy(input.txHash as `0x${string}`, id);
    if (!funded) throw new Refused("That transaction did not fund this job's escrow. If your wallet shows it pending, wait for it and press again.", "not-funded");
    if (funded.amount !== toUnits(BigInt(h.amount))) throw new Refused("The escrow holds a different amount from this job's price; an operator returns it. Ask support.", "amount-mismatch");
    const m = await markHeld(tx, h.id, escrowRef(h.id), emit, actor.personId);
    if (!m.already) await emit({ name: "hold.escrow_funded", subjectType: "hold", subjectId: h.id, data: { code: h.code, deal: id, txHash: input.txHash, payer: funded.payer, payee: funded.payee } });
    return did(m.already ? "It is already recorded as held." : m.released ? "Funded. Both sides had already confirmed the work, so it is released to the holder's wallet." : m.frozen ? "Funded and held in the escrow. The job is disputed, so it stays frozen until an operator decides." : "Funded and held in the escrow.", { href: "/money" });
  },
});
