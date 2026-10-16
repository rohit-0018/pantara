// What each plan allows (legacy/src/app/premium/page.tsx "Capacity"): one row per thing a plan sets, each plan a dot in its hue on a
// logarithmic line so ten and ten thousand read on one rule, and a black notch where you are now.
import { H } from "@/ui/proto";
import { planHue } from "./plan-hue";
import { capsOf, featuresOf, feePct, type PlanRow, type Mine } from "./types";

type Row = { label: string; values: (number | null)[]; you: number | null; unit?: (v: number) => string };

export function Allows({ all, me }: { all: PlanRow[]; me: Mine }) {
  const rows: Row[] = [
    { label: "Jobs open at once", values: all.map((p) => capsOf(p).open_jobs ?? null), you: me.usage.open_jobs },
    { label: "Projects", values: all.map((p) => capsOf(p).projects ?? null), you: me.usage.projects },
    { label: "Rooms you run", values: all.map((p) => capsOf(p).rooms ?? null), you: me.usage.rooms },
    { label: "Credits a month: the assistant, the Studio and scans, out of one pool", values: all.map((p) => p.credits_monthly), you: null },
    { label: "Network reach", values: all.map((p) => featuresOf(p).reach_depth ?? 2), you: null, unit: (v) => `${v} steps` },
  ];
  return (
    <section className="grid gap-3">
      <H sub="Read from the plans as they are set today.">What each plan allows</H>
      <div className="rounded-[20px] bg-surface overflow-hidden">
        <div className="flex items-center gap-x-4 gap-y-1 flex-wrap px-5 py-3 bg-sunk text-[12px] font-semibold">
          <span className="uppercase tracking-[0.12em] text-[11px] text-ink-2 mr-auto">Capacity</span>
          {all.map((p) => <span key={p.code} className="inline-flex items-center gap-1.5"><span aria-hidden className="w-2.5 h-2.5 rounded-full" style={{ background: planHue(p.code).solid }} />{p.name}</span>)}
          <span className="inline-flex items-center gap-1.5"><span aria-hidden className="w-[2px] h-3 bg-ink" />You, now</span>
        </div>
        {rows.map((r) => {
          const max = Math.max(1, ...r.values.map((v) => v ?? 0), r.you ?? 0);
          const pos = (v: number) => `${(Math.log10(v + 1) / Math.log10(max + 1)) * 100}%`;
          return (
            <div key={r.label} className="grid md:grid-cols-[1.1fr_1.4fr_auto] gap-x-6 gap-y-2 items-center px-5 py-3 border-t border-line">
              <span className="text-[13.5px]">{r.label}</span>
              <div className="relative h-4 mx-1.5">
                <div className="absolute left-0 right-0 top-1/2 h-px bg-line" />
                {r.you !== null && <span className="absolute top-0 w-[2px] h-4 bg-ink -translate-x-1/2" style={{ left: pos(r.you) }} title={`you: ${r.you}`} />}
                {all.map((p, i) => r.values[i] !== null && <span key={p.code} className="absolute top-1/2 w-3 h-3 rounded-full -translate-x-1/2 -translate-y-1/2" style={{ left: pos(r.values[i]!), background: planHue(p.code).solid }} title={`${p.name}: ${r.values[i]}`} />)}
              </div>
              <span className="font-mono text-[12px] text-ink-2 md:text-right whitespace-nowrap">{r.you !== null ? <b className="text-ink">you: {r.you}</b> : r.unit ? all.map((p, i) => r.values[i] === null ? null : <span key={p.code} className="mr-2 md:mr-0 md:ml-2">{r.unit!(r.values[i]!)}</span>) : null}</span>
            </div>
          );
        })}
        <div className="grid md:grid-cols-[1.1fr_2fr] gap-x-6 gap-y-1 px-5 py-3 border-t border-line text-[13.5px]">
          <span>Fee on settled work</span>
          <span className="font-mono text-[12.5px] flex gap-4 flex-wrap">{all.map((p) => <span key={p.code}>{p.name} {feePct(p)}</span>)}</span>
        </div>
        <div className="grid md:grid-cols-[1.1fr_2fr] gap-x-6 gap-y-1 px-5 py-3 border-t border-line text-[13.5px]">
          <span>SEO & GEO scans</span>
          <span className="font-mono text-[12.5px] flex gap-4 flex-wrap">{all.map((p) => <span key={p.code}>{p.name} {featuresOf(p).seo_scan ? "included" : "on credits"}</span>)}</span>
        </div>
        <p className="px-5 py-3 bg-sunk text-[12px] text-ink-2 leading-[1.5]">The dots move when you change plan. The black notch is what you use now. The scale is logarithmic, so small and large caps read on the same rule.</p>
      </div>
    </section>
  );
}
