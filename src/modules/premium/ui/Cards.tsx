// The plans side by side: the price large, what it gives row by row, your plan marked, and one button each. The next plan up wears
// the page's one bright button; a pending change shows on its card and holds every other choice until it is paid or withdrawn.
import { Approx } from "@/ui/Approx";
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
    <div id="plans" className="grid md:grid-cols-3 gap-3 scroll-mt-6 items-stretch">
      {all.map((p, i) => {
        const caps = capsOf(p); const f = featuresOf(p); const h = planHue(p.code); const mine = p.code === me.plan.code; const pending = p.code === pendingCode;
        const rows: [string, string][] = [
          // Free's credits come once, to try; the paid plans' every month (Plans p1)
          p.credits_monthly > 0 ? ["AI credits a month", n(p.credits_monthly)] : ["AI credits", p.credits_once > 0 ? `${n(p.credits_once)} once, to try` : "none"], ["Open jobs at once", capWord(caps.open_jobs)], ["Open projects at once", capWord(caps.projects)], ["Societies you belong to", capWord(caps.rooms)], // 12,000 not 12000 (26 V-43)
          ["Saved searches", `${capWord(caps.searches)}, alerts ${f.instant_alerts ? "at once" : "daily"}`], ["Jobs one Studio brief makes", capWord(caps.studio_jobs)], ["Templates", capWord(caps.templates)],
          ["How many are viewing a job", f.look_counts ? "yes" : "no"], ["Market filters", f.more_filters ? "plus poster, terms, society" : "field, price, deadline"],
          ["Network reach", reachWords(f.reach_depth)], ["SEO & GEO", f.seo_scan ? "included" : "no"], ...(oneFee ? [] : [["Fee on work you post", feePct(p)] as [string, string]]),
        ];
        return (
          <article key={p.code} id={`plan-${p.code}`} aria-label={`${p.name}${mine ? ", your plan" : ""}`} className="rounded-[28px] p-6 grid gap-5 content-start scroll-mt-6 min-w-0"
            style={mine ? { background: h.room, color: h.deep, boxShadow: `inset 0 0 0 2px ${h.solid}` } : { background: "var(--color-surface)" }}>
            <div className="flex items-center justify-between gap-2 min-h-7">
              <span className="text-[12px] uppercase tracking-[0.16em] font-bold pl-2" style={{ color: h.deep, boxShadow: `inset 3px 0 0 ${h.solid}` }}>{p.name}</span>
              {mine && <span className="rounded-full px-3 py-1 text-[12px] font-bold" style={{ background: h.deep, color: h.room }}>Your plan</span>}
              {pending && !mine && <span className="rounded-full px-3 py-1 text-[12px] font-bold bg-sunk text-ink">Waiting for payment</span>}
            </div>
            <span className="font-display font-[800] tracking-[-0.04em] leading-none text-[44px]">{p.monthly_minor === 0n ? "Free" : fmt(p.monthly_minor, p.currency)}{p.monthly_minor !== 0n && <span className="text-[14px] font-semibold tracking-normal"> a month<Approx minor={p.monthly_minor} currency={p.currency} /></span>}</span>
            {/* the six-month price and what it saves against six months paid one by one, in money, never a rounded percent */}
            {p.six_months_minor !== null && p.monthly_minor > 0n && <span className="text-[13.5px] -mt-3">or <b>{fmt(p.six_months_minor, p.currency)}</b> for six months{p.monthly_minor * 6n > p.six_months_minor ? `, saving ${fmt(p.monthly_minor * 6n - p.six_months_minor, p.currency)}` : ""}</span>}
            <div className="min-h-[44px] grid items-center">
              {mine ? null
                : canManage && !pendingCode ? (
                  <div className="flex flex-wrap gap-2 items-start">
                    <ActForm action={subscribeAction} submit={p.code === "standard" ? "Move to Free" : `Choose ${p.name}`} tone={p.code === nextUp ? "brand" : i < mineAt ? "quiet" : "line"} className="[&>div]:mt-0" follow={false}><input type="hidden" name="plan" value={p.code} /><input type="hidden" name="months" value="1" /></ActForm>
                    {p.six_months_minor !== null && p.monthly_minor > 0n && <ActForm action={subscribeAction} submit={`Six months, ${fmt(p.six_months_minor, p.currency)}`} tone="line" className="[&>div]:mt-0" follow={false}><input type="hidden" name="plan" value={p.code} /><input type="hidden" name="months" value="6" /></ActForm>}
                  </div>)
                : null}
            </div>
            <ul className="grid text-[13.5px]">
              {rows.map(([k, v]) => <li key={k} className="flex justify-between gap-3 py-2 border-t" style={{ borderColor: mine ? "rgba(0,0,0,.1)" : "var(--color-line-2)" }}><span>{k}</span><span className="font-semibold text-right">{v}</span></li>)}
            </ul>
          </article>
        );
      })}
    </div>
  );
}
