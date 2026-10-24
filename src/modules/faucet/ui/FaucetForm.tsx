"use client";
// The claim form: an address typed or taken from the connected wallet, and a button that adds the network and the test token to it.
import { useRef, useState } from "react";
import { custom, createWalletClient, type EIP1193Provider } from "viem";
import { arbitrumSepolia } from "viem/chains";
import { ActForm } from "@/ui/ActForm";
import { Field, Input, Button } from "@/ui/prim";
import { claimAction } from "@/app/_actions/faucet";

const provider = () => (window as unknown as { ethereum?: EIP1193Provider }).ethereum;

export function FaucetForm({ token, explorer }: { token: string; explorer: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [note, setNote] = useState<string | null>(null);
  const [sent, setSent] = useState<{ ethTx: string; usdcTx: string } | null>(null);

  async function fromWallet() {
    const eth = provider();
    if (!eth) return setNote("No browser wallet found. Paste an address instead, or install MetaMask, Rabby or Coinbase Wallet.");
    try {
      const w = createWalletClient({ chain: arbitrumSepolia, transport: custom(eth) });
      const [a] = await w.requestAddresses();
      if (a && input.current) { input.current.value = a; setNote(null); }
    } catch { setNote("The wallet did not share an address."); }
  }

  async function addToWallet() {
    const eth = provider();
    if (!eth) return setNote("No browser wallet found.");
    try {
      const w = createWalletClient({ chain: arbitrumSepolia, transport: custom(eth) });
      try { await w.switchChain({ id: arbitrumSepolia.id }); } catch { await w.addChain({ chain: arbitrumSepolia }); }
      await w.watchAsset({ type: "ERC20", options: { address: token, symbol: "tUSDC", decimals: 6 } });
      setNote("Arbitrum Sepolia and tUSDC are in your wallet.");
    } catch { setNote("The wallet did not add them."); }
  }

  return (
    <div className="grid gap-3">
      <ActForm action={claimAction} submit="Send me test USDC and ETH" onDone={(o) => setSent(o.ok && o.shows ? (o.shows as { ethTx: string; usdcTx: string }) : null)} className="grid gap-3">
        <Field label="Your wallet address on Arbitrum Sepolia">
          <Input ref={input} name="address" placeholder="0x…" maxLength={42} autoComplete="off" spellCheck={false} required className="font-mono" />
        </Field>
      </ActForm>
      <div className="flex gap-2 flex-wrap">
        <Button type="button" tone="quiet" size="sm" onClick={fromWallet}>Use my connected wallet</Button>
        <Button type="button" tone="quiet" size="sm" onClick={addToWallet}>Add the network and tUSDC to my wallet</Button>
      </div>
      <div aria-live="polite" className="text-[13px] text-ink-2">
        {note && <p>{note}</p>}
        {sent && <p>On chain: <a className="underline" href={`${explorer}/tx/${sent.usdcTx}`} target="_blank" rel="noreferrer">the USDC</a> · <a className="underline" href={`${explorer}/tx/${sent.ethTx}`} target="_blank" rel="noreferrer">the ETH</a></p>}
      </div>
    </div>
  );
}
