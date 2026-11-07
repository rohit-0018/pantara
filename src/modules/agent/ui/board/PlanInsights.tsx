import type { PlanCard } from "@/core/agent/turns";
import { eyebrow } from "../BrickParts";

const LEGAL = new Set(["LE", "CM"]);

/** The plan read three ways (client call 2026-11-04, "Legal brick and In-house section"): legal work first, then what the team can do, then what goes to suppliers. */
export function PlanInsights({ bricks, inHouse }: { bricks: PlanCard[]; /** seqs of rows in a field the company has delivered in */ inHouse: Set<number> }) {
  const groups = [
    { key: "legal", title: "Legal and licences", note: "done by a firm that holds the licence", rows: bricks.filter((b) => LEGAL.has(b.fieldId)) },
    { key: "own", title: "Your team can do", note: "your company profile lists these fields", rows: bricks.filter((b) => !LEGAL.has(b.fieldId) && inHouse.has(b.seq)) },
    { key: "market", title: "Needs a supplier", note: "these go to the market when you post", rows: bricks.filter((b) => !LEGAL.has(b.fieldId) && !inHouse.has(b.seq)) },
  ].filter((g) => g.rows.length > 0);
  if (bricks.length < 2) return null;
  return (
    <section aria-label="Insights" className="grid gap-2">
      <h3 className={eyebrow}>Insights</h3>
      <div className="grid gap-2">
        {groups.map((g) => (
          <div key={g.key} className="rounded-[14px] border border-line bg-surface px-3 py-2.5 grid gap-1.5 content-start">
            <span className="flex items-baseline justify-between gap-2"><b className="text-[12.5px] font-semibold text-ink">{g.title}</b><span className="font-mono text-[11px] text-ink-3">{g.rows.length}</span></span>
            <span className="text-[11px] text-ink-3 leading-snug">{g.note}</span>
            <ul className="grid gap-1">
              {g.rows.map((b) => (
                <li key={b.seq}>
                  <a href={`#job-${b.seq}`} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-[8px] px-1.5 py-1 -mx-1.5 text-[12px] text-ink-2 hover:bg-sunk hover:text-ink">
                    <span aria-hidden className="size-2 rounded-[3px]" style={{ background: b.hue.solid }} />
                    <span className="truncate">{b.seq}. {b.title}</span>
                    {b.weeks !== undefined && <span className="font-mono text-[10.5px] text-ink-3 whitespace-nowrap">≈ {Math.max(1, Math.round(b.weeks))} wk</span>}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
