// What money never buys (legacy/src/app/premium FREE_FOREVER and "What paying may move"): the moves free on every plan, then what a plan
// changes and what it cannot. True of this build: plans set caps, credits, reach and SEO scans only; no ranking, score or search reads a plan.
import { Label } from "@/ui/proto";

const FREE = ["Post a job", "Take a job", "Make an offer", "Tick a delivery you received", "Be paid", "Keep your score", "Join a room", "Be found"];

export function NeverForSale() {
  return (
    <section aria-label="What money never buys" className="rounded-[28px] bg-surface p-6 grid gap-5 content-start min-w-0">
      <div className="grid gap-3">
        <Label>The {FREE.length} things money never buys</Label>
        <ul className="grid grid-cols-2 gap-2">
          {FREE.map((f) => <li key={f} className="flex items-center gap-2 rounded-[12px] px-2.5 py-2 text-[13px] font-semibold" style={{ background: "var(--color-verified-room)", color: "var(--color-verified-deep)" }}><span aria-hidden className="w-5 h-5 rounded-full grid place-items-center text-[11px] font-bold shrink-0" style={{ background: "var(--color-verified)", color: "var(--color-ink)" }}>✓</span>{f}</li>)}
        </ul>
        <p className="text-[12px] text-ink-2">Free on every plan. Stop paying and you keep every one of them, because only room to work was for sale.</p>
      </div>
      <div className="grid gap-3 pt-4 border-t border-line-2">
        <Label>What paying may move, and what it may not</Label>
        <div className="grid gap-0.5"><span className="text-[13.5px] font-semibold">More room to work</span><span className="text-[13px] text-ink-2">More jobs open at once, more projects and rooms, more credits, one step further on the network, SEO scans included.</span></div>
        <div className="rounded-[16px] p-4 grid gap-1" style={{ background: "var(--color-disputed-room)", boxShadow: "inset 5px 0 0 var(--color-disputed)" }}>
          <span className="font-display font-[800] text-[18px] tracking-[-0.02em]" style={{ color: "var(--color-disputed-deep)" }}><span aria-hidden>⊘ </span>Never a better place</span>
          <span className="text-[13px]">No plan moves a score, a search result or the order of the Market. A count you could buy is a count nobody could use.</span>
        </div>
      </div>
    </section>
  );
}
