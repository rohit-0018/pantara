import Link from "next/link";
import type { BoardData, PlanCard } from "@/core/agent/turns";
import { fmt } from "@/core/money";
import { Icon } from "@/ui/icons";
import { eyebrow } from "../BrickParts";

const LEGAL = new Set(["LE", "CM"]);

/** The plan read three ways (client call 2026-11-04, "Legal brick and In-house section"): legal work first, then what the team can do, then what goes to suppliers. */
export function PlanInsights({ bricks, inHouse, premium, insights = [] }: { bricks: PlanCard[]; /** seqs of rows in a field the company has delivered in */ inHouse: Set<number> } & Pick<BoardData, "premium" | "insights">) {
  const capital = bricks.filter((b) => b.capital);
  const byAi = bricks.filter((b) => !b.capital && b.ai?.by === "ai");
  const rest = bricks.filter((b) => !b.capital && b.ai?.by !== "ai");
  const locked = capital.find((b) => b.capital!.locked)?.capital!.why;
  const groups = [
    { key: "legal", title: "Legal and licences", note: "done by a firm that holds the licence", rows: rest.filter((b) => LEGAL.has(b.fieldId)) },
    { key: "capital", title: "Capital", note: locked ? `posted in the Capital tab · locked: ${locked}` : "posted in the Capital tab", rows: capital },
    { key: "ai", title: "Pantara AI makes", note: "made here and charged in credits, not posted", rows: byAi },
    { key: "own", title: "Your team can do", note: "your company profile lists these fields", rows: rest.filter((b) => !LEGAL.has(b.fieldId) && inHouse.has(b.seq)) },
    { key: "market", title: "Needs a supplier", note: "these go to the market when you post", rows: rest.filter((b) => !LEGAL.has(b.fieldId) && !inHouse.has(b.seq)) },
  ].filter((g) => g.rows.length > 0);
  if (bricks.length < 2) return null;
  return (
    <section id="plan-insights" aria-label="Insights" className="grid gap-2 scroll-mt-4">
      <h3 className={eyebrow}>Insights</h3>
      <div className="rounded-[14px] border border-line bg-surface divide-y divide-line overflow-hidden">
        {groups.map((g) => (
          <details key={g.key} className="group/g">
            <summary className="list-none [&::-webkit-details-marker]:hidden cursor-pointer flex items-center gap-2 px-3 h-10 hover:bg-sunk/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink">
              <b className="text-[12.5px] font-semibold text-ink">{g.title}</b>
              <span className="min-w-5 h-5 px-1.5 grid place-items-center rounded-full bg-sunk font-mono text-[11px] font-semibold text-ink-2">{g.rows.length}</span>
              <Icon name="chevron" size={13} className="ml-auto text-ink-3 group-open/g:rotate-180 transition-transform motion-reduce:transition-none" />
            </summary>
            <div className="grid gap-1.5 px-3 pb-2.5">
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
          </details>
        ))}
      </div>
      {premium === false && <Locked />}
      {premium && <Premium bricks={bricks} insights={insights} />}
    </section>
  );
}

const KIND_ICON = { price: "money", market: "market", wire: "wire", time: "chart", order: "arrow" } as const;

/** What Insights adds (client call 2026-11-07, P11): every figure is a stored one or says it is an estimate. */
function Premium({ bricks, insights }: { bricks: PlanCard[]; insights: NonNullable<BoardData["insights"]> }) {
  const priced = bricks.filter((b) => b.suggested && !b.capital);
  const faster = bricks.filter((b) => b.ai?.can && b.ai.mode !== "preview" && b.ai.aiHours !== null && b.ai.marketWeeks !== null);
  const signals = insights.filter((i) => i.kind !== "order" && !(i.kind === "price" && priced.length > 0)); // the order lives in the Why card; the prices in their own box above, said once
  const box = "rounded-[14px] border border-line bg-surface px-3 py-2.5 grid gap-1.5 content-start";
  return (
    <div className="grid gap-2">
      {priced.length > 0 && (
        <div className={box}>
          <b className="text-[12.5px] font-semibold text-ink">Suggested price per job</b>
          <ul className="grid gap-1">
            {priced.map((b) => (
              <li key={b.seq} className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-2 text-[12px] text-ink-2">
                <span className="truncate">{b.seq}. {b.title}</span>
                <span className="text-right"><b className="font-mono text-[13px] text-ink">{fmt(BigInt(b.suggested!.price), b.suggested!.currency)}</b> <span className="text-[10.5px] text-ink-3">typical from {b.suggested!.n} settled job{b.suggested!.n === 1 ? "" : "s"}</span></span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {faster.length > 0 && (
        <div className={box}>
          <b className="text-[12.5px] font-semibold text-ink">Time saved with Pantara AI <span className="font-normal text-ink-3">· estimate</span></b>
          <ul className="grid gap-1">
            {faster.map((b) => (
              <li key={b.seq} className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-2 text-[12px] text-ink-2">
                <span className="truncate">{b.seq}. {b.title}</span>
                <span className="font-mono text-[11px] whitespace-nowrap"><s className="text-ink-3">≈ {b.ai!.marketWeeks} wk</s> → <b className="text-ink">{b.ai!.aiHours} h</b></span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {signals.length > 0 && (
        <ul className={box} aria-label="Related on the market and the wire">
          {signals.map((i) => {
            const body = <><Icon name={KIND_ICON[i.kind]} size={13} className="mt-0.5 shrink-0 text-ink-3" /><span className="grid min-w-0"><b className="text-[12px] font-semibold text-ink">{i.label}</b><span className="text-[11.5px] text-ink-3 leading-snug">{i.detail}</span></span></>;
            return <li key={`${i.kind}-${i.label}`}>{i.href ? <Link href={i.href} className="flex gap-2 rounded-[8px] px-1.5 py-1 -mx-1.5 hover:bg-sunk">{body}</Link> : <span className="flex gap-2 px-1.5 py-1 -mx-1.5">{body}</span>}</li>;
          })}
        </ul>
      )}
    </div>
  );
}

function Locked() {
  return (
    <div className="rounded-[14px] border border-dashed border-line bg-sunk/60 px-3 py-2.5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-2.5 gap-y-1 items-start">
      <span aria-hidden className="row-span-2 mt-0.5 size-7 grid place-items-center rounded-full bg-surface text-ink-3"><Icon name="lock" size={14} /></span>
      <span className="flex items-center gap-2"><b className="text-[12.5px] font-semibold text-ink">More insights</b><span className="rounded-full bg-ink text-paper px-2 h-5 inline-flex items-center text-[10.5px] font-semibold">Premium</span></span>
      <span className="text-[11.5px] text-ink-3 leading-snug">A suggested price for each job from settled work, the time Pantara AI saves, related posts on the market and the wire. <Link href="/premium" className="font-semibold text-ink underline underline-offset-2">See plans</Link></span>
    </div>
  );
}
