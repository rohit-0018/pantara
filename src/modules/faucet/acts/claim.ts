// faucet.claim — test USDC and a little test ETH for anyone trying the escrow on Arbitrum Sepolia (ADR-016). Signed out, so it is gated
// twice: one claim a day per address (the act's gate) and three a day per network address (checked before anything is sent).
import { z } from "zod";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { within } from "@/core/rate";
import { env } from "@/core/env";
import { uuidv7 } from "@/core/ids";
import { faucet, ethOf, walletAddress } from "@/core/ports/chain";
import { ClaimInput } from "../schema";

type Sent = { ethTx: string; usdcTx: string };

export const claim = defineAct({
  name: "faucet.claim",
  // `sent` is filled by prepare alone: whatever a caller passes in its place is dropped here
  input: ClaimInput.extend({ sent: z.unknown().transform((): Sent | undefined => undefined) }),
  requires: "none",
  rate: { gate: "faucet.address", subject: (i) => i.address.toLowerCase() },
  // the transfers take seconds on chain: sent here, before the transaction opens, so no pooled connection waits on them (28 K-2)
  async prepare(input) {
    const f = faucet();
    if (!f) throw new Refused("The faucet is closed on this host.", "faucet-off");
    const to = walletAddress(input.address);
    if (!to) throw new Refused("That is not a wallet address.", "input");
    if (input.ip) { const v = await within("faucet.ip", input.ip); if (!v.ok) throw new Refused(v.says, "rate-limited"); }
    const e = env();
    const usdc = BigInt(e.FAUCET_USDC) * 1_000_000n, eth = ethOf(e.FAUCET_ETH);
    const left = await f.balances();
    if (left.usdc < usdc || left.eth < eth * 2n) throw new Refused("The faucet has run dry. Ask the Pantara team to top it up.", "faucet-empty");
    const sent = await f.send(to, eth, usdc);
    return { ...input, address: to, sent };
  },
  async run({ input, emit }) {
    const e = env();
    if (!input.sent) throw new Refused("Nothing was sent.", "faucet-off");
    await emit({ name: "faucet.claimed", subjectType: "faucet", subjectId: uuidv7(), data: { address: input.address, usdc: e.FAUCET_USDC, eth: e.FAUCET_ETH, ...input.sent } });
    return did(`Sent ${e.FAUCET_USDC.toLocaleString("en-GB")} test USDC and ${e.FAUCET_ETH} test ETH to ${input.address.slice(0, 6)}…${input.address.slice(-4)}. They arrive within seconds.`, { shows: input.sent });
  },
});
