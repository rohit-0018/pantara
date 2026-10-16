// The three plans as dark cards (legacy/src/app/premium/page.tsx): the price large, what it allows row by row, and the one act.
import { fmt } from "@/core/money";
import { PRoom } from "@/ui/proto";
import { ActForm } from "@/ui/ActForm";
import { subscribeAction } from "@/app/_actions/premium";
import { planHue } from "./plan-hue";
import { capsOf, featuresOf, feePct, type PlanRow, type Mine } from "./types";

export function Cards({ all, me, canManage, pending }: { all: PlanRow[]; me: Mine; canManage: boolean; pending: boolean }) {
  return (
    <div id="plans" className="grid md:grid-cols-3 gap-3 scroll-mt-6">
      {all.map((p) => {
        const caps = capsOf(p); const f = featuresOf(p); const h = planHue(p.code); const mine = p.code === me.plan.code;
        const rows: [string, string][] = [
          ["Credits a month", `${p.credits_monthly}`], ["Jobs open at once", `${caps.open_jobs}`], ["Projects", `${caps.projects}`], ["Rooms", `${caps.rooms}`],
          ["Network reach", `${f.reach_depth ?? 2} steps`], ["SEO & GEO scans", f.seo_scan ? "included" : "on credits"],
          ["Fee on settled work", feePct(p)],
        ];
        return (
          <PRoom key={p.code} id={`plan-${p.code}`} tone="dark" as="article" flush className="grid gap-5 content-start scroll-mt-6 px-6 py-7">
            <div className="flex items-start justify-between gap-2">
              <span aria-hidden className="w-10 h-10 rounded-[12px] grid place-items-center" style={{ background: h.room }}><span className="w-3.5 h-3.5 rounded-full" style={{ boxShadow: `inset 0 0 0 3px ${h.deep}` }} /></span>
              {mine && <span className="rounded-full px-3 py-1 text-[11.5px] font-semibold" style={{ background: h.room, color: h.deep }}>yours</span>}
            </div>
            <div className="grid gap-1">
              <span className="text-[11.5px] uppercase tracking-[0.18em] font-bold pl-2" style={{ color: h.lit, boxShadow: `inset 2px 0 0 ${h.lit}` }}>{p.name}</span>
              <span className="font-display font-[800] tracking-[-0.04em] leading-none text-[40px]">{p.monthly_minor === 0n ? "Free" : fmt(p.monthly_minor, p.currency)}{p.monthly_minor !== 0n && <span className="text-[14px] font-normal tracking-normal text-oink-2"> a month</span>}</span>
            </div>
            <ul className="grid text-[13px]">
              {rows.map(([k, v]) => <li key={k} className="flex justify-between gap-3 py-2 border-t border-oline"><span className="text-oink-2">{k}</span><span className="font-mono font-semibold text-right">{v}</span></li>)}
            </ul>
            {mine ? <span className="rounded-full bg-brand-deep2 text-oink-2 text-center py-2.5 text-[14px] font-semibold">You are here</span>
              : canManage && !pending ? <div className="rounded-[20px] bg-surface text-ink p-3"><ActForm action={subscribeAction} submit={p.code === "standard" ? "Move to Standard" : `Choose ${p.name}`} tone={p.code === "standard" ? "quiet" : "brand"} className="[&>div]:mt-0" follow={false}><input type="hidden" name="plan" value={p.code} /></ActForm></div>
              : null}
          </PRoom>
        );
      })}
    </div>
  );
}
