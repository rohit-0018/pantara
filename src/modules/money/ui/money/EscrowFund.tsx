"use client";
// Fund from wallet: pays a USDC hold into the escrow (ADR-016). Pantara signs terms for the connected wallet, the wallet approves the
// token and funds the deal, and Pantara checks the transaction on chain before the hold shows as held. Each step says what it waits on.
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createPublicClient, createWalletClient, custom, type EIP1193Provider } from "viem";
import { arbitrum, arbitrumSepolia } from "viem/chains";
import { ESCROW_ABI, ERC20_ABI } from "@/core/escrow-abi";
import { Button } from "@/ui/prim";
import { SAID_EVENT } from "@/ui/LastSaid";
import { escrowTermsAction, escrowFundedAction } from "@/app/_actions/money";
import type { EscrowConfig } from "./escrow-shows";

type Step = "idle" | "connect" | "terms" | "approve" | "fund" | "check";
const STEP_SAYS: Record<Exclude<Step, "idle">, string> = {
  connect: "Connecting your wallet…",
  terms: "Getting the signed terms from Pantara…",
  approve: "Approve the USDC in your wallet…",
  fund: "Confirm the deposit in your wallet…",
  check: "Checking the deposit on chain…",
};

const usdc = (units: bigint) => (Number(units) / 1e6).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function EscrowFund({ holdId, config, tone = "brand", className }: { holdId: string; config: EscrowConfig; tone?: "brand" | "dark"; className?: string }) {
  const router = useRouter();
  const [step, setStep] = useState<Step>("idle");
  const [said, setSaid] = useState<{ text: string; ok: boolean; faucet?: boolean; tx?: string } | null>(null);
  const chain = config.chainId === arbitrum.id ? arbitrum : arbitrumSepolia;

  async function run() {
    setSaid(null);
    const eth = (window as unknown as { ethereum?: EIP1193Provider }).ethereum;
    if (!eth) return setSaid({ text: "No browser wallet found. Install one (MetaMask, Rabby or Coinbase Wallet), then press again.", ok: false, faucet: config.testnet });
    try {
      setStep("connect");
      const wallet = createWalletClient({ chain, transport: custom(eth) });
      const [account] = await wallet.requestAddresses();
      if (!account) throw new Error("The wallet shared no account.");
      try { await wallet.switchChain({ id: chain.id }); } catch { await wallet.addChain({ chain }); await wallet.switchChain({ id: chain.id }); }
      const pub = createPublicClient({ chain, transport: custom(eth) });

      setStep("terms");
      const t = await escrowTermsAction(holdId, account);
      if (!t.ok) return setSaid({ text: t.says, ok: false });
      if (!t.shows) { setSaid({ text: t.says, ok: true }); return router.refresh(); } // already held: nothing to sign
      const s = t.shows;
      const terms = { ...s.terms, amount: BigInt(s.terms.amount), deliverBy: BigInt(s.terms.deliverBy), expiresAt: BigInt(s.terms.expiresAt) };

      // say what is missing before the wallet is asked for anything it cannot do
      const [balance, gas] = await Promise.all([pub.readContract({ address: s.token, abi: ERC20_ABI, functionName: "balanceOf", args: [account] }), pub.getBalance({ address: account })]);
      if (balance < terms.amount) return setSaid({ text: `This wallet holds ${usdc(balance)} USDC; the job needs ${usdc(terms.amount)}.`, ok: false, faucet: config.testnet });
      if (gas === 0n) return setSaid({ text: "This wallet has no ETH on Arbitrum to pay the network fee.", ok: false, faucet: config.testnet });

      const allowance = await pub.readContract({ address: s.token, abi: ERC20_ABI, functionName: "allowance", args: [account, s.contract] });
      if (allowance < terms.amount) {
        setStep("approve");
        const a = await wallet.writeContract({ account, chain, address: s.token, abi: ERC20_ABI, functionName: "approve", args: [s.contract, terms.amount] });
        await pub.waitForTransactionReceipt({ hash: a });
      }
      setStep("fund");
      const hash = await wallet.writeContract({ account, chain, address: s.contract, abi: ESCROW_ABI, functionName: "fund", args: [terms, s.signature] });
      setStep("check");
      const r = await pub.waitForTransactionReceipt({ hash });
      if (r.status !== "success") return setSaid({ text: "The deposit was refused on chain; nothing left your wallet but the network fee.", ok: false, tx: hash });
      const f = await escrowFundedAction(holdId, hash);
      setSaid({ text: f.says, ok: f.ok, tx: hash });
      window.dispatchEvent(new CustomEvent(SAID_EVENT, { detail: f.says }));
      if (f.ok) router.refresh();
    } catch (e) {
      // a wallet's "user rejected" is a choice, not a fault: said plainly, nothing else
      const m = e instanceof Error ? e.message : String(e);
      setSaid({ text: /reject|denied|cancel/i.test(m) ? "You cancelled it in your wallet; nothing was paid." : `The wallet stopped: ${m.split("\n")[0]?.slice(0, 200)}`, ok: false });
    } finally {
      setStep("idle");
    }
  }

  return (
    <div className={className}>
      <Button type="button" tone={tone} onClick={run} disabled={step !== "idle"} aria-busy={step !== "idle"}>
        {step === "idle" ? "Fund from wallet" : STEP_SAYS[step]}
      </Button>
      <div aria-live="polite" className="mt-1.5 text-[13px] leading-snug">
        {said && <p className={said.ok ? "text-ink-2" : "text-disputed-deep"}>{said.text}{said.tx && <> <a className="underline" href={`${config.explorer}/tx/${said.tx}`} target="_blank" rel="noreferrer">See the transaction</a>.</>}{said.faucet && <> <Link className="underline" href="/faucet">Get test USDC and ETH</Link>.</>}</p>}
      </div>
    </div>
  );
}
