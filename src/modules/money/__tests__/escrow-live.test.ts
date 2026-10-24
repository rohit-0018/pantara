// Runs only with ESCROW_LIVE_TEST=true and the escrow and faucet configured: proves Pantara's acts and jobs against the deployed escrow on
// Arbitrum Sepolia, which no other test touches. The faucet wallet pays in, as a client's browser wallet would.
// `ESCROW_LIVE_TEST=true npx vitest run src/modules/money/__tests__/escrow-live.test.ts`
import { describe, it, expect, afterAll } from "vitest";
import { createPublicClient, createWalletClient, http, type Hex } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { arbitrumSepolia } from "viem/chains";
import { db } from "@/core/db/client";
import { env } from "@/core/env";
import { runOnce } from "@/core/jobs";
import { escrow, dealId, setChainForTests, useLiveChainForTests, ESCROW_ABI, ERC20_ABI } from "@/core/ports/chain";
import "../jobs";
import { post } from "@/modules/jobs/acts/post";
import { accept } from "@/modules/jobs/acts/accept";
import { deliver, confirm } from "@/modules/jobs/acts/move";
import { escrowTerms, escrowFunded } from "../acts/escrow";
import { addPayoutDestination } from "../acts/payouts";
import { holdForJob } from "../queries";
import type { EscrowShows } from "../ui/money/escrow-shows";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

const e = env();
const live = e.ESCROW_LIVE_TEST && !!e.ESCROW_CONTRACT && !!e.FAUCET_PRIVATE_KEY && e.ESCROW_CHAIN_ID === 421614;
const FREELANCER = "0xCd74F5abD1A1EA3023B940Ca7D016F224f05757D"; // the test freelancer wallet of contracts/README.md

afterAll(() => setChainForTests(null));

describe.skipIf(!live)("the USDC escrow, live on Arbitrum Sepolia", () => {
  it("a job paid in from a wallet is held on chain, its delivery starts the review clock, and both ticks pay the freelancer's wallet less the fee", { timeout: 180_000 }, async () => {
    useLiveChainForTests();
    const chain = escrow()!;
    const payer = privateKeyToAccount(e.FAUCET_PRIVATE_KEY as Hex);
    const pub = createPublicClient({ chain: arbitrumSepolia, transport: http(e.ESCROW_RPC_URL) });
    const wallet = createWalletClient({ account: payer, chain: arbitrumSepolia, transport: http(e.ESCROW_RPC_URL) });
    const token = e.ESCROW_TOKEN as Hex, contract = e.ESCROW_CONTRACT as Hex;

    await db().insertInto("fields").values([{ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }]).onConflict((oc) => oc.doNothing()).execute();
    const company = async () => {
      const p = await makePerson(); const co = await makeCompany(p.id);
      await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
      return { co, actor: await actorFor(p.id, co.id, "owner") };
    };
    const poster = await company(); const holder = await company();
    shows(await addPayoutDestination({ label: "Wallet", currency: "USDC", details: FREELANCER }, { actor: holder.actor }));
    const job = shows(await post({ title: "Live escrow check", description: "", fieldId: "PR", price: "1000", currency: "USDC", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "on_accept", kinds: ["usdc"], upfrontPct: 0 }, visibility: "public" }, { actor: poster.actor }));
    expect((await accept({ jobId: job.jobId }, { actor: holder.actor })).ok).toBe(true);
    const hold = (await holdForJob(job.jobId))!;

    // the wallet's side, as EscrowFund does it in the browser
    const t = shows(await escrowTerms({ holdId: hold.id, payer: payer.address }, { actor: poster.actor })) as EscrowShows;
    const terms = { ...t.terms, amount: BigInt(t.terms.amount), deliverBy: BigInt(t.terms.deliverBy), expiresAt: BigInt(t.terms.expiresAt) };
    expect(terms.amount).toBe(10_000_000n); // 10.00 USDC
    const approve = await wallet.writeContract({ address: token, abi: ERC20_ABI, functionName: "approve", args: [contract, terms.amount] });
    await pub.waitForTransactionReceipt({ hash: approve });
    const tx = await wallet.writeContract({ address: contract, abi: ESCROW_ABI, functionName: "fund", args: [terms, t.signature] });
    await pub.waitForTransactionReceipt({ hash: tx });
    expect((await escrowFunded({ holdId: hold.id, txHash: tx }, { actor: poster.actor })).ok).toBe(true);
    expect((await chain.deal(dealId(hold.id))).state).toBe("funded");

    await deliver({ jobId: job.jobId }, { actor: holder.actor });
    await runOnce(60_000, "live");
    expect((await chain.deal(dealId(hold.id))).reviewEndsAt).toBeGreaterThan(0n);

    const before = await pub.readContract({ address: token, abi: ERC20_ABI, functionName: "balanceOf", args: [FREELANCER] });
    await confirm({ jobId: job.jobId }, { actor: holder.actor });
    await confirm({ jobId: job.jobId }, { actor: poster.actor });
    await runOnce(60_000, "live");
    expect((await chain.deal(dealId(hold.id))).state).toBe("settled");
    const after = await pub.readContract({ address: token, abi: ERC20_ABI, functionName: "balanceOf", args: [FREELANCER] });
    expect(after - before).toBe(9_750_000n); // 10.00 less the 2.5% fee
    expect((await holdForJob(job.jobId))!.rail_release_ref).toMatch(/^0x[0-9a-f]{64}$/);
    expect((await db().selectFrom("jobs").select("state").where("id", "=", job.jobId).executeTakeFirstOrThrow()).state).toBe("paid");
  });
});
