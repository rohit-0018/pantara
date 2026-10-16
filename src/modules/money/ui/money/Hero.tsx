// The door of Money: where it all stands. The net in the lead currency large, owed and held beside it, the waterfall that builds the
// net out of its terms, and the direction tiles, each a door to the jobs behind it (legacy/src/app/money/page.tsx Doorway + Waterfall).
import { fmt } from "@/core/money";
import { PRoom, Label, Money, compact } from "@/ui/proto";
import type { MoneyBoard } from "../../money-queries";
import { MONEY_HUE, TONE, plural } from "./tones";
import { Waterfall } from "./Waterfall";

const sums = (by: Record<string, bigint>) => Object.entries(by).map(([c, v]) => fmt(v, c)).join(" · ") || "—";

function Big({ minor, currency }: { minor: bigint; currency: string }) {
  const m = compact(minor, currency);
  return (
    <span className="font-display font-[800] leading-[0.85] tracking-[-0.05em] text-[60px] sm:text-[72px] md:text-[112px] whitespace-nowrap">
      {m.negative ? "−" : ""}<span className="text-[0.55em]">{m.symbol}</span>{m.figure}<span className="text-[0.55em]">{m.unit}</span>
    </span>
  );
}

type Tile = { href: string; label: string; by: Record<string, bigint>; n?: number; sub?: string; tone: { solid: string; deep: string } };

function TileLink({ t }: { t: Tile }) {
  const entries = Object.entries(t.by).filter(([, v]) => v !== 0n);
  const from = t.n !== undefined ? `from ${plural(t.n, "job")}` : t.sub ?? "";
  return (
    <a href={t.href} aria-label={`${sums(t.by)} ${t.label} ${from}`.trim()} className="rounded-[20px] bg-surface p-4 grid gap-1 content-start min-w-0 hover:bg-paper" style={{ boxShadow: `inset 3px 0 0 ${t.tone.solid}` }}>
      <span className="text-[12.5px] font-semibold text-ink">{t.label}</span>
      {entries.length === 0
        ? <span className="font-display font-[800] text-[24px] leading-none" style={{ color: t.tone.deep }}>—</span>
        : <span className="flex gap-x-2 gap-y-0.5 flex-wrap items-baseline">{entries.map(([c, v], i) => <Money key={c} minor={v} currency={c} size={i === 0 ? 24 : 15} weight={800} tone={t.tone.deep} />)}</span>}
      {from && <span className="text-[11.5px] text-ink-3">{from}</span>}
    </a>
  );
}

export function Hero({ d }: { d: MoneyBoard }) {
  const p = d.lead;
  const others = d.positions.length - 1;
  const tiles: Tile[] = [
    { href: "/money#fund", label: "To fund now", by: d.direction.toFund, n: d.toFund.length, tone: TONE.toFund },
    { href: "/money#paid-in", label: "Paid in, waiting", by: d.direction.paidIn, n: d.paidIn.length, tone: TONE.paidIn },
    { href: "/money#held-for-you", label: "Held for you", by: d.direction.heldForYou, n: d.heldForYou.length, tone: TONE.heldForYou },
    { href: "/money#settled", label: "Received", by: d.direction.received, n: d.received.length, tone: TONE.received },
    { href: "/money#settled", label: "Paid out", by: d.direction.paidOut, n: d.paidOut.length, tone: TONE.paidOut },
    ...(d.refundPendingRows.length ? [{ href: "/money#refunds", label: "Refund pending", by: d.refundPending, n: d.refundPendingRows.length, tone: TONE.refund }] : []),
    { href: "/money#payouts", label: "Available to pay out", by: d.available, sub: "received, less payouts asked for", tone: TONE.available },
  ];
  return (
    <PRoom tone="hue" hue={MONEY_HUE} className="grid gap-7">
      <div className="grid gap-5">
        <div className="flex items-center gap-2.5">
          <span aria-hidden className="w-7 h-7 rounded-[8px] grid place-items-center font-display font-[800] text-[14px]" style={{ background: MONEY_HUE.solid, color: "var(--color-ink)" }}>£</span>
          <Label tone={MONEY_HUE.deep} className="tracking-[0.18em]">Money</Label>
        </div>
        <div className="grid gap-2">
          <h1 className="font-display font-[800] text-[26px] md:text-[30px] tracking-[-0.03em] leading-none">Where it all stands</h1>
          {p ? (
            <>
              <div className="flex items-end gap-3 flex-wrap mt-1"><Big minor={p.net} currency={p.currency} /><span className="text-[15px] font-semibold pb-2">net · settled plus owed, minus owing</span></div>
              <div className="flex gap-6 md:gap-8 flex-wrap mt-1">
                <div className="grid"><Money minor={p.owed} currency={p.currency} size={26} weight={800} /><span className="text-[12.5px]">owed to you</span></div>
                <span aria-hidden className="w-px self-stretch bg-[rgba(0,0,0,.12)]" />
                <div className="grid"><Money minor={p.held} currency={p.currency} size={26} weight={800} /><span className="text-[12.5px]">held, both sides</span></div>
                {others > 0 && <><span aria-hidden className="w-px self-stretch bg-[rgba(0,0,0,.12)]" /><span className="text-[12.5px] self-end">{p.currency} only; {plural(others, "other currency", "other currencies")} below, never added in</span></>}
              </div>
            </>
          ) : <p className="text-[15px]">Nothing has moved through a hold yet, so there is no position to state.</p>}
          <p className="text-[14px] max-w-[64ch] mt-1">Held money sits with the payment provider, or with Pantara when paid by bank transfer, until both sides confirm. Every figure opens the jobs behind it.</p>
        </div>
      </div>
      <div className="grid gap-2.5 grid-cols-2 md:grid-cols-4 xl:grid-cols-7">{tiles.map((t) => <TileLink key={t.label} t={t} />)}</div>
      {p && (p.settled !== 0n || p.owed !== 0n || p.owing !== 0n || p.held !== 0n) && (
        <div className="rounded-[20px] bg-surface p-4 md:p-6 text-ink"><Waterfall p={p} /></div>
      )}
    </PRoom>
  );
}
