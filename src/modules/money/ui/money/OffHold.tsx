// Work agreed with no money held here: the two sides pay each other directly, so it never travels the road above. Money says it anyway,
// so a company that holds a taken job does not read "nothing has moved". Each row opens its job.
import Link from "next/link";
import { fmt } from "@/core/money";
import { H, StateMark } from "@/ui/proto";
import { DemoMark } from "@/ui/prim";
import { demoShownLine } from "@/core/settled";
import type { OffHold as Data } from "../../money-queries";
import { TONE, plural } from "./tones";
import { Faced } from "@/ui/FaceName";
import { FigCard } from "./Tiles";
import "./money-depth.css";

const sums = (by: Record<string, bigint>) => Object.entries(by).map(([c, v]) => fmt(v, c)).join(" and ");

export function OffHold({ o }: { o: Data }) {
  if (o.total === 0) return null;
  const figs = [
    { label: "You owe, both ticked", f: o.owing, tone: TONE.toFund.deep, bar: TONE.toFund.solid },
    { label: "Owed to you, both ticked", f: o.owed, tone: TONE.received.deep, bar: TONE.received.solid },
    { label: "Still running", f: o.running, tone: TONE.heldForYou.deep, bar: TONE.heldForYou.solid },
  ].filter((x) => x.f.n > 0);
  return (
    <section id="off-hold" className="grid gap-4" aria-labelledby="off-hold-h">
      <H sub="No money is held for these. The two sides pay each other directly, so they never travel the road above.">
        <span id="off-hold-h">Paid between you</span>
      </H>
      {figs.length > 0 && (
        <div className="flex gap-3 flex-wrap rise-stagger">
          {figs.map((x) => (
            <FigCard key={x.label} bar={x.bar} className="grid gap-0.5 px-5 py-4 min-w-[200px]">
              <span className="font-display font-[800] text-[30px] tracking-[-0.03em] leading-none" style={{ color: x.tone }}>{sums(x.f.by)}</span>
              <span className="text-[12.5px] text-ink-2">{x.label} · {plural(x.f.n, "job")}</span>
            </FigCard>
          ))}
        </div>
      )}
      <ul className="grid gap-1.5">
        {o.rows.map((r) => (
          <li key={r.id}>
            <Link href={`/jobs/${r.code}`} className="m-end grid sm:flex sm:items-center gap-x-3 gap-y-1 px-4 py-3 hover:bg-sunk min-w-0 motion-safe:transition-transform motion-safe:hover:translate-x-1">
              <span className="flex items-baseline gap-2.5 min-w-0 sm:flex-1"><span className="font-mono text-[12px] text-ink-3 whitespace-nowrap">{r.code}</span><span className="text-[13.5px] font-semibold min-w-0 truncate">{r.title}</span></span>
              <span className="flex items-center gap-2.5 flex-wrap">
                <span className="text-[12.5px] text-ink-2">{r.issued ? "done by " : "for "}<Faced face={r.otherFace}>{r.other}</Faced></span>
                <StateMark state={r.state} size="sm" />
                {!r.counts && <DemoMark />}
                <span className="ml-auto text-[13.5px] font-bold whitespace-nowrap">{fmt(r.price, r.currency)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {o.total > o.rows.length && <Link href="/work" className="text-[13px] underline">and {o.total - o.rows.length} more on My Work</Link>}
      {o.uncounted > 0 && <p className="text-[12.5px] text-ink-3">{demoShownLine(o.uncounted)}</p>}
    </section>
  );
}
