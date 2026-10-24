// What money.escrowTerms hands the wallet, as it crosses to the browser (bigints as strings).
export type EscrowShows = {
  terms: { id: `0x${string}`; payer: `0x${string}`; payee: `0x${string}`; amount: string; feeBps: number; deliverBy: string; expiresAt: string };
  signature: `0x${string}`;
  contract: `0x${string}`;
  token: `0x${string}`;
  chainId: number;
};

/** The public facts the wallet needs, read on the server and passed down as props. */
export type EscrowConfig = { chainId: number; contract: `0x${string}`; token: `0x${string}`; explorer: string; testnet: boolean };
