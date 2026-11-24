// The head of SEO & GEO (Kirill's review, 2026-11-22: slim and flat): the name, one line and the plan's word on it. The four counts at its
// right went (user 2026-11-24: not relevant there); the checks below say the same. No dark room, no gradient.
import Link from "next/link";
import type { SeoBoard } from "../seo-queries";
import { SEO_HUE } from "./hue";

export function Head({ b, plan }: { b: SeoBoard; plan: { name: string; included: boolean } }) {
  return (
    <header className="arrive flex flex-wrap items-end justify-between gap-x-8 gap-y-4 pt-2">
      <div className="grid gap-2 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span aria-hidden className="inline-block w-[3px] h-[11px] rounded-[2px]" style={{ background: SEO_HUE.solid }} />
          <span className="text-[11.5px] uppercase tracking-[0.12em] font-bold text-ink-3">Search and AI visibility</span>
          {plan.included
            ? <span className="inline-flex items-center h-6 px-2.5 rounded-full text-[11.5px] font-semibold text-ink-2" style={{ background: `color-mix(in srgb, ${SEO_HUE.solid} 16%, var(--color-surface))` }}>{plan.name} · included</span>
            : <Link href="/premium#plan-house" className="inline-flex items-center h-6 px-2.5 rounded-full text-[11.5px] font-semibold bg-sunk text-ink-2 hover:bg-[color:var(--tint-brand)] hover:text-ink">Part of House <span aria-hidden className="ml-1">→</span></Link>}
        </div>
        <h1 className="font-display font-[800] tracking-[-0.04em] leading-[0.92] text-[32px] md:text-[44px]">SEO & GEO</h1>
        <p className="text-[15px] text-ink-2 max-w-[56ch]">What search engines and AI assistants read about your site, market by market.</p>
      </div>
    </header>
  );
}
