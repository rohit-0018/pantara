// Business analytics (client call 2026-11-07): the analyses side by side, the built ones first. SEO & GEO reads your site (/seo/site);
// Your projects is the Studio's Business Analytics (Kirill 2026-11-22), one project read as figures; the rest are coming. Both built
// ones are House's: without it each opens on its sample. Flat as the house is: a slim head, the cards' tint and ring, no gradient.
// 2026-11-28 (Kirill's call of 2026-11-24, 33:21-43:19: "you click Business analytics, you pick what analysis you want ... Supply chain,
// verticals, competitors, that's part of Business Analytics, coming soon ... put some colour"; "SEO and GEO is part of Business Analytics,
// Insights is a separate thing"): the analyses to pick from, the three to come in their own colours, and Insights off this page.
// 2026-12-03 (the user: "when I enter business analytics, I should select a project; after I select a project, then I get to pick which
// analytics there are; others are coming soon; after we click SEO GEO, with reference to the project we clicked before"): the company's
// projects first, as the picker draws them; with one picked (?project=), the analyses for it, each opened for that project, and the ones
// not built yet said as coming soon.
import Link from "next/link";
import { redirect } from "next/navigation";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { Icon, type IconName } from "@/ui/icons";
import { viewer } from "@/core/session";
import { isHouse } from "@/core/plan-shape";
import { premiumOf } from "@/modules/premium/queries";
import { analyticsHome } from "@/modules/studio/analytics-queries";
import { SEO_HUE } from "@/modules/seo/ui/hue";
import { IconTile, Tag, GRID, LINE } from "@/modules/studio/ui/analytics/marks";
import { Picker } from "@/modules/studio/ui/analytics/Picker";
import { ProjectMark } from "@/modules/studio/ui/analytics/Head";
import { ProjectSwitch } from "@/modules/studio/ui/analytics/ProjectSwitch";

export const metadata = { title: "Business analytics" };

type Built = { href: string; icon: IconName; hue: string; /** for words on the tint */ deep: string; name: string; line: string; included: boolean };

const H1 = "font-display font-[800] tracking-[-0.04em] leading-[0.92] text-[32px] md:text-[44px]";

export default async function BusinessAnalytics({ searchParams }: { searchParams: Promise<{ project?: string | string[] }> }) {
  const sp = await searchParams;
  const asked = typeof sp.project === "string" ? sp.project.slice(0, 64) : undefined;
  const actor = await viewer();
  if (!actor) redirect(`/enter?to=${encodeURIComponent(`/seo${asked ? `?project=${asked}` : ""}`)}`);
  if (!actor.companyId) return <NeedsCompany actor={actor} place="Business analytics" />;
  const [me, home] = await Promise.all([premiumOf(actor.companyId), analyticsHome(actor)]);
  const seo = !!me.plan.features.seo_scan;
  const house = isHouse(me.plan.code);
  // only a project this company runs: the list is its own (analyticsHome); its id or its code
  const pick = asked ? home.projects.find((p) => p.id === asked || p.code === asked) : undefined;
  if (!pick) return (
    <div className="grid gap-8 pt-2">
      <header className="arrive grid gap-2 pb-5 border-b border-line">
        <h1 className={H1}>Business analytics</h1>
        <p className="text-[15px] text-ink-2">Pick a project.</p>
      </header>
      <Picker projects={home.projects} missing={!!asked} base="/seo" what="Business analytics" />
    </div>
  );
  const q = `project=${pick.id}`;
  const built: Built[] = [
    { href: `/studio/analytics?${q}`, icon: "chart", hue: "var(--color-brand)", deep: "var(--color-brand-ink)", name: "Project figures", line: "Spend, progress, time, suppliers and prices.", included: house },
    { href: `/seo/site?${q}`, icon: "search", hue: SEO_HUE.solid, deep: SEO_HUE.deep, name: "SEO & GEO", line: "What search engines and AI assistants read about its site.", included: seo },
    { href: `/seo/ai?${q}`, icon: "ask", hue: SEO_HUE.solid, deep: SEO_HUE.deep, name: "AI answers", line: "What AI engines answer, and the sites they cite.", included: seo },
    // competitors, from the AI answers (GEO G5): who the engines name instead of you
    { href: `/seo/ai?${q}#ai-share`, icon: "people", hue: "var(--color-gold)", deep: "var(--color-ink)", name: "Competitors", line: "Who AI engines name instead of you.", included: seo },
  ];
  const soon: { icon: IconName; hue: string; name: string; line: string }[] = [
    { icon: "market", hue: "var(--color-d-pr)", name: "Supply chain", line: "Who supplies what you make, and where it could cost less." },
    { icon: "sliders", hue: "var(--color-d-ds)", name: "Verticals", line: "How your line of work is doing, market by market." },
  ];
  return (
    <div className="grid gap-8 pt-2">
      <header className="arrive flex flex-wrap items-end justify-between gap-x-6 gap-y-4 pb-5 border-b border-line">
        <div className="flex items-center gap-3.5 min-w-0">
          <ProjectMark title={pick.title} hue={pick.hue} size={52} />
          <div className="grid gap-1 min-w-0">
            <span className="text-[12.5px] font-semibold text-ink-3">Business analytics</span>
            <h1 title={pick.title} className="font-display font-[800] text-[26px] md:text-[32px] leading-[1.1] tracking-[-0.035em] text-ink truncate">{pick.title}</h1>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ProjectSwitch current={pick.id} projects={home.projects} base="/seo" />
          <Link href="/seo" className={`group/move ${LINE}`}>All projects</Link>
        </div>
      </header>
      <ul className={`${GRID} list-none p-0`}>
        {built.map((b, i) => (
          // the house hover (lift and a ring in the hue, read from the wrapper); hue-card: the flat tint and its hairline
          <li key={b.name} className="mk-cardwrap arrive grid min-w-0" style={{ "--delay": `${120 + i * 30}ms`, "--rise": "10px" } as React.CSSProperties}>
            <Link href={b.href} className="mk-card hue-card group h-full flex flex-col gap-3 rounded-[20px] p-5 min-h-[168px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink" style={{ "--row-hue": b.hue } as React.CSSProperties}>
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
        {/* still to come, each in its own colour so the page is not grey (Kirill: "put some colour"); not links */}
        {soon.map((s, i) => (
          <li key={s.name} className="arrive grid min-w-0" style={{ "--delay": `${120 + (built.length + i) * 30}ms`, "--rise": "10px" } as React.CSSProperties}>
            <article aria-label={`${s.name}, coming soon`} className="h-full flex flex-col gap-3 rounded-[20px] p-5 min-h-[168px] border border-dashed" style={{ borderColor: `color-mix(in srgb, ${s.hue} 45%, var(--color-line))`, background: `color-mix(in srgb, ${s.hue} 6%, var(--color-surface))` }}>
              <div className="flex items-center gap-2.5 min-w-0">
                <IconTile icon={s.icon} accent={s.hue} size={36} />
                <h2 className="min-w-0 text-[16px] font-semibold text-ink"><span className="block truncate">{s.name}</span></h2>
                <span className="ml-auto"><Tag title="Not built yet">Coming soon</Tag></span>
              </div>
              <span className="flex-1 text-[13.5px] leading-[1.5] text-ink-2">{s.line}</span>
            </article>
          </li>
        ))}
      </ul>
    </div>
  );
}
