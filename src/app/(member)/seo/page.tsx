// Business analytics (client call 2026-11-07): the analyses side by side, the built ones first. SEO & GEO reads your site (/seo/site);
// Your projects is the Studio's Business Analytics (Kirill 2026-11-22), one project read as figures; the rest are coming. Both built
// ones are House's: without it each opens on its sample. Flat as the house is: a slim head, the cards' tint and ring, no gradient.
import Link from "next/link";
import { redirect } from "next/navigation";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { Icon, type IconName } from "@/ui/icons";
import { viewer } from "@/core/session";
import { isHouse } from "@/core/plan-shape";
import { premiumOf } from "@/modules/premium/queries";
import { SEO_HUE } from "@/modules/seo/ui/hue";
import { IconTile, Tag, GRID } from "@/modules/studio/ui/analytics/marks";
import { SoonCard } from "@/modules/studio/ui/analytics/Card";
import { SOON } from "@/modules/studio/ui/analytics/specs";

export const metadata = { title: "Business analytics" };

type Built = { href: string; icon: IconName; hue: string; /** for words on the tint */ deep: string; name: string; line: string; included: boolean };

export default async function BusinessAnalytics() {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/seo");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="Business analytics" />;
  const me = await premiumOf(actor.companyId);
  const seo = !!me.plan.features.seo_scan;
  const house = isHouse(me.plan.code);
  const built: Built[] = [
    { href: "/seo/site", icon: "search", hue: SEO_HUE.solid, deep: SEO_HUE.deep, name: "SEO & GEO", line: "What search engines and AI assistants read about your site, market by market.", included: seo },
    { href: "/studio/analytics", icon: "chart", hue: "var(--color-brand)", deep: "var(--color-brand-ink)", name: "Your projects", line: "Each project read as figures: spend, progress, time, suppliers and prices.", included: house },
  ];
  return (
    <div className="grid gap-8 pt-2">
      <header className="arrive grid gap-2 pb-5 border-b border-line">
        <div className="flex items-center gap-2 flex-wrap">
          <span aria-hidden className="w-2.5 h-2.5 rounded-[3px] bg-brand" />
          <span className="text-[11.5px] uppercase tracking-[0.12em] font-bold text-ink-3">Analyses</span>
          {/* the plan's word, said once: included when both built analyses are, the way to House when neither is */}
          {seo && house
            ? <span className="inline-flex items-center h-6 px-2.5 rounded-full text-[11.5px] font-semibold text-ink-2 bg-sunk">{me.plan.name} · included</span>
            : !seo && !house && <Link href="/premium#plan-house" className="inline-flex items-center h-6 px-2.5 rounded-full text-[11.5px] font-semibold bg-sunk text-ink-2 hover:bg-[color-mix(in_srgb,var(--color-brand)_20%,transparent)] hover:text-ink">Part of House <span aria-hidden className="ml-1">→</span></Link>}
        </div>
        <h1 className="font-display font-[800] tracking-[-0.04em] leading-[0.92] text-[32px] md:text-[44px]">Business analytics</h1>
        <p className="text-[15px] text-ink-2 max-w-[56ch]">Pick an analysis. What it finds comes back as jobs you can post.</p>
      </header>
      <ul className={`${GRID} list-none p-0`}>
        {built.map((b, i) => (
          // the house hover (lift and a ring in the hue, read from the wrapper); hue-card: the flat tint and its hairline
          <li key={b.href} className="mk-cardwrap arrive grid min-w-0" style={{ "--delay": `${120 + i * 30}ms`, "--rise": "10px" } as React.CSSProperties}>
            <Link href={b.href} className="mk-card hue-card group h-full flex flex-col gap-3 rounded-[20px] p-5 min-h-[180px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink" style={{ "--row-hue": b.hue } as React.CSSProperties}>
              <div className="flex items-center gap-2.5 min-w-0">
                <IconTile icon={b.icon} accent={b.hue} size={36} />
                <h2 className="min-w-0 text-[16px] font-semibold text-ink"><span className="block truncate">{b.name}</span></h2>
                {!b.included && <span className="ml-auto"><Tag title="Part of House: without it the page shows a sample">House</Tag></span>}
              </div>
              <span className="flex-1 text-[13.5px] leading-[1.5] text-ink-2">{b.line}</span>
              <span className="hue-ink inline-flex items-center gap-1.5 text-[13px] font-semibold" style={{ "--hue-ink": b.deep } as React.CSSProperties}>
                {b.included ? "Open" : "See a sample"}<Icon name="arrow" size={13} className="transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <section aria-labelledby="ba-soon" className="grid gap-3">
        <h2 id="ba-soon" className="text-[11px] uppercase tracking-[0.1em] font-semibold text-ink-3">Coming soon</h2>
        <div className={GRID}>{SOON.map((s, i) => <SoonCard key={s.key} s={s} i={built.length + i} />)}</div>
      </section>
    </div>
  );
}
