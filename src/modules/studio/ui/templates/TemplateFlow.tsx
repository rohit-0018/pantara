"use client";
// A template's questions (design/32): one question a step with its progress, the template's own researched questions (several answers
// where it asks what the member already has), then where and the budget, a review of the answers, then Build my project, which cuts the
// template fitted to the answers by rule and opens it as a project. The native <dialog> holds the focus, Escape and the backdrop.
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Icon } from "@/ui/icons";
import { Mark } from "@/ui/Mark";
import type { TemplateCard } from "./shape";
import { stepsFor, fitFlow, answerLabel, choose, requestOf, jobsAfter, type Step, type FlowAnswers, type StepFrom } from "./flow";
import type { FounderFacts } from "@/modules/agent/founder";
import { TemplateScene } from "./TemplateScene";
import { TemplatePhoto } from "./TemplatePhoto";
import { priceWords } from "./TemplateCardView";

const quiet = "btn-depth tap-44 inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-4 py-2 text-[13px] font-semibold text-ink hover:bg-sunk";

export function TemplateFlow({ card, price, ai, why, onClose, onBuild, known }: { /** the founder's own words: what they settle is not asked (Checklist 26) */ known?: FounderFacts; card: TemplateCard; price: number; /** a model cuts here, so the answers shape the jobs */ ai: boolean; /** why this member may not build, or null */ why: string | null; onClose: () => void; onBuild: (req: ReturnType<typeof requestOf>) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const id = useId();
  const steps = useMemo(() => stepsFor(card), [card]);
  // what the founder's words settle is answered, five of the rest are asked, any past five assumed (Checklist 26, 27); the review shows all
  const [fit] = useState(() => fitFlow(steps, known));
  const order = fit.asked;
  const after = (i: number) => order.find((x) => x > i) ?? steps.length;
  const before = (i: number) => [...order].reverse().find((x) => x < i);
  const [at, setAt] = useState(order[0] ?? steps.length); // steps.length is the review
  const [answers, setAnswers] = useState<FlowAnswers>(fit.answers);
  const review = at >= steps.length;
  const step = steps[at];

  // no close() on cleanup: removing the element ends the modal, and a close here would fire onClose on a dev double run and drop the dialog
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal(); }, []);
  // each step lands on its picked choice, else its first control; the review on Build
  useEffect(() => { (body.current?.querySelector<HTMLElement>("[data-focus='on']") ?? body.current?.querySelector<HTMLElement>("[data-focus]") ?? ref.current?.querySelector<HTMLElement>("[data-build]"))?.focus({ preventScroll: true }); }, [at]);

  const next = () => setAt(after);
  const back = () => setAt((i) => before(i) ?? i);
  const set = (s: Step, v: string | string[]) => setAnswers((a) => ({ ...a, [s.id]: v }));
  const pick = (s: Step, v: string) => {
    set(s, choose(s, answers[s.id], v));
    if (s.multi) return; // several may be picked: Next moves on
    const from = at, still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.setTimeout(() => setAt((i) => (i === from ? after(i) : i)), still ? 0 : 200); // the tick shows before the next question
  };
  const said = (s: Step) => !!answerLabel(s, answers[s.id], card.cost.currency);
  const build = () => { if (!why) onBuild(requestOf(steps, answers)); };

  return (
    <dialog ref={ref} aria-labelledby={`${id}-t`} aria-describedby={`${id}-p`} onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current.close(); }}
      className="fixed inset-0 m-auto h-fit max-h-[92dvh] w-[min(640px,calc(100vw-24px))] overflow-hidden rounded-[24px] border border-line bg-surface p-0 text-ink backdrop:bg-black/60">
      <div className="ask-panel grid max-h-[92dvh] grid-rows-[auto_minmax(0,1fr)_auto]" style={{ "--f": card.field.solid, "--hue-ink": card.field.deep } as React.CSSProperties}>
        <header className="grid">
          <div className="relative h-[120px] overflow-hidden" style={{ backgroundColor: card.field.deep }}>
            {/* its business's photo (./photos, user 2026-11-27), or the drawing while it has none */}
            <TemplatePhoto label={card.label} sizes="640px" priority fallback={<TemplateScene kind={card.scene} solid={card.field.solid} deep={card.field.deep} />} />
            <span className="absolute left-4 top-3.5 inline-flex items-center gap-1.5 rounded-full bg-[#120a1f]/80 pl-1 pr-2.5 py-1 text-[11px] font-semibold text-white"><Mark size={16} />Pantara template</span>
            <button type="button" onClick={() => ref.current?.close()} aria-label="Close" className="absolute right-3 top-3 grid size-9 tap-44 pointer-coarse:w-11 place-items-center rounded-full bg-[#120a1f]/80 text-white hover:bg-[#120a1f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"><Icon name="x" size={16} /></button>
          </div>
          <div className="grid gap-2.5 px-5 pt-4">
            <span className="hue-ink inline-flex items-center gap-1.5 text-[12px] font-semibold"><span aria-hidden className="size-2 rounded-[3px] bg-[var(--f)]" />{card.field.name}</span>
            <h2 id={`${id}-t`} className="font-display text-[22px] font-[800] leading-[1.1] tracking-[-0.03em] md:text-[24px]">{card.title}</h2>
            <div className="flex items-center gap-3">
              <span aria-hidden className="flex flex-1 gap-1">{[...order, steps.length].map((x) => <span key={x} className={`h-1 flex-1 rounded-full transition-colors duration-300 motion-reduce:transition-none ${x < at ? "bg-[color-mix(in_srgb,var(--f)_70%,var(--color-ink))]" : x === at ? "bg-brand" : "bg-line"}`} />)}</span>
              <span id={`${id}-p`} aria-live="polite" className="shrink-0 text-[12px] font-medium tabular-nums text-ink-3">{review ? "Review" : order.includes(at) ? `Step ${order.indexOf(at) + 1} of ${order.length + 1}` : "Change"}</span>
            </div>
          </div>
        </header>

        <div ref={body} key={at} className="step-in min-h-0 overflow-y-auto overscroll-contain px-5 py-4">
          {review ? <Review card={card} steps={steps} answers={answers} price={price} onChange={setAt} from={fit.from} known={known} /> : step && <Question step={step} value={answers[step.id]} onPick={(v) => pick(step, v)} onType={(v) => set(step, v)} onEnter={next} />}
        </div>

        <footer className="flex flex-wrap items-center gap-2 border-t border-line px-5 py-3.5">
          {before(at) !== undefined && <button type="button" onClick={back} className={quiet}><span aria-hidden>‹</span>Back</button>}
          {review ? (
            <span className="ml-auto flex flex-wrap items-center justify-end gap-3">
              {why && <span className="text-[12.5px] text-ink-2">{why}</span>}
              <button type="button" data-build onClick={build} disabled={!!why} className="group btn-depth tap-44 inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2 text-[13.5px] font-semibold text-[#1b1420] hover:bg-brand-lo disabled:bg-sunk disabled:text-ink-3">
                Build my project<Icon name="arrow" size={15} className="transition-transform duration-300 ease-[cubic-bezier(.16,1,.3,1)] motion-safe:group-enabled:group-hover:translate-x-1 motion-safe:group-focus-visible:translate-x-1 motion-reduce:transition-none" />
              </button>
            </span>
          ) : step && (
            <span className="ml-auto flex items-center gap-2">
              {!step.own && !said(step) && <button type="button" onClick={next} className="tap-44 rounded-full px-3 py-2 text-[13px] text-ink-2 underline underline-offset-2 hover:text-ink">Skip</button>}
              {(step.own || said(step)) && <button type="button" onClick={next} className="group btn-depth btn-dark tap-44 inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-[13px] font-semibold text-paper hover:opacity-90">Next<Icon name="arrow" size={14} className="transition-transform duration-300 motion-safe:group-hover:translate-x-0.5 motion-reduce:transition-none" /></button>}
            </span>
          )}
        </footer>
      </div>
    </dialog>
  );
}

function Question({ step, value, onPick, onType, onEnter }: { step: Step; value: string | string[] | undefined; onPick: (v: string) => void; onType: (v: string) => void; onEnter: () => void }) {
  const id = useId();
  // a number picks its choice, as the Studio's own question panel does
  const onKey = (e: React.KeyboardEvent) => { const n = Number(e.key); if (step.kind !== "place" && n >= 1 && n <= Math.min(9, step.options.length)) { e.preventDefault(); onPick(step.options[n - 1]!.value); } };
  return (
    <div className="grid gap-3.5">
      <div className="grid gap-1">
        <h3 id={`${id}-q`} className="text-[17.5px] font-semibold leading-snug text-ink">{step.ask}</h3>
        <p className="text-[12.5px] text-ink-3">{step.why ?? (step.kind === "place" ? "A city or a country, or pick one" : "Pick one, or skip")}{step.multi ? " · Pick all that apply" : ""}</p>
      </div>
      {step.kind === "place" && (
        <label className="flex min-h-12 items-center gap-2.5 rounded-[14px] border border-line bg-paper px-3.5 focus-within:border-ink-3">
          <Icon name="search" size={16} className="shrink-0 text-ink-3" />
          <span className="sr-only">{step.ask}</span>
          <input data-focus value={value ?? ""} onChange={(e) => onType(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); onEnter(); } }} maxLength={80} placeholder="City or country" autoComplete="off" style={{ outline: "none" }} className="min-w-0 flex-1 bg-transparent text-[14.5px] text-ink placeholder:text-ink-3" />
        </label>
      )}
      <div role="group" aria-labelledby={`${id}-q`} onKeyDown={onKey} className={step.kind === "place" ? "flex flex-wrap gap-2" : "grid gap-2 sm:grid-cols-2"}>
        {step.options.map((o, i) => {
          const on = Array.isArray(value) ? value.includes(o.value) : step.kind === "place" ? value?.trim() === o.value : value === o.value;
          return step.kind === "place"
            ? <button key={o.value} type="button" aria-pressed={on} onClick={() => onPick(o.value)} className={`tap-44 rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-colors ${on ? "border-brand bg-brand text-[#1b1420]" : "border-line bg-surface text-ink hover:bg-[color-mix(in_srgb,var(--color-brand)_18%,var(--color-surface))]"}`}>{o.label}</button>
            : <button key={o.value} type="button" aria-pressed={on} data-focus={on ? "on" : i === 0 ? "" : undefined} onClick={() => onPick(o.value)}
                className={`flex min-h-12 items-center gap-3 rounded-[14px] border px-3.5 py-2.5 text-left text-[14px] transition-[background-color,border-color] duration-200 motion-reduce:transition-none ${on ? "border-brand bg-[color-mix(in_srgb,var(--color-brand)_14%,var(--color-surface))] font-semibold text-ink" : "border-line text-ink hover:border-ink-3 hover:bg-sunk"}`}>
                <span aria-hidden className={`grid size-6 shrink-0 place-items-center ${step.multi ? "rounded-[5px]" : "rounded-[7px]"} font-mono text-[12px] ${on ? "bg-brand text-[#1b1420]" : "border border-line bg-sunk text-ink-3"}`}>{on ? <Icon name="check" size={14} /> : i + 1}</span>
                <span className="min-w-0 break-words">{o.label}</span>
              </button>;
        })}
      </div>
    </div>
  );
}

const FROM_WORDS: Record<Exclude<StepFrom, "asked">, string> = { said: "From your words", assumed: "Assumed: change it if it is not right" };

function Review({ card, steps, answers, price, onChange, from = {}, known }: { card: TemplateCard; steps: Step[]; answers: FlowAnswers; price: number; onChange: (i: number) => void; from?: Record<string, StepFrom>; known?: FounderFacts }) {
  const jobs = jobsAfter(card, answers);
  const capped = card.cap && jobs > card.cap.max ? card.cap : null;
  const basis = card.cost.basis === "estimate" ? "Estimate: no settled work in these fields yet" : `Estimate from ${card.cost.n} settled job${card.cost.n === 1 ? "" : "s"}${card.cost.basis === "mixed" ? " and a band per brick" : ""}`;
  return (
    <div className="grid gap-4">
      <div className="grid gap-1">
        <h3 className="text-[17.5px] font-semibold leading-snug text-ink">Your project</h3>
        <p className="text-[12.5px] text-ink-3">The plan is the template with these answers applied: the jobs they leave out go, the ones they add come in, nothing is guessed. It opens as a project; nothing is posted until you say.</p>
      </div>
      <dl className="grid grid-cols-2 gap-1.5">
        {[["Jobs, with your answers", String(jobs)], ["Cost of the template · est.", card.cost.say], ["Time · est.", card.weeks.say], ["Coverage · est.", `${card.coverage}%`]].map(([k, v]) => (
          <div key={k} className="grid gap-0.5 rounded-[12px] bg-[color-mix(in_srgb,var(--f)_10%,var(--color-surface))] px-3 py-2"><dt className="text-[12px] font-semibold text-ink-2">{k}</dt><dd className="font-mono text-[14px] font-semibold tabular-nums text-ink">{v}</dd></div>
        ))}
      </dl>
      <p className="-mt-2 text-[12px] text-ink-3">{basis} · Price {priceWords(price)}</p>
      {capped && <p role="note" className="-mt-1 rounded-[12px] border border-line bg-[color-mix(in_srgb,var(--color-brand)_10%,var(--color-surface))] px-3 py-2 text-[13px] text-ink">{capped.plan} plans up to {capped.max} jobs at a time, so the first {capped.max} of these {jobs} open now and the other {jobs - capped.max} are listed for later. {capped.up} plans all of them.</p>}
      <dl className="grid gap-1">
        {steps.map((s, i) => {
          const a = answerLabel(s, answers[s.id], card.cost.currency);
          return (
            <div key={s.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-0.5 rounded-[12px] border border-line px-3 py-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
              <dt className="min-w-0 text-[12.5px] leading-snug text-ink-3">{s.short}</dt>
              <dd className="col-span-2 flex min-w-0 items-center justify-between gap-2 text-[13.5px] font-medium text-ink sm:col-span-1 sm:justify-end sm:text-right"><span className="grid min-w-0 gap-0.5"><span className={`min-w-0 break-words ${a ? "" : "text-ink-3"}`}>{s.kind === "budget" && from[s.id] === "said" && known?.money ? known.money.value : a ?? "Not said"}</span>{from[s.id] && from[s.id] !== "asked" && <span className="text-[11.5px] font-normal text-ink-3">{FROM_WORDS[from[s.id] as Exclude<StepFrom, "asked">]}</span>}</span>
                <button type="button" onClick={() => onChange(i)} aria-label={`Change: ${s.short}`} className="tap-44 shrink-0 rounded-full px-2 text-[12px] text-ink-3 underline underline-offset-2 hover:text-ink">Change</button></dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}
