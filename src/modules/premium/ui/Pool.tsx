// One pool and what has come out of it (legacy/src/app/analyst, the usage panel), cleaned (Kirill 2026-11-26: "probably too much text. Can
// you guys clean up the layout"): what is left, large, with what fills it; one bar of this month's spends against what is left, in the
// credits' one colour (persimmon and its lighter steps, as the rail's ring and its peek draw them; violet is House's alone); each kind with
// its figure; what each thing costs as short chips; then the way to buy more. The rail's ring and the Plans meter read the same balance.
// On Plans (`chart`, client via the user 2026-12-01: Xeeno's credits chart) the same figures are drawn as ./CreditsPanel, its ring and list.
import Link from "next/link";
import { StackBar } from "@/ui/proto";
import type { creditUse } from "../queries";
import { BuyCredits } from "./BuyCredits";
import { CountUp } from "./motion";
import { CreditsPanel } from "./CreditsPanel";

// only the kinds something charges for today (assistant.ask, studio.plan, Pantara AI work); search and suggestion have prices and no caller,
// and an SEO scan is never charged (seo/acts/scan: House's, credits 0)
const COST_WORDS: Record<string, string> = { answer: "A question", draft: "A job draft", decompose: "A cut", ai_work_small: "Pantara AI, short", ai_work_std: "Pantara AI, full", ai_work: "Pantara AI, large", ai_change_small: "A small change", ai_change_big: "A bigger change" };
/** The i-th spend's colour: the brand, then lighter steps of it mixed into the card's own ground, so each holds in both themes. */
export const spendHue = (i: number) => { const pc = [100, 70, 48, 32, 20][Math.min(i, 4)]!; return pc === 100 ? "var(--color-brand)" : `color-mix(in srgb, var(--color-brand) ${pc}%, var(--color-surface))`; };
const n = (v: number) => v.toLocaleString("en-GB");

export function Pool({ u, plans = true, id, chart = false }: { u: Awaited<ReturnType<typeof creditUse>>; /** a link to Plans, off on Plans itself */ plans?: boolean; id?: string;
  /** drawn as the ring and its list, as Plans shows it */ chart?: boolean }) {
  const parts = u.kinds.map((k, i) => ({ label: k.label, value: k.n, hue: spendHue(i) }));
  const cost = u.prices.filter((p) => p.credits > 0 && COST_WORDS[p.kind]);
  if (chart) return <CreditsPanel u={u} id={id} costs={cost.map((p) => ({ kind: p.kind, words: COST_WORDS[p.kind]!, credits: p.credits }))} />;
  const grant = u.monthly > 0 ? `${n(u.monthly)} a month` : u.once > 0 ? `${n(u.once)} once, to try` : "None with your plan";
  return (
    <section id={id} aria-labelledby={id ? `${id}-h` : undefined} aria-label={id ? undefined : "Credits"} className="rounded-[28px] bg-surface p-6 grid gap-5 content-start scroll-mt-6 min-w-0">
      <div className="flex items-end justify-between gap-3 flex-wrap">
        <div className="grid gap-1.5">
          <h2 id={id ? `${id}-h` : undefined} className="text-[13px] font-semibold text-ink-3">Credits</h2>
          <span className="flex items-baseline gap-2"><b className="font-display font-[800] text-[52px] leading-none tracking-[-0.04em] tabular-nums"><CountUp value={u.left} /></b><span className="text-[14px] font-semibold text-ink-2">left</span></span>
        </div>
        <span className="rounded-full bg-sunk px-3 py-1.5 text-[12.5px] font-semibold text-ink-2">{grant}</span>
      </div>
      <StackBar height={14} legend={false} total={u.used + u.left} parts={[...parts, { label: "left", value: u.left, hue: "var(--color-sunk)" }]} />
      {u.kinds.length > 0 ? (
        <ul className="grid gap-px rounded-[16px] overflow-hidden bg-line shadow-[0_0_0_1px_var(--color-line)] text-[13px]" aria-label="Spent this month">
          {parts.map((p) => <li key={p.label} className="flex items-center gap-2.5 bg-surface px-3.5 py-2"><span aria-hidden className="w-2.5 h-2.5 rounded-[3px] shrink-0" style={{ background: p.hue }} /><span className="flex-1 min-w-0 truncate">{p.label}</span><b className="tabular-nums">{n(p.value)}</b></li>)}
          <li className="flex items-center gap-2.5 bg-sunk px-3.5 py-2 text-ink-2"><span className="flex-1">Spent this month</span><b className="tabular-nums text-ink">{n(u.used)}</b></li>
        </ul>
      ) : <p className="text-[13px] text-ink-2">Nothing spent this month.</p>}
      {cost.length > 0 && (
        <div className="grid gap-2">
          <h3 className="text-[12.5px] font-semibold text-ink-3">What each costs</h3>
          <ul className="flex flex-wrap gap-1.5">
            {cost.map((p) => <li key={p.kind} className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full bg-sunk text-[12px] text-ink-2">{COST_WORDS[p.kind]}<b className="text-ink tabular-nums">{p.credits}</b></li>)}
          </ul>
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <BuyCredits />
        {plans && <Link href="/premium#ladder" className="inline-flex items-center min-h-9 px-4 rounded-full bg-sunk hover:bg-line text-[13px] font-semibold">See what each plan allows</Link>}
      </div>
    </section>
  );
}
