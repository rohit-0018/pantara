// The USDC escrow in every money flow (ADR-016, design/08 §The USDC escrow contract), against a fake chain that keeps deals as the
// contract does. The contract itself is proven in contracts/test (Foundry); here, that Pantara drives it right.
import { describe, it, expect, afterEach } from "vitest";
import { db, tx } from "@/core/db/client";
import { runOnce, enqueue } from "@/core/jobs";
import { setChainForTests, dealId, type EscrowChain, type Deal, type DealState, type Terms } from "@/core/ports/chain";
import "../jobs";
import { post } from "@/modules/jobs/acts/post";

import { handBack, deliver, confirm, dispute, proposeHandOn } from "@/modules/jobs/acts/move";
import { fundHold, markSent } from "../acts/fund";
import { saysItIsSent } from "../escrow-config";
import { escrowTerms, escrowFunded } from "../acts/escrow";
import { decideDispute } from "../acts/settle";
import { addPayoutDestination, availableBalance } from "../acts/payouts";
import { ledgerBalanced } from "../acts/ledger";
import { holdForJob } from "../queries";
import type { EscrowShows } from "../ui/money/escrow-shows";
import { actorFor, makeCompany, makePerson, shows, acceptNow } from "../../../../tests/setup/helpers";
import type { Actor } from "@/core/session";

const HOLDER_WALLET = "0x1111111111111111111111111111111111111111";
const PAYER_WALLET = "0x2222222222222222222222222222222222222222";
const ZERO = "0x0000000000000000000000000000000000000000" as const;

/** The contract as Pantara sees it: deals by id, funding receipts by hash, one settlement per deal, `already` on a retry. */
function fakeEscrow() {
  const deals = new Map<string, Deal>();
  const receipts = new Map<string, { id: string; payer: `0x${string}`; payee: `0x${string}`; amount: bigint }>();
  const signed: Terms[] = []; const sent: string[] = []; const settled: { id: string; toPayee: bigint }[] = [];
  let n = 0;
  const hash = () => `0x${(++n).toString(16).padStart(64, "0")}` as `0x${string}`;
  const move = (id: `0x${string}`, from: DealState[], to: DealState, what: string) => {
    const d = deals.get(id);
    if (!d || !from.includes(d.state)) return { already: d?.state ?? ("none" as const) };
    d.state = to; sent.push(what); return { hash: hash() };
  };
  const chain: EscrowChain = {
    config: () => ({ chainId: 421614, contract: "0x00000000000000000000000000000000000000e5", token: "0x00000000000000000000000000000000000000c0", explorer: "https://sepolia.arbiscan.io", rpcUrl: "http://chain.invalid", testnet: true }),
    async signTerms(t) { signed.push(t); return "0x5151"; },
    async deal(id) { return deals.get(id) ?? { state: "none", payer: ZERO, payee: ZERO, amount: 0n, reviewEndsAt: 0n }; },
    async fundedBy(tx, id) { const r = receipts.get(tx); return r && r.id === id ? r : null; },
    async delivered(id) { return move(id, ["funded"], "funded", "delivered"); },
    async dispute(id) { return move(id, ["funded"], "disputed", "dispute"); },
    async settle(id, toPayee) { const r = move(id, ["funded", "disputed"], "settled", "settle"); if ("hash" in r) settled.push({ id, toPayee }); return r; },
  };
  /** The payer's wallet: funds the deal the signed terms describe, and returns the transaction hash. */
  const fund = (t: EscrowShows["terms"]) => {
    deals.set(t.id, { state: "funded", payer: t.payer, payee: t.payee, amount: BigInt(t.amount), reviewEndsAt: 0n });
    const h = hash(); receipts.set(h, { id: t.id, payer: t.payer, payee: t.payee, amount: BigInt(t.amount) }); return h;
  };
  return { chain, deals, signed, sent, settled, fund, hash };
}

const tomorrow = () => new Date(Date.now() + 86400_000);
async function company() {
  const p = await makePerson();
  const co = await makeCompany(p.id, { plan: "house" });
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
async function fields() {
  await db().insertInto("fields").values([{ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }]).onConflict((oc) => oc.doNothing()).execute();
}
/** A USDC job of 1,500.00, taken by a holder whose USDC wallet is on its Money page. */
async function usdcJob(withWallet = true) {
  await fields();
  const poster = await company(); const holder = await company();
  if (withWallet) shows(await addPayoutDestination({ label: "Wallet", currency: "USDC", details: HOLDER_WALLET }, { actor: holder.actor }));
  const out = shows(await post({ title: "Index the bridge", description: "", fieldId: "PR", price: "150000", currency: "USDC", deadline: tomorrow(), criteria: [{ text: "Done" }], paymentTerms: { hold: "on_accept", kinds: ["usdc"], upfrontPct: 0 }, visibility: "public" }, { actor: poster.actor }));
  const a = await acceptNow({ jobId: out.jobId }, { actor: holder.actor });
  if (!a.ok) throw new Error(a.says);
  const hold = (await holdForJob(out.jobId))!;
  return { poster, holder, jobId: out.jobId, code: out.code, hold };
}
async function fundIt(f: ReturnType<typeof fakeEscrow>, holdId: string, poster: Actor) {
  const t = shows(await escrowTerms({ holdId, payer: PAYER_WALLET }, { actor: poster })) as EscrowShows;
  const tx = f.fund(t.terms);
  expect((await escrowFunded({ holdId, txHash: tx }, { actor: poster })).ok).toBe(true);
  return { terms: t, tx };
}
const balanced = async () => { const b = await ledgerBalanced(db()); expect(b.offending).toEqual([]); };
const payoutsFor = (holdId: string) => db().selectFrom("payouts").innerJoin("payout_destinations", "payout_destinations.id", "payouts.destination_id").select(["payouts.company_id", "payouts.amount", "payouts.state", "payouts.rail_ref", "payout_destinations.masked"]).where("payouts.hold_id", "=", holdId).orderBy("payouts.amount", "desc").execute().then((rows) => rows.map((r) => ({ ...r, amount: BigInt(r.amount) })));

afterEach(() => setChainForTests(null));

describe("the payer's identity check on the escrow (Take-Rate §8; review of #68)", () => {
  it("no new terms for a person who has not passed it; a deposit already on chain is still recorded whoever presses", async () => {
    // @spec §Money · Take-Rate 8 one verified identity per person before money moves
    const f = fakeEscrow(); setChainForTests({ escrow: f.chain });
    const { poster, jobId, hold } = await usdcJob();
    const q = await makePerson();
    const colleague = await actorFor(q.id, poster.co.id, "manager");
    expect(await escrowTerms({ holdId: hold.id, payer: PAYER_WALLET }, { actor: colleague })).toMatchObject({ ok: false, code: "identity" });
    const t = shows(await escrowTerms({ holdId: hold.id, payer: PAYER_WALLET }, { actor: poster.actor })) as EscrowShows;
    f.fund(t.terms); // paid in from a tab that closed before it said so
    expect(await escrowTerms({ holdId: hold.id, payer: PAYER_WALLET }, { actor: colleague })).toMatchObject({ ok: true, says: "It was already paid into the escrow; it now shows as held." });
    expect((await holdForJob(jobId))!.state).toBe("held");
  });
});

describe("the USDC escrow in the money flow (ADR-016)", () => {
  it("funded from the payer's wallet on terms naming both wallets; the hash is checked on chain; both ticks settle to the holder's wallet, recorded as a payout", async () => {
    // SCOPE p4 "Held funds", "Crypto payments"; design/08 §The USDC escrow contract
    const f = fakeEscrow(); setChainForTests({ escrow: f.chain });
    const { poster, holder, jobId, hold } = await usdcJob();
    expect(await fundHold({ holdId: hold.id }, { actor: poster.actor })).toMatchObject({ ok: false, code: "use-wallet" });
    // a memo given before the escrow was on is still not "sent" by word: the wallet pays it and the chain shows it (review #8)
    await db().updateTable("holds").set({ rail_ref: "MEMO-OLD" }).where("id", "=", hold.id).execute();
    expect(await markSent({ holdId: hold.id }, { actor: poster.actor })).toMatchObject({ ok: false, code: "use-wallet" });
    expect(saysItIsSent({ rail: "usdc", rail_ref: "MEMO-OLD" })).toBe(false);
    expect(saysItIsSent({ rail: "manual", rail_ref: "PT-1" })).toBe(true);
    await db().updateTable("holds").set({ rail_ref: null }).where("id", "=", hold.id).execute();

    const { terms, tx: fundingTx } = await fundIt(f, hold.id, poster.actor);
    expect(terms.terms).toMatchObject({ id: dealId(hold.id), payer: PAYER_WALLET, payee: HOLDER_WALLET, amount: "1500000000", feeBps: 250 });
    expect(terms).toMatchObject({ signature: "0x5151", chainId: 421614 });
    expect(await holdForJob(jobId)).toMatchObject({ state: "held", rail_ref: `escrow:${dealId(hold.id)}` });
    expect((await escrowFunded({ holdId: hold.id, txHash: fundingTx }, { actor: poster.actor }))).toMatchObject({ ok: true, says: "It is already recorded as held." });

    await deliver({ jobId }, { actor: holder.actor });
    await runOnce(10_000, "test");
    expect(f.sent).toEqual(["delivered"]); // the review clock started on chain

    await confirm({ jobId }, { actor: holder.actor });
    await confirm({ jobId }, { actor: poster.actor });
    await runOnce(10_000, "test");
    expect(f.settled).toEqual([{ id: dealId(hold.id), toPayee: 1_500_000_000n }]); // the whole price; the contract takes the fee from it
    const after = (await holdForJob(jobId))!;
    expect(after.rail_release_ref).toMatch(/^0x/);
    expect((await db().selectFrom("jobs").select("state").where("id", "=", jobId).executeTakeFirstOrThrow()).state).toBe("paid");
    // paid to the wallet by the escrow itself: on the balance and out again, so nothing is left to pay out twice
    expect(await payoutsFor(hold.id)).toEqual([{ company_id: holder.co.id, amount: 146250n, state: "settled", rail_ref: after.rail_release_ref, masked: "…1111" }]);
    expect(await tx((t) => availableBalance(t, holder.co.id, "USDC"))).toBe(0n);
    await balanced();
  });

  it("refuses: the escrow off, another company, a holder with no USDC wallet, the holder's own wallet paying, a hash that funded nothing, a deposit of another amount", async () => {
    const off = await usdcJob();
    expect(await escrowTerms({ holdId: off.hold.id, payer: PAYER_WALLET }, { actor: off.poster.actor })).toMatchObject({ ok: false, code: "escrow-off" });

    const f = fakeEscrow(); setChainForTests({ escrow: f.chain });
    const { poster, holder, hold } = await usdcJob();
    expect((await escrowTerms({ holdId: hold.id, payer: PAYER_WALLET }, { actor: holder.actor })).ok).toBe(false); // not the poster
    expect(await escrowTerms({ holdId: hold.id, payer: HOLDER_WALLET }, { actor: poster.actor })).toMatchObject({ ok: false, code: "same-wallet" });
    expect(await escrowFunded({ holdId: hold.id, txHash: f.hash() }, { actor: poster.actor })).toMatchObject({ ok: false, code: "not-funded" });

    const bare = await usdcJob(false);
    expect(await escrowTerms({ holdId: bare.hold.id, payer: PAYER_WALLET }, { actor: bare.poster.actor })).toMatchObject({ ok: false, code: "no-payee-wallet" });

    const t = shows(await escrowTerms({ holdId: hold.id, payer: PAYER_WALLET }, { actor: poster.actor })) as EscrowShows;
    const tx = f.fund({ ...t.terms, amount: "1000000000" }); // a deposit for an earlier price
    expect(await escrowFunded({ holdId: hold.id, txHash: tx }, { actor: poster.actor })).toMatchObject({ ok: false, code: "amount-mismatch" });
    expect((await holdForJob(hold.job_id))!.state).toBe("pending");
  });

  it("a hand-back settles the whole deal back to the payer, no fee; a hand-on is refused while the deal is held", async () => {
    const f = fakeEscrow(); setChainForTests({ escrow: f.chain });
    const { poster, holder, jobId, hold } = await usdcJob();
    await fundIt(f, hold.id, poster.actor);
    const third = await company();
    expect(await proposeHandOn({ jobId, toCompanyId: third.co.id, reason: "Out of capacity" }, { actor: holder.actor })).toMatchObject({ ok: false, code: "escrow-held" });

    expect((await handBack({ jobId, reason: "Overcommitted" }, { actor: holder.actor })).ok).toBe(true);
    await runOnce(10_000, "test");
    expect(f.settled).toEqual([{ id: dealId(hold.id), toPayee: 0n }]);
    expect(await holdForJob(jobId)).toMatchObject({ state: "refunded" });
    expect((await holdForJob(jobId))!.rail_release_ref).toMatch(/^0x/);
    expect(await payoutsFor(hold.id)).toEqual([]); // a refund never touched a balance
    await balanced();
  });

  it("a dispute freezes the deal on chain; an operator's split settles the share to the holder's wallet and the rest to the wallet that paid", async () => {
    const f = fakeEscrow(); setChainForTests({ escrow: f.chain });
    const { poster, holder, jobId, hold } = await usdcJob();
    await fundIt(f, hold.id, poster.actor);
    await deliver({ jobId }, { actor: holder.actor });
    await dispute({ jobId, reason: "Half the events are missing" }, { actor: poster.actor });
    await runOnce(10_000, "test");
    expect(f.sent).toEqual(["delivered", "dispute"]);
    expect(f.deals.get(dealId(hold.id))!.state).toBe("disputed");

    const op = await actorFor((await makePerson({ operator: true })).id);
    expect((await decideDispute({ holdId: hold.id, decision: "split", payeeMinor: "90000", reason: "Half the work stands" }, { actor: op })).ok).toBe(true);
    await runOnce(10_000, "test");
    expect(f.settled).toEqual([{ id: dealId(hold.id), toPayee: 900_000_000n }]);
    // 900.00 less 2.5% to the holder's wallet; 600.00 back to the wallet that funded it, a destination made for it
    expect((await payoutsFor(hold.id)).map((p) => [p.company_id, p.amount, p.masked])).toEqual([[holder.co.id, 87750n, "…1111"], [poster.co.id, 60000n, "…2222"]]);
    expect(await tx((t) => availableBalance(t, poster.co.id, "USDC"))).toBe(0n);
    await balanced();
  });

  it("the watcher takes a deal funded from a closed tab as held, and raises one settled on chain while Pantara still holds it", async () => {
    const f = fakeEscrow(); setChainForTests({ escrow: f.chain });
    const { poster, jobId, hold } = await usdcJob();
    const t = shows(await escrowTerms({ holdId: hold.id, payer: PAYER_WALLET }, { actor: poster.actor })) as EscrowShows;
    f.fund(t.terms); // the wallet funded it; the tab closed before telling Pantara
    await enqueue("money.escrowWatch"); await runOnce(10_000, "test");
    expect(await holdForJob(jobId)).toMatchObject({ state: "held", rail_ref: `escrow:${dealId(hold.id)}` });

    f.deals.get(dealId(hold.id))!.state = "released"; // the payer released it from their wallet, outside Pantara
    await enqueue("money.escrowWatch"); await runOnce(10_000, "test");
    await enqueue("money.escrowWatch"); await runOnce(10_000, "test");
    const faults = await db().selectFrom("faults").select("message").where("route", "=", "job:money.escrowWatch").execute();
    expect(faults).toHaveLength(1); // raised once, not every minute
    expect(faults[0]!.message).toContain("released on chain but still held in Pantara");
  });

  it("a USDC payout destination is a wallet address, since the escrow pays it directly", async () => {
    const me = await company();
    expect(await addPayoutDestination({ label: "Wallet", currency: "USDC", details: "my wallet" }, { actor: me.actor })).toMatchObject({ ok: false, code: "input", field: "details" });
    expect((await addPayoutDestination({ label: "Bank", currency: "GBP", details: "12-34-56 12345678" }, { actor: me.actor })).ok).toBe(true);
  });
});
