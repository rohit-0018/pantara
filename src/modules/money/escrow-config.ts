// The escrow's public facts for the fund buttons (server only): null when USDC is the operator-confirmed rail (ADR-016).
import { escrow } from "@/core/ports/chain";
import type { EscrowConfig } from "./ui/money/escrow-shows";

export function escrowConfig(): EscrowConfig | null {
  const c = escrow()?.config();
  return c ? { chainId: c.chainId, contract: c.contract, token: c.token, explorer: c.explorer, testnet: c.testnet } : null;
}
