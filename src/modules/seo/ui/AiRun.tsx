"use client";
// A run, read (2026-12-08, the owner: "full restyle"): two columns as Money's overview. The wide one is the reading, most important first:
// the figures, who the engines name, what moved, then what the answers say and what to do. Every answer runs the full width under both. The narrow one is
// the run's frame: the runs, how far it holds, the sites cited, topics, steadiness, brands not tracked, and the report. A figure, a brand,
// a site or a topic is a press that keeps its answers in the list (GEO spec §44: every figure drills down to its answers).
import { useMemo, useState } from "react";
import { ButtonLink } from "@/ui/prim";
import { CARD, CHIP, TONE_CHIP } from "./ai-ui";
import { NONE, type Filter, type Metric, type RunView } from "./ai-types";
import { Figures, WhoNamed, ByEngine } from "./AiFigures";
import { Claims, Steps } from "./AiFindings";
import { Quality, Sites, Topics, Steady, AlsoNamed, Report } from "./AiSide";
import { Evidence, filterAnswers } from "./AiEvidence";

const at = (ms: number) => ({ "--delay": `${ms}ms` }) as React.CSSProperties;

export function AiRun({ v, runs, since, trend, experiments }: { v: RunView; /** the runs list, the side column's head */ runs?: React.ReactNode;
  /** what moved since the last run, the figures run by run, and what was changed: read by the page, drawn in their place here */ since?: React.ReactNode; trend?: React.ReactNode; experiments?: React.ReactNode }) {
  const targetBrand = v.brands.find((b) => b.is_target);
  const target = targetBrand?.id ?? null;
  const live = v.run.state === "queued" || v.run.state === "running";
  const done = v.run.state === "done" || v.run.state === "partial";
  const [f, setF] = useState<Filter>(NONE);
  const shown = useMemo(() => filterAnswers(v.answers, f, target), [v.answers, f, target]);
  const focus = (patch: Partial<Filter>) => { setF((x) => ({ ...x, ...patch })); document.getElementById("ai-evidence")?.scrollIntoView({ behavior: "smooth", block: "start" }); };
  const open = (m: Metric) => focus({ metric: f.metric?.key === m.key ? null : m });
  const back = v.answers.filter((a) => a.status === "completed" || a.status === "failed").length;
  return (
    <div className="grid gap-9 min-w-0">
      <div className="grid gap-7 xl:grid-cols-[minmax(0,1fr)_360px] items-start min-w-0">
        <div className="grid gap-9 content-start min-w-0">
          {live && (
            <div role="status" className={`${CARD} arrive flex items-center justify-between gap-3 flex-wrap px-4 md:px-5 py-3.5`}>
              <span className="flex items-center gap-2.5 flex-wrap"><b className="text-[14.5px] font-semibold text-ink">Asking the engines</b><span className={`${CHIP} ${TONE_CHIP.brand} tabular-nums`}>{back} of {v.answers.length} back</span></span>
              <ButtonLink href={`/seo/ai?run=${v.run.id}`} tone="line" size="sm">Refresh</ButtonLink>
            </div>
          )}
          <div className="arrive min-w-0"><Figures headline={v.metrics.headline} picked={f.metric?.key ?? null} open={open} /></div>
          {v.metrics.headline[0] && <div className="arrive min-w-0" style={at(80)}><WhoNamed you={v.metrics.headline[0]} share={v.metrics.share} sentiment={v.metrics.sentiment} name={targetBrand?.name ?? "You"} f={f} open={open} focus={focus} /></div>}
          {since && <div className="scroll-rise min-w-0">{since}</div>}
          {trend && <div className="scroll-rise min-w-0">{trend}</div>}
          {v.byEngine && v.byEngine.length > 1 && <div className="scroll-rise min-w-0"><ByEngine rows={v.byEngine} /></div>}
          {v.claims && v.claims.length > 0 && <div className="scroll-rise min-w-0"><Claims claims={v.claims} /></div>}
          {v.opportunities && v.opportunities.length > 0 && <div className="scroll-rise min-w-0"><Steps list={v.opportunities} runId={v.run.id} done={done} focus={focus} /></div>}
          {experiments && <div className="scroll-rise min-w-0">{experiments}</div>}
        </div>
        <aside aria-label="This run" className="grid gap-4 content-start min-w-0">
          {runs && <div className="arrive grid min-w-0" style={at(40)}>{runs}</div>}
          {v.quality && v.quality.length > 0 && <div className="arrive grid min-w-0" style={at(100)}><Quality parts={v.quality} /></div>}
          <div className="arrive grid min-w-0" style={at(160)}><Sites sources={v.sources} top={v.topDomains} f={f} focus={focus} /></div>
          {v.byTopic && v.byTopic.length > 1 && <div className="scroll-rise grid min-w-0"><Topics rows={v.byTopic} f={f} focus={focus} /></div>}
          {v.stability && v.stability.volatility != null && <div className="scroll-rise grid min-w-0"><Steady s={{ ...v.stability, volatility: v.stability.volatility }} /></div>}
          {v.discovered && v.discovered.length > 0 && <div className="scroll-rise grid min-w-0"><AlsoNamed list={v.discovered} projectId={v.run.project_id ?? ""} /></div>}
          <div className="scroll-rise grid min-w-0"><Report runId={v.run.id} done={done} shareId={v.run.share_id ?? null} handle={v.handle ?? null} methodology={v.methodology ?? []} /></div>
        </aside>
      </div>
      <Evidence v={v} target={target} f={f} setF={setF} shown={shown} />
    </div>
  );
}
