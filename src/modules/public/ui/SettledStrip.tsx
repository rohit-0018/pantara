// What settled lately, edge to edge (legacy SettledStrip): each bar a real settled job, as wide as what it settled for, in its field's
// colour. From six rows it runs, the set repeated until one pass is wider than any screen so the loop never shows a gap; under six the
// rows stand still, because a strip of three circling would read as more work than there is. CSS only (globals.css .settled-*).
import Link from "next/link";
import { themed } from "@/ui/themed";
import { Money } from "@/ui/proto";
import type { lastSettled } from "@/modules/jobs/queries";

type Row = Awaited<ReturnType<typeof lastSettled>>[number];
const RUNS = 6, SCREEN = 1700, GAP = 10, SPEED = 26; // px a second, the prototype's velocity
const ago = (d: Date | string | null) => { if (!d) return ""; const h = (Date.now() - new Date(d).getTime()) / 3600_000; return h < 1 ? "now" : h < 24 ? `${Math.round(h)}h` : `${Math.round(h / 24)}d`; };

export function SettledStrip({ rows }: { rows: Row[] }) {
  const prices = rows.map((r) => Number(r.price));
  const lo = Math.min(...prices), hi = Math.max(...prices);
  const width = (v: number) => (hi === lo ? 170 : Math.round(130 + ((Math.log(v) - Math.log(lo)) / (Math.log(hi) - Math.log(lo))) * 170));
  const run = rows.length >= RUNS;
  const pass = rows.reduce((t, r) => t + width(Number(r.price)) + GAP, 0);
  const sets = run ? Math.max(1, Math.ceil(SCREEN / Math.max(1, pass))) : 1;
  // one pass is the rows `sets` times; the track is two passes, so moving it by half loops without a seam. Only the first set is read.
  const items = run ? Array.from({ length: sets * 2 }, () => rows).flat() : rows;
  return (
    <div className={`settled-strip settled-bleed ${run ? "settled-run" : ""}`} style={run ? { ["--settled-secs" as string]: `${Math.round((sets * pass) / SPEED)}s` } : undefined}>
      <ol className="settled-track">
        {items.map((r, i) => {
          const copy = i >= rows.length;
          return (
            <li key={`${r.id}-${i}`} aria-hidden={copy || undefined}>
              <Link href={`/jobs/${r.code}`} tabIndex={copy ? -1 : undefined} className="grid gap-1.5 rounded-[12px] px-2.5 py-2 hover:brightness-[1.03]" style={{ width: width(Number(r.price)), background: themed(r.hue_room), color: themed(r.hue_deep) }}>
                <span aria-hidden className="h-[4px] rounded-full" style={{ background: r.hue_solid }} />
                <span className="flex items-baseline gap-1.5 min-w-0 text-[12px] whitespace-nowrap"><Money minor={r.price} currency={r.currency} size={13} weight={800} className="font-mono shrink-0" /><span className="truncate min-w-0">{r.field_name}{ago(r.paid_at ?? r.confirmed_at) && ` · ${ago(r.paid_at ?? r.confirmed_at)}`}</span></span>
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
