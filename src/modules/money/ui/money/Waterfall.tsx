// The net, built: settled, then owed to you, then what you owe, landing on the net; held stands beside it, because it is the same
// money seen from the other end (legacy Waterfall). One currency; each bar floats from where the last one ended.
import { Money } from "@/ui/proto";
import type { Position } from "../../money-queries";
import { TONE } from "./tones";

export function Waterfall({ p }: { p: Position }) {
  const steps = [
    { key: "settled", label: "settled, netted both ways", from: 0n, to: p.settled, hue: TONE.received.solid },
    { key: "owed", label: "owed to you", from: p.settled, to: p.settled + p.owed, hue: TONE.heldForYou.solid },
    { key: "owing", label: "you owe", from: p.settled + p.owed, to: p.net, hue: TONE.toFund.solid },
    { key: "net", label: "where it stands", from: 0n, to: p.net, hue: "var(--color-ink)" },
  ];
  const points = [0n, ...steps.flatMap((s) => [s.from, s.to]), p.held];
  const hi = points.reduce((a, b) => (b > a ? b : a), 0n); const lo = points.reduce((a, b) => (b < a ? b : a), 0n);
  const span = Number(hi - lo) || 1; const H = 150;
  const y = (v: bigint) => (Number(hi - v) / span) * H;
  const bar = (from: bigint, to: bigint) => { const top = y(from > to ? from : to); return { top, height: Math.max(3, y(from < to ? from : to) - top) }; };
  const all = [...steps, { key: "held", label: "held, both sides", from: 0n, to: p.held, hue: TONE.paidIn.solid }];
  return (
    <div className="grid gap-3">
      <div className="relative grid grid-cols-5 gap-2 md:gap-4" style={{ height: H }} role="img" aria-label={`The net in ${p.currency}: settled, plus owed to you, minus what you owe; held stands apart`}>
        <span aria-hidden className="absolute inset-x-0 h-px bg-line" style={{ top: y(0n) }} />
        {all.map((s) => { const b = bar(s.from, s.to); return (
          <div key={s.key} className="relative">
            <span className="absolute inset-x-0 rounded-[8px]" style={{ top: b.top, height: b.height, background: s.hue, ...(s.key === "held" ? { background: "transparent", border: `2px dashed ${s.hue}` } : {}) }} />
          </div>
        ); })}
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-x-2 gap-y-3 md:gap-4">
        {all.map((s) => (
          <div key={s.key} className="grid gap-0.5 min-w-0 pl-2.5" style={{ boxShadow: `inset 3px 0 0 ${s.hue}` }}>
            <Money minor={s.key === "owing" ? -p.owing : s.to - s.from} currency={p.currency} size={15} weight={800} />
            <span className="text-[11.5px] text-ink-2 leading-tight">{s.label}</span>
          </div>
        ))}
      </div>
      <p className="text-[12px] text-ink-2">Held is drawn apart: it is money already in a hold, counted on both sides of the jobs, and it is not a term of the net.</p>
    </div>
  );
}
