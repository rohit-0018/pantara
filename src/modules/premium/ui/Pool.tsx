// One pool and what has come out of it (legacy/src/app/analyst, the usage panel): what is left, one bar of this month's spends by kind
// against what is left, each kind with its figure, and what each costs. The rail's ring and the Plans meter read the same balance.
import Link from "next/link";
import { StackBar, Label } from "@/ui/proto";
import type { creditUse } from "../queries";

// only the kinds something charges for today (assistant.ask, studio.plan, seo.scan); search and suggestion have prices and no caller
const COST_WORDS: Record<string, string> = { answer: "a question about your record", draft: "drafting a job", decompose: "a cut", visibility: "an SEO scan", ai_work: "a large piece of Pantara AI work", ai_work_small: "a short piece", ai_work_std: "a full piece", ai_change_small: "a small change to it", ai_change_big: "a bigger change" };
const HUES = ["var(--color-brand)", "var(--color-d-it)", "var(--color-d-tk)", "var(--color-d-gr)", "var(--color-d-rs)", "var(--color-d-fe)"];

export function Pool({ u, plans = true, id }: { u: Awaited<ReturnType<typeof creditUse>>; /** a link to Plans, off on Plans itself */ plans?: boolean; id?: string }) {
  const parts = u.kinds.map((k, i) => ({ label: k.label, value: k.n, hue: HUES[i % HUES.length]! }));
  const cost = u.prices.filter((p) => p.credits > 0 && COST_WORDS[p.kind] && (p.kind !== "visibility" || !u.seoIncluded));
  return (
    <section id={id} aria-label="Credits" className="rounded-[28px] bg-surface p-6 grid gap-4 content-start scroll-mt-6 min-w-0">
      <Label>One pool, and what has come out of it</Label>
      <div className="flex items-baseline gap-2 flex-wrap">
        <span className="font-display font-[800] text-[52px] leading-none tracking-[-0.04em]">{u.left.toLocaleString("en-GB")}</span>
        <span className="text-[13px] text-ink-2">credits left · {u.monthly > 0 ? `${u.monthly.toLocaleString("en-GB")} come with your plan each month` : u.once > 0 ? `${u.once.toLocaleString("en-GB")} came once with Free, to try; a paid plan adds credits every month` : "your plan adds none"}</span>
      </div>
      <StackBar height={16} legend={false} total={u.used + u.left} parts={[...parts, { label: "left", value: u.left, hue: "var(--color-sunk)" }]} />
      {u.kinds.length > 0 ? (
        <ul className="grid gap-1.5 text-[13px]" aria-label="Spent this month">
          {parts.map((p) => <li key={p.label} className="flex items-center gap-2 rounded-[10px] bg-sunk px-2.5 py-1.5"><span aria-hidden className="w-3 h-3 rounded-[4px]" style={{ background: p.hue }} /><span className="flex-1">{p.label}</span><b className="tabular-nums">{p.value.toLocaleString("en-GB")}</b></li>)}
          <li className="flex items-center gap-2 pt-1.5 border-t border-line-2 text-ink-2"><span className="flex-1">Spent this month</span><b className="tabular-nums text-ink">{u.used.toLocaleString("en-GB")}</b></li>
        </ul>
      ) : <p className="text-[13px] text-ink-2">Nothing spent this month. An answer that was refused, or had nothing behind it, is never charged.</p>}
      {cost.length > 0 && (
        <p className="text-[12px] text-ink-2 border-t border-line-2 pt-3">
          The Assistant and the Studio draw on the same pool (Business analytics scans are part of House, not paid in credits). What each costs: {cost.map((p) => `${COST_WORDS[p.kind]} ${p.credits}`).join(" · ")}. A question about a screen is free.
        </p>
      )}
      {plans && <Link href="/premium#ladder" className="justify-self-start inline-flex items-center min-h-9 px-4 rounded-full bg-sunk hover:bg-line text-[13px] font-semibold">See what each plan allows</Link>}
    </section>
  );
}
