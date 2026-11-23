// Without House: the one way to it, above the cards drawn from a sample project (analytics-sample), so a company sees what Business
// Analytics reads before it moves (House carries Insights and analytics on your own data, client call 2026-11-07; the preview 2026-11-23).
import Link from "next/link";
import { Icon } from "@/ui/icons";

export function Locked({ sample }: { /** the sample project's title, said so nobody mistakes its figures for their own */ sample: string }) {
  return (
    <section aria-labelledby="an-lock" className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-[20px] border border-line bg-surface p-5 md:px-6">
      <span aria-hidden className="grid place-items-center size-11 shrink-0 rounded-[12px] bg-sunk text-ink-2"><Icon name="lock" size={20} /></span>
      <div className="grid gap-1 min-w-0 flex-1 basis-[280px]">
        <h2 id="an-lock" className="text-[16px] font-semibold text-ink">A preview, with sample figures</h2>
        <p className="text-[13.5px] leading-[1.5] text-ink-2">Business Analytics is part of House. The cards below read a sample project, “{sample}”, so you can see what yours would show.</p>
      </div>
      <Link href="/premium#plan-house" className="inline-flex items-center gap-1.5 h-10 shrink-0 rounded-full bg-brand px-5 text-[13.5px] font-semibold text-[#1b1420] transition-[scale] active:scale-[0.98] motion-reduce:transition-none">See House on Plans<Icon name="arrow" size={14} /></Link>
    </section>
  );
}
