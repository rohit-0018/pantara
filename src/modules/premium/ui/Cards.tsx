// The plans side by side: the price large, what it gives row by row, your plan marked, and one button each. The next plan up wears
// the page's one bright button; a pending change shows on its card and holds every other choice until it is paid or withdrawn.
import { Approx } from "@/ui/Approx";
import { BorderBeam } from "@/ui/Fx";
import { fmt } from "@/core/money";
import { ActForm } from "@/ui/ActForm";
import { subscribeAction } from "@/app/_actions/premium";
import { planHue } from "./plan-hue";
import { capsOf, featuresOf, feePct, type PlanRow, type Mine } from "./types";
import { capWord, reachWords } from "@/core/plan-shape";
const n = (v: number | string | null | undefined) => Number(v ?? 0).toLocaleString("en-GB");

export function Cards({ all, me, canManage, pendingCode }: { all: PlanRow[]; me: Mine; canManage: boolean; pendingCode: string | null }) {
  const mineAt = all.findIndex((p) => p.code === me.plan.code);
  const nextUp = all[mineAt + 1]?.code ?? null;
  const oneFee = new Set(all.map(feePct)).size === 1; // the same fee on every plan is said once above the cards, not three times
  return (
    <div id="plans" className="grid md:grid-cols-3 gap-4 md:gap-5 scroll-mt-6 items-stretch md:pt-3">
      {all.map((p, i) => {
        const h = planHue(p.code); const mine = p.code === me.plan.code; const pending = p.code === pendingCode;
        const pick = p.code === nextUp && !pendingCode;
        const rowsOf = (p: PlanRow): [string, string][] => { const caps = capsOf(p); const f = featuresOf(p); return [
          ["Credits a month", n(p.credits_monthly)], ["Open jobs at once", capWord(caps.open_jobs)], ["Open projects at once", capWord(caps.projects)], ["Societies you belong to", capWord(caps.rooms)], // 12,000 not 12000 (26 V-43)
          ["Saved searches", `${capWord(caps.searches)}, alerts ${f.instant_alerts ? "at once" : "daily"}`], ["Jobs one Studio brief makes", capWord(caps.studio_jobs)], ["Templates", capWord(caps.templates)],
          ["How many are viewing a job", f.look_counts ? "yes" : "no"], ["Market filters", f.more_filters ? "plus poster, terms, society" : "field, price, deadline"],
          ["Network reach", reachWords(f.reach_depth)], ["SEO & GEO scans", f.seo_scan ? "included" : "on credits"], ...(oneFee ? [] : [["Fee on work you post", feePct(p)] as [string, string]]),
        ]; };
        const rows = rowsOf(p); const below = i > 0 ? new Map(rowsOf(all[i - 1]!)) : null; // a value the plan below lacks is marked as the step up
        return (
          <article key={p.code} id={`plan-${p.code}`} aria-label={`${p.name}${mine ? ", your plan" : ""}`} className={`rounded-[28px] grid content-start scroll-mt-6 min-w-0 relative overflow-hidden bg-surface transition-transform duration-300 ${pick ? "md:-translate-y-3" : ""}`}
            style={{ boxShadow: mine ? `0 0 0 2px ${h.solid}, 0 24px 48px -20px color-mix(in oklab, ${h.solid} 55%, transparent)` : pick ? "0 0 0 2px var(--color-brand), var(--lift-2)" : "var(--lift-1)" }}>
            {p.code === "house" && <BorderBeam />}
            <div className="p-6 pb-5 grid gap-4" style={{ background: `linear-gradient(160deg, ${h.room}, color-mix(in oklab, ${h.room} 40%, var(--color-surface)))`, color: h.deep }}>
              <div className="flex items-center justify-between gap-2 min-h-7">
                <span className="inline-flex items-center gap-2 text-[12.5px] uppercase tracking-[0.16em] font-bold"><span aria-hidden className="w-2.5 h-2.5 rounded-full" style={{ background: h.solid }} />{p.name}</span>
                {mine && <span className="rounded-full px-3 py-1 text-[12px] font-bold" style={{ background: h.deep, color: h.room }}>Your plan</span>}
                {pending && !mine && <span className="rounded-full px-3 py-1 text-[12px] font-bold bg-surface text-ink">Waiting for payment</span>}
              </div>
              <span className="font-display font-[800] tracking-[-0.04em] leading-none text-[52px]">{p.monthly_minor === 0n ? "Free" : fmt(p.monthly_minor, p.currency)}{p.monthly_minor !== 0n && <span className="text-[14px] font-semibold tracking-normal"> a month<Approx minor={p.monthly_minor} currency={p.currency} /></span>}</span>
            </div>
            <div className="px-6 pt-5 pb-6 grid gap-4">
              {mine ? null
                : canManage && !pendingCode ? <ActForm action={subscribeAction} submit={p.code === "standard" ? "Move to Free" : `Choose ${p.name}`} tone={pick ? "brand" : i < mineAt ? "quiet" : "line"} className="[&>div]:mt-0 [&_button]:w-full" follow={false}><input type="hidden" name="plan" value={p.code} /></ActForm>
                : null}
              <ul className="grid text-[13.5px]">
                {rows.map(([k, v]) => { const up = below !== null && below.get(k) !== v; return (
                  <li key={k} className="flex justify-between items-baseline gap-3 py-2 border-t border-line-2">
                    <span className="inline-flex items-baseline gap-2 text-ink-2"><span aria-hidden className="text-[11px] font-bold" style={{ color: up ? h.deep : "var(--color-ink-4)" }}>{up ? "▲" : "•"}</span>{k}</span>
                    <span className="font-semibold text-right" style={{ color: up ? h.deep : undefined }}>{v}</span>
                  </li>); })}
              </ul>
            </div>
          </article>
        );
      })}
    </div>
  );
}
