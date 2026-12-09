"use client";
// The run's side column (2026-12-08 restyle, as Money's and Societies' quiet side cards): how far the run holds, the sites the answers
// cite, the topics, how steady repeat answers are, brands named but not tracked, and the report's sharing. Each row that stands for
// answers is a press that keeps them in the list. The methodology the query writes sits behind the Report card's "i".
import { ActForm } from "@/ui/ActForm";
import { trackCompetitorAction, shareRunAction, unshareRunAction } from "@/app/_actions/seo";
import { Bar, CHIP, COUNT, Cells, Info, SIDE, SIDE_H, TONE_CHIP, initials, pct, plural } from "./ai-ui";
import { KIND, type Filter, type RunView } from "./ai-types";

const LEVEL: Record<string, [string, string]> = { good: ["Good", TONE_CHIP.good], fair: ["Fair", TONE_CHIP.warn], weak: ["Weak", TONE_CHIP.bad], not_tested: ["Not tested", TONE_CHIP.plain] };
const ROW = "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-[12px] px-2 py-2 min-w-0 text-left transition-colors motion-reduce:transition-none";
const PRESS = `${ROW} w-full cursor-pointer hover:bg-sunk aria-pressed:bg-[color:var(--tint-brand)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink`;

export function Quality({ parts }: { parts: NonNullable<RunView["quality"]> }) {
  const n = (l: string) => parts.filter((p) => p.level === l).length;
  return (
    <section aria-labelledby="ai-quality" className={SIDE}>
      <h2 id="ai-quality" className={SIDE_H}>Run quality</h2>
      <Cells cells={[{ n: n("good"), label: "Good" }, { n: n("fair"), label: "Fair" }, { n: n("weak"), label: "Weak" }]} />
      <ul className="grid -mx-2">{parts.map((q) => (
        <li key={q.key} className={ROW}>
          <span className="flex items-center gap-2 min-w-0"><span className="text-[13.5px] text-ink truncate">{q.label}</span><Info about={q.label.toLowerCase()}>{q.says}</Info></span>
          <span className={`${CHIP} ${(LEVEL[q.level] ?? LEVEL.not_tested!)[1]}`}>{(LEVEL[q.level] ?? LEVEL.not_tested!)[0]}</span>
        </li>
      ))}</ul>
    </section>
  );
}

const kindChip = (k: string) => (k === "owned" ? TONE_CHIP.brand : k === "competitor_owned" ? TONE_CHIP.bad : TONE_CHIP.plain);

export function Sites({ sources, top, f, focus }: { sources?: RunView["sources"]; /** the plain count per site, for a run read before sources were classed */ top: [string, number][]; f: Filter; focus: (p: Partial<Filter>) => void }) {
  const rows = sources?.top.length ? sources.top.map((t) => ({ domain: t.domain, n: t.n, kind: t.kind as string | null })) : top.map(([domain, n]) => ({ domain, n, kind: null }));
  const most = Math.max(1, ...rows.map((r) => r.n));
  const total = sources?.concentration?.total ?? rows.reduce((t, r) => t + r.n, 0);
  return (
    <section aria-labelledby="ai-cited" className={SIDE}>
      <h2 id="ai-cited" className={SIDE_H}>Cited sites <span className={COUNT}>{total}</span></h2>
      {rows.length === 0 ? <p className="text-[13.5px] text-ink-2">No citations</p> : (<>
        {sources?.concentration && <Cells cells={[{ n: rows.length, label: rows.length === 1 ? "Site" : "Sites" }, { n: pct(sources.concentration.top5), label: "Held by the top five" }]} />}
        <ul className="grid -mx-2">{rows.map((r, i) => (
          <li key={r.domain}>
            <button type="button" onClick={() => focus({ domain: f.domain === r.domain ? "" : r.domain })} aria-pressed={f.domain === r.domain} className={PRESS}>
              <span className="grid gap-1.5 min-w-0">
                <span className="flex items-center gap-2 min-w-0"><span className="text-[13.5px] font-semibold text-ink truncate">{r.domain}</span>{r.kind && <span className={`${CHIP} ${kindChip(r.kind)} !h-5 !px-2 !text-[11px]`}>{KIND[r.kind] ?? r.kind}</span>}</span>
                <Bar value={r.n / most} you={r.kind === "owned"} i={i} />
              </span>
              <b className="text-[14px] font-[800] text-ink tabular-nums">{r.n}</b>
            </button>
          </li>
        ))}</ul>
        {sources && sources.byKind.length > 0 && <ul className="flex flex-wrap gap-1.5">{sources.byKind.map((k) => <li key={k.kind} className={`${CHIP} gap-1.5 ${kindChip(k.kind)}`}>{KIND[k.kind] ?? k.kind}<b className="font-[800] tabular-nums">{k.n}</b></li>)}</ul>}
        {sources && sources.gap.length > 0 && (
          <div className="grid gap-2 border-t border-line pt-3.5">
            <h3 className="flex items-center gap-2 text-[13.5px] font-semibold text-ink">Cited for rivals, not you <Info about="sites cited for rivals" align="right">Sites these answers cite beside a competitor more than beside you. An association, not proof of why engines choose.</Info></h3>
            <ul className="grid -mx-2">{sources.gap.map((g) => (
              <li key={g.domain}>
                <button type="button" onClick={() => focus({ domain: g.domain, metric: null })} aria-pressed={f.domain === g.domain} className={PRESS}>
                  <span className="text-[13.5px] font-semibold text-ink truncate">{g.domain}</span>
                  <span className="grid justify-items-end text-[12px] tabular-nums leading-tight"><span className="text-disputed-deep font-semibold">Rivals {g.rival.n} of {g.rival.of}</span><span className="text-ink-3">You {g.you.n} of {g.you.of}</span></span>
                </button>
              </li>
            ))}</ul>
          </div>
        )}
      </>)}
    </section>
  );
}

export function Topics({ rows, f, focus }: { rows: NonNullable<RunView["byTopic"]>; f: Filter; focus: (p: Partial<Filter>) => void }) {
  return (
    <section aria-labelledby="ai-topics" className={SIDE}>
      <h2 id="ai-topics" className={SIDE_H}>Named, by topic <span className={COUNT}>{rows.length}</span></h2>
      <ul className="grid -mx-2">{rows.map((t, i) => (
        <li key={t.topic}>
          <button type="button" onClick={() => focus({ topic: f.topic === t.topic ? "" : t.topic })} aria-pressed={f.topic === t.topic} className={PRESS}>
            <span className="grid gap-1.5 min-w-0"><span className="text-[13.5px] font-semibold text-ink truncate">{t.topic}</span><Bar value={t.den ? t.num / t.den : 0} you i={i} /></span>
            <span className="grid justify-items-end leading-tight"><b className="text-[14px] font-[800] text-ink tabular-nums">{t.den ? pct(t.num / t.den) : "n/a"}</b><span className="text-[12px] text-ink-3 tabular-nums">{t.num} of {t.den}</span></span>
          </button>
        </li>
      ))}</ul>
    </section>
  );
}

export function Steady({ s }: { s: NonNullable<RunView["stability"]> & { volatility: number } }) {
  return (
    <section aria-labelledby="ai-stable" className={SIDE}>
      <h2 id="ai-stable" className={`${SIDE_H} flex items-center gap-2`}>Steadiness
        <Info about="steadiness" align="right">For each prompt and engine asked more than once, the share of its answers that agree on naming you. A figure that moves less than {pct(s.volatility)} between runs is noise.</Info>
      </h2>
      <span className="grid gap-1">
        <b className="font-display font-[800] text-[26px] leading-none tracking-[-0.03em] tabular-nums text-ink">{pct(1 - s.volatility)}</b>
        <span className="text-[12.5px] text-ink-2">Repeat answers agree</span>
      </span>
      <ul className="grid gap-2 border-t border-line pt-3.5">{[...s.perPrompt].sort((a, b) => a.stability - b.stability).slice(0, 4).map((p) => (
        <li key={p.prompt + p.surface} className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3 text-[13px]">
          <span className="grid min-w-0"><span className="text-ink truncate">{p.prompt}</span><span className="text-[12px] text-ink-3 truncate">{p.surface}</span></span>
          <span className="tabular-nums text-ink-2"><b className="font-semibold text-ink">{pct(p.stability)}</b> of {p.repeats}</span>
        </li>
      ))}</ul>
    </section>
  );
}

export function AlsoNamed({ list, projectId }: { list: NonNullable<RunView["discovered"]>; projectId: string }) {
  return (
    <section aria-labelledby="ai-also" className={SIDE}>
      <h2 id="ai-also" className={SIDE_H}>Also named <span className={COUNT}>{list.length}</span></h2>
      <ul className="grid gap-2.5">{list.map((d) => (
        <li key={d.name} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 min-w-0">
          <span aria-hidden className="grid place-items-center size-8 rounded-[10px] bg-sunk text-ink text-[11px] font-bold">{initials(d.name)}</span>
          <span className="grid min-w-0"><span className="text-[14px] font-semibold text-ink truncate">{d.name}</span><span className="text-[12.5px] text-ink-2 tabular-nums">{plural(d.answers, "answer")}</span></span>
          <ActForm action={trackCompetitorAction} submit="Track" tone="line" gate={{ ok: true }} className="[&>div]:mt-0"><input type="hidden" name="name" value={d.name} /><input type="hidden" name="projectId" value={projectId} /></ActForm>
        </li>
      ))}</ul>
    </section>
  );
}

/** The report: private or shared, the link when shared, and how it was measured behind the "i". */
export function Report({ runId, done, shareId, handle, methodology }: { runId: string; done: boolean; shareId: string | null; handle: string | null; methodology: string[] }) {
  const shared = !!(shareId && handle);
  return (
    <section aria-labelledby="ai-report" className={SIDE}>
      <div className="flex items-center justify-between gap-2">
        <h2 id="ai-report" className={`${SIDE_H} flex items-center gap-2`}>Report
          {methodology.length > 0 && <Info about="how this was measured">{methodology.map((m, i) => <span key={i}>{m}</span>)}</Info>}
        </h2>
        <span className={`${CHIP} ${shared ? TONE_CHIP.good : TONE_CHIP.plain}`}>{shared ? "Shared" : "Private"}</span>
      </div>
      {done && (shared ? (<>
        <a href={`/r/${handle}/${shareId}`} target="_blank" rel="noopener" className="rounded-[12px] bg-sunk px-3 py-2.5 text-[13px] font-semibold text-ink truncate underline-offset-2 hover:underline">/r/{handle}/{shareId}</a>
        <ActForm action={unshareRunAction} submit="Stop sharing" tone="line" gate={{ ok: true }} className="[&>div]:mt-0"><input type="hidden" name="runId" value={runId} /></ActForm>
      </>) : <ActForm action={shareRunAction} submit="Share this report" tone="line" gate={{ ok: true }} className="[&>div]:mt-0"><input type="hidden" name="runId" value={runId} /></ActForm>)}
    </section>
  );
}
