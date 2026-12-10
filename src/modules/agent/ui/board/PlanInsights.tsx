import Link from "next/link";
import type { BoardData, PlanCard } from "@/core/agent/turns";
import { fmt } from "@/core/money";
import { halfWeeks } from "@/core/when";
import { Icon } from "@/ui/icons";
import { ButtonLink } from "@/ui/prim";
import { readingsFor, type Readings } from "@/modules/studio/insights";
import { aiMinutes } from "@/modules/studio/board";
import { JobLink } from "@/modules/studio/ui/PlanClient";
import { CARD, CHIP, COUNT, FIG, H2, SIDE_H, plural } from "@/modules/studio/ui/plan-type";

const ROOM = "var(--color-d-fe-room)", DEEP = "var(--color-d-fe-deep)";
const money = (minor: string, currency: string) => fmt(BigInt(minor), currency);
const EMPTY = "text-[13.5px] text-ink-3";

/** Insights, House's panel (client call 2026-11-13, redesign 2026-11-15; 2026-12-08 as Money's cards, the owner: no explainer text): only
 *  what stored rows say, each card something to act on, its heading with a count. A job's typical price is on its own row in the Jobs tab. */
export async function PlanInsights({ bricks, inHouse, premium, insights = [] }: { bricks: PlanCard[]; /** seqs of rows in a field the company has delivered in */ inHouse: Set<number> } & Pick<BoardData, "premium" | "insights">) {
  if (bricks.length < 2) return <p className="rounded-[18px] bg-surface px-5 py-4 text-[14px] text-ink-2 shadow-[inset_0_0_0_1px_var(--color-line)]">Insights need two jobs</p>;
  const r = premium ? await readingsFor(bricks[0]!.planId) : null;
  return (
    <section id="plan-insights" aria-labelledby="insights-h" className="grid gap-3.5 scroll-mt-24 min-w-0">
      <div className="flex items-center gap-2 flex-wrap">
        <h2 id="insights-h" className={H2}>Insights</h2>
        <span className={CHIP} style={{ background: ROOM, color: DEEP }}><Icon name="crown" size={11} />{premium ? "House" : "Part of House"}</span>
      </div>
      {premium === false && <Locked />}
      {premium && r && <Cards bricks={bricks} inHouse={inHouse} insights={insights} r={r} />}
      {premium && !r && <p className={EMPTY}>Could not load</p>}
    </section>
  );
}

function Cards({ bricks, inHouse, insights, r }: { bricks: PlanCard[]; inHouse: Set<number>; insights: NonNullable<BoardData["insights"]>; r: Readings }) {
  const faster = bricks.filter((b) => b.ai?.can && b.ai.mode !== "preview" && b.ai.marketWeeks !== null);
  const signals = insights.filter((i) => i.kind === "market" || i.kind === "wire");
  const bySeq = new Map<number, typeof r.network>();
  for (const x of r.network) bySeq.set(x.seq, [...(bySeq.get(x.seq) ?? []), x]);
  const own = [...inHouse].sort((a, b) => a - b);
  const known = new Set(r.network.map((x) => x.companyId)).size;
  const weeks = faster.reduce((a, b) => a + (b.ai!.marketWeeks ?? 0), 0), mins = faster.reduce((a, b) => a + aiMinutes(b.ai!.mode), 0);
  const seqChip = `${CHIP} bg-sunk text-ink-2 hover:bg-[color:var(--tint-brand)] hover:text-ink transition-colors motion-reduce:transition-none`;
  return (
    <div className="grid gap-4 md:grid-cols-2 items-start min-w-0">
      <section aria-labelledby="who-h" className={`${CARD} arrive grid gap-3.5 md:col-span-2`} style={{ "--delay": "40ms" } as React.CSSProperties}>
        <div className="flex items-center gap-2 flex-wrap">
          <h3 id="who-h" className={SIDE_H}>Who can do it <span className={COUNT}>{known}</span></h3>
          {own.length > 0 && <span className="flex items-center gap-1.5 flex-wrap"><span className={`${CHIP} bg-verified-room text-verified-deep`}>Your team</span>{own.map((s) => <JobLink key={s} seq={s} className={seqChip}>Job {s}</JobLink>)}</span>}
        </div>
        {bySeq.size > 0 ? (
          <ul className="grid gap-3 md:grid-cols-2">
            {[...bySeq].map(([seq, list]) => (
              <li key={seq} className="grid gap-2 content-start rounded-[14px] bg-sunk p-3 min-w-0">
                <JobLink seq={seq} className="text-left text-[12.5px] font-semibold text-ink-2 hover:text-ink truncate">{seq}. {list[0]!.title} · {list[0]!.fieldName}</JobLink>
                {list.map((x) => (
                  <div key={x.companyId} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-[12px] bg-surface px-3 py-2.5 min-w-0">
                    <span className="grid gap-0.5 min-w-0">
                      <Link href={`/record/${x.handle}`} className="truncate text-[14px] font-semibold text-ink hover:underline underline-offset-2">{x.name}</Link>
                      <span className="text-[12.5px] text-ink-2 truncate">{x.n} settled in {x.fieldName} · {x.worked ? "worked with you" : "your network"}</span>
                    </span>
                    <ButtonLink href={x.invite} tone="line" size="sm">Invite</ButtonLink>
                  </div>
                ))}
              </li>
            ))}
          </ul>
        ) : <p className={EMPTY}>No one yet</p>}
      </section>

      <section aria-labelledby="cost-h" className={`${CARD} arrive grid gap-3.5`} style={{ "--delay": "80ms" } as React.CSSProperties}>
        <h3 id="cost-h" className={SIDE_H}>Posting now</h3>
        {r.cost.length > 0 ? r.cost.map((c) => (
          <div key={c.currency} className="grid gap-3">
            <div className="flex items-baseline justify-between gap-3 flex-wrap">
              <b className={`${FIG} text-[30px] text-ink`}>{money(c.pay, c.currency)}</b>
              <span className={`${CHIP} bg-sunk text-ink-2`}>{plural(c.n, "job")}</span>
            </div>
            <dl className="grid gap-2 text-[13.5px] pt-3 border-t border-line">
              <div className="flex items-baseline justify-between gap-3"><dt className="text-ink-2">To the workers</dt><dd className="font-semibold text-ink tabular-nums">{money(c.jobs, c.currency)}</dd></div>
              <div className="flex items-baseline justify-between gap-3"><dt className="text-ink-2">Pantara&apos;s fee</dt><dd className="font-semibold text-ink tabular-nums">{money(c.fee, c.currency)}</dd></div>
            </dl>
          </div>
        )) : <p className={EMPTY}>Nothing priced</p>}
        {r.unpriced > 0 && r.cost.length > 0 && <span className={`${CHIP} justify-self-start bg-[color-mix(in_srgb,var(--color-gold)_18%,transparent)] text-gold-ink`}>{r.unpriced} not priced yet</span>}
      </section>

      {faster.length > 0 && (
        <section aria-labelledby="time-h" className={`${CARD} arrive grid gap-3.5`} style={{ "--delay": "120ms" } as React.CSSProperties}>
          <div className="flex items-baseline justify-between gap-3 flex-wrap">
            <h3 id="time-h" className={SIDE_H}>Time saved <span className={COUNT}>{faster.length}</span></h3>
            <span className={`${CHIP} bg-brand-soft text-brand-ink`}><Icon name="bolt" size={11} />≈ {Math.round(weeks)} wk → {mins} min</span>
          </div>
          <ul className="grid -mx-2">
            {faster.map((b) => (
              <li key={b.seq}>
                <JobLink seq={b.seq} className="w-full grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3 rounded-[12px] px-2 py-2 text-left hover:bg-sunk transition-colors motion-reduce:transition-none">
                  <span className="text-[13.5px] font-semibold text-ink truncate">{b.seq}. {b.title}</span>
                  <span className="text-[12.5px] whitespace-nowrap tabular-nums text-ink-2"><s className="text-ink-3">≈ {halfWeeks(b.ai!.marketWeeks)} wk</s> → <b className="text-ink">≈ {aiMinutes(b.ai!.mode)} min</b></span>
                </JobLink>
              </li>
            ))}
          </ul>
        </section>
      )}

      {signals.length > 0 && (
        <section aria-labelledby="around-h" className={`${CARD} arrive grid gap-3.5`} style={{ "--delay": "160ms" } as React.CSSProperties}>
          <h3 id="around-h" className={SIDE_H}>Around this plan <span className={COUNT}>{signals.length}</span></h3>
          <ul className="grid -mx-2">
            {signals.map((s) => (
              <li key={`${s.kind}-${s.label}`}>
                <Link href={s.href ?? "#"} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-[12px] px-2 py-2 hover:bg-sunk transition-colors motion-reduce:transition-none min-w-0">
                  <span aria-hidden className="grid place-items-center size-8 rounded-[10px] bg-brand-soft text-brand-ink"><Icon name={s.kind === "wire" ? "wire" : "market"} size={14} /></span>
                  <span className="grid gap-0.5 min-w-0"><b className="text-[14px] font-semibold text-ink truncate">{s.label}</b><span className="text-[12.5px] text-ink-2 truncate">{s.detail}</span></span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

/** Off House: what House adds here, as tiles, and the way to it. */
function Locked() {
  const adds = [{ icon: "people", label: "Who can do each job" }, { icon: "card", label: "What posting costs" }, { icon: "market", label: "Market and Wire around it" }] as const;
  return (
    <div className={`${CARD} arrive grid gap-4`}>
      <h3 className={`${SIDE_H} flex items-center gap-2`}><Icon name="lock" size={14} />What House adds</h3>
      <ul className="grid gap-2 sm:grid-cols-3">
        {adds.map((a) => (
          <li key={a.label} className="flex items-center gap-2.5 min-w-0 rounded-[14px] bg-surface px-3 py-2.5 text-[13.5px] font-semibold text-ink shadow-[inset_0_0_0_1px_var(--color-line)]">
            <span aria-hidden className="grid place-items-center size-7 shrink-0 rounded-[9px] bg-sunk text-ink"><Icon name={a.icon} size={15} /></span>
            <span className="min-w-0">{a.label}</span>
          </li>
        ))}
      </ul>
      <ButtonLink href="/premium#ladder" tone="dark" className="justify-self-start">See plans <Icon name="arrow" size={13} /></ButtonLink>
    </div>
  );
}
