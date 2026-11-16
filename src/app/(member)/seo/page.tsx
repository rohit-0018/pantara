import Link from "next/link";
import { redirect } from "next/navigation";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { Icon } from "@/ui/icons";
import { viewer } from "@/core/session";
import { premiumOf } from "@/modules/premium/queries";
import { SEO_HUE } from "@/modules/seo/ui/hue";

export const metadata = { title: "Business analytics" };

// Business analytics opens on a choice of analyses; only SEO & GEO is built (client call 2026-11-07).
const SOON = [
  { name: "Supply chain", what: "Where your suppliers and lead times put a project at risk." },
  { name: "Verticals", what: "How your field compares with the ones next to it." },
  { name: "Competitors", what: "Who else is winning the jobs you post for." },
];

export default async function BusinessAnalytics() {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/seo");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="Business analytics" />;
  const me = await premiumOf(actor.companyId);
  const included = !!me.plan.features.seo_scan;
  return (
    <div className="grid gap-6 pt-2">
      <header className="grid gap-2 max-w-[720px]">
        <h1 className="font-display font-[800] tracking-[-0.04em] leading-[0.95] text-[40px] md:text-[56px]">Business analytics</h1>
        <p className="text-[15px] leading-[1.5] text-ink-2">Pick an analysis. Each reads something about your business and offers what to fix as jobs you can post.</p>
      </header>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 list-none p-0">
        <li>
          <Link href="/seo/site" className="group h-full grid content-start gap-3 rounded-[24px] bg-surface p-5 md:p-6 transition-shadow hover:shadow-[var(--lift-2)] focus-visible:outline-2 focus-visible:outline-ink motion-reduce:transition-none" style={{ boxShadow: `inset 0 4px 0 ${SEO_HUE.solid}` }}>
            <span aria-hidden className="size-10 grid place-items-center rounded-[12px] text-paper" style={{ background: SEO_HUE.deep }}><Icon name="search" size={18} /></span>
            <b className="text-[20px] font-semibold tracking-[-0.01em]">SEO &amp; GEO</b>
            <span className="text-[14px] leading-[1.5] text-ink-2">What search engines and AI assistants can read about your site, checked against a list.</span>
            <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold" style={{ color: SEO_HUE.deep }}>{included ? "Open" : "See what it needs"}<Icon name="arrow" size={13} className="transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" /></span>
          </Link>
        </li>
        {SOON.map((s) => (
          <li key={s.name} className="grid content-start gap-3 rounded-[24px] border border-dashed border-line bg-sunk/50 p-5 md:p-6">
            <span aria-hidden className="size-10 grid place-items-center rounded-[12px] bg-sunk text-ink-3"><Icon name="chart" size={18} /></span>
            <b className="text-[20px] font-semibold tracking-[-0.01em] text-ink-2">{s.name}</b>
            <span className="text-[14px] leading-[1.5] text-ink-3">{s.what}</span>
            <span className="w-fit rounded-full border border-line bg-surface px-2.5 py-0.5 text-[12px] font-semibold text-ink-3">Coming soon</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
