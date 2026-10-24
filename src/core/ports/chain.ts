// Chain port: the USDC escrow on Arbitrum (ADR-016, contracts/src/PantaraEscrow.sol) and the testnet faucet. The money rail (rail.ts)
// and the faucet call this; tests swap in a fake (setChainForTests), as they do the rail. Amounts cross here: Pantara counts cents,
// USDC on chain has 6 decimals.
import { createPublicClient, createWalletClient, http, keccak256, stringToBytes, parseEventLogs, parseEther, isAddress, getAddress, type Hex, type Address } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { arbitrum, arbitrumSepolia } from "viem/chains";
import { env } from "../env";
import { ESCROW_ABI, ERC20_ABI, TERMS_TYPES } from "../escrow-abi";
export { ESCROW_ABI, ERC20_ABI, TERMS_TYPES };

export const CENT_UNITS = 10_000n; // base units of USDC in one cent
export const toUnits = (minor: bigint) => minor * CENT_UNITS;
export const toMinor = (units: bigint) => units / CENT_UNITS;

export type Terms = { id: Hex; payer: Address; payee: Address; amount: bigint; feeBps: number; deliverBy: bigint; expiresAt: bigint };
export type DealState = "none" | "funded" | "disputed" | "released" | "refunded" | "settled";
export type Deal = { state: DealState; payer: Address; payee: Address; amount: bigint; reviewEndsAt: bigint };
export type Sent = { hash: Hex } | { already: DealState };

export interface EscrowChain {
  /** The public facts a browser wallet needs; null when the escrow is off. */
  config(): { chainId: number; contract: Address; token: Address; explorer: string; rpcUrl: string; testnet: boolean } | null;
  signTerms(t: Terms): Promise<Hex>;
  deal(id: Hex): Promise<Deal>;
  /** The Funded event this transaction emitted for this deal, or null: a hash is checked on chain, never taken on trust. */
  fundedBy(txHash: Hex, id: Hex): Promise<{ payer: Address; payee: Address; amount: bigint } | null>;
  delivered(id: Hex): Promise<Sent>;
  dispute(id: Hex): Promise<Sent>;
  settle(id: Hex, toPayee: bigint): Promise<Sent>;
}

export interface Faucet {
  address(): Address;
  balances(): Promise<{ eth: bigint; usdc: bigint }>;
  send(to: Address, eth: bigint, usdc: bigint): Promise<{ ethTx: Hex; usdcTx: Hex }>;
}

const STATES: DealState[] = ["none", "funded", "disputed", "released", "refunded", "settled"];
/** One deal per hold, named by the hold's id. */
export const dealId = (holdId: string): Hex => keccak256(stringToBytes(`pantara-hold:${holdId}`));
export const walletAddress = (s: string): Address | null => (isAddress(s.trim()) ? getAddress(s.trim()) : null);

const chainOf = () => (env().ESCROW_CHAIN_ID === 42161 ? arbitrum : arbitrumSepolia);
const publicClient = () => createPublicClient({ chain: chainOf(), transport: http(env().ESCROW_RPC_URL) });

/** One transaction at a time per key: two jobs sending at once would take the same nonce and one would be dropped. */
const queues = new Map<string, Promise<unknown>>();
function serial<T>(key: string, f: () => Promise<T>): Promise<T> {
  const run = (queues.get(key) ?? Promise.resolve()).then(f, f);
  queues.set(key, run.catch(() => undefined));
  return run;
}

function liveEscrow(): EscrowChain {
  const e = env();
  const contract = e.ESCROW_CONTRACT as Address, token = e.ESCROW_TOKEN as Address;
  const agent = privateKeyToAccount(e.ESCROW_AGENT_KEY as Hex);
  const pub = publicClient();
  const wallet = createWalletClient({ account: agent, chain: chainOf(), transport: http(e.ESCROW_RPC_URL) });
  const deal = async (id: Hex): Promise<Deal> => {
    const [payer, , payee, reviewEndsAt, amount, , state] = await pub.readContract({ address: contract, abi: ESCROW_ABI, functionName: "deals", args: [id] });
    return { state: STATES[state] ?? "none", payer, payee, amount, reviewEndsAt };
  };
  // read first, then send: a deal already past this step answers `already` instead of a reverted transaction
  const send = (id: Hex, allowed: DealState[], write: (nonce: number) => Promise<Hex>) => serial(agent.address, async (): Promise<Sent> => {
    const d = await deal(id);
    if (!allowed.includes(d.state)) return { already: d.state };
    const hash = await write(await pub.getTransactionCount({ address: agent.address, blockTag: "pending" })); // counted here, not left to a lagging endpoint
    const r = await pub.waitForTransactionReceipt({ hash });
    if (r.status !== "success") throw new Error(`escrow transaction ${hash} reverted`);
    return { hash };
  });
  return {
    config: () => ({ chainId: e.ESCROW_CHAIN_ID, contract, token, explorer: e.ESCROW_EXPLORER, rpcUrl: e.ESCROW_RPC_URL, testnet: e.ESCROW_CHAIN_ID !== 42161 }),
    signTerms: (t) => agent.signTypedData({ domain: { name: "PantaraEscrow", version: "2", chainId: e.ESCROW_CHAIN_ID, verifyingContract: contract }, types: TERMS_TYPES, primaryType: "Terms", message: t }),
    deal,
    async fundedBy(txHash, id) {
      const r = await pub.getTransactionReceipt({ hash: txHash }).catch(() => null);
      if (!r || r.status !== "success") return null;
      const ev = parseEventLogs({ abi: ESCROW_ABI, logs: r.logs.filter((l) => l.address.toLowerCase() === contract.toLowerCase()), eventName: "Funded" }).find((l) => l.args.id === id);
      return ev ? { payer: ev.args.payer, payee: ev.args.payee, amount: ev.args.amount } : null;
    },
    delivered: (id) => send(id, ["funded"], (nonce) => wallet.writeContract({ address: contract, abi: ESCROW_ABI, functionName: "delivered", args: [id], nonce })),
    dispute: (id) => send(id, ["funded"], (nonce) => wallet.writeContract({ address: contract, abi: ESCROW_ABI, functionName: "dispute", args: [id], nonce })),
    settle: (id, toPayee) => send(id, ["funded", "disputed"], (nonce) => wallet.writeContract({ address: contract, abi: ESCROW_ABI, functionName: "settle", args: [id, toPayee], nonce })),
  };
}

function liveFaucet(): Faucet {
  const e = env();
  const me = privateKeyToAccount(e.FAUCET_PRIVATE_KEY as Hex);
  const pub = publicClient();
  const wallet = createWalletClient({ account: me, chain: chainOf(), transport: http(e.ESCROW_RPC_URL) });
  const token = e.ESCROW_TOKEN as Address;
  return {
    address: () => me.address,
    async balances() {
      const [eth, usdc] = await Promise.all([pub.getBalance({ address: me.address }), pub.readContract({ address: token, abi: ERC20_ABI, functionName: "balanceOf", args: [me.address] })]);
      return { eth, usdc };
    },
    send: (to, eth, usdc) => serial(me.address, async () => {
      // both numbered from one count: a public endpoint asked again a moment later may not count the first yet, and the second
      // went out with the same nonce and was refused (fault PT-CGRS85, the first live claim)
      const nonce = await pub.getTransactionCount({ address: me.address, blockTag: "pending" });
      const usdcTx = await wallet.writeContract({ address: token, abi: ERC20_ABI, functionName: "transfer", args: [to, usdc], nonce });
      const ethTx = await wallet.sendTransaction({ to, value: eth, nonce: nonce + 1 });
      const [a, b] = await Promise.all([pub.waitForTransactionReceipt({ hash: usdcTx }), pub.waitForTransactionReceipt({ hash: ethTx })]);
      if (a.status !== "success" || b.status !== "success") throw new Error(`faucet transfer reverted (${usdcTx}, ${ethTx})`);
      return { ethTx, usdcTx };
    }),
  };
}

let escrowOverride: EscrowChain | null | undefined;
let faucetOverride: Faucet | null | undefined;
/** Tests only: what is not passed is off, never the live chain (tests never touch a network). */
export function setChainForTests(c: { escrow?: EscrowChain | null; faucet?: Faucet | null } | null) {
  escrowOverride = c?.escrow ?? null;
  faucetOverride = c?.faucet ?? null;
}

/** The live-chain test only (ESCROW_LIVE_TEST): the escrow and faucet the environment names, not the offline default. */
export function useLiveChainForTests() { escrowOverride = undefined; faucetOverride = undefined; }

/** The escrow, or null when it is off (no ESCROW_CONTRACT): USDC is then the operator-confirmed rail. */
export function escrow(): EscrowChain | null {
  if (escrowOverride !== undefined) return escrowOverride;
  return env().ESCROW_CONTRACT ? liveEscrow() : null;
}

/** The testnet faucet, or null when no faucet key or no test token is set. */
export function faucet(): Faucet | null {
  if (faucetOverride !== undefined) return faucetOverride;
  const e = env();
  return e.FAUCET_PRIVATE_KEY && e.ESCROW_TOKEN && e.ESCROW_CHAIN_ID === 421614 ? liveFaucet() : null;
}

export const ethOf = (s: string) => parseEther(s);
