// The Projects list's own insights (client call 2026-11-07, 16:18: "overall insights on your projects, views, clicks and market"): how the
// jobs of every project the company owns do on the market, beside the SEO & GEO door the call put next to them. Counts only, nobody named.
import Link from "next/link";
import type { Insights } from "../workspace-queries";

const fig = (n: number) => n.toLocaleString("en-GB");

export function ProjectsPulse({ insights, seo }: { insights: Insights; /** the plan includes SEO & GEO scans */ seo: boolean }) {
  const cells = [
    { n: insights.views, label: "views", sub: `by ${fig(insights.viewers)} compan${insights.viewers === 1 ? "y" : "ies"}` },
    { n: insights.viewsWeek, label: "this week", sub: "views in the last 7 days" },
    { n: insights.saved, label: "saved", sub: "companies keeping a job" },
    { n: insights.offers, label: "offers", sub: "other terms proposed" },
    { n: insights.questions, label: "questions", sub: "asked on your jobs" },
  ];
  return (
    <section aria-label="How your projects do" className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_300px] items-stretch">
      <div className="rounded-[20px] bg-surface border border-line p-4 md:p-5 grid gap-3">
        <div className="flex items-baseline justify-between gap-3 flex-wrap">
          <b className="text-[13px] font-semibold">Your projects on the market</b>
          <span className="text-[12px] text-ink-3">{fig(insights.posted)} posted job{insights.posted === 1 ? "" : "s"} · {fig(insights.open)} open · {fig(insights.closed)} settled</span>
        </div>
        <dl className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {cells.map((c) => (
            <div key={c.label} className="grid gap-0.5"><dt className="sr-only">{c.label}</dt>
              <dd className="font-display font-[800] text-[26px] leading-none tracking-[-0.03em] tabular-nums">{fig(c.n)}</dd>
              <span className="text-[12px] font-semibold text-ink-2">{c.label}</span><span className="text-[11px] text-ink-3">{c.sub}</span></div>
          ))}
        </dl>
        <p className="text-[11.5px] text-ink-3">A view is one company opening one of your project jobs on one day; your own looks are not counted. Clicks beyond opening a job are not counted yet.</p>
      </div>
      <div className="rounded-[20px] bg-sunk p-4 md:p-5 grid gap-2 content-between">
        <span className="grid gap-1"><b className="text-[13px] font-semibold">Business analytics</b>
          <span className="text-[12.5px] text-ink-2">{seo ? "What search engines and AI assistants read about your site; each fix comes back as a job you can post." : "Scans of your site by search engines and AI assistants are part of House."}</span></span>
        <Link href={seo ? "/seo/site" : "/premium#plan-house"} className="justify-self-start inline-flex items-center h-9 rounded-full bg-surface border border-line px-4 text-[13px] font-semibold hover:bg-paper">{seo ? "Scan a site" : "See House"}</Link>
      </div>
    </section>
  );
}
