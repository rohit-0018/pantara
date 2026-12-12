// The Projects list's own insights (client call 2026-11-07, 16:18: "overall insights on your projects, views, clicks and market"), since
// 2026-12-08 a quiet card in the list's side column as Money's and the Societies': how the jobs of every project the company owns do on the
// market as three cells and a few rows, and the door to Business analytics at its foot. Counts only, nobody named.
import { ButtonLink } from "@/ui/prim";
import { Icon } from "@/ui/icons";
import type { Insights } from "../workspace-queries";
import { SIDE, SIDE_H } from "./look";
import "./list.css";

const fig = (n: number) => n.toLocaleString("en-GB");

/** Shown once any job was ever posted, withdrawn ones too: their views still count (QA 2026-12-12 #47). */
export const showsPulse = (i: Pick<Insights, "ever"> | null | undefined) => !!i && i.ever > 0;

export function ProjectsPulse({ insights, seo }: { insights: Insights; /** the plan includes SEO & GEO scans */ seo: boolean }) {
  const cells = [{ n: insights.views, label: insights.views === 1 ? "View" : "Views" }, { n: insights.viewsWeek, label: "This week" }, { n: insights.offers, label: insights.offers === 1 ? "Offer" : "Offers" }];
  const rows = [
    { label: "Companies looking", n: insights.viewers }, { label: "Saved", n: insights.saved }, { label: "Questions", n: insights.questions },
    { label: "Open jobs", n: insights.open }, { label: "Settled jobs", n: insights.closed },
  ];
  return (
    <section aria-labelledby="pulse-h" className={`${SIDE} arrive`} style={{ "--delay": "180ms" } as React.CSSProperties}>
      <h2 id="pulse-h" className={SIDE_H}>On the market</h2>
      <ul className="grid grid-cols-3 gap-px rounded-[14px] overflow-hidden bg-line shadow-[0_0_0_1px_var(--color-line)]">
        {cells.map((x) => (
          <li key={x.label} className="bg-surface grid gap-1 px-3 py-3 min-w-0">
            <b className="font-display font-[800] text-[22px] leading-none tracking-[-0.03em] tabular-nums text-ink">{fig(x.n)}</b>
            <span className="text-[12px] leading-tight text-ink-2">{x.label}</span>
          </li>
        ))}
      </ul>
      <dl className="grid gap-2 text-[13.5px]">
        {rows.map((x) => <div key={x.label} className="flex items-baseline justify-between gap-3"><dt className="text-ink-2">{x.label}</dt><dd className="font-semibold text-ink tabular-nums">{fig(x.n)}</dd></div>)}
      </dl>
      <div className="flex items-center justify-between gap-3 pt-3.5 border-t border-line">
        <span className="text-[13.5px] font-semibold text-ink">Business analytics</span>
        <ButtonLink href={seo ? "/seo/site" : "/premium#plan-house"} tone="line" size="sm">{seo ? "Scan a site" : <><Icon name="crown" size={13} />See House</>}</ButtonLink>
      </div>
    </section>
  );
}
