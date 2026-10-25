// The escrow's public facts for the fund buttons (server only): null when USDC is the operator-confirmed rail (ADR-016).
import { escrow } from "@/core/ports/chain";
import type { EscrowConfig } from "./ui/money/escrow-shows";

/** A payment the payer sends themselves and then says is sent (0055): a transfer or USDC with its reference given. Not a card (seen as it is
 *  paid) and not USDC while the escrow is on (paid from the payer's own wallet, seen on chain): there is nothing to say for those. */
export function saysItIsSent(h: { rail: string; rail_ref: string | null }): boolean {
  return !!h.rail_ref && h.rail !== "stripe" && !(h.rail === "usdc" && !!escrow());
}

export function escrowConfig(): EscrowConfig | null {
  const c = escrow()?.config();
  return c ? { chainId: c.chainId, contract: c.contract, token: c.token, explorer: c.explorer, testnet: c.testnet } : null;
}
