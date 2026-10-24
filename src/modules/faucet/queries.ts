// What the faucet page shows: whether it is open, what a claim sends, and what is left to give (read from the chain, no DB).
import { env } from "@/core/env";
import { faucet, escrow, ethOf } from "@/core/ports/chain";

export type FaucetInfo = { open: false } | { open: true; usdc: number; eth: string; leftUsdc: bigint; leftEth: bigint; token: string; chainId: number; explorer: string; from: string; escrowOn: boolean };

export async function faucetInfo(): Promise<FaucetInfo> {
  const f = faucet();
  if (!f) return { open: false };
  const e = env();
  const b = await f.balances().catch(() => null);
  if (!b) return { open: false };
  return { open: true, usdc: e.FAUCET_USDC, eth: e.FAUCET_ETH, leftUsdc: b.usdc, leftEth: b.eth, token: e.ESCROW_TOKEN!, chainId: e.ESCROW_CHAIN_ID, explorer: e.ESCROW_EXPLORER, from: f.address(), escrowOn: !!escrow() };
}

/** Claims a full faucet still covers: the ETH for two claims' fees is kept back so the faucet can always send. */
export function claimsLeft(i: Extract<FaucetInfo, { open: true }>): number {
  const byUsdc = i.leftUsdc / (BigInt(i.usdc) * 1_000_000n);
  const byEth = i.leftEth / ethOf(i.eth);
  return Number(byUsdc < byEth ? byUsdc : byEth);
}
