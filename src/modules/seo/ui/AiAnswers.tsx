"use client";
// AI answers (/seo/ai, GEO spec §29-30): setup, a run, figures with their counts, and every answer behind them.
import Link from "next/link";
import { useMemo, useState } from "react";
import { ActForm } from "@/ui/ActForm";
import { Field, Input } from "@/ui/prim";
import { setFactsAction, setBrandsAction, addPromptAction, editPromptAction, retirePromptAction, runAnswersAction, setWeeklyAction, createBrandProjectAction, markDoneAction, shareRunAction, unshareRunAction, trackCompetitorAction } from "@/app/_actions/seo";
import type { Metric } from "../ai-metrics";
import type { RunDiff } from "../ai-queries";
import { SuggestPrompts } from "./SuggestPrompts";

type Gate = { ok: true } | { ok: false; why: string };
type Brand = { id: string; name: string; is_target: boolean; aliases: string[]; domains: string[] };
type Prompt = { id: string; text: string; version: number; brand_class: string; provenance: string; topic?: string | null; funnel?: string | null };
const FUNNEL_WORDS: Record<string, string> = { awareness: "Awareness", discovery: "Discovery", consideration: "Consideration", comparison: "Comparison", purchase: "Purchase", post_purchase: "After purchase" };
type RunRow = { id: string; state: string; created_at: Date; asks: number | null; answered: number | null; failed: number | null; credits_quoted: number };
type Surface = { name: string; label: string };
export type Answer = { id: string; status: string; error_code: string | null; answer_text: string | null; surface_name: string; model: string; surface_type: string; collection_method: string; repeat_index: number; prompt: string; version: number; brand_class: string; /** the prompt's topic */ topic?: string | null;
  mentions: { brand_id: string; start_offset: number; end_offset: number; list_rank: number | null }[]; citations: { role: string; url: string; domain: string; title: string | null }[];
  assessed?: { brand_id: string; classifier: string; present: boolean; recommendation_rank: number | null; recommendation_strength: string; brand_tone: string; recommendation_tone: string; evidence: string; valid: boolean; flags: string[] }[] };
export type RunView = { run: { id: string; state: string; created_at: Date; classifier_version: string; repeats: number; share_id?: string | null; project_id?: string };
  /** the headline figures per engine (spec §29 section 4) */ byEngine?: { surface: string; answered: number; failed: number; figures: Metric[] }[];
  quality?: { key: string; label: string; value: number | null; says: string; level: string }[]; methodology?: string[]; handle?: string | null; answers: Answer[]; brands: { id: string; name: string; is_target: boolean }[];
  metrics: { headline: Metric[]; share: Metric[]; sentiment: { type: string; why: string; n?: number; tones?: Record<string, number>; ids?: string[] } }; topDomains: [string, number][];
  sources?: { top: { domain: string; n: number; kind: string }[]; byKind: { kind: string; n: number }[]; concentration: { top5: number; hhi: number; total: number } | null; gap: { domain: string; gap: number; rival: { n: number; of: number }; you: { n: number; of: number }; ids: string[] }[] };
  opportunities?: { key: string; kind: string; title: string; why: string; mechanism: string; target: string; by: "ai" | "market"; ask: string; ids: string[]; score: number; components: { label: string; value: number }[]; confidence: string; prompts?: string[] }[];
  discovered?: { name: string; answers: number }[];
  claims?: { observation_id: string; topic: string; claim: string; evidence: string; accuracy: string }[];
  byTopic?: { topic: string; num: number; den: number }[]; stability?: { perPrompt: { prompt: string; surface: string; stability: number; repeats: number }[]; volatility: number | null } };
const STRENGTH: Record<string, string> = { primary_recommendation: "Top pick", strong_recommendation: "Strongly recommended", alternative: "One option among others", neutral_information: "Mentioned, not recommended", caution: "With a caution", negative_recommendation: "Advised against", not_recommended: "Not recommended", not_applicable: "Not named" };
const TONE: Record<string, string> = { positive: "positive", mixed_positive: "mostly positive", neutral: "neutral", mixed_negative: "mostly negative", negative: "negative", uncertain: "unclear", not_applicable: "n/a" };

const CARD = "rounded-[20px] border border-line bg-surface p-5 grid gap-4";
const CLASS: Record<string, string> = { branded: "Names you", unbranded: "Category", competitor_branded: "Names a rival" };
const STATE: Record<string, string> = { queued: "Waiting", running: "Asking", done: "Done", partial: "Done, some failed", failed: "Failed", completed: "Answered" };
const KIND: Record<string, string> = { owned: "Your site", competitor_owned: "Competitor", reference: "Reference", community_ugc: "Community", video: "Video", review: "Reviews", news: "News", government: "Government", academic: "Academic", marketplace: "Marketplace", social: "Social", directory: "Directory", unknown: "Other" };
const ACC: Record<string, string> = { incorrect: "Incorrect", outdated: "Out of date", incomplete: "Incomplete", unsupported: "Your facts don't back it", accurate: "Accurate", subjective: "Opinion", cannot_verify: "Can't verify" };
const ACC_ORDER = ["incorrect", "outdated", "incomplete", "unsupported", "cannot_verify", "subjective", "accurate"];
const pct = (v: number | null) => (v === null ? "—" : `${Math.round(v * 100)}%`);

export function AiSetup({ brands, prompts, surfaces, each, suggest = 0, weekly, gate, included, planName, projectId, facts }: { /** credits a round of suggested questions costs; none said at 0 */ suggest?: number; /** the brand project these forms work in */ projectId?: string | null; /** the business's own facts (G8) */ facts?: string | null; brands: Brand[]; prompts: Prompt[]; surfaces: Surface[]; each: number; /** asked again every week, and when next */ weekly?: { repeats: number; next: Date } | null; gate: Gate; included: boolean; planName: string }) {
  const target = brands.find((b) => b.is_target);
  const rivals = brands.filter((b) => !b.is_target);
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section className={CARD} aria-labelledby="ai-brands">
        <h2 id="ai-brands" className="text-[16px] font-semibold">Your business and its rivals</h2>
        <ActForm action={setBrandsAction} submit="Save" gate={gate} className="grid gap-3"><input type="hidden" name="projectId" value={projectId ?? ""} />
          <Field label="Business name"><Input name="name" required maxLength={80} defaultValue={target?.name ?? ""} placeholder="Bean & Co" /></Field>
          <Field label="Website" hint="One or more, comma between"><Input name="domains" defaultValue={target?.domains.join(", ") ?? ""} placeholder="beanandco.com" /></Field>
          <Field label="Other names" hint="Spellings people use, comma between"><Input name="aliases" defaultValue={target?.aliases.join(", ") ?? ""} placeholder="Bean and Co" /></Field>
          <Field label="Competitors" hint="One a line: name, website">
            <textarea name="competitors" rows={4} maxLength={2000} defaultValue={rivals.map((r) => [r.name, ...r.domains].join(", ")).join("\n")} placeholder={"Grind, grind.co.uk\nFormative Coffee"}
              className="w-full rounded-[12px] border border-line bg-paper px-3 py-2 text-[14px]" />
          </Field>
        </ActForm>
      </section>
      <section className={`${CARD} content-start`} aria-labelledby="ai-prompts">
        <div className="flex items-baseline justify-between gap-2"><h2 id="ai-prompts" className="text-[16px] font-semibold">What people ask</h2><span className="text-[12px] text-ink-3 tabular-nums">{prompts.length} of 25</span></div>
        {prompts.length === 0 && <p className="text-[13.5px] text-ink-2">No questions yet. Add the ones your customers would ask an AI; each run asks every one on every engine.</p>}
        {prompts.length > 0 && (
          <ul className="grid gap-2">
            {prompts.map((p) => (
              <li key={p.id} className="rounded-[14px] bg-sunk px-3 py-2.5 grid gap-1.5">
                <div className="flex items-start justify-between gap-2"><span className="text-[14px] break-words">{p.text}</span><span className="shrink-0 rounded-full bg-surface px-2 py-0.5 text-[11px] font-semibold text-ink-2">{CLASS[p.brand_class] ?? p.brand_class}{p.topic ? ` · ${p.topic}` : ""}{p.funnel ? ` · ${FUNNEL_WORDS[p.funnel] ?? p.funnel}` : ""}</span></div>
                <details className="text-[12.5px] text-ink-3">
                  <summary className="cursor-pointer hover:text-ink">Version {p.version} · {p.provenance === "ai_suggested" ? "Suggested by Pantara AI" : "You wrote it"} · Change</summary>
                  <div className="grid gap-2 mt-2">
                    <ActForm action={editPromptAction} submit="Save as next version" tone="line" gate={gate} className="grid gap-2"><input type="hidden" name="promptId" value={p.id} /><Input name="text" defaultValue={p.text} required minLength={3} maxLength={500} aria-label="New wording" /></ActForm>
                    <ActForm action={retirePromptAction} submit="Stop asking this" tone="quiet" gate={gate}><input type="hidden" name="promptId" value={p.id} /></ActForm>
                  </div>
                </details>
              </li>
            ))}
          </ul>
        )}
        {projectId && brands.some((b) => b.is_target) && <SuggestPrompts projectId={projectId} gate={gate} price={suggest} />}
        <ActForm action={addPromptAction} submit="Add prompt" tone="line" gate={gate} className="grid gap-2"><input type="hidden" name="projectId" value={projectId ?? ""} />
          <Field label="A question your customers ask an AI" hint="Category questions show who engines recommend; naming yourself shows what they say about you"><Input name="text" required minLength={3} maxLength={500} placeholder="Best independent coffee shops in Shoreditch" /></Field>
          <div className="grid gap-2 sm:grid-cols-2">
            <Field label="Topic (optional)" hint="Figures are split by topic"><Input name="topic" maxLength={60} placeholder="Coffee shops" /></Field>
            <label className="grid gap-1 text-[13px] font-semibold">Buying stage (optional)
              <select name="funnel" defaultValue="" className="h-10 rounded-[12px] border border-line bg-paper px-2 font-normal">
                <option value="">Not set</option>{Object.entries(FUNNEL_WORDS).map(([k, w]) => <option key={k} value={k}>{w}</option>)}
              </select>
            </label>
          </div>
        </ActForm>
      </section>
      <section className={`${CARD} lg:col-span-2`} aria-labelledby="ai-facts">
        <h2 id="ai-facts" className="text-[16px] font-semibold">Your facts</h2>
        <p className="text-[12.5px] text-ink-3">What is true about the business today: prices, opening hours, what it offers, where. Each run checks what AI says against these, and says when a claim is wrong or out of date. Without them a claim can only be &ldquo;can&apos;t verify&rdquo;.</p>
        <ActForm action={setFactsAction} submit="Save facts" tone="line" gate={gate} className="grid gap-2"><input type="hidden" name="projectId" value={projectId ?? ""} />
          <textarea name="facts" defaultValue={facts ?? ""} maxLength={4000} rows={4} placeholder={"Open 7am to 6pm every day.\nFlat white £3.40.\nSingle-origin beans roasted in Bermondsey since 2015."} className="rounded-[12px] border border-line bg-paper p-3 text-[13.5px]" aria-label="Your facts" />
        </ActForm>
      </section>
      <section className={`${CARD} lg:col-span-2`} aria-labelledby="ai-run">
        <h2 id="ai-run" className="text-[16px] font-semibold">Ask now</h2>
        <ul className="flex flex-wrap gap-1.5">{surfaces.map((s) => <li key={s.name} className="rounded-full bg-sunk px-3 py-1 text-[12px] text-ink-2">{s.label}</li>)}</ul>
        <p className="text-[12.5px] text-ink-3">Answers come from each model&apos;s API with a web search, not from the ChatGPT or Gemini apps, and are not located in a country unless the prompt names one.</p>
        {!included ? <p className="text-[13.5px]">AI answers are part of House; {planName} does not include them. <Link href="/premium#plan-house" className="underline font-semibold">See House</Link></p> : (
          <ActForm action={runAnswersAction} submit="Ask the engines" gate={gate} busy="Starting the run" className="flex flex-wrap items-end gap-3"><input type="hidden" name="projectId" value={projectId ?? ""} />
            <Field label="Each prompt asked"><select name="repeats" defaultValue="1" className="h-10 rounded-[12px] border border-line bg-paper px-3 text-[14px]"><option value="1">once</option><option value="2">twice</option><option value="3">three times</option></select></Field>
            <p className="text-[13px] text-ink-2 pb-2.5">{prompts.length} × {surfaces.length} engine{surfaces.length === 1 ? "" : "s"} · {each} credit{each === 1 ? "" : "s"} an answer, back if it fails</p>
          </ActForm>
        )}
        {included && (
          /* asked again every week (seo.setWeekly; questions-2026-11-27 §15): charged as a run each time, skipped with a notice when it cannot run */
          <div className="grid gap-2 border-t border-line pt-3">
            <h3 className="text-[14px] font-semibold">Every week</h3>
            {weekly ? (
              <ActForm action={setWeeklyAction} submit="Stop the weekly run" gate={gate} busy="Stopping" className="flex flex-wrap items-center gap-3"><input type="hidden" name="projectId" value={projectId ?? ""} />
                <input type="hidden" name="on" value="0" />
                <p className="text-[13px] text-ink-2">On: each prompt asked {weekly.repeats === 1 ? "once" : weekly.repeats === 2 ? "twice" : "three times"}, next on {new Date(weekly.next).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}. Up to {prompts.length * surfaces.length * weekly.repeats * each} credits a week.</p>
              </ActForm>
            ) : (
              <ActForm action={setWeeklyAction} submit="Ask every week" gate={gate} busy="Setting it up" className="flex flex-wrap items-end gap-3"><input type="hidden" name="projectId" value={projectId ?? ""} />
                <input type="hidden" name="on" value="1" />
                <Field label="Each prompt asked"><select name="repeats" defaultValue="1" className="h-10 rounded-[12px] border border-line bg-paper px-3 text-[14px]"><option value="1">once</option><option value="2">twice</option><option value="3">three times</option></select></Field>
                <p className="text-[13px] text-ink-2 pb-2.5">The same prompts asked again each week, so you see how your business is named over time. Charged as a run; a week without the credits is skipped and you are told.</p>
              </ActForm>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

/** The project's figures run by run (spec §27): visibility and recommendation as lines, each run a point, a note where the prompts, the
 *  classifier or the engines changed (a jump there may be the change, not the market). "Same prompts only" keeps runs of one cohort. */
export function Trend({ points, projectId, cohort, latestCohort }: { points: { id: string; at: Date | string; visibility: number | null; recommendation: number | null; changed: string[]; n: number }[]; projectId: string; cohort: string | null; latestCohort: string | null }) {
  if (points.length < 2) return null;
  const W = 640, H = 160, P = 24;
  const x = (i: number) => P + (i * (W - 2 * P)) / Math.max(1, points.length - 1);
  const y = (v: number) => H - P - v * (H - 2 * P);
  const line = (k: "visibility" | "recommendation") => points.map((p, i) => (p[k] === null ? null : `${x(i)},${y(p[k]!)}`)).filter(Boolean).join(" ");
  return (
    <section className={CARD} aria-labelledby="ai-trend">
      <div className="flex flex-wrap items-baseline gap-2">
        <h2 id="ai-trend" className="text-[15px] font-semibold flex-1">Over time</h2>
        {latestCohort && <Link href={cohort ? `/seo/ai?p=${projectId}` : `/seo/ai?p=${projectId}&cohort=${latestCohort}`} className="text-[12.5px] font-semibold underline underline-offset-2">{cohort ? "Show every run" : "Same prompts only"}</Link>}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Named in answers over ${points.length} runs`} className="w-full h-auto">
        {[0, 0.5, 1].map((g) => <g key={g}><line x1={P} x2={W - P} y1={y(g)} y2={y(g)} stroke="var(--color-line)" /><text x={2} y={y(g) + 4} fontSize="10" fill="var(--color-ink-3)">{Math.round(g * 100)}%</text></g>)}
        <polyline points={line("visibility")} fill="none" stroke="var(--color-brand)" strokeWidth="2.5" />
        <polyline points={line("recommendation")} fill="none" stroke="var(--color-ink-3)" strokeWidth="2" strokeDasharray="4 3" />
        {points.map((p, i) => <g key={p.id}>{p.changed.length > 0 && <line x1={x(i)} x2={x(i)} y1={P - 8} y2={H - P} stroke="var(--color-disputed)" strokeDasharray="2 3" />}{p.visibility !== null && <circle cx={x(i)} cy={y(p.visibility)} r="3.5" fill="var(--color-brand)"><title>{`${new Date(p.at).toLocaleDateString("en-GB")}: ${pct(p.visibility)} of ${p.n}${p.changed.length ? ` · ${p.changed.join(", ")}` : ""}`}</title></circle>}</g>)}
      </svg>
      <p className="text-[12px] text-ink-3"><span className="font-semibold text-brand-ink">━</span> Named in answers · <span className="font-semibold">┅</span> Recommended{points.some((p) => p.changed.length) ? " · red dashes: the prompts, classifier or engines changed, so the runs either side may not compare" : ""}.</p>
    </section>
  );
}

type Exp = { id: string; title: string; prompts: string[]; implemented: Date | string; comparison: { baseline: { n: number; named: number | null; recommended: number | null; ownCited: number | null }; after: { run: string; at: Date | string; n: number; named: number | null; recommended: number | null; ownCited: number | null; delta: number | null; words: string; caveats: string[] }[] } | null };
/** What was done and what moved after it (spec §25): each experiment's baseline against the runs since, on the prompts it aims at. */
export function Experiments({ list }: { list: Exp[] }) {
  if (!list.length) return null;
  return (
    <section id="ai-experiments" className={`${CARD} scroll-mt-24`} aria-labelledby="ai-exp-h">
      <h2 id="ai-exp-h" className="text-[15px] font-semibold">What you changed, and what moved</h2>
      <ul className="grid gap-3">{list.map((e) => (
        <li key={e.id} className="rounded-[14px] bg-sunk p-4 grid gap-1">
          <b className="text-[14px]">{e.title}</b>
          <span className="text-[12px] text-ink-3">Done {new Date(e.implemented).toLocaleDateString("en-GB")} · {e.prompts.length ? `on ${e.prompts.length} prompt${e.prompts.length === 1 ? "" : "s"}` : "on every prompt"}{e.comparison ? ` · before: named in ${pct(e.comparison.baseline.named)} of ${e.comparison.baseline.n}` : ""}</span>
          {!e.comparison || !e.comparison.after.length ? <span className="text-[13px] text-ink-2">No run since: ask the engines again (or let the weekly run) to compare.</span>
            : e.comparison.after.map((a) => (
              /* every figure the change aims at, before → after (spec §25), not only "named" */
              <span key={a.run} className="grid gap-0.5 text-[13px]">
                <span><a href={`/seo/ai?run=${a.run}`} className="underline">{new Date(a.at).toLocaleDateString("en-GB")}</a> · {a.n} answer{a.n === 1 ? "" : "s"}. {a.words}{a.caveats.length ? <span className="text-disputed-deep"> Caveat: {a.caveats.join(", ")}.</span> : null}</span>
                <span className="flex flex-wrap gap-x-4 gap-y-0.5 text-[12.5px] text-ink-2 tabular-nums">
                  {([["Named", e.comparison!.baseline.named, a.named], ["Recommended", e.comparison!.baseline.recommended, a.recommended], ["Own site cited", e.comparison!.baseline.ownCited, a.ownCited]] as const).map(([l, b, n]) => (
                    <span key={l}>{l}: {pct(b)} → <b className={n !== null && b !== null && n - b >= 0.05 ? "text-verified-deep" : n !== null && b !== null && b - n >= 0.05 ? "text-disputed-deep" : "text-ink"}>{pct(n)}</b></span>
                  ))}
                </span>
              </span>
            ))}
        </li>
      ))}</ul>
    </section>
  );
}

/** The company's brands as tabs, and Track another brand (owner 2026-11-28: several brands per company). */
export function BrandProjects({ projects, at, gate }: { projects: { id: string; name: string }[]; at: string | null; gate: Gate }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <nav aria-label="Brands" className="flex flex-wrap gap-2">
        {projects.map((p) => <Link key={p.id} href={`/seo/ai?p=${p.id}`} aria-current={p.id === at ? "page" : undefined} className={`rounded-full px-3.5 py-1.5 text-[13px] font-semibold ${p.id === at ? "bg-ink text-paper" : "bg-sunk text-ink-2 hover:text-ink"}`}>{p.name}</Link>)}
      </nav>
      <details className="relative">
        <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden rounded-full border border-line px-3.5 py-1.5 text-[13px] font-semibold">+ Track another brand</summary>
        <div className="absolute z-20 mt-2 w-[min(22rem,90vw)] rounded-[16px] border border-line bg-surface p-4 shadow-lg">
          <ActForm action={createBrandProjectAction} submit="Track it" gate={gate} className="grid gap-2">
            <Field label="Brand name"><Input name="name" required maxLength={80} placeholder="e.g. Kiln Coffee" /></Field>
            <Field label="Country (optional)"><Input name="market" maxLength={2} placeholder="GB" /></Field>
          </ActForm>
        </div>
      </details>
    </div>
  );
}

export function AiRuns({ runs, at }: { runs: RunRow[]; at: string | null }) {
  if (!runs.length) return null;
  return (
    <nav aria-label="Runs" className="flex gap-2 flex-wrap">
      {runs.map((r) => (
        <Link key={r.id} href={`/seo/ai?run=${r.id}`} aria-current={r.id === at ? "page" : undefined} className={`rounded-full px-3 py-1.5 text-[12.5px] font-semibold ${r.id === at ? "bg-ink text-paper" : "bg-sunk text-ink-2 hover:text-ink"}`}>
          {new Date(r.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })} · {STATE[r.state] ?? r.state} · {r.answered ?? 0}/{r.asks ?? 0}
        </Link>
      ))}
    </nav>
  );
}

/** A figure that opens the answers behind it (GEO spec §4.1, §44: "every dashboard KPI drills down to source observations"). */
function Tile({ m, on, open }: { m: Metric; on: boolean; open: (m: Metric) => void }) {
  return (
    <li className={`rounded-[18px] bg-surface border p-4 grid gap-1 content-start ${on ? "border-ink" : "border-line"}`} title={m.rule}>
      <span className="text-[12px] font-semibold text-ink-3">{m.label}</span>
      <span className="font-display text-[30px] font-[800] tracking-[-0.03em] tabular-nums">{m.type === "measured" || m.type === "derived" ? pct(m.value) : m.type === "failed" ? "Failed" : "Not tested"}</span>
      {m.type === "derived" && <span className="justify-self-start rounded-full bg-sunk px-2 py-0.5 text-[10.5px] font-semibold text-ink-2" title="Read by the classifier model from each answer, with a quote as evidence">Derived by the classifier</span>}
      <span className="text-[12px] text-ink-2 tabular-nums">{m.den ? `${m.num} of ${m.den} answers` : "No answer to count"}{m.low !== null && m.den < 30 ? ` · could be ${pct(m.low)} to ${pct(m.high)}` : ""}</span>
      {(m.failed > 0 || m.untested > 0) && <span className="text-[11.5px] text-ink-3">{m.failed ? `${m.failed} failed` : ""}{m.failed && m.untested ? " · " : ""}{m.untested ? `${m.untested} still asking` : ""}, not counted</span>}
      <span className="text-[11.5px] text-ink-3">{m.rule}</span>
      {m.num > 0 && <button type="button" onClick={() => open(m)} aria-pressed={on} className="justify-self-start mt-1 text-[12px] font-semibold underline underline-offset-2">{on ? "Showing these answers" : `See the ${m.num} answer${m.num === 1 ? "" : "s"}`}</button>}
    </li>
  );
}

type Filter = { metric: Metric | null; engine: string; you: "" | "yes" | "no"; rival: string; domain: string; prompt: string; /** the prompt's topic (spec §29 section 13) */ topic: string; /** the classifier's tone about the business, where named */ tone: string };
const NONE: Filter = { metric: null, engine: "", you: "", rival: "", domain: "", prompt: "", topic: "", tone: "" };
/** The answers a filter keeps: a figure's own answers, an engine, the business named or not, a rival named, a site cited, words of the prompt. */
export function filterAnswers(answers: Answer[], f: Filter, target: string | null): Answer[] {
  const ids = f.metric ? new Set(f.metric.ids) : null;
  const q = f.prompt.trim().toLowerCase();
  return answers.filter((a) => (!ids || ids.has(a.id)) && (!f.engine || a.surface_name === f.engine)
    && (!f.you || (f.you === "yes") === a.mentions.some((m) => m.brand_id === target)) && (!f.rival || a.mentions.some((m) => m.brand_id === f.rival))
    && (!f.domain || a.citations.some((c) => c.role === "visible_citation" && c.domain === f.domain)) && (!q || a.prompt.toLowerCase().includes(q))
    && (!f.topic || (a.topic ?? "No topic") === f.topic)
    && (!f.tone || (a.assessed?.length && a.assessed.every((x) => x.valid) && a.assessed.find((x) => x.brand_id === target && x.present)?.brand_tone === f.tone)));
}

/** The answer's words with every brand it names marked, the business in the accent, rivals in grey. */
function Marked({ a, target }: { a: Answer; target: string | null }) {
  const text = a.answer_text ?? "";
  const spans = [...a.mentions].sort((x, y) => x.start_offset - y.start_offset);
  const out: React.ReactNode[] = []; let at = 0;
  spans.forEach((m, i) => {
    if (m.start_offset < at) return;
    out.push(text.slice(at, m.start_offset));
    out.push(<mark key={i} className={`rounded-[4px] px-0.5 ${m.brand_id === target ? "bg-brand-soft text-ink font-semibold" : "bg-sunk text-ink"}`}>{text.slice(m.start_offset, m.end_offset)}</mark>);
    at = m.end_offset;
  });
  out.push(text.slice(at));
  return <p className="whitespace-pre-wrap text-[13.5px] leading-[1.6] break-words">{out}</p>;
}

export function AiRun({ v }: { v: RunView }) {
  const target = v.brands.find((b) => b.is_target)?.id ?? null;
  const live = v.run.state === "queued" || v.run.state === "running";
  const [f, setF] = useState<Filter>(NONE);
  const shown = useMemo(() => filterAnswers(v.answers, f, target), [v.answers, f, target]);
  const topicsIn = useMemo(() => [...new Set(v.answers.map((a) => a.topic ?? "No topic"))].sort(), [v.answers]);
  const tonesIn = useMemo(() => [...new Set(v.answers.flatMap((a) => (a.assessed?.length && a.assessed.every((x) => x.valid) ? a.assessed.filter((x) => x.brand_id === target && x.present).map((x) => x.brand_tone) : [])))].sort(), [v.answers, target]);
  const engines = [...new Set(v.answers.map((a) => a.surface_name))];
  const rivals = v.brands.filter((b) => !b.is_target && v.answers.some((x) => x.mentions.some((m) => m.brand_id === b.id))); // only brands this run names
  const focus = (patch: Partial<Filter>) => { setF((x) => ({ ...x, ...patch })); document.getElementById("ai-evidence")?.scrollIntoView({ behavior: "smooth", block: "start" }); };
  const open = (m: Metric) => focus({ metric: f.metric?.key === m.key ? null : m });
  const filtered = f.metric || f.engine || f.you || f.rival || f.domain || f.prompt;
  const done = v.run.state === "done" || v.run.state === "partial";
  return (
    <div className="grid gap-5">
      {live && <p role="status" className="text-[13.5px] font-semibold">Asking the engines: {v.answers.filter((a) => a.status === "completed" || a.status === "failed").length} of {v.answers.length} back. Refresh to see more.</p>}
      {/* how far to trust it, before any figure or action (spec §6.1, §29 section 2) */}
      {v.quality && v.quality.length > 0 && (
        <section className={CARD} aria-labelledby="ai-quality">
          <h2 id="ai-quality" className="text-[15px] font-semibold">How far to trust this run</h2>
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{v.quality.map((q) => (
            <li key={q.key} className="rounded-[12px] bg-sunk p-3 grid gap-0.5">
              <span className="flex justify-between gap-2 text-[12.5px] font-semibold"><span>{q.label}</span><span className={q.level === "good" ? "text-verified-deep" : q.level === "weak" ? "text-disputed-deep" : "text-ink-2"}>{q.level === "not_tested" ? "Not tested" : q.level === "good" ? "Good" : q.level === "fair" ? "Fair" : "Weak"}</span></span>
              <span className="text-[12px] text-ink-2">{q.says}</span>
            </li>
          ))}</ul>
        </section>
      )}
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{v.metrics.headline.map((m) => <Tile key={m.key} m={m} on={f.metric?.key === m.key} open={open} />)}</ul>
      {v.byEngine && v.byEngine.length > 1 && (
        /* each engine on its own (spec §29 section 4): never pooled, so one model's habits cannot hide in the average */
        <section className={CARD} aria-labelledby="ai-engines">
          <h2 id="ai-engines" className="text-[15px] font-semibold">By engine</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-[13px] tabular-nums">
              <thead><tr className="text-left text-ink-3 text-[12px]"><th className="py-1.5 pr-3 font-semibold">Engine</th>{v.byEngine[0]!.figures.map((x) => <th key={x.key} className="py-1.5 px-2 font-semibold">{x.label}</th>)}<th className="py-1.5 pl-2 font-semibold">Answers</th></tr></thead>
              <tbody>{v.byEngine.map((e) => (
                <tr key={e.surface} className="border-t border-line">
                  <td className="py-1.5 pr-3 font-semibold break-all">{e.surface}</td>
                  {e.figures.map((x) => <td key={x.key} className="py-1.5 px-2" title={x.den ? `${x.num} of ${x.den}` : x.type === "failed" ? "Every answer failed" : "Not tested"}>{x.den ? pct(x.value) : "—"}<span className="text-ink-3 text-[11.5px]">{x.den ? ` ${x.num}/${x.den}` : ""}</span></td>)}
                  <td className="py-1.5 pl-2 text-ink-2">{e.answered}{e.failed ? <span className="text-disputed-deep"> · {e.failed} failed</span> : null}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
          <p className="text-[12px] text-ink-3">A dash is not a zero: that engine gave no answer the figure could count.</p>
        </section>
      )}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className={CARD} aria-labelledby="ai-share">
          <h2 id="ai-share" className="text-[15px] font-semibold">Who the engines name</h2>
          <ul className="grid gap-2">
            {[v.metrics.headline[0]!, ...v.metrics.share].map((m, i) => (
              <li key={m.key} className="grid gap-1">
                <span className="flex justify-between text-[13px]"><button type="button" onClick={() => open(m)} disabled={!m.num} className={`text-left hover:underline disabled:no-underline ${i === 0 ? "font-semibold" : ""}`}>{i === 0 ? "You" : m.label}</button><span className="tabular-nums text-ink-2">{m.type === "measured" || m.type === "derived" ? `${pct(m.value)} · ${m.num}/${m.den}` : "Not tested"}</span></span>
                <span aria-hidden className="h-2 rounded-full bg-sunk overflow-hidden"><span className={`block h-full rounded-full origin-left ${i === 0 ? "bg-brand" : "bg-ink-3"}`} style={{ transform: `scaleX(${m.value ?? 0})` }} /></span>
              </li>
            ))}
          </ul>
          {v.metrics.sentiment.type === "derived" && v.metrics.sentiment.tones
            ? <p className="text-[12.5px] text-ink-2">How the answers speak of you, in the {v.metrics.sentiment.n} that name you: {Object.entries(v.metrics.sentiment.tones).sort((a, b) => b[1] - a[1]).map(([t, n]) => `${TONE[t] ?? t} ${n}`).join(" · ")}. <span className="text-ink-3">{v.metrics.sentiment.why}</span></p>
            : <p className="text-[12px] text-ink-3">Tone: not tested. {v.metrics.sentiment.why}</p>}
        </section>
        <section className={CARD} aria-labelledby="ai-cited">
          <h2 id="ai-cited" className="text-[15px] font-semibold">Sites the answers cite</h2>
          {v.sources && v.sources.top.length ? (<>
            <ol className="grid gap-1.5 text-[13px]">{v.sources.top.map((t) => <li key={t.domain} className="flex justify-between gap-2"><button type="button" onClick={() => focus({ domain: f.domain === t.domain ? "" : t.domain })} aria-pressed={f.domain === t.domain} className="truncate text-left hover:underline">{t.domain}</button><span className="shrink-0 flex items-center gap-2"><span className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${t.kind === "owned" ? "bg-brand-soft text-brand-ink" : t.kind === "competitor_owned" ? "bg-disputed-room text-disputed-deep" : "bg-sunk text-ink-2"}`}>{KIND[t.kind] ?? t.kind}</span><span className="tabular-nums text-ink-2">{t.n}</span></span></li>)}</ol>
            <p className="text-[12px] text-ink-3">By kind: {v.sources.byKind.map((k) => `${KIND[k.kind] ?? k.kind} ${k.n}`).join(" · ")}.{v.sources.concentration ? ` The top five sites hold ${pct(v.sources.concentration.top5)} of ${v.sources.concentration.total} citations.` : ""}</p>
            {v.sources.gap.length > 0 && (
              <div className="grid gap-1.5">
                <b className="text-[12.5px] font-semibold">Cited for competitors more than for you</b>
                <ul className="grid gap-1 text-[12.5px]">{v.sources.gap.map((g) => <li key={g.domain} className="flex justify-between gap-2"><button type="button" onClick={() => focus({ domain: g.domain, metric: null })} className="truncate text-left underline underline-offset-2">{g.domain}</button><span className="tabular-nums text-ink-2">{g.rival.n}/{g.rival.of} with a competitor · {g.you.n}/{g.you.of} with you</span></li>)}</ul>
                <p className="text-[11.5px] text-ink-3">An association in these answers, not proof of why engines choose: a site to look at, not a cause.</p>
              </div>
            )}
          </>) : v.topDomains.length ? <ol className="grid gap-1.5 text-[13px]">{v.topDomains.map(([d, n]) => <li key={d} className="flex justify-between gap-2"><button type="button" onClick={() => focus({ domain: f.domain === d ? "" : d })} aria-pressed={f.domain === d} className="truncate text-left hover:underline">{d}</button><span className="tabular-nums text-ink-2">{n}</span></li>)}</ol>
            : <p className="text-[13px] text-ink-2">No answer cited a page{live ? " yet" : ""}.</p>}
        </section>
      </div>
      {(v.byTopic && v.byTopic.length > 1) || v.stability?.volatility != null ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {v.byTopic && v.byTopic.length > 1 && (
            <section className={CARD} aria-labelledby="ai-topics">
              <h2 id="ai-topics" className="text-[15px] font-semibold">Named in answers, by topic</h2>
              <ul className="grid gap-2">{v.byTopic.map((t) => (
                <li key={t.topic} className="grid gap-1"><span className="flex justify-between text-[13px]"><span>{t.topic}</span><span className="tabular-nums text-ink-2">{t.den ? `${pct(t.num / t.den)} · ${t.num}/${t.den}` : "—"}</span></span>
                  <span aria-hidden className="h-2 rounded-full bg-sunk overflow-hidden"><span className="block h-full rounded-full origin-left bg-brand" style={{ transform: `scaleX(${t.den ? t.num / t.den : 0})` }} /></span></li>
              ))}</ul>
            </section>
          )}
          {v.stability?.volatility != null && (
            <section className={CARD} aria-labelledby="ai-stable">
              <h2 id="ai-stable" className="text-[15px] font-semibold">How steady the answers are</h2>
              <p className="text-[13.5px]"><b className="font-display text-[26px] tabular-nums">{pct(1 - v.stability.volatility)}</b> <span className="text-ink-2">average agreement between repeat asks</span></p>
              <p className="text-[12px] text-ink-3">For each prompt and engine asked more than once: the share of its answers that agree on naming you or not. Volatility is 1 − the average ({pct(v.stability.volatility)}); a figure that moves less than this between runs is noise.</p>
              <ul className="grid gap-1 text-[12.5px]">{[...v.stability.perPrompt].sort((a, b) => a.stability - b.stability).slice(0, 4).map((p) => <li key={p.prompt + p.surface} className="flex justify-between gap-2"><span className="truncate">{p.prompt} · {p.surface}</span><span className="tabular-nums text-ink-2">{pct(p.stability)} of {p.repeats}</span></li>)}</ul>
            </section>
          )}
        </div>
      ) : null}
      {v.claims && v.claims.length > 0 && (
        <section className={CARD} aria-labelledby="ai-claims">
          <h2 id="ai-claims" className="text-[15px] font-semibold">What AI says about you</h2>
          <p className="text-[12px] text-ink-3">The claims the answers make about the business, each with its quote, checked against your facts. Read by the classifier; a claim whose quote is not in the answer is left out.</p>
          <ul className="grid gap-1.5">{[...v.claims].sort((a, b) => ACC_ORDER.indexOf(a.accuracy) - ACC_ORDER.indexOf(b.accuracy)).slice(0, 12).map((c, i) => (
            <li key={i} className="text-[13px] grid gap-0.5 rounded-[12px] bg-sunk px-3 py-2">
              <span className="flex flex-wrap gap-2 items-baseline"><b className="font-semibold flex-1 min-w-[10rem]">{c.claim}</b><span className={`text-[11.5px] font-semibold ${c.accuracy === "incorrect" || c.accuracy === "outdated" ? "text-disputed-deep" : c.accuracy === "accurate" ? "text-verified-deep" : "text-ink-2"}`}>{ACC[c.accuracy] ?? c.accuracy}</span><span className="text-[11px] text-ink-3">{c.topic}</span></span>
              <q className="text-[12px] text-ink-2">{c.evidence}</q>
            </li>
          ))}</ul>
        </section>
      )}
      {v.opportunities && v.opportunities.length > 0 && (
        <section className={CARD} aria-labelledby="ai-opps">
          <h2 id="ai-opps" className="text-[15px] font-semibold">What to do about it</h2>
          <p className="text-[12px] text-ink-3">Each comes from these answers only, with its score parts shown. Pantara AI can make the piece, or a specialist takes it as a job: the Studio opens with the request written and its evidence in it, and you confirm before anything is made or posted.</p>
          <ol className="grid gap-3">{v.opportunities.map((o) => (
            <li key={o.key} className="rounded-[14px] bg-sunk p-4 grid gap-1.5">
              <div className="flex flex-wrap items-baseline gap-2"><b className="text-[14px] flex-1 min-w-[12rem]">{o.title}</b><span className="text-[11.5px] text-ink-3 tabular-nums">Score {o.score} · {o.confidence} confidence · aims at {o.target}</span></div>
              <p className="text-[13px]">{o.why}</p>
              <p className="text-[12px] text-ink-3">{o.mechanism} Score parts: {o.components.map((c) => `${c.label} ${c.value}`).join(" · ")}.</p>
              <div className="flex flex-wrap gap-3 text-[12.5px] font-semibold">
                <Link href={`/studio?new=1&ask=${encodeURIComponent(o.ask)}`} className="underline underline-offset-2">{o.by === "ai" ? "Have Pantara AI make it" : "Plan it as a job"}</Link>
                {done && <ActForm action={markDoneAction} submit="I've done this" tone="quiet" gate={{ ok: true }} className="[&>div]:mt-0 [&_button]:h-auto [&_button]:p-0 [&_button]:underline [&_button]:underline-offset-2"><input type="hidden" name="runId" value={v.run.id} /><input type="hidden" name="key" value={o.key} /><input type="hidden" name="title" value={o.title} />{(o.prompts ?? []).map((pr) => <input key={pr} type="hidden" name="prompt" value={pr} />)}</ActForm>}
                {o.ids.length > 0 && <button type="button" onClick={() => focus({ metric: { key: `opp:${o.key}`, label: o.title, ids: o.ids, value: null, num: o.ids.length, den: o.ids.length, failed: 0, untested: 0, rule: o.why, type: "measured", low: null, high: null } })} className="underline underline-offset-2">See the {o.ids.length} answer{o.ids.length === 1 ? "" : "s"}</button>}
              </div>
            </li>
          ))}</ol>
        </section>
      )}
      {v.discovered && v.discovered.length > 0 && (
        <section className="rounded-[16px] border border-dashed border-line p-4 grid gap-1.5" aria-label="Also named in these answers">
          <b className="text-[13px] font-semibold">Also named often, not tracked</b>
          <ul className="flex flex-wrap gap-2">{v.discovered.map((d) => (
            <li key={d.name} className="inline-flex items-center gap-2 rounded-full bg-sunk pl-3 pr-1 py-1 text-[13px]">{d.name} <span className="text-ink-3">· {d.answers} answers</span>
              <ActForm action={trackCompetitorAction} submit="Track" tone="line" gate={{ ok: true }} className="[&>div]:mt-0 [&_button]:h-7 [&_button]:px-3"><input type="hidden" name="name" value={d.name} /><input type="hidden" name="projectId" value={v.run.project_id ?? ""} /></ActForm>
            </li>
          ))}</ul>
          <p className="text-[12px] text-ink-3">Track the ones that compete with you, so the next run counts them.</p>
        </section>
      )}
      <section className="grid gap-2" aria-labelledby="ai-evidence">
        <div className="flex flex-wrap items-baseline gap-2">
          <h2 id="ai-evidence" className="text-[15px] font-semibold scroll-mt-24">{filtered ? `${shown.length} of ${v.answers.length} answers` : "Every answer"}</h2>
          {f.metric && <span className="text-[12.5px] text-ink-2">behind &ldquo;{f.metric.label}&rdquo;</span>}
          {filtered && <button type="button" onClick={() => setF(NONE)} className="text-[12.5px] font-semibold underline underline-offset-2">Show every answer</button>}
          <a href={`/seo/ai/runs/${v.run.id}/csv`} className="ml-auto text-[12.5px] font-semibold underline underline-offset-2">Download CSV</a>
        </div>
        {/* the filters the spec's prompt explorer names (§29 section 13): engine, the business named or not, a rival, a cited site, the prompt's words */}
        <div role="group" aria-label="Filter the answers" className="flex flex-wrap gap-2 text-[12.5px]">
          <label className="sr-only" htmlFor="f-prompt">Prompt words</label>
          <input id="f-prompt" value={f.prompt} onChange={(e) => setF((x) => ({ ...x, prompt: e.target.value }))} placeholder="Words in the prompt" className="h-8 rounded-full border border-line bg-paper px-3 min-w-[10rem]" />
          <select aria-label="Engine" value={f.engine} onChange={(e) => setF((x) => ({ ...x, engine: e.target.value }))} className="h-8 rounded-full border border-line bg-paper px-2">
            <option value="">Every engine</option>{engines.map((e) => <option key={e} value={e}>{e}</option>)}
          </select>
          <select aria-label="Names the business" value={f.you} onChange={(e) => setF((x) => ({ ...x, you: e.target.value as Filter["you"] }))} className="h-8 rounded-full border border-line bg-paper px-2">
            <option value="">Named or not</option><option value="yes">Names you</option><option value="no">Does not name you</option>
          </select>
          {rivals.length > 0 && <select aria-label="Names a competitor" value={f.rival} onChange={(e) => setF((x) => ({ ...x, rival: e.target.value }))} className="h-8 rounded-full border border-line bg-paper px-2">
            <option value="">Any competitor</option>{rivals.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>}
          {topicsIn.length > 1 && <select aria-label="Topic" value={f.topic} onChange={(e) => setF((x) => ({ ...x, topic: e.target.value }))} className="h-8 rounded-full border border-line bg-paper px-2">
            <option value="">Any topic</option>{topicsIn.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>}
          {tonesIn.length > 0 && <select aria-label="Tone about you" value={f.tone} onChange={(e) => setF((x) => ({ ...x, tone: e.target.value }))} className="h-8 rounded-full border border-line bg-paper px-2">
            <option value="">Any tone about you</option>{tonesIn.map((t) => <option key={t} value={t}>{t.replace(/_/g, " ")}</option>)}
          </select>}
          {f.domain && <button type="button" onClick={() => setF((x) => ({ ...x, domain: "" }))} className="h-8 rounded-full bg-sunk px-3 font-semibold">Cites {f.domain} ×</button>}
        </div>
        <ul className="grid gap-2">
          {shown.length === 0 && <li className="text-[13px] text-ink-2">No answer matches these filters.</li>}
          {shown.map((a) => (
            <li key={a.id}>
              <details className="rounded-[16px] border border-line bg-surface open:shadow-[0_12px_32px_-22px_rgba(29,19,32,0.35)]">
                <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden flex flex-wrap items-center gap-2 px-4 py-3">
                  <span className="text-[14px] font-medium flex-1 min-w-[12rem] break-words">{a.prompt}</span>
                  <span className="text-[11.5px] text-ink-3">{a.model}{a.repeat_index > 1 ? ` · ask ${a.repeat_index}` : ""}</span>
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${a.status === "completed" ? (a.mentions.some((m) => m.brand_id === target) ? "bg-verified-room text-verified-deep" : "bg-sunk text-ink-2") : a.status === "failed" ? "bg-disputed-room text-disputed-deep" : "bg-sunk text-ink-3"}`}>
                    {a.status === "completed" ? (a.mentions.some((m) => m.brand_id === target) ? "Names you" : "Does not name you") : a.status === "failed" ? `Failed · ${a.error_code ?? "error"}` : STATE[a.status] ?? a.status}
                  </span>
                </summary>
                <div className="px-4 pb-4 grid gap-3">
                  {a.answer_text ? <Marked a={a} target={target} /> : <p className="text-[13px] text-ink-2">{a.status === "failed" ? "No answer came back, so this ask counts in no figure." : "Not asked yet."}</p>}
                  {a.citations.length > 0 && (
                    <div className="grid gap-1 text-[12.5px]">
                      <b className="font-semibold text-ink-3">Cited</b>
                      <ul className="grid gap-0.5">{a.citations.filter((c) => c.role === "visible_citation").map((c) => <li key={c.url} className="truncate"><a href={c.url} target="_blank" rel="noopener noreferrer" className="underline">{c.title || c.domain}</a> <span className="text-ink-3">{c.domain}</span></li>)}</ul>
                      {a.citations.some((c) => c.role === "retrieved_source") && <span className="text-ink-3">{a.citations.filter((c) => c.role === "retrieved_source").length} more pages read by its search, not cited</span>}
                    </div>
                  )}
                  {a.assessed && a.assessed.length > 0 && (
                    <div className="grid gap-1 text-[12.5px]">
                      <b className="font-semibold text-ink-3">How the classifier read it{a.assessed.every((x) => x.valid) ? "" : " (did not pass checks: counts in no figure)"}</b>
                      <ul className="grid gap-1">{a.assessed.filter((x) => x.present).map((x) => (
                        <li key={x.brand_id}><b>{v.brands.find((b) => b.id === x.brand_id)?.name ?? "A brand"}</b>: {STRENGTH[x.recommendation_strength] ?? x.recommendation_strength}{x.recommendation_rank ? ` (#${x.recommendation_rank})` : ""}, tone {TONE[x.brand_tone] ?? x.brand_tone}{x.evidence ? <> · <q className="text-ink-2">{x.evidence}</q></> : null}{!x.valid ? <span className="text-disputed-deep"> · {x.flags.join(", ")}</span> : null}</li>
                      ))}</ul>
                    </div>
                  )}
                  <p className="text-[11.5px] text-ink-3">Prompt version {a.version} · {CLASS[a.brand_class]} · {a.surface_type.toUpperCase()} · {a.collection_method} · read by {v.run.classifier_version}</p>
                </div>
              </details>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-[16px] bg-sunk p-4 text-[12.5px] text-ink-2 grid gap-1" aria-label="How this was measured">
        <b className="text-ink">How this was measured</b>
        {(v.methodology ?? []).map((m, i) => <span key={i}>{m}</span>)}
        {done && (v.run.share_id && v.handle
          ? <span className="flex flex-wrap items-center gap-2 mt-1"><b className="text-ink">Shared:</b><a href={`/r/${v.handle}/${v.run.share_id}`} target="_blank" rel="noopener" className="underline">/r/{v.handle}/{v.run.share_id}</a><ActForm action={unshareRunAction} submit="Stop sharing" tone="quiet" gate={{ ok: true }} className="[&>div]:mt-0"><input type="hidden" name="runId" value={v.run.id} /></ActForm></span>
          : <span className="flex flex-wrap items-center gap-2 mt-1"><span><b className="text-ink">Private:</b> only your company can see this report.</span><ActForm action={shareRunAction} submit="Share this report" tone="line" gate={{ ok: true }} className="[&>div]:mt-0"><input type="hidden" name="runId" value={v.run.id} /></ActForm></span>)}
      </section>
    </div>
  );
}

/** What changed since the last run on these prompts (spec §6.3): the prompts that flipped, by engine; competitors named more; sites cited
 *  now and not before; and whether the move is past the usual run-to-run variation, so a normal wobble is not read as a drop. */
export function SinceLast({ d }: { d: RunDiff }) {
  const nothing = !d.flips.length && !d.rivalsUp.length && !d.newSites.length && !d.goneSites.length;
  return (
    <section className={CARD} aria-labelledby="ai-since">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="ai-since" className="text-[15px] font-semibold">Since the last run on these prompts</h2>
        <a href={`/seo/ai?run=${d.previous.id}`} className="text-[12.5px] underline text-ink-2">{new Date(d.previous.at).toLocaleDateString("en-GB")}</a>
      </div>
      {d.moved !== null && (
        <p className="text-[13.5px]">Named {d.moved >= 0 ? "up" : "down"} {Math.abs(Math.round(d.moved * 100))} points.{" "}
          {d.beyond ? <b>That is past the usual run-to-run variation.</b> : <span className="text-ink-2">That is within the usual variation between runs{d.volatility !== null ? ` (about ${Math.round(d.volatility * 100)}%)` : ""}, so it may be noise.</span>}</p>
      )}
      {nothing && <p className="text-[13.5px] text-ink-2">Nothing changed on the same prompts and engines.</p>}
      {d.flips.length > 0 && (
        <div className="grid gap-1"><h3 className="text-[12.5px] font-semibold text-ink-2">Prompts that changed</h3>
          <ul className="grid gap-1 text-[13px]">{d.flips.map((f) => <li key={`${f.prompt}-${f.surface}`}><span className={f.now ? "text-verified-deep font-semibold" : "text-disputed-deep font-semibold"}>{f.now ? "Now named" : "No longer named"}</span> · {f.prompt} <span className="text-ink-3">on {f.surface}</span></li>)}</ul>
        </div>
      )}
      {d.rivalsUp.length > 0 && <p className="text-[13px]"><b>Named more:</b> {d.rivalsUp.map((r) => `${r.name} (${pct(r.before)} → ${pct(r.after)})`).join(", ")}</p>}
      {d.newSites.length > 0 && <p className="text-[13px]"><b>Cited now, not before:</b> {d.newSites.join(", ")}</p>}
      {d.goneSites.length > 0 && <p className="text-[13px]"><b>No longer cited:</b> {d.goneSites.join(", ")}</p>}
    </section>
  );
}

