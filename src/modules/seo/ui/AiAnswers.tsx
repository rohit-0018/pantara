"use client";
// AI answers (/seo/ai, GEO spec §29-30): setup, a run, figures with their counts, and every answer behind them.
import Link from "next/link";
import { ActForm } from "@/ui/ActForm";
import { Field, Input } from "@/ui/prim";
import { setBrandsAction, addPromptAction, editPromptAction, retirePromptAction, runAnswersAction, setWeeklyAction } from "@/app/_actions/seo";
import type { Metric } from "../ai-metrics";

type Gate = { ok: true } | { ok: false; why: string };
type Brand = { id: string; name: string; is_target: boolean; aliases: string[]; domains: string[] };
type Prompt = { id: string; text: string; version: number; brand_class: string; provenance: string };
type RunRow = { id: string; state: string; created_at: Date; asks: number | null; answered: number | null; failed: number | null; credits_quoted: number };
type Surface = { name: string; label: string };
export type Answer = { id: string; status: string; error_code: string | null; answer_text: string | null; surface_name: string; model: string; surface_type: string; collection_method: string; repeat_index: number; prompt: string; version: number; brand_class: string;
  mentions: { brand_id: string; start_offset: number; end_offset: number; list_rank: number | null }[]; citations: { role: string; url: string; domain: string; title: string | null }[] };
export type RunView = { run: { id: string; state: string; created_at: Date; classifier_version: string; repeats: number }; answers: Answer[]; brands: { id: string; name: string; is_target: boolean }[];
  metrics: { headline: Metric[]; share: Metric[]; sentiment: { type: string; why: string } }; topDomains: [string, number][] };

const CARD = "rounded-[20px] border border-line bg-surface p-5 grid gap-4";
const CLASS: Record<string, string> = { branded: "Names you", unbranded: "Category", competitor_branded: "Names a rival" };
const STATE: Record<string, string> = { queued: "Waiting", running: "Asking", done: "Done", partial: "Done, some failed", failed: "Failed", completed: "Answered" };
const pct = (v: number | null) => (v === null ? "—" : `${Math.round(v * 100)}%`);

export function AiSetup({ brands, prompts, surfaces, each, weekly, gate, included, planName }: { brands: Brand[]; prompts: Prompt[]; surfaces: Surface[]; each: number; /** asked again every week, and when next */ weekly?: { repeats: number; next: Date } | null; gate: Gate; included: boolean; planName: string }) {
  const target = brands.find((b) => b.is_target);
  const rivals = brands.filter((b) => !b.is_target);
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section className={CARD} aria-labelledby="ai-brands">
        <h2 id="ai-brands" className="text-[16px] font-semibold">Your business and its rivals</h2>
        <ActForm action={setBrandsAction} submit="Save" gate={gate} className="grid gap-3">
          <Field label="Business name"><Input name="name" required maxLength={80} defaultValue={target?.name ?? ""} placeholder="Bean & Co" /></Field>
          <Field label="Website" hint="One or more, comma between"><Input name="domains" defaultValue={target?.domains.join(", ") ?? ""} placeholder="beanandco.com" /></Field>
          <Field label="Other names" hint="Spellings people use, comma between"><Input name="aliases" defaultValue={target?.aliases.join(", ") ?? ""} placeholder="Bean and Co" /></Field>
          <Field label="Competitors" hint="One a line: name, website">
            <textarea name="competitors" rows={4} maxLength={2000} defaultValue={rivals.map((r) => [r.name, ...r.domains].join(", ")).join("\n")} placeholder={"Grind, grind.co.uk\nFormative Coffee"}
              className="w-full rounded-[12px] border border-line bg-paper px-3 py-2 text-[14px]" />
          </Field>
        </ActForm>
      </section>
      <section className={CARD} aria-labelledby="ai-prompts">
        <div className="flex items-baseline justify-between gap-2"><h2 id="ai-prompts" className="text-[16px] font-semibold">What people ask</h2><span className="text-[12px] text-ink-3 tabular-nums">{prompts.length} of 25</span></div>
        {prompts.length > 0 && (
          <ul className="grid gap-2">
            {prompts.map((p) => (
              <li key={p.id} className="rounded-[14px] bg-sunk px-3 py-2.5 grid gap-1.5">
                <div className="flex items-start justify-between gap-2"><span className="text-[14px] break-words">{p.text}</span><span className="shrink-0 rounded-full bg-surface px-2 py-0.5 text-[11px] font-semibold text-ink-2">{CLASS[p.brand_class] ?? p.brand_class}</span></div>
                <details className="text-[12.5px] text-ink-3">
                  <summary className="cursor-pointer hover:text-ink">Version {p.version} · You wrote it · Change</summary>
                  <div className="grid gap-2 mt-2">
                    <ActForm action={editPromptAction} submit="Save as next version" tone="line" gate={gate} className="grid gap-2"><input type="hidden" name="promptId" value={p.id} /><Input name="text" defaultValue={p.text} required minLength={3} maxLength={500} aria-label="New wording" /></ActForm>
                    <ActForm action={retirePromptAction} submit="Stop asking this" tone="quiet" gate={gate}><input type="hidden" name="promptId" value={p.id} /></ActForm>
                  </div>
                </details>
              </li>
            ))}
          </ul>
        )}
        <ActForm action={addPromptAction} submit="Add prompt" tone="line" gate={gate} className="grid gap-2">
          <Field label="A question your customers ask an AI" hint="Category questions show who engines recommend; naming yourself shows what they say about you"><Input name="text" required minLength={3} maxLength={500} placeholder="Best independent coffee shops in Shoreditch" /></Field>
        </ActForm>
      </section>
      <section className={`${CARD} lg:col-span-2`} aria-labelledby="ai-run">
        <h2 id="ai-run" className="text-[16px] font-semibold">Ask now</h2>
        <ul className="flex flex-wrap gap-1.5">{surfaces.map((s) => <li key={s.name} className="rounded-full bg-sunk px-3 py-1 text-[12px] text-ink-2">{s.label}</li>)}</ul>
        <p className="text-[12.5px] text-ink-3">Answers come from each model&apos;s API with a web search, not from the ChatGPT or Gemini apps, and are not located in a country unless the prompt names one.</p>
        {!included ? <p className="text-[13.5px]">AI answers are part of House; {planName} does not include them. <Link href="/premium#plan-house" className="underline font-semibold">See House</Link></p> : (
          <ActForm action={runAnswersAction} submit="Ask the engines" gate={gate} busy="Starting the run" className="flex flex-wrap items-end gap-3">
            <Field label="Each prompt asked"><select name="repeats" defaultValue="1" className="h-10 rounded-[12px] border border-line bg-paper px-3 text-[14px]"><option value="1">once</option><option value="2">twice</option><option value="3">three times</option></select></Field>
            <p className="text-[13px] text-ink-2 pb-2.5">{prompts.length} × {surfaces.length} engine{surfaces.length === 1 ? "" : "s"} · {each} credit{each === 1 ? "" : "s"} an answer, back if it fails</p>
          </ActForm>
        )}
        {included && (
          /* asked again every week (seo.setWeekly; questions-2026-11-27 §15): charged as a run each time, skipped with a notice when it cannot run */
          <div className="grid gap-2 border-t border-line pt-3">
            <h3 className="text-[14px] font-semibold">Every week</h3>
            {weekly ? (
              <ActForm action={setWeeklyAction} submit="Stop the weekly run" gate={gate} busy="Stopping" className="flex flex-wrap items-center gap-3">
                <input type="hidden" name="on" value="0" />
                <p className="text-[13px] text-ink-2">On: each prompt asked {weekly.repeats === 1 ? "once" : weekly.repeats === 2 ? "twice" : "three times"}, next on {new Date(weekly.next).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}. Up to {prompts.length * surfaces.length * weekly.repeats * each} credits a week.</p>
              </ActForm>
            ) : (
              <ActForm action={setWeeklyAction} submit="Ask every week" gate={gate} busy="Setting it up" className="flex flex-wrap items-end gap-3">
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

function Tile({ m }: { m: Metric }) {
  return (
    <li className="rounded-[18px] bg-surface border border-line p-4 grid gap-1 content-start" title={m.rule}>
      <span className="text-[12px] font-semibold text-ink-3">{m.label}</span>
      <span className="font-display text-[30px] font-[800] tracking-[-0.03em] tabular-nums">{m.type === "measured" ? pct(m.value) : m.type === "failed" ? "Failed" : "Not tested"}</span>
      <span className="text-[12px] text-ink-2 tabular-nums">{m.den ? `${m.num} of ${m.den} answers` : "No answer to count"}{m.low !== null && m.den < 30 ? ` · could be ${pct(m.low)} to ${pct(m.high)}` : ""}</span>
      {(m.failed > 0 || m.untested > 0) && <span className="text-[11.5px] text-ink-3">{m.failed ? `${m.failed} failed` : ""}{m.failed && m.untested ? " · " : ""}{m.untested ? `${m.untested} still asking` : ""}, not counted</span>}
      <span className="text-[11.5px] text-ink-3">{m.rule}</span>
    </li>
  );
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
  return (
    <div className="grid gap-5">
      {live && <p role="status" className="text-[13.5px] font-semibold">Asking the engines: {v.answers.filter((a) => a.status === "completed" || a.status === "failed").length} of {v.answers.length} back. Refresh to see more.</p>}
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{v.metrics.headline.map((m) => <Tile key={m.key} m={m} />)}</ul>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className={CARD} aria-labelledby="ai-share">
          <h2 id="ai-share" className="text-[15px] font-semibold">Who the engines name</h2>
          <ul className="grid gap-2">
            {[v.metrics.headline[0]!, ...v.metrics.share].map((m, i) => (
              <li key={m.key} className="grid gap-1">
                <span className="flex justify-between text-[13px]"><span className={i === 0 ? "font-semibold" : ""}>{i === 0 ? "You" : m.label}</span><span className="tabular-nums text-ink-2">{m.type === "measured" ? `${pct(m.value)} · ${m.num}/${m.den}` : "Not tested"}</span></span>
                <span aria-hidden className="h-2 rounded-full bg-sunk overflow-hidden"><span className={`block h-full rounded-full origin-left ${i === 0 ? "bg-brand" : "bg-ink-3"}`} style={{ transform: `scaleX(${m.value ?? 0})` }} /></span>
              </li>
            ))}
          </ul>
          <p className="text-[12px] text-ink-3">Tone and how strongly each is recommended: not tested. {v.metrics.sentiment.why}</p>
        </section>
        <section className={CARD} aria-labelledby="ai-cited">
          <h2 id="ai-cited" className="text-[15px] font-semibold">Sites the answers cite</h2>
          {v.topDomains.length ? <ol className="grid gap-1.5 text-[13px]">{v.topDomains.map(([d, n]) => <li key={d} className="flex justify-between gap-2"><span className="truncate">{d}</span><span className="tabular-nums text-ink-2">{n}</span></li>)}</ol>
            : <p className="text-[13px] text-ink-2">No answer cited a page{live ? " yet" : ""}.</p>}
        </section>
      </div>
      <section className="grid gap-2" aria-labelledby="ai-evidence">
        <h2 id="ai-evidence" className="text-[15px] font-semibold">Every answer</h2>
        <ul className="grid gap-2">
          {v.answers.map((a) => (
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
                  <p className="text-[11.5px] text-ink-3">Prompt version {a.version} · {CLASS[a.brand_class]} · {a.surface_type.toUpperCase()} · {a.collection_method} · read by {v.run.classifier_version}</p>
                </div>
              </details>
            </li>
          ))}
        </ul>
      </section>
      <section className="rounded-[16px] bg-sunk p-4 text-[12.5px] text-ink-2 grid gap-1" aria-label="How this was measured">
        <b className="text-ink">How this was measured</b>
        <span>Each prompt was asked {v.run.repeats === 1 ? "once" : `${v.run.repeats} times`} per engine through its API with web search. Brands are found by their names, other names and websites, as whole words; a ranked place is the first numbered or bulleted item naming them. Figures count only answers that came back; failed asks are shown, never counted as absent. Ranges are 95% Wilson intervals and assume the answers are independent.</span>
      </section>
    </div>
  );
}
