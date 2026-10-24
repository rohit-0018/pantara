# PantaraEscrow: USDC held on Arbitrum

The contract that holds USDC against a Pantara job (design/08 §The USDC escrow contract, ADR-016). Built with
[Foundry](https://book.getfoundry.sh); it shares nothing with the Next app.

## Run it

```
cd contracts
forge soldeer install     # OpenZeppelin 5.1.0 and forge-std 1.9.4, pinned in soldeer.lock
forge build
forge test                # unit, fuzz and invariant tests
forge coverage --report summary --no-match-coverage "test|script"
forge fmt --check
```

On Windows, Foundry's own build runs natively: unzip `foundry_stable_win32_amd64.zip` from the
[stable release](https://github.com/foundry-rs/foundry/releases/tag/stable) and put the folder on PATH.

## What it does

| Who | Can |
|---|---|
| payer (the poster's wallet) | `fund` terms the agent signed; `release` at any time; `dispute`; `reclaim` when nothing was delivered by `deliverBy` |
| payee (the holder's wallet) | `refund` (hand it back, no fee); `dispute` |
| agent (Pantara's server key) | sign terms; `delivered` (starts the review clock); `dispute`; `settle` a deal between its payer and payee as the job moves |
| arbiter (a Safe multisig) | `setAgent`; `settle` in the agent's place |
| anyone | `release` a delivered deal once its review has passed without a dispute |

Money leaves only to the deal's payer, its payee or the fee treasury. Amounts are whole cents (USDC has 6 decimals,
Pantara's ledger 2) and the fee is `feeFor()` in `src/core/money.ts`, round half to even. A payment USDC refuses
(an address Circle froze) is kept in `owed` and only that address can `withdraw` it.

## Deploy

Only after the audit. Arbitrum Sepolia first.

```
export ESCROW_USDC=0x...        # Circle's native USDC on that chain: check developers.circle.com
export ESCROW_ARBITER=0x...     # the Safe; on Arbitrum One the script refuses a plain key
export ESCROW_AGENT=0x...    # the server key's address
export ESCROW_TREASURY=0x...
export ARBITRUM_SEPOLIA_RPC_URL=...
forge script script/Deploy.s.sol --rpc-url arbitrum_sepolia --broadcast --verify --verifier sourcify --account deployer
```

Sourcify needs no key. For Arbiscan instead, pass `--verifier etherscan --etherscan-api-key <key>`.
On Arbitrum Sepolia a plain key may be the arbiter, so one person can run the whole flow; Arbitrum One requires a Safe.

## On Arbitrum Sepolia (2026-10-24)

| Contract | Address |
|---|---|
| PantaraEscrow (v2, in use) | [`0xd5D148bb62e8AeD1C5a7fB76ae4d7F7C1b6E0d9E`](https://sepolia.arbiscan.io/address/0xd5D148bb62e8AeD1C5a7fB76ae4d7F7C1b6E0d9E) |
| PantaraEscrow (v1, retired) | [`0x664b595939Aa606e19714c41e08FD74a40980ED4`](https://sepolia.arbiscan.io/address/0x664b595939Aa606e19714c41e08FD74a40980ED4) |
| Pantara Test USDC (tUSDC) | [`0xF59DBb46F062d68A82eAdA422ee14e709dF13A5e`](https://sepolia.arbiscan.io/address/0xF59DBb46F062d68A82eAdA422ee14e709dF13A5e) |

All verified on Sourcify (exact match). The escrow's review period is 14 days; the arbiter is a plain test key; the agent
is the `pantara-sepolia-recorder` key (`0xfD540b12341891223Dd0d6E3c6a7805D21c7Cf6A`). The
wallets are in Foundry's keystore as `pantara-sepolia-*` (password in `~/.foundry/pantara-sepolia.pw`); they are for
this testnet only.

`script/sepolia-run.sh` runs every path with real transactions and checks each balance: release with the fee, refusals
(terms changed, replayed, wrong sender), delivered and the review clock, a hand-back, a dispute split, a frozen
freelancer whose payment waits and is withdrawn, and a take-back after `deliverBy`. It ends by checking the escrow holds
exactly its open deals plus what it owes. Release by silence after the 14-day review is proven in the Foundry tests;
on chain it would mean waiting the 14 days.

## Not done yet

- External audit.
- A legal read of the arbiter's control under UK cryptoasset rules.
- Mainnet: Circle's USDC, a Safe as arbiter, the agent key in a key store rather than an environment variable.

The Pantara side (rail, acts, jobs, wallet button, `/faucet`) is in `design/08-payments.md` §The USDC escrow contract.
