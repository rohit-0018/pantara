// The canvas beside the conversation (design/29 §The screen): the conversation's plan as bricks, one per job, in the order they happen,
// each in its field's colour with its price from settled work and what it waits on. The conversation changes it; the board opens it whole
// for a hand edit. Several plans in one conversation are tabs, newest last.
import Link from "next/link";
import { fmt } from "@/core/money";
import type { planById } from "@/modules/studio/queries";
import type { FieldHue } from "@/modules/studio/studio-queries";
import { QUIET_HUE } from "@/modules/studio/studio-queries";

type Plan = NonNullable<Awaited<ReturnType<typeof planById>>>;

export function PlanCanvas({ plan, hues, tabs, threadId }: { plan: Plan; hues: Record<string, FieldHue>; tabs: { id: string; label: string }[]; threadId: string }) {
  const cost = Object.entries(plan.estimate.cost ?? {}).map(([c, v]) => fmt(BigInt(v), c)).join(" · ") || "not priced yet";
  const posted = plan.rows.filter((r) => r.postedJobId).length;
  return (
    <div className="grid gap-4 content-start min-w-0">
      {tabs.length > 1 && (
        <nav aria-label="This conversation's plans" className="flex gap-1.5 overflow-x-auto -mx-1 px-1 pb-1">
          {tabs.map((t, i) => (
            <Link key={t.id} href={`/studio?c=${threadId}&plan=${t.id}`} scroll={false} aria-current={t.id === plan.id ? "page" : undefined}
              className={`shrink-0 rounded-full px-3 h-8 inline-flex items-center text-[12px] font-semibold max-w-[180px] ${t.id === plan.id ? "bg-ink text-paper" : "bg-sunk text-ink-2 hover:bg-line"}`}>
              <span className="truncate">{i + 1}. {t.label}</span>
            </Link>
          ))}
        </nav>
      )}
      <header className="grid gap-1.5">
        <span className="text-[11px] uppercase tracking-[0.14em] font-semibold text-ink-3">The plan · {plan.state === "posted" ? "posted" : posted ? `${posted} of ${plan.rows.length} posted` : "not posted"}</span>
        <h2 className="font-display font-[750] tracking-[-0.02em] text-[20px] leading-[1.15] break-words">{plan.objective}</h2>
        <p className="text-[13px] text-ink-2"><b className="text-ink">{plan.rows.length} {plan.rows.length === 1 ? "job" : "jobs"}</b> · {cost}{plan.estimate.weeks ? ` · about ${plan.estimate.weeks} week${plan.estimate.weeks === 1 ? "" : "s"}` : ""}</p>
      </header>
      <ol className="grid gap-2" aria-label="The jobs, in order">
        {plan.rows.map((r) => {
          const h = hues[r.fieldId]?.hue ?? QUIET_HUE;
          const thin = plan.estimate.thinRows?.includes(r.seq);
          return (
            <li key={r.seq} className="rounded-[16px] bg-surface border border-line px-3.5 py-3 grid grid-cols-[auto_minmax(0,1fr)_auto] gap-x-3 gap-y-1 items-baseline" style={{ boxShadow: `inset 4px 0 0 ${h.solid}` }}>
              <span className="font-mono text-[11.5px] font-bold text-ink-3">{r.seq}</span>
              <span className="font-semibold text-[14px] leading-[1.3] break-words">{r.title}</span>
              <span className="font-mono text-[13px] whitespace-nowrap">{r.price ? fmt(r.price, r.currency) : <span className="text-ink-3">no price</span>}</span>
              <span />
              <span className="text-[12px] text-ink-3 col-span-2">
                {hues[r.fieldId]?.name ?? r.fieldId}{r.dependsOn.length ? ` · after ${r.dependsOn.join(", ")}` : " · can start now"}{r.criteria.length ? ` · ${r.criteria.length} done check${r.criteria.length === 1 ? "" : "s"}` : ""}
                {thin && " · few settled jobs to price from"}{r.postedJobId && " · posted"}
              </span>
            </li>
          );
        })}
      </ol>
      <div className="flex gap-2 flex-wrap">
        <Link href={`/studio/${plan.id}`} className="inline-flex items-center h-10 px-4 rounded-full bg-ink text-paper text-[13px] font-semibold hover:opacity-90">Open the board</Link>
        {plan.project && <Link href={`/projects/${plan.project.code}`} className="inline-flex items-center h-10 px-4 rounded-full bg-sunk text-ink text-[13px] font-semibold hover:bg-line">The project</Link>}
      </div>
      <p className="text-[12px] text-ink-3 leading-[1.45]">Change it by saying so (&ldquo;make step 2 cheaper&rdquo;, &ldquo;drop the dashboard&rdquo;), or open the board to edit by hand. Nothing goes on the market until you confirm it.</p>
    </div>
  );
}
