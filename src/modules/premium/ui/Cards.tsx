// The plans side by side, each a card in its own colours (Kirill 2026-11-26: "Plans need to sell ... it should be classes, colours, maybe
// certain things highlighted"): the plan's badge and price, then what it adds over the plan below, and its buttons under the card. The
// card leans toward the pointer (ui/fx/Tilt: a display card, so the buttons sit below it, never on the leaning face) and the three rise in
// turn. House carries every perk its row gives it, and Pantara Life highlighted, marked Coming soon (not built: DEVIATIONS 2026-10-13).
// The next plan up wears the page's one bright button; a pending change shows on its card and holds every other choice until it is paid
// or withdrawn.
import { Approx } from "@/ui/Approx";
import { fmt } from "@/core/money";
import { ActForm } from "@/ui/ActForm";
import { Tilt } from "@/ui/fx/Tilt";
import { PlanBadge } from "@/ui/PlanBadge";
import { subscribeAction } from "@/app/_actions/premium";
import { planHue } from "./plan-hue";
import { perksOf, noLimits, type Extra } from "./perks";
import type { PlanRow, Mine } from "./types";
import "./plans-depth.css";

const Tick = ({ color }: { color: string }) => (
  <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 mt-[1px]"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
);

/** Pantara Life on House's card (Kirill 2026-11-26: "Pantara Life is a perk of House", "should be highlighted as a premium"): House's
 *  accent, and Coming soon, since Life is not built this month and no plan row carries it. */
function Life() {
  return (
    <div className="plan-life rounded-[18px] p-4 grid gap-1" style={{ background: "var(--house-accent)", color: "var(--house-on)" }}>
      <span className="flex items-center justify-between gap-2 flex-wrap">
        <b className="font-display font-[800] text-[19px] tracking-[-0.02em] leading-tight">Pantara Life</b>
        <span className="rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold" style={{ background: "var(--house-on)", color: "var(--house-accent)" }}>Coming soon</span>
      </span>
      <span className="text-[13px] leading-snug">Co-founders, mentors, investors and hires, matched from your record.</span>
    </div>
  );
}

export function Cards({ all, me, canManage, pendingCode, extra = {} }: { all: PlanRow[]; me: Mine; canManage: boolean; pendingCode: string | null; /** perks the rows do not carry (House's free raises) */ extra?: Extra }) {
  const mineAt = all.findIndex((p) => p.code === me.plan.code);
  const nextUp = all[mineAt + 1]?.code ?? null;
  return (
    <div id="plans" className="grid md:grid-cols-3 gap-5 scroll-mt-6 items-stretch">
      {all.map((p, i) => {
        const h = planHue(p.code); const mine = p.code === me.plan.code; const pending = p.code === pendingCode;
        const pick = p.code === nextUp && !pendingCode; const house = p.code === "house";
        const below = i > 0 ? all[i - 1]! : null;
        const perks = perksOf(p, below, extra);
        const strong = mine || house; // your plan and House wear a full ring in their colour; the others a hairline
        return (
          <article key={p.code} id={`plan-${p.code}`} aria-label={`${p.name}${mine ? ", your plan" : ""}`} data-plan={p.code}
            className="plan-card grid grid-rows-[1fr_auto] gap-3 min-w-0 scroll-mt-6" style={{ "--i": i } as React.CSSProperties}>
            <Tilt max={5} className="plan-face h-full rounded-[28px]" style={{ background: h.room, "--ring": strong ? h.solid : h.line, "--ring-w": strong ? "2px" : "1px", "--glow": h.solid } as React.CSSProperties}>
              <div className="h-full p-6 grid content-start gap-5">
                <div className="flex items-center justify-between gap-2 min-h-7">
                  <PlanBadge code={p.code} name={p.name} />
                  {mine ? <span className="rounded-full px-3 py-1 text-[12px] font-bold" style={{ background: h.solid, color: h.on }}>Your plan</span>
                    : pending ? <span className="rounded-full px-3 py-1 text-[12px] font-bold bg-surface text-ink">Waiting for payment</span>
                    : noLimits(p) ? <span className="text-[12.5px] font-bold" style={{ color: h.deep }}>No limits</span> : null}
                </div>
                <div className="grid gap-1.5">
                  <span className="font-display font-[800] tracking-[-0.04em] leading-none text-[44px]" style={{ color: h.deep }}>{fmt(p.monthly_minor, p.currency)}<span className="text-[14px] font-semibold tracking-normal text-ink-2"> a month{p.monthly_minor !== 0n && <Approx minor={p.monthly_minor} currency={p.currency} />}</span></span>
                  {/* the six-month price and what it saves against six months paid one by one, in money, never a rounded percent */}
                  {p.six_months_minor !== null && p.monthly_minor > 0n && <span className="text-[13px] text-ink-2">or <b className="text-ink">{fmt(p.six_months_minor, p.currency)}</b> for six months{p.monthly_minor * 6n > p.six_months_minor ? `, saving ${fmt(p.monthly_minor * 6n - p.six_months_minor, p.currency)}` : ""}</span>}
                </div>
                <div className="grid gap-2.5 pt-4 border-t" style={{ borderColor: h.line }}>
                  <span className="text-[12.5px] font-semibold" style={{ color: h.deep }}>{below ? `Everything in ${below.name}, plus` : "To start"}</span>
                  <ul className="grid gap-2 text-[13.5px] leading-snug text-ink">
                    {perks.map((t, j) => <li key={t} className="plan-perk flex items-start gap-2.5" style={{ "--j": j } as React.CSSProperties}><Tick color={h.deep} />{t}</li>)}
                  </ul>
                </div>
                {house && <Life />}
              </div>
            </Tilt>
            {!mine && canManage && !pendingCode && (
              <div className="grid gap-2 content-start">
                <ActForm action={subscribeAction} submit={p.code === "standard" ? "Move to Free" : `Choose ${p.name}`} tone={pick ? "brand" : i < mineAt ? "quiet" : "line"} className="[&>div]:mt-0 [&_button]:w-full" follow={false}><input type="hidden" name="plan" value={p.code} /><input type="hidden" name="months" value="1" /></ActForm>
                {p.six_months_minor !== null && p.monthly_minor > 0n && <ActForm action={subscribeAction} submit={`Six months, ${fmt(p.six_months_minor, p.currency)}`} tone="line" className="[&>div]:mt-0 [&_button]:w-full" follow={false}><input type="hidden" name="plan" value={p.code} /><input type="hidden" name="months" value="6" /></ActForm>}
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}
