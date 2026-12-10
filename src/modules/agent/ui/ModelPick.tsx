"use client";
// The model under the Studio's answers (Kirill 2026-11-16, and his review 2026-11-22: "Claude Opus should be added alongside existing Sonnet
// options; models ordered by credit usage; suggested and lower-cost options clearly identified"). The list is the server's
// (ENGINE_MODEL_CHOICES, core/engine/models), each model with its credit weight. A pick is kept in a cookie that the turn route reads and checks
// against that list, so it reaches the engine and the credits; the Studio weighs its prices by it (onPick). Hidden while the company's own key
// pays (the page sends no choices). Friendly names only, never a model's id (studio/ui/hue.ts).
// `more` (the Studio's own box, client call 2026-11-26, 19:34: "add the decent models as well... Opus and the others, where are they?"): the
// picker is always there, and under the server's list the decent models it does not carry yet; pressing one says Coming soon and changes
// nothing, no cookie and no credits.
import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import "./attach.css"; // the pill's hover (sc-model), shared with the box's other controls
import type { ModelChoice } from "@/core/engine/models";
import { MODEL_COOKIE, EFFORT_COOKIE, EFFORT_SAID, effortFor, modelMenu, type Effort } from "@/core/engine/model-pick";
import { bestQualityAction } from "@/app/_actions/agent";
import { Icon } from "@/ui/icons";

/** What each family is for, said under its name; a model the list names but this does not know shows its credits only. */
const FAMILY: [RegExp, string][] = [
  [/haiku/i, "Quick answers and small edits"],
  [/sonnet/i, "Most conversations and plans"],
  [/opus/i, "Hard planning and long documents"],
  [/fable/i, "The most capable, for the hardest work"],
];
/** A private model (the list's fourth field, core/engine/models): said as what it means for the member, not how (Kirill 2026-11-28). */
const PRIVATE = "Runs on sealed hardware, not kept or trained on; no web search";
const sealed = (c: object) => Array.isArray((c as ModelChoice).only) && (c as ModelChoice).only!.length > 0;
const whatOf = (label: string) => FAMILY.find(([re]) => re.test(label))?.[1] ?? null;
/** The decent models shown under the list until they are on it; a family the list (or the model in use) already has is not repeated. */
export const SOON: { label: string; family: RegExp }[] = [
  { label: "Claude Opus", family: /opus/i },
  { label: "Claude Sonnet", family: /sonnet/i },
  { label: "Claude Haiku", family: /haiku/i },
  { label: "GPT", family: /\bgpt/i },
  { label: "Gemini", family: /gemini/i },
];
/** The models still to come beside these labels (the list's and the one in use). */
export const moreModels = (labels: string[]) => SOON.filter((s) => !labels.some((l) => s.family.test(l)));
const short = (label: string) => label.replace(/^Claude /, "");
const credits = (times: number) => `${Number(times.toFixed(2))}× credits`;
/** A model's id said as its name, for the one in use when the server lists none: "claude-sonnet-5-5" is Claude Sonnet 5.5. */
export function nameOf(id: string): string {
  const out: string[] = []; let nums: string[] = [];
  for (const w of id.replace(/^[^/]*\//, "").split(/[-_\s]+/).filter(Boolean)) {
    if (/^\d+(\.\d+)?$/.test(w)) { nums.push(w); continue; }
    if (nums.length) { out.push(nums.join(".")); nums = []; }
    out.push(w[0]!.toUpperCase() + w.slice(1));
  }
  if (nums.length) out.push(nums.join("."));
  return out.join(" ") || "Standard";
}
/** The pick, for a year: the turn route reads it and checks it against the list. */
function keep(id: string) {
  document.cookie = `${MODEL_COOKIE}=${encodeURIComponent(id)}; path=/; max-age=31536000; samesite=lax`;
}
const EFFORT_EVENT = "pantara:effort";
/** Pure: where ↓ or ↑ moves in a list of `n`, from `at` (-1: none focused), wrapping; null for any other key. */
export const stepTo = (n: number, at: number, key: string): number | null => (!n || (key !== "ArrowDown" && key !== "ArrowUp") ? null : key === "ArrowDown" ? (at + 1) % n : (at <= 0 ? n : at) - 1);
const keptEffort = () => new RegExp(`(?:^|;\\s*)${EFFORT_COOKIE}=([^;]*)`).exec(document.cookie)?.[1] ?? "";
const onEffort = (cb: () => void) => { window.addEventListener(EFFORT_EVENT, cb); return () => window.removeEventListener(EFFORT_EVENT, cb); };
/** kept per browser for the one model; the model's own default keeps nothing, so the turn sends none */
function keepEffort(model: string, e: Effort | undefined) {
  document.cookie = `${EFFORT_COOKIE}=${e ? encodeURIComponent(`${model}~${e}`) : ""}; path=/; max-age=${e ? 31536000 : 0}; samesite=lax`;
  window.dispatchEvent(new Event(EFFORT_EVENT));
}
// a section's name reads as a label, never as an option (user 2026-12-09)
const HEAD = "flex items-baseline justify-between gap-3 px-2.5 pt-1.5 pb-2 mb-1 border-b border-line text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-3";
const keepBest = (on: boolean) => void bestQualityAction(on).catch(() => {}); // on the account, so a shared login shares it (owner 2026-12-05)

function Use({ n, of }: { n: number; of: number }) {
  return (
    <span aria-label={`Credit use ${n} of ${of}`} role="img" className="sc-use inline-flex items-center gap-[3px]">
      {Array.from({ length: of }, (_, i) => i + 1).map((k) => <span key={k} aria-hidden className={`h-2 w-[5px] rounded-[2px] ${k <= n ? "bg-brand" : "bg-line"}`} />)}
    </span>
  );
}

/** Settings → Company details → Your own model key. */
export const OWN_KEY_HREF = "/settings?tab=company#model-key";

export function ModelPick({ choices, initial, disabled, onPick, more, fallback, best }: { choices: ModelChoice[]; /** the model picked, or the list's first */ initial: string; disabled?: boolean; onPick?: (id: string) => void;
  /** always drawn, with the models still to come under the list */ more?: boolean; /** the model a turn uses when the server lists none (its id) */ fallback?: string;
  /** Best quality on or off (client 2026-12-02); unset, no switch, as when the company's own key pays */ best?: boolean }) {
  const [v, setV] = useState(initial);
  const [hi, setHi] = useState(best);
  const [open, setOpen] = useState(false);
  const [sub, setSub] = useState<string | null>(null); // on a phone, a model's efforts open inside the menu
  const [fly, setFly] = useState<{ id: string; top: number; left: number } | null>(null); // wider, they fly out beside it on hover (user 2026-12-09)
  const flyRef = useRef<HTMLDivElement>(null), menuRef = useRef<HTMLDivElement>(null), shut = useRef<ReturnType<typeof setTimeout>>(undefined);
  const kept = useSyncExternalStore(onEffort, keptEffort, () => "");
  const [soon, setSoon] = useState<string | null>(null); // a model still to come, pressed: it says so where it was pressed
  const [below, setBelow] = useState(false); // opens downwards when the box sits too near the top of the screen for the menu above it
  const wrap = useRef<HTMLDivElement>(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node) && !flyRef.current?.contains(e.target as Node)) { setOpen(false); setFly(null); } };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); wrap.current?.querySelector<HTMLButtonElement>("button")?.focus(); } };
    document.addEventListener("mousedown", away); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", away); document.removeEventListener("keydown", esc); };
  }, [open]);
  useEffect(() => () => clearTimeout(shut.current), []);
  // opens scrolled to the model in use, as Claude's does (user 2026-12-09)
  useLayoutEffect(() => {
    const m = menuRef.current, row = m?.querySelector<HTMLElement>("[role=radio][aria-checked=true]")?.parentElement;
    if (!open || !m || !row) return;
    const top = row.getBoundingClientRect().top - m.getBoundingClientRect().top + m.scrollTop;
    if (top + row.offsetHeight > m.scrollTop + m.clientHeight) m.scrollTop = top - (m.clientHeight - row.offsetHeight) / 2;
  }, [open]);
  if (choices.length < 2 && !more) return null; // one model is no choice
  // the server's first (what a turn uses when nothing is picked) on top as Most efficient, the rest cheapest first (modelMenu, client call 2026-11-21)
  const list = modelMenu(choices);
  const levels = [...new Set(list.map((c) => c.times))].sort((a, z) => a - z);
  const of = Math.min(4, levels.length);
  const use = (times: number) => (levels.length <= 4 ? levels.indexOf(times) + 1 : 1 + Math.round((levels.indexOf(times) * 3) / (levels.length - 1)));
  const on: ModelChoice = choices.find((c) => c.id === v) ?? choices[0] ?? { id: "", label: fallback ? nameOf(fallback) : "Standard", times: 1 };
  const eff = effortFor(kept, on.id);
  const subModel = sub ? choices.find((c) => c.id === sub && c.efforts?.length) : undefined;
  const chooseEffort = (c: ModelChoice, e: Effort) => { keepEffort(c.id, e === c.effortDefault ? undefined : e); if (c.id !== on.id) pick(c); else setOpen(false); setSub(null); setFly(null); };
  const FLY_W = 212;
  const flyFor = (c: ModelChoice, rowEl: HTMLElement, focus = false) => {
    clearTimeout(shut.current);
    if (!c.efforts?.length) { setFly(null); return; }
    const r = rowEl.getBoundingClientRect(), m = menuRef.current?.getBoundingClientRect() ?? r;
    const right = m.right + 6 + FLY_W <= window.innerWidth - 8;
    const height = 48 + c.efforts.length * 38;
    setFly({ id: c.id, top: Math.max(8, Math.min(r.top - 6, window.innerHeight - height - 8)), left: right ? m.right + 6 : m.left - 6 - FLY_W });
    if (focus) requestAnimationFrame(() => flyRef.current?.querySelector<HTMLButtonElement>("[aria-checked=true]")?.focus());
  };
  const leaveSoon = () => { clearTimeout(shut.current); shut.current = setTimeout(() => setFly(null), 220); };
  const flyModel = fly ? choices.find((c) => c.id === fly.id) : undefined;
  const toCome = more ? moreModels([on.label, ...choices.map((c) => c.label)]) : [];
  const pick = (c: ModelChoice) => {
    setV(c.id); setOpen(false); setSoon(null); onPick?.(c.id); keep(c.id);
  };
  const row = "grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-0.5 rounded-[12px] px-2.5 py-2 text-left cursor-pointer hover:bg-sunk focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand";
  return (<>
    <div ref={wrap} className="relative min-w-0">
      <button type="button" disabled={disabled} onClick={(e) => { setBelow(e.currentTarget.getBoundingClientRect().top < 400); setSoon(null); setSub(null); setFly(null); setOpen((o) => !o); }} aria-expanded={open} aria-controls={`${id}-menu`}
        aria-label={`Model: ${on.label}. Change the model`} title="The model the Studio answers, breaks plans down and makes pieces with; credits are weighed per model"
        className="sc-model tap-44 inline-flex max-w-full items-center gap-1.5 rounded-full border border-line px-2.5 py-1 text-[12px] font-semibold text-ink-2 hover:bg-sunk hover:text-ink cursor-pointer disabled:cursor-default disabled:opacity-60 disabled:hover:bg-transparent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
        <span className="truncate">{short(on.label)}</span>{eff && <span className="shrink-0 text-ink">· {EFFORT_SAID[eff]}</span>}{hi && <span className="@sm:hidden shrink-0 text-brand-ink">· Best</span>}{of > 1 && <span className="@max-sm:hidden inline-flex"><Use n={use(on.times)} of={of} /></span>}
        <svg aria-hidden width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" className={`sc-chev transition-transform duration-200 motion-reduce:transition-none ${open ? "rotate-180" : ""}`}><path d="M6 15l6-6 6 6" /></svg>
      </button>
      {open && (
        <div ref={menuRef} onMouseLeave={leaveSoon} onMouseEnter={() => clearTimeout(shut.current)} id={`${id}-menu`} className={`arrive absolute left-0 z-30 ${below ? "top-full mt-2" : "bottom-full mb-2"} w-[min(320px,calc(100vw-48px))] max-h-[min(460px,70dvh)] overflow-y-auto overscroll-contain rounded-[18px] border border-line bg-paper p-1.5 shadow-[0_12px_40px_-12px_rgba(29,19,32,0.35)]`} style={{ "--rise": below ? "-6px" : "6px" } as React.CSSProperties}>
          {subModel ? (
            <div className="grid gap-0.5">
              <button type="button" onClick={() => setSub(null)} className="flex items-center gap-2 rounded-[12px] px-2 py-2 text-left text-[12.5px] font-semibold text-ink-2 cursor-pointer hover:bg-sunk hover:text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand">
                <Icon name="chevron" size={14} className="rotate-180" /><span className="truncate">{subModel.label}</span>
              </button>
              <p id={`${id}-eff`} className={HEAD}>Effort</p>
              <div role="radiogroup" aria-labelledby={`${id}-eff`} className="grid gap-0.5">
                {subModel.efforts!.map((e) => {
                  const chosen = (effortFor(kept, subModel.id) ?? subModel.effortDefault) === e;
                  return (
                    <button key={e} type="button" role="radio" aria-checked={chosen} onClick={() => chooseEffort(subModel, e)} className={`${row} ${chosen ? "bg-sunk" : ""}`}>
                      <span className="flex items-center gap-2 min-w-0"><span className="text-[13.5px] font-semibold text-ink">{EFFORT_SAID[e]}</span>{e === subModel.effortDefault && <span className="shrink-0 rounded-full border border-line px-1.5 py-px text-[10.5px] font-semibold text-ink-2">Default</span>}</span>
                      {chosen ? <Icon name="check" size={14} className="text-ink" /> : <span />}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (<>
          {/* a narrow composer has no room for the switch beside the picker, so it sits here (user 2026-12-09) */}
          {hi !== undefined && (
            <button type="button" role="switch" aria-checked={hi} onClick={() => { setHi(!hi); keepBest(!hi); }} className={`@sm:hidden ${row} mb-1 border-b border-line rounded-b-none`}>
              <span className="grid"><span className="text-[13.5px] font-semibold text-ink">Best quality</span><span className="text-[12px] text-ink-2">Websites and designs made with their recommended model</span></span>
              <span aria-hidden className={`relative h-3.5 w-6 rounded-full transition-colors duration-200 motion-reduce:transition-none ${hi ? "bg-brand" : "bg-line"}`}><span className={`switch-knob absolute top-0.5 left-0.5 size-2.5 rounded-full bg-white shadow-sm transition-transform duration-200 motion-reduce:transition-none ${hi ? "translate-x-2.5" : ""}`} /></span>
            </button>
          )}
          <div className={HEAD}><span>Model</span>{of > 1 && <span>Credit use</span>}</div>
          <div role="radiogroup" aria-label="Model" className="grid gap-0.5">
            {list.length === 0 && (
              <button type="button" role="radio" aria-checked onClick={() => setOpen(false)} className={`${row} bg-sunk`}>
                <span className="text-[13.5px] font-semibold text-ink truncate">{on.label}</span>
                <span className="text-[11px] font-semibold text-ink-3">In use</span>
                {whatOf(on.label) && <span className="col-span-2 text-[12px] text-ink-2">{whatOf(on.label)}</span>}
              </button>
            )}
            {list.map((c) => {
              const tag = c.tag ?? null, what = whatOf(c.label), mine = c.id === on.id, has = !!c.efforts?.length;
              return (
                <div key={c.id} onMouseEnter={(e) => { if (window.matchMedia("(hover: hover) and (min-width: 640px)").matches) flyFor(c, e.currentTarget); }}
                  className={`grid grid-cols-[minmax(0,1fr)_32px] items-stretch rounded-[12px] ${mine ? "bg-sunk shadow-[inset_3px_0_0_var(--color-brand)]" : fly?.id === c.id ? "bg-sunk/50" : "hover:bg-sunk/50"}`}>
                  <button type="button" role="radio" aria-checked={mine} data-model={c.id} onClick={() => pick(c)}
                    onKeyDown={(e) => { if (e.key === "ArrowRight" && has) { e.preventDefault(); flyFor(c, e.currentTarget.parentElement!, true); } }}
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-0.5 rounded-[12px] py-2 pl-2.5 pr-1 text-left cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand">
                    <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1 min-w-0">{/* the name whole, the badges wrapping under it when both are on (live e2e 2026-11-28: "GLM 5.3 …") */}
                      <span className="text-[13.5px] font-semibold text-ink break-words">{c.label}</span>
                      {mine && eff && <span className="text-[12px] font-semibold text-ink-2">{EFFORT_SAID[eff]}</span>}
                      {/* Private first, beside the name; the ranking tag after it (client 2026-11-30) */}
                      {sealed(c) && <span className="shrink-0 rounded-full bg-brand px-1.5 py-px text-[10.5px] font-semibold text-[#1b1420]">Private</span>}
                      {tag && <span className={`shrink-0 rounded-full px-1.5 py-px text-[10.5px] font-semibold ${tag === "Most efficient" ? "bg-brand text-[#1b1420]" : "border border-line text-ink-2"}`}>{tag}</span>}
                    </span>
                    {of > 1 ? <span className="mt-1.5"><Use n={use(c.times)} of={of} /></span> : <span />}
                    <span className="col-span-2 text-[12px] text-ink-2">{sealed(c) ? `${PRIVATE} · ` : what ? `${what} · ` : ""}{credits(c.times)}</span>
                  </button>
                  {has ? (
                    <button type="button" aria-haspopup="true" aria-expanded={fly?.id === c.id || sub === c.id} aria-label={`Effort for ${c.label}${mine && eff ? `: ${EFFORT_SAID[eff]}` : ""}`}
                      onClick={(e) => { if (window.matchMedia("(min-width: 640px)").matches) flyFor(c, e.currentTarget.parentElement!, true); else setSub(c.id); }}
                      className="tap-44 grid place-items-center rounded-[12px] text-ink-3 cursor-pointer hover:text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand">
                      <Icon name="chevron" size={14} />
                    </button>
                  ) : <span aria-hidden />}
                </div>
              );
            })}
          </div>
          {toCome.length > 0 && (
            <div role="group" aria-label="More models" className="grid gap-0.5 mt-1 pt-1.5 border-t border-line">
              <p className="px-2.5 pb-1 text-[12px] font-semibold text-ink-3">More models</p>
              {toCome.map((s) => (
                <button key={s.label} type="button" onClick={() => setSoon(s.label)} aria-describedby={soon === s.label ? `${id}-soon` : undefined} className={row}>
                  <span className="text-[13.5px] font-semibold text-ink-2 truncate">{s.label}</span>
                  {soon === s.label ? <span id={`${id}-soon`} className="shrink-0 rounded-full bg-sunk px-2 py-px text-[11px] font-semibold text-ink">Coming soon</span> : <span />}
                  {whatOf(s.label) && <span className="col-span-2 text-[12px] text-ink-3">{whatOf(s.label)}</span>}
                </button>
              ))}
              <p className="sr-only" aria-live="polite">{soon ? `${soon} is coming soon. Nothing changed.` : ""}</p>
            </div>
          )}
          {/* the picker is drawn only while Pantara's key pays: point at the company's own (client feedback 2026-11-29: bring your own key, first-class) */}
          <a href={OWN_KEY_HREF} className="mt-1 flex flex-col gap-0.5 rounded-[12px] border-t border-line px-2.5 pt-2 pb-1.5 hover:bg-sunk">
            <span className="text-[12.5px] font-semibold text-ink">Use your own model key</span>
            <span className="text-[12px] text-ink-2">Your Anthropic or OpenRouter key: every turn and piece takes no Pantara credits. An owner adds it in Settings.</span>
          </a>
          </>)}
        </div>
      )}
      {open && flyModel && fly && createPortal(
        <div ref={flyRef} role="radiogroup" aria-label={`Effort for ${flyModel.label}`} onMouseEnter={() => clearTimeout(shut.current)} onMouseLeave={leaveSoon}
          onKeyDown={(e) => {
            // ← goes back to this model's own row, ↓/↑ walk the levels (QA 2026-12-10 #11)
            if (e.key === "ArrowLeft" || e.key === "Escape") { e.stopPropagation(); setFly(null); menuRef.current?.querySelector<HTMLButtonElement>(`[data-model="${CSS.escape(flyModel.id)}"]`)?.focus(); return; }
            const levels = [...(flyRef.current?.querySelectorAll<HTMLButtonElement>("button[role=radio]") ?? [])];
            const to = stepTo(levels.length, levels.indexOf(document.activeElement as HTMLButtonElement), e.key);
            if (to !== null) { e.preventDefault(); e.stopPropagation(); levels[to]?.focus(); }
          }}
          style={{ top: fly.top, left: fly.left, width: FLY_W }} className="arrive fixed z-[70] grid gap-0.5 rounded-[16px] border border-line bg-paper p-1.5 shadow-[0_12px_40px_-12px_rgba(29,19,32,0.45)]">
          <div className={HEAD}><span>Effort</span><span className="min-w-0 truncate normal-case tracking-normal font-medium">{short(flyModel.label)}</span></div>
          {[...flyModel.efforts!].reverse().map((e) => {
            const chosen = (effortFor(kept, flyModel.id) ?? flyModel.effortDefault) === e;
            return (
              <button key={e} type="button" role="radio" aria-checked={chosen} onClick={() => chooseEffort(flyModel, e)}
                className={`grid grid-cols-[14px_minmax(0,1fr)_auto] items-center gap-x-2.5 rounded-[10px] px-2.5 h-9 text-left cursor-pointer hover:bg-sunk/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand ${chosen ? "bg-sunk" : ""}`}>
                <span aria-hidden className={`size-3.5 rounded-full border-2 ${chosen ? "border-brand bg-brand shadow-[inset_0_0_0_2px_var(--color-paper)]" : "border-line"}`} />
                <span className={`text-[13.5px] ${chosen ? "font-semibold text-ink" : "text-ink-2"}`}>{EFFORT_SAID[e]}</span>
                {e === flyModel.effortDefault ? <span className="rounded-full border border-line px-1.5 py-px text-[10.5px] font-semibold text-ink-3">Default</span> : <span />}
              </button>
            );
          })}
        </div>,
        document.body)}
    </div>
    {hi !== undefined && (
      <button type="button" role="switch" aria-checked={hi} disabled={disabled} onClick={() => { setHi(!hi); keepBest(!hi); }}
        title="On: websites and designs are made with their recommended model, whatever model the chat uses. Off: with the model picked here."
        aria-label="Best quality for websites and designs"
        className={`sc-model tap-44 @max-sm:hidden inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line px-2.5 py-1 text-[12px] font-semibold cursor-pointer hover:bg-sunk disabled:cursor-default disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${hi ? "text-ink" : "text-ink-2 hover:text-ink"}`}>
        {/* a quiet switch, not a filled button: Send stays the one persimmon control (owner 2026-12-05) */}
        <span aria-hidden className={`relative h-3.5 w-6 rounded-full transition-colors duration-200 motion-reduce:transition-none ${hi ? "bg-brand" : "bg-line"}`}>
          <span className={`switch-knob absolute top-0.5 left-0.5 size-2.5 rounded-full bg-white shadow-sm transition-transform duration-200 motion-reduce:transition-none ${hi ? "translate-x-2.5" : ""}`} />
        </span>
        <span className="@md:hidden">Best</span><span className="@max-md:hidden">Best quality</span>
      </button>
    )}
  </>);
}
