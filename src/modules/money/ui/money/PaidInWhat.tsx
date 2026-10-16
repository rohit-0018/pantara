// Paid in what: each currency on its own card with its four positions (legacy "Paid in what"). The prototype's bar across kinds is
// left out: it would add one currency to another.
import { H, Money } from "@/ui/proto";
import type { MoneyBoard } from "../../money-queries";
import { TONE, plural } from "./tones";

function Small({ l, minor, currency, tone }: { l: string; minor: bigint; currency: string; tone?: string }) {
  return <div className="grid"><span className="text-[11.5px] text-ink-3">{l}</span><Money minor={minor} currency={currency} size={15} weight={800} tone={tone} /></div>;
}

export function PaidInWhat({ d }: { d: MoneyBoard }) {
  if (d.positions.length === 0) return null;
  return (
    <section className="grid gap-4">
      <H sub={`${plural(d.positions.length, "currency", "currencies")} across your holds. Money in one is never added to money in another.`}>Paid in what</H>
      <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 xl:grid-cols-4">
        {d.positions.map((p) => (
          <div key={p.currency} className="rounded-[20px] bg-surface p-4 grid gap-3">
            <span className="flex items-center gap-2 text-[13.5px] font-semibold"><span aria-hidden className="w-[3px] h-[13px] rounded-[2px] bg-[var(--color-d-cp)]" />{p.currency}<span className="font-normal text-ink-3 text-[12px]">{plural(p.jobs, "hold")}</span></span>
            <div className="grid grid-cols-2 gap-3">
              <Small l="owed to you" minor={p.owed} currency={p.currency} tone={TONE.heldForYou.deep} />
              <Small l="you owe" minor={p.owing} currency={p.currency} tone={TONE.toFund.deep} />
              <Small l="held, both sides" minor={p.held} currency={p.currency} tone={TONE.paidIn.deep} />
              <Small l="settled, netted" minor={p.settled} currency={p.currency} tone={TONE.received.deep} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
