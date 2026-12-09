// By currency: each currency on its own card with its four positions (legacy "Paid in what"). The prototype's bar across kinds is left
// out: it would add one currency to another. 2026-12-07: ringed cards in the page's own type, the figures in ink.
import { Money } from "@/ui/proto";
import type { MoneyBoard } from "../../money-queries";
import { plural, CHIP, COUNT, H2 } from "./tones";

function Small({ l, minor, currency }: { l: string; minor: bigint; currency: string }) {
  return <div className="grid gap-0.5 min-w-0"><span className="text-[12px] text-ink-3">{l}</span><Money minor={minor} currency={currency} size={16} weight={800} className="text-ink" /></div>;
}

export function PaidInWhat({ d, heading = true }: { d: MoneyBoard; /** false: the page's own heading already names it (/money/assets) */ heading?: boolean }) {
  if (d.positions.length === 0) return null;
  return (
    <section aria-labelledby={heading ? "cur-h" : undefined} aria-label={heading ? undefined : "By currency"} className="grid gap-3.5 min-w-0">
      {heading && <h2 id="cur-h" className={H2}>By currency <span className={COUNT}>{d.positions.length}</span></h2>}
      <div className="grid gap-3 grid-cols-1 sm:grid-cols-2">
        {d.positions.map((p, i) => (
          <div key={p.currency} style={{ "--delay": `${Math.min(i, 6) * 40}ms` } as React.CSSProperties} className="arrive rounded-[18px] bg-surface p-4 md:p-5 grid gap-4 shadow-[inset_0_0_0_1px_var(--color-line)] min-w-0">
            <div className="flex items-center justify-between gap-3">
              <b className="font-display font-[800] text-[18px] tracking-[-0.02em] text-ink">{p.currency}</b>
              <span className={`${CHIP} bg-sunk text-ink-2`}>{plural(p.jobs, "job")}</span>
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-3.5">
              <Small l="Owed to you" minor={p.owed} currency={p.currency} />
              <Small l="You owe" minor={p.owing} currency={p.currency} />
              <Small l="Held" minor={p.held} currency={p.currency} />
              <Small l="Settled" minor={p.settled} currency={p.currency} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
