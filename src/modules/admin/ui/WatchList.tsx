// The operator's watch list (Take-Rate §8): leads, never verdicts. Each list says what put a row there, so a person decides what to do.
import Link from "next/link";
import { fmt } from "@/core/money";
import { fmtDate, type Fmt } from "@/core/when";
import type { watchList } from "../watch-queries";
import { BELOW_MARKET, QUIET_PAIR } from "../watch-queries";

type W = Awaited<ReturnType<typeof watchList>>;

function Box({ title, says, n, children }: { title: string; says: string; n: number; children: React.ReactNode }) {
  return (
    <div className="rounded-[20px] bg-surface p-4 grid gap-2 content-start">
      <div className="flex items-baseline justify-between gap-2"><b className="text-[14px]">{title}</b><span className="font-display font-[800] text-[24px] leading-none tabular-nums">{n}</span></div>
      <p className="text-[12.5px] text-ink-2 leading-[1.35]">{says}</p>
      {n === 0 ? <p className="text-[12.5px] text-ink-3">Nothing to look at.</p> : <ul className="grid gap-1.5 text-[13px]">{children}</ul>}
    </div>
  );
}

export function WatchList({ w, tz }: { w: W; tz?: Fmt }) {
  return (
    <div className="grid lg:grid-cols-3 gap-3">
      <Box title="Priced far below the market" n={w.cheap.length} says={`Open jobs under ${Math.round(BELOW_MARKET * 100)}% of the lower quartile their field settles at: a price set low to pay less fee, or the rest paid outside.`}>
        {w.cheap.map((j) => <li key={j.code}><Link className="underline font-mono" href={`/jobs/${j.code}`}>{j.code}</Link> {fmt(j.price, j.currency)} <span className="text-ink-3">vs {fmt(j.p25, j.currency)} (from {j.n}) · {j.name}</span></li>)}
      </Box>
      <Box title="Pairs whose work stopped" n={w.quiet.length} says={`Two companies that settled ${QUIET_PAIR.jobs} or more jobs together, then nothing between them for ${QUIET_PAIR.days} days: they may be working outside Pantara.`}>
        {w.quiet.map((p, i) => <li key={i}>{p.a} → {p.b} <span className="text-ink-3">· {p.n} settled · last {fmtDate(p.last, tz ?? null)}</span></li>)}
      </Box>
      <Box title="Withdrawn after people asked" n={w.withdrew.length} says="Companies that withdrew two or more jobs in 90 days after other companies opened them, asked or offered terms.">
        {w.withdrew.map((c) => <li key={c.handle}><Link className="underline" href={`/record/${c.handle}`}>{c.name}</Link> <span className="text-ink-3">· {c.n} withdrawn</span></li>)}
      </Box>
    </div>
  );
}
