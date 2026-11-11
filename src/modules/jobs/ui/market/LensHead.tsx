// A reading opened as its own view (prototype · market/[lens] LayerBar + LayerHead): the way back to the Market, the five readings as a
// row with their counts, the question the reading answers with its one figure, and the fields it holds as chips.
import Link from "next/link";
import { PRoom, Chip, cx } from "@/ui/proto";
import { LensIcon } from "./LensIcon";
import { MARKET_HUE, type Reading } from "./MarketDoor";

export function LensHead({ readings, lens, figure, label, fact, fields }: {
  readings: Reading[]; lens: Reading; figure: React.ReactNode; label: string; fact: string;
  /** the fields this reading holds, each a chip that narrows to it */ fields: { id: string; name: string; n: number; hue: { solid: string; room: string; deep: string }; href: string; on: boolean }[];
}) {
  return (
    <div className="grid gap-5 min-w-0">
      <nav aria-label="Where you are" className="flex items-center gap-2 text-[13px] text-ink-3">
        <Link href="/market" className="font-semibold text-ink-2 hover:underline">The Market</Link><span aria-hidden>›</span><span className="font-semibold text-ink">{lens.name}</span>
      </nav>
      <div className="flex gap-2 overflow-x-auto pb-1 min-w-0 [scrollbar-width:none]" role="group" aria-label="Readings">
        {readings.map((r) => (
          r.href ? (
            <Link key={r.id} href={r.href} scroll={false} aria-current={r.on ? "true" : undefined}
              className={cx("inline-flex items-center gap-2 h-[38px] px-3.5 rounded-full text-[13px] font-semibold whitespace-nowrap shrink-0", r.on ? "text-white" : "bg-sunk text-ink-2 hover:bg-line")} style={r.on ? { background: r.tone } : undefined}>
              <LensIcon name={r.id} size={16} />{r.name}{r.n !== null && <span className="font-mono text-[11.5px] opacity-80">{r.n}</span>}
            </Link>
          ) : null
        ))}
      </div>
      <PRoom tone="hue" hue={MARKET_HUE} className="grid gap-4">
        <div className="flex items-center gap-2.5" style={{ color: `color-mix(in srgb, ${lens.tone} 62%, var(--color-ink))` }}><LensIcon name={lens.id} size={26} /></div>
        <h1 className="font-display font-[800] leading-[0.98] tracking-[-0.04em] text-[30px] md:text-[44px] [text-wrap:balance]">{lens.name}</h1>
        <div className="flex items-baseline gap-3 flex-wrap">
          <span className="font-display font-[800] text-[40px] md:text-[52px] tracking-[-0.04em] leading-none">{figure}</span>
          <span className="text-[14px] font-semibold">{label}</span>
        </div>
        <p className="text-[15.5px] max-w-[52ch]">{fact}</p>
      </PRoom>
      {fields.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1 min-w-0 [scrollbar-width:none]" role="group" aria-label="Field">
          {fields.map((f) => <Chip key={f.id} href={f.href} active={f.on} slide="market-field" hue={f.hue} count={f.n} className="shrink-0">{f.name}</Chip>)}
        </div>
      )}
    </div>
  );
}
