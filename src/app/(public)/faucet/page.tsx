import Link from "next/link";
import { Room, Mono } from "@/ui/prim";
import { EmptyState } from "@/ui/EmptyState";
import { faucetInfo, claimsLeft } from "@/modules/faucet/queries";
import "./faucet.css";
import { FaucetForm } from "@/modules/faucet/ui/FaucetForm";

export const metadata = { title: "Test money", description: "Test USDC and test ETH on Arbitrum Sepolia, for trying Pantara's USDC escrow. Worth nothing." };
export const dynamic = "force-dynamic"; // the faucet's balance is read from the chain on every visit

const usdc = (units: bigint) => (Number(units / 10_000n) / 100).toLocaleString("en-GB", { maximumFractionDigits: 0 });

export default async function FaucetPage() {
  const f = await faucetInfo();
  return (
    <main className="mx-auto max-w-[760px] px-4 py-8 md:py-12 grid gap-5">
      <header className="faucet-head grid gap-2">
        <h1 className="font-display font-[800] text-[34px] md:text-[44px] tracking-[-0.04em] leading-[1.02]">Test money</h1>
        <p className="text-[15px] leading-[1.5] text-ink-2">Pantara pays USDC jobs through an escrow on Arbitrum. On this test network, the money is worth nothing: take some here, then fund a USDC job from your wallet and watch it move as the job does.</p>
      </header>
      {!f.open ? (
        <EmptyState title="The faucet is closed" what="This host has no test faucet. On a test host it hands out test USDC and a little test ETH for network fees." />
      ) : (
        <>
          <Room tone="paper" className="faucet-claim grid gap-4">
            <p className="text-[14.5px] leading-[1.5]">Each claim sends <strong>{f.usdc.toLocaleString("en-GB")} tUSDC</strong> (Pantara Test USDC) and <strong>{f.eth} ETH</strong> for network fees, on Arbitrum Sepolia. One claim a day per wallet.</p>
            <FaucetForm token={f.token} explorer={f.explorer} />
          </Room>
          <section className="faucet-then grid gap-2 text-[13.5px] leading-[1.5] text-ink-2">
            <h2 className="font-semibold text-ink text-[15px]">Then</h2>
            <ol className="list-decimal pl-5 grid gap-1">
              <li>Freelancers: add this wallet under Money → Where you are paid, currency USDC. The escrow pays it directly.</li>
              <li>Clients: post a job priced in USDC; once it is taken, press <em>Fund from wallet</em> on <Link className="underline" href="/money">Money</Link>.</li>
              <li>Tick the job done on both sides: the escrow pays the freelancer&apos;s wallet, less the fee.</li>
            </ol>
            <p>Left in the faucet: {usdc(f.leftUsdc)} tUSDC, enough for about {claimsLeft(f).toLocaleString("en-GB")} more claims. Token <Mono>{f.token}</Mono> · sent from <a className="underline" href={`${f.explorer}/address/${f.from}`} target="_blank" rel="noreferrer"><Mono>{f.from.slice(0, 6)}…{f.from.slice(-4)}</Mono></a>.</p>
          </section>
        </>
      )}
    </main>
  );
}
