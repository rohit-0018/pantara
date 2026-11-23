// The head of SEO & GEO (Kirill's review, 2026-11-22: slim and flat): the name, one line, the plan's word on it, and what is already
// behind it as four small counts from the company's own scans. No dark room, no gradient, no figure that is not counted.
import Link from "next/link";
import type { SeoBoard } from "../seo-queries";
import { SEO_HUE } from "./hue";
import { Tally } from "./bits";

export function Head({ b, plan }: { b: SeoBoard; plan: { name: string; included: boolean } }) {
  const w = b.behind;
  return (
    <header className="arrive flex flex-wrap items-end justify-between gap-x-8 gap-y-4 pt-2">
      <div className="grid gap-2 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span aria-hidden className="w-2.5 h-2.5 rounded-[3px]" style={{ background: SEO_HUE.solid }} />
          <span className="text-[11.5px] uppercase tracking-[0.12em] font-bold text-ink-3">Search and AI visibility</span>
          {plan.included
            ? <span className="inline-flex items-center h-6 px-2.5 rounded-full text-[11.5px] font-semibold text-ink-2" style={{ background: `color-mix(in srgb, ${SEO_HUE.solid} 16%, var(--color-surface))` }}>{plan.name} · included</span>
            : <Link href="/premium#plan-house" className="inline-flex items-center h-6 px-2.5 rounded-full text-[11.5px] font-semibold bg-sunk text-ink-2 hover:bg-[color-mix(in_srgb,var(--color-brand)_20%,transparent)] hover:text-ink">Part of House <span aria-hidden className="ml-1">→</span></Link>}
        </div>
        <h1 className="font-display font-[800] tracking-[-0.04em] leading-[0.92] text-[32px] md:text-[44px]">SEO & GEO</h1>
        <p className="text-[15px] text-ink-2 max-w-[56ch]">What search engines and AI assistants read about your site, market by market.</p>
      </div>
      {b.scans.length > 0 && (
        <ul aria-label="Behind it, from your checks" className="flex flex-wrap gap-2">
          <li><Tally hue={SEO_HUE.solid}><b className="text-ink tabular-nums">{w.sites}</b> site{w.sites === 1 ? "" : "s"}</Tally></li>
          <li><Tally hue={SEO_HUE.solid}>{w.score === null ? "No score yet" : <><b className="text-ink tabular-nums">{w.score}</b>/100 latest</>}</Tally></li>
          <li><Tally hue="var(--color-disputed)">{w.failing === null ? "Nothing to fix yet" : <><b className="text-ink tabular-nums">{w.failing}</b> of {w.checks} to fix</>}</Tally></li>
          <li><Tally hue="var(--color-brand)">{w.proposed === null ? "No fixes yet" : <><b className="text-ink tabular-nums">{w.proposed}</b> fix{w.proposed === 1 ? "" : "es"} proposed</>}</Tally></li>
        </ul>
      )}
    </header>
  );
}
