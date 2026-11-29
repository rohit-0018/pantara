// AI answers at a glance, for Insights (GEO G5): each tracked brand's latest figures with their counts and the change since the run before,
// each opening its evidence on /seo/ai. Nothing here is computed afresh: it reads the runs' frozen snapshots.
import Link from "next/link";

type Row = { project: string; name: string; run: string | null; at: Date | null; visibility: number | null; recommendation: number | null; n: number; before: number | null };
const pct = (v: number | null) => (v === null ? "—" : `${Math.round(v * 100)}%`);

export function AiGlance({ rows, title = "AI answers" }: { rows: Row[]; /** where it is shown beside one project, it says it is the company's (design/38 #10) */ title?: string }) {
  if (!rows.length) return null;
  return (
    <section aria-labelledby="ai-glance-h" className="rounded-[20px] border border-line bg-surface p-5 grid gap-3">
      <div className="flex items-baseline gap-2"><h2 id="ai-glance-h" className="text-[15px] font-semibold flex-1">{title}</h2><Link href="/seo/ai" className="text-[12.5px] font-semibold underline underline-offset-2">Open</Link></div>
      <ul className="grid gap-2">{rows.map((r) => (
        <li key={r.project} className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-[13.5px]">
          <Link href={r.run ? `/seo/ai?run=${r.run}` : `/seo/ai?p=${r.project}`} className="font-semibold underline underline-offset-2 min-w-[8rem]">{r.name}</Link>
          {r.run ? (<>
            <span>Named in {pct(r.visibility)} of {r.n} answers{r.before !== null && r.visibility !== null ? <span className={r.visibility >= r.before ? "text-verified-deep" : "text-disputed-deep"}> ({r.visibility >= r.before ? "+" : ""}{Math.round((r.visibility - r.before) * 100)} pts)</span> : null}</span>
            {r.recommendation !== null && <span className="text-ink-2">Recommended in {pct(r.recommendation)}</span>}
          </>) : <span className="text-ink-2">No finished run yet</span>}
        </li>
      ))}</ul>
      <p className="text-[12px] text-ink-3">From each model&apos;s API with web search, not the consumer apps; a change smaller than the run-to-run volatility on the AI answers page is noise.</p>
    </section>
  );
}
