// The escrow contract's interface (contracts/src/PantaraEscrow.sol, ADR-016) and the ERC-20 calls around it. No server imports: the
// browser wallet (money/ui EscrowFund) and the chain port (ports/chain.ts) both read it.

export const ESCROW_ABI = [
  { type: "function", name: "fund", stateMutability: "nonpayable", inputs: [{ name: "t", type: "tuple", components: [
    { name: "id", type: "bytes32" }, { name: "payer", type: "address" }, { name: "payee", type: "address" }, { name: "amount", type: "uint128" },
    { name: "feeBps", type: "uint16" }, { name: "deliverBy", type: "uint64" }, { name: "expiresAt", type: "uint64" }] }, { name: "signature", type: "bytes" }], outputs: [] },
  { type: "function", name: "deals", stateMutability: "view", inputs: [{ name: "id", type: "bytes32" }], outputs: [
    { name: "payer", type: "address" }, { name: "deliverBy", type: "uint64" }, { name: "payee", type: "address" }, { name: "reviewEndsAt", type: "uint64" },
    { name: "amount", type: "uint128" }, { name: "feeBps", type: "uint16" }, { name: "state", type: "uint8" }] },
  { type: "function", name: "delivered", stateMutability: "nonpayable", inputs: [{ name: "id", type: "bytes32" }], outputs: [] },
  { type: "function", name: "dispute", stateMutability: "nonpayable", inputs: [{ name: "id", type: "bytes32" }], outputs: [] },
  { type: "function", name: "settle", stateMutability: "nonpayable", inputs: [{ name: "id", type: "bytes32" }, { name: "toPayee", type: "uint128" }], outputs: [] },
  { type: "event", name: "Funded", inputs: [{ name: "id", type: "bytes32", indexed: true }, { name: "payer", type: "address", indexed: true }, { name: "payee", type: "address", indexed: true },
    { name: "amount", type: "uint128", indexed: false }, { name: "feeBps", type: "uint16", indexed: false }, { name: "deliverBy", type: "uint64", indexed: false }] },
] as const;

export const ERC20_ABI = [
  { type: "function", name: "approve", stateMutability: "nonpayable", inputs: [{ name: "spender", type: "address" }, { name: "amount", type: "uint256" }], outputs: [{ type: "bool" }] },
  { type: "function", name: "allowance", stateMutability: "view", inputs: [{ name: "owner", type: "address" }, { name: "spender", type: "address" }], outputs: [{ type: "uint256" }] },
  { type: "function", name: "balanceOf", stateMutability: "view", inputs: [{ name: "a", type: "address" }], outputs: [{ type: "uint256" }] },
  { type: "function", name: "transfer", stateMutability: "nonpayable", inputs: [{ name: "to", type: "address" }, { name: "amount", type: "uint256" }], outputs: [{ type: "bool" }] },
] as const;

/** The EIP-712 domain the contract checks (name and version are in its constructor). */
export const TERMS_TYPES = { Terms: [
  { name: "id", type: "bytes32" }, { name: "payer", type: "address" }, { name: "payee", type: "address" }, { name: "amount", type: "uint128" },
  { name: "feeBps", type: "uint16" }, { name: "deliverBy", type: "uint64" }, { name: "expiresAt", type: "uint64" }] } as const;
