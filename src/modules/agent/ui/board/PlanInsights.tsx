import Link from "next/link";
import type { BoardData, PlanCard } from "@/core/agent/turns";
import { fmt } from "@/core/money";
import { Icon } from "@/ui/icons";
import { Fold } from "@/ui/PageTabs";
import { readingsFor, type Readings } from "@/modules/studio/insights";
import { aiMinutes } from "@/modules/studio/board";
import { JobLink } from "@/modules/studio/ui/PlanClient";

const PURPLE = "var(--color-d-fe)", ROOM = "var(--color-d-fe-room)", DEEP = "var(--color-d-fe-deep)";
const money = (minor: string, currency: string) => fmt(BigInt(minor), currency);
const n = (k: number, one: string, many = `${one}s`) => `${k} ${k === 1 ? one : many}`;

/** Insights, House's panel as folds (client call 2026-11-13, redesign 2026-11-15): only what stored rows say, each line something to act on. A job's typical price is on its own row in the Jobs tab. */
export async function PlanInsights({ bricks, inHouse, premium, insights = [] }: { bricks: PlanCard[]; /** seqs of rows in a field the company has delivered in */ inHouse: Set<number> } & Pick<BoardData, "premium" | "insights">) {
  if (bricks.length < 2) return <p className="text-[13px] text-ink-3">Insights read a plan of two jobs or more.</p>;
  const r = premium ? await readingsFor(bricks[0]!.planId) : null;
  return (
    <section id="plan-insights" aria-label="Insights" className="grid gap-3 scroll-mt-24">
      <p className="flex items-center gap-2.5 text-[13px] text-ink-2">
        <span className="inline-flex items-center gap-1 h-6 px-2.5 rounded-full text-[11px] font-bold shrink-0" style={{ background: ROOM, color: DEEP }}><Icon name="crown" size={11} />{premium ? "House" : "Part of House"}</span>
        {premium ? "Who to ask, what posting now comes to, and what is on offer around the plan. Every figure is read from stored work." : "What House adds beside this plan."}
      </p>
      {premium === false && <Locked />}
      {premium && r && <Cards bricks={bricks} inHouse={inHouse} insights={insights} r={r} />}
      {premium && !r && <p className="text-[12.5px] text-ink-3">Insights could not be read just now. Reload the page to try again.</p>}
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
  const first = r.cost[0];
  const weeks = faster.reduce((a, b) => a + (b.ai!.marketWeeks ?? 0), 0), mins = faster.reduce((a, b) => a + aiMinutes(b.ai!.mode), 0);
  const link = "text-[13px] font-semibold text-ink hover:underline underline-offset-2";
  return (
    <>
      <Fold open title="Someone you know can do this" meta={known ? n(known, "company", "companies") : own.length ? `${own.length} by your team` : "none yet"}>
        {own.length > 0 && <p className="text-[12.5px] text-ink-2">Your own team covers {own.map((s, k) => <span key={s}>{k > 0 && ", "}<JobLink seq={s} className={link}>job {s}</JobLink></span>)}: your profile lists those fields.</p>}
        {bySeq.size > 0 ? (
          <ul className="grid gap-2.5 md:grid-cols-2">
            {[...bySeq].map(([seq, list]) => (
              <li key={seq} className="grid gap-1.5 rounded-[14px] bg-paper p-3 shadow-[inset_0_0_0_1px_var(--color-line-2)]">
                <JobLink seq={seq} className="text-left text-[11.5px] font-semibold text-ink-3 hover:text-ink truncate">{seq}. {list[0]!.title} · {list[0]!.fieldName}</JobLink>
                {list.map((x) => (
                  <div key={x.companyId} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
                    <span className="grid min-w-0">
                      <Link href={`/record/${x.handle}`} className="truncate text-[13px] font-semibold text-ink hover:underline underline-offset-2">{x.name}</Link>
                      <span className="text-[11.5px] text-ink-3">{x.n} settled job{x.n === 1 ? "" : "s"} in {x.fieldName} · {x.worked ? "worked with you" : "in your network"}</span>
                    </span>
                    <Link href={x.invite} aria-label={`Invite ${x.name} to job ${seq}`} className="btn-depth inline-flex items-center gap-1 h-7 px-3 rounded-full bg-[var(--color-d-fe)] text-white text-[12px] font-semibold hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">Invite <Icon name="arrow" size={12} /></Link>
                  </div>
                ))}
              </li>
            ))}
          </ul>
        ) : <p className="text-[12.5px] text-ink-3">{own.length ? "No company you have worked with has settled work in the other fields yet." : "No company in your network has settled work in these fields yet. The Market is where to find one."}</p>}
      </Fold>

      <Fold title="Posting now" meta={first ? `${money(first.pay, first.currency)} with the fee` : "nothing priced yet"}>
        {r.cost.length > 0 ? r.cost.map((c) => (
          <div key={c.currency} className="grid gap-0.5">
            <span className="font-display font-[800] text-[30px] leading-none tracking-[-0.03em] tabular-nums" style={{ color: DEEP }}>{money(c.pay, c.currency)}</span>
            <span className="text-[12.5px] text-ink-2">for {n(c.n, "job")}: {money(c.jobs, c.currency)} to the workers and {money(c.fee, c.currency)} Pantara&apos;s fee, which the poster pays on top.</span>
          </div>
        )) : <p className="text-[12.5px] text-ink-3">No job has a price yet, so there is nothing to total.</p>}
        {r.unpriced > 0 && r.cost.length > 0 && <p className="text-[11.5px] text-ink-3">{r.unpriced} job{r.unpriced === 1 ? " has" : "s have"} no price yet, so this is so far.</p>}
      </Fold>

      {faster.length > 0 && (
        <Fold title="Time saved with Pantara AI" meta={`about ${Math.round(weeks)} wk → ${mins} min`}>
          <ul className="grid gap-1">
            {faster.map((b) => (
              <li key={b.seq} className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3 text-[12.5px] text-ink-2">
                <JobLink seq={b.seq} className="text-left truncate hover:text-ink">{b.seq}. {b.title}</JobLink>
                <span className="font-mono text-[11.5px] whitespace-nowrap tabular-nums"><s className="text-ink-3">≈ {b.ai!.marketWeeks} wk</s> → <b className="text-ink">≈ {aiMinutes(b.ai!.mode)} min</b></span>
              </li>
            ))}
          </ul>
          <p className="text-[11.5px] text-ink-3">An estimate. Switch a job to Pantara AI on the Map.</p>
        </Fold>
      )}

      {signals.length > 0 && (
        <Fold title="Around this plan" meta={`${signals.length} open`}>
          <ul className="grid gap-0.5">
            {signals.map((s) => (
              <li key={`${s.kind}-${s.label}`}>
                <Link href={s.href ?? "#"} className="flex gap-2 rounded-[10px] px-2 py-1.5 -mx-2 hover:bg-sunk motion-safe:transition-colors">
                  <Icon name={s.kind === "wire" ? "wire" : "market"} size={13} className="mt-0.5 shrink-0" />
                  <span className="grid min-w-0"><b className="text-[12.5px] font-semibold text-ink truncate">{s.label}</b><span className="text-[11.5px] text-ink-3 leading-snug">{s.detail}</span></span>
                </Link>
              </li>
            ))}
          </ul>
        </Fold>
      )}
    </>
  );
}

function Locked() {
  const adds = ["Companies you know who can do each job, with a link to invite them", "What posting the plan now costs with the fee", "Open Market jobs and Wire posts in the plan's fields"];
  return (
    <div className="rounded-[18px] border border-dashed bg-surface p-5 grid gap-3" style={{ borderColor: `color-mix(in srgb, ${PURPLE} 50%, transparent)` }}>
      <b className="text-[15px] font-semibold flex items-center gap-2"><Icon name="lock" size={14} />What House adds</b>
      <ul className="grid gap-1.5 text-[12.5px] text-ink-2">
        {adds.map((t) => <li key={t} className="flex gap-2"><span aria-hidden className="mt-[7px] size-1.5 shrink-0 rounded-full" style={{ background: PURPLE }} />{t}</li>)}
      </ul>
      <Link href="/premium#ladder" className="btn-depth justify-self-start inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-[var(--color-d-fe)] text-white text-[12.5px] font-semibold hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">See plans <Icon name="arrow" size={13} /></Link>
    </div>
  );
}
