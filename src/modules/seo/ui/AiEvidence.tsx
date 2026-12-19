"use client";
// Every answer behind the figures (GEO spec §29 section 13, the prompt explorer), 2026-12-08 restyle: the filters as one row of choices and
// pills, what is kept said as chips that clear on a press, and each answer as a ringed card that opens to its words with every brand marked,
// the pages it cites and how the classifier read it.
import { LazyMotion, domAnimation, m, useReducedMotion } from "motion/react";
import { Button, ButtonLink } from "@/ui/prim";
import { CHIP, COUNT, EMPTY, H2, TONE_CHIP, initials, unmarked } from "./ai-ui";
import { CLASS } from "./AiSetup";
import { NONE, STATE, STRENGTH, TONE, type Answer, type Filter, type RunView } from "./ai-types";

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
  return <p className="whitespace-pre-wrap text-[13.5px] leading-[1.65] text-ink break-words">{out}</p>;
}

const SEG = "shrink-0 inline-flex items-center h-8 px-3.5 rounded-full text-[13px] font-semibold whitespace-nowrap cursor-pointer transition-[background-color,color,box-shadow] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink";
const PILL = "h-10 max-w-full rounded-full bg-surface px-4 text-[13.5px] text-ink placeholder:text-ink-3 shadow-[inset_0_0_0_1px_var(--color-line)] outline-none transition-shadow focus-visible:shadow-[inset_0_0_0_1.5px_var(--color-ink)] cursor-pointer";
const SUB = "text-[12.5px] font-semibold text-ink-3";

function Status({ a, target }: { a: Answer; target: string | null }) {
  const named = a.mentions.some((m) => m.brand_id === target);
  if (a.status === "completed") return <span className={`${CHIP} ${named ? TONE_CHIP.good : TONE_CHIP.plain}`}>{named ? "Names you" : "Does not name you"}</span>;
  if (a.status === "failed") return <span className={`${CHIP} ${TONE_CHIP.bad}`}>Failed · {a.error_code ?? "error"}</span>;
  return <span className={`${CHIP} ${TONE_CHIP.plain}`}>{STATE[a.status] ?? a.status}</span>;
}

function AnswerCard({ a, target, brands, classifier }: { a: Answer; target: string | null; brands: RunView["brands"]; classifier: string }) {
  const cited = a.citations.filter((c) => c.role === "visible_citation");
  const read = a.citations.filter((c) => c.role === "retrieved_source").length;
  const valid = !a.assessed || a.assessed.every((x) => x.valid);
  return (
    <details className="ai-card group rounded-[18px] bg-surface min-w-0">
      <summary className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3.5 rounded-[18px] cursor-pointer list-none [&::-webkit-details-marker]:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
        <span aria-hidden className="grid place-items-center size-9 shrink-0 rounded-[11px] bg-sunk text-ink text-[11px] font-bold">{initials(a.surface_name)}</span>
        <span className="grid gap-0.5 min-w-0">
          <span className="text-[14px] font-semibold text-ink break-words">{a.prompt}</span>
          <span className="text-[12px] text-ink-3 truncate">{a.model}{a.repeat_index > 1 ? ` · ask ${a.repeat_index}` : ""}</span>
        </span>
        <Status a={a} target={target} />
      </summary>
      <div className="ai-open grid gap-4 px-4 pb-4 pt-3.5 border-t border-line">
        {a.answer_text ? <Marked a={a} target={target} /> : <p className="text-[13.5px] font-semibold text-ink-2">{a.status === "failed" ? "No answer" : "Not asked yet"}</p>}
        {(cited.length > 0 || read > 0) && (
          <div className="grid gap-1.5 text-[13px]">
            <div className="flex items-center gap-2 flex-wrap"><h3 className={SUB}>Cited <span className="tabular-nums">{cited.length}</span></h3>{read > 0 && <span className={`${CHIP} ${TONE_CHIP.plain}`}>{read} read, not cited</span>}</div>
            {cited.length > 0 && <ul className="grid gap-1">{cited.map((c) => <li key={c.url} className="truncate"><a href={c.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-ink underline underline-offset-2">{c.title || c.domain}</a> <span className="text-ink-3">{c.domain}</span></li>)}</ul>}
          </div>
        )}
        {a.assessed && a.assessed.length > 0 && (
          <div className="grid gap-2 text-[13px]">
            <div className="flex items-center gap-2 flex-wrap"><h3 className={SUB}>Classifier</h3>{!valid && <span className={`${CHIP} ${TONE_CHIP.bad}`}>Failed its checks, not counted</span>}</div>
            <ul className="grid gap-2">{a.assessed.filter((x) => x.present).map((x) => (
              <li key={x.brand_id} className="grid gap-1.5 rounded-[12px] bg-sunk px-3 py-2.5">
                <span className="flex items-center gap-1.5 flex-wrap">
                  <b className="font-semibold text-ink mr-1">{brands.find((b) => b.id === x.brand_id)?.name ?? "A brand"}</b>
                  <span className={`${CHIP} bg-surface text-ink-2`}>{STRENGTH[x.recommendation_strength] ?? x.recommendation_strength}{x.recommendation_rank ? ` · #${x.recommendation_rank}` : ""}</span>
                  <span className={`${CHIP} bg-surface text-ink-2`}>{TONE[x.brand_tone] ?? x.brand_tone}</span>
                  {!x.valid && x.flags.map((fl) => <span key={fl} className={`${CHIP} ${TONE_CHIP.bad}`}>{fl}</span>)}
                </span>
                {x.evidence && <q className="text-[12.5px] leading-[1.5] text-ink-2">{unmarked(x.evidence)}</q>}
              </li>
            ))}</ul>
          </div>
        )}
        <div className="flex flex-wrap gap-1.5">
          {[`Version ${a.version}`, CLASS[a.brand_class] ?? a.brand_class, a.surface_type.toUpperCase(), a.collection_method, classifier].map((t, i) => <span key={i} className={`${CHIP} ${TONE_CHIP.plain}`}>{t}</span>)}
        </div>
      </div>
    </details>
  );
}

export function Evidence({ v, target, f, setF, shown }: { v: RunView; target: string | null; f: Filter; setF: (u: (x: Filter) => Filter) => void; shown: Answer[] }) {
  const still = !!useReducedMotion();
  const engines = [...new Set(v.answers.map((a) => a.surface_name))];
  const rivals = v.brands.filter((b) => !b.is_target && v.answers.some((x) => x.mentions.some((m) => m.brand_id === b.id))); // only brands this run names
  const topicsIn = [...new Set(v.answers.map((a) => a.topic ?? "No topic"))].sort();
  const tonesIn = [...new Set(v.answers.flatMap((a) => (a.assessed?.length && a.assessed.every((x) => x.valid) ? a.assessed.filter((x) => x.brand_id === target && x.present).map((x) => x.brand_tone) : [])))].sort();
  const filtered = f.metric || f.engine || f.you || f.rival || f.domain || f.prompt || f.topic || f.tone;
  const set = (p: Partial<Filter>) => setF((x) => ({ ...x, ...p }));
  const kept = [
    f.metric && { key: "metric", say: f.metric.label, clear: { metric: null } },
    f.domain && { key: "domain", say: `Cites ${f.domain}`, clear: { domain: "" } },
  ].filter(Boolean) as { key: string; say: string; clear: Partial<Filter> }[];
  return (
    <LazyMotion features={domAnimation}>
      <section aria-labelledby="ai-evidence" className="grid gap-3.5 min-w-0">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h2 id="ai-evidence" className={`${H2} scroll-mt-24`}>Answers <span className={COUNT}><m.span key={shown.length} className="inline-block" initial={still ? false : { y: -6 }} animate={{ y: 0 }} transition={{ duration: 0.22 }}>{filtered ? `${shown.length} of ${v.answers.length}` : v.answers.length}</m.span></span></h2>
          <ButtonLink href={`/seo/ai/runs/${v.run.id}/csv`} file tone="line" size="sm">Download CSV</ButtonLink>
        </div>
        <div role="group" aria-label="Filter the answers" className="grid gap-2.5">
          <div className="flex items-center gap-2 flex-wrap">
            <div role="group" aria-label="Names the business" className="flex gap-1 rounded-full bg-sunk p-1 max-w-full overflow-x-auto max-sm:flex-wrap max-sm:rounded-[22px]">
              {([["", "All"], ["yes", "Names you"], ["no", "Does not"]] as const).map(([k, w]) => (
                <button key={k} type="button" aria-pressed={f.you === k} onClick={() => set({ you: k })} className={`${SEG} ${f.you === k ? "bg-surface text-ink shadow-[0_6px_16px_-10px_rgba(29,19,32,0.45)]" : "text-ink-2 hover:text-ink"}`}>{w}</button>
              ))}
            </div>
            <label className="sr-only" htmlFor="f-prompt">Prompt words</label>
            <input id="f-prompt" type="search" value={f.prompt} onChange={(e) => set({ prompt: e.target.value })} placeholder="Search prompts" maxLength={80} className={`${PILL} w-[220px] cursor-text`} />
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <select aria-label="Engine" value={f.engine} onChange={(e) => set({ engine: e.target.value })} className={PILL}>
              <option value="">Every engine</option>{engines.map((e) => <option key={e} value={e}>{e}</option>)}
            </select>
            {rivals.length > 0 && <select aria-label="Names a competitor" value={f.rival} onChange={(e) => set({ rival: e.target.value })} className={PILL}>
              <option value="">Any competitor</option>{rivals.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>}
            {topicsIn.length > 1 && <select aria-label="Topic" value={f.topic} onChange={(e) => set({ topic: e.target.value })} className={PILL}>
              <option value="">Any topic</option>{topicsIn.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>}
            {tonesIn.length > 0 && <select aria-label="Tone about you" value={f.tone} onChange={(e) => set({ tone: e.target.value })} className={PILL}>
              <option value="">Any tone</option>{tonesIn.map((t) => <option key={t} value={t}>{TONE[t] ?? t.replace(/_/g, " ")}</option>)}
            </select>}
            {kept.map((k) => <button key={k.key} type="button" onClick={() => set(k.clear)} aria-label={`Stop keeping: ${k.say}`} className={`${CHIP} !h-8 gap-1.5 cursor-pointer ${TONE_CHIP.brand}`}>{k.say}<span aria-hidden>×</span></button>)}
            {filtered && <Button type="button" tone="quiet" size="sm" onClick={() => setF(() => NONE)}>Show every answer</Button>}
          </div>
        </div>
        {shown.length === 0 ? <p className={EMPTY}>No answer matches</p> : (
          <ul className="grid gap-2">
            {shown.map((a, i) => (
              <m.li key={a.id} initial={still ? false : { y: 8 }} animate={{ y: 0 }} transition={{ duration: 0.25, delay: Math.min(i, 8) * 0.02 }} className="min-w-0">
                <AnswerCard a={a} target={target} brands={v.brands} classifier={v.run.classifier_version} />
              </m.li>
            ))}
          </ul>
        )}
      </section>
    </LazyMotion>
  );
}
