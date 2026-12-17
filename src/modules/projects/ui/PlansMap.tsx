// The plans map (Checklist 40-41): one card per plan, a business's goals side by side. Each card says its goal, whether it is on track,
// at risk or stuck (and why), how much is done, its pot and what it spent, the next step, who is on it and its due date; a repeating plan
// is marked; "Waits on" names the plans it waits on, drawn as an arrow from card to card on a wide screen. A card opens that plan's page,
// its brick map. Server component; the new-plan form is the one client part (ActForm).
import Link from "next/link";
import { fmt } from "@/core/money";
import { ActForm } from "@/ui/ActForm";
import { newPlanAction } from "@/app/_actions/project-page";
import { STATUS_LABEL, CADENCE_LABEL, type PlanCardView } from "../plans-map";

type Gate = { ok: true } | { ok: false; why: string };
const TONE: Record<PlanCardView["status"], { bg: string; fg: string }> = {
  done: { bg: "var(--color-ok-lit, #e7f6ec)", fg: "var(--color-ok-deep, #17663a)" },
  on_track: { bg: "var(--color-ok-lit, #e7f6ec)", fg: "var(--color-ok-deep, #17663a)" },
  at_risk: { bg: "var(--color-gold-lit)", fg: "var(--color-gold-deep)" },
  stuck: { bg: "var(--color-warn-lit, #fdecec)", fg: "var(--color-warn-deep, #9b1c1c)" },
};
const field = "rounded-[10px] border border-line bg-paper px-2.5 py-1.5 text-[13px] min-w-0";

export const plansLine = (cards: PlanCardView[]) => {
  const n = cards.filter((c) => !c.basics).length;
  const stuck = cards.filter((c) => c.status === "stuck").length, risk = cards.filter((c) => c.status === "at_risk").length;
  return `${n} ${n === 1 ? "plan" : "plans"}${stuck ? ` · ${stuck} stuck` : ""}${risk ? ` · ${risk} at risk` : ""}${!stuck && !risk && n ? " · all on track" : ""}`;
};

function Card({ c, code, names, dueSays }: { c: PlanCardView; code: string; names: Map<string, string>; dueSays: (d: string) => string }) {
  const tone = TONE[c.status];
  const repeat = CADENCE_LABEL[c.cadence];
  const share = c.all ? c.done / c.all : 0;
  const href = c.basics ? `/projects/${code}#basics` : `/projects/${code}/plans/${c.planId}`;
  return (
    <li id={`plan-${c.planId}`} data-plan-card={c.planId} className="relative grid gap-2.5 rounded-[18px] border border-line bg-surface p-4 min-w-0 hover:border-ink-3 transition-colors">
      <div className="flex items-start justify-between gap-2">
        <Link href={href} className="font-semibold text-[15px] leading-[1.25] tracking-[-0.015em] text-ink hover:underline after:absolute after:inset-0 after:content-[''] [overflow-wrap:anywhere]">{c.goal}</Link>
        <span className="shrink-0 rounded-full px-2 py-[2px] text-[11.5px] font-semibold" style={{ background: tone.bg, color: tone.fg }}>{STATUS_LABEL[c.status]}</span>
      </div>
      {(repeat || c.successMeasure) && <p className="text-[12.5px] text-ink-2 flex flex-wrap gap-x-2">{repeat && <span className="font-semibold" title="This plan's jobs come round again each period">↻ {repeat}</span>}{c.successMeasure && <span>Success: {c.successMeasure}</span>}</p>}
      {c.why && <p className="text-[12.5px] font-semibold" style={{ color: tone.fg }}>{c.why}</p>}
      <div className="grid gap-1">
        <div className="h-[6px] rounded-full bg-line overflow-hidden" aria-hidden><div className="h-full rounded-full bg-ink" style={{ width: `${Math.round(share * 100)}%` }} /></div>
        <span className="text-[12px] text-ink-3">{c.all ? `${c.done} of ${c.all} done` : "No jobs yet"}</span>
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[12.5px]">
        {c.pot && <><dt className="text-ink-3">Pot</dt><dd className="text-ink-2">{fmt(BigInt(c.pot.used), c.pot.currency)} of {fmt(BigInt(c.pot.size), c.pot.currency)} · {fmt(BigInt(c.pot.spent), c.pot.currency)} spent</dd></>}
        {c.next && <><dt className="text-ink-3">Next</dt><dd className="text-ink-2 [overflow-wrap:anywhere]">{c.next}</dd></>}
        {c.who.length > 0 && <><dt className="text-ink-3">Who</dt><dd className="text-ink-2">{c.who.join(", ")}</dd></>}
        {c.due && <><dt className="text-ink-3">Due</dt><dd className="text-ink-2">{dueSays(c.due)}</dd></>}
        {c.waitsOn.length > 0 && <><dt className="text-ink-3">Waits on</dt><dd className="text-ink-2">{c.waitsOn.map((w, i) => <a key={w} href={`#plan-${w}`} className="relative z-[1] hover:underline" data-plan-arrow={`${c.planId}->${w}`}>{i > 0 ? ", " : ""}→ {names.get(w) ?? "another plan"}</a>)}</dd></>}
      </dl>
    </li>
  );
}

export function PlansMap({ cards, code, projectId, canEdit, gate, dueSays }: { cards: PlanCardView[]; code: string; projectId: string; canEdit: boolean; gate: Gate; dueSays: (d: string) => string }) {
  const names = new Map(cards.map((c) => [c.planId, c.goal]));
  return (
    <section id="plans" aria-labelledby="plans-h" className="scroll-mt-4 grid gap-3 min-w-0">
      <div className="flex items-baseline justify-between gap-3 flex-wrap">
        <h2 id="plans-h" className="text-[17px] font-semibold tracking-[-0.015em] text-ink">Plans</h2>
        <span className="text-[12.5px] text-ink-3">{plansLine(cards)}</span>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 min-w-0">
        {cards.map((c) => <Card key={c.planId} c={c} code={code} names={names} dueSays={dueSays} />)}
      </ul>
      {canEdit && (
        <details className="rounded-[14px] border border-dashed border-line p-3" data-fold-action>
          <summary className="cursor-pointer text-[13px] font-semibold text-ink-2">Start a new plan</summary>
          <ActForm action={newPlanAction} submit="Start the plan" gate={gate} className="mt-3 grid gap-2">
            <input type="hidden" name="projectId" value={projectId} />
            <label className="grid gap-1"><span className="text-[12.5px] font-semibold">The goal</span><input name="goal" required minLength={3} maxLength={400} placeholder="Get 40 bookings a month" className={field} /></label>
            <div className="grid gap-2 sm:grid-cols-2">
              <label className="grid gap-1"><span className="text-[12.5px] font-semibold">How success is measured</span><input name="successMeasure" maxLength={160} placeholder="40 bookings a month" className={field} /></label>
              <label className="grid gap-1"><span className="text-[12.5px] font-semibold">Repeats</span><select name="cadence" defaultValue="once" className={field}><option value="once">Once</option><option value="weekly">Every week</option><option value="monthly">Every month</option></select></label>
            </div>
          </ActForm>
        </details>
      )}
    </section>
  );
}
