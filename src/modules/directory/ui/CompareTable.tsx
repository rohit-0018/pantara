// The shortlist's comparison: pick two to four, read them in columns. The picks live in the address, so a comparison can be sent as a link.
import Link from "next/link";
import { COMPARE_MAX, compareRows, toggled, type Compared } from "../compare";

export function CompareTable({ all, on, fieldName, left = [] }: { all: Compared[]; on: string[]; fieldName: (id: string) => string; left?: string[] }) {
  if (all.length < 2) return null;
  const cs = on.flatMap((h) => all.find((c) => c.handle === h) ?? []);
  const rows = compareRows(cs, fieldName);
  const full = on.length >= COMPARE_MAX;
  return (
    <section id="compare" aria-labelledby="compare-h" className="grid gap-4 min-w-0 scroll-mt-6">
      <h2 id="compare-h" className="font-display font-[800] text-[22px] md:text-[26px] tracking-[-0.03em] leading-none">Compare</h2>
      <div role="group" aria-label={`Companies to compare, up to ${COMPARE_MAX}`} className="flex flex-wrap gap-2">
        {all.map((c) => {
          const picked = on.includes(c.handle), shut = full && !picked;
          const look = `tap-44 inline-flex items-center h-10 max-md:h-11 px-4 rounded-full text-[13.5px] font-semibold max-w-full ${picked ? "bg-ink text-paper" : shut ? "border border-line text-ink-3" : "border border-line bg-surface text-ink hover:border-ink/30"}`;
          if (shut) return <span key={c.handle} title={`${COMPARE_MAX} at most`} className={look}><span className="truncate">{c.name}</span></span>;
          return <Link key={c.handle} scroll={false} replace aria-current={picked ? "true" : undefined} href={`/directory/shortlist?compare=${toggled(on, c.handle).join(",")}`} className={`${look} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink`}><span className="sr-only">{picked ? "Take off " : "Add "}</span><span className="truncate">{c.name}</span></Link>;
        })}
      </div>
      {(left.length > 0 || full) && <p role="status" className="text-[14px] text-ink-2">Compare up to four{left.length ? `; ${left.map((h) => all.find((c) => c.handle === h)?.name ?? h).join(", ")} ${left.length === 1 ? "was" : "were"} left out` : ""}. Take one off to add another.</p>}
      {cs.length < 2 ? <p className="text-[14px] text-ink-2">Pick two or more.</p> : (<>
        {/* on a phone each line of the comparison stacks its companies under it: four columns were wider than the screen and the page went
            sideways (tester 2026-12-12); from md up the table below */}
        <div role="region" aria-label="The companies one under another" className="md:hidden rounded-[22px] bg-surface border border-line divide-y divide-line">
          {rows.map((r) => (
            <div key={r.label} className="grid gap-1.5 px-4 py-3">
              <h3 className="text-[13px] text-ink-2">{r.label}</h3>
              <dl className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-x-3 gap-y-1 text-[14px]">
                {r.cells.map((v, i) => <div key={i} className="contents"><dt className="font-semibold truncate">{cs[i]!.name}</dt><dd className={`break-words ${r.best.includes(i) ? "font-bold text-verified-deep" : v === "Private" || v === "Not said" ? "text-ink-3" : "text-ink"}`}>{v}{r.best.includes(i) && <span className="sr-only"> (highest)</span>}</dd></div>)}
              </dl>
            </div>
          ))}
        </div>
        <div role="region" aria-label="The companies side by side" tabIndex={0} className="max-md:hidden rounded-[22px] bg-surface border border-line overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
          <table className="w-full border-collapse text-[14px] table-fixed" style={{ minWidth: `${96 + cs.length * 130}px` }}>
            <thead><tr className="border-b border-line">
              <th scope="col" className="sticky left-0 z-[1] bg-surface w-[96px] md:w-[140px] px-3 md:px-4 py-4 text-left"><span className="sr-only">What is compared</span></th>
              {cs.map((c) => <th key={c.handle} scope="col" className="px-3 md:px-4 py-4 text-left align-top font-display font-[800] text-[16px] tracking-[-0.02em] break-words"><Link href={`/record/${c.handle}`} className="hover:underline">{c.name}</Link></th>)}
            </tr></thead>
            <tbody>{rows.map((r) => (
              <tr key={r.label} className="border-t border-line first:border-t-0 align-top">
                <th scope="row" className="sticky left-0 z-[1] bg-surface px-3 md:px-4 py-3 text-left font-normal text-ink-2">{r.label}</th>
                {r.cells.map((v, i) => <td key={i} className={`px-3 md:px-4 py-3 break-words ${r.best.includes(i) ? "font-bold text-verified-deep" : v === "Private" || v === "Not said" ? "text-ink-3" : "text-ink"}`}>{v}{r.best.includes(i) && <span className="sr-only"> (highest)</span>}</td>)}
              </tr>
            ))}</tbody>
          </table>
        </div>
      </>)}
    </section>
  );
}
