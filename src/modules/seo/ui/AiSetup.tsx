"use client";
// AI answers' Setup tab (2026-12-08 restyle): what people ask as a list of rows, each opening to change or retire it, then the business
// and its rivals, then the facts; beside them the run itself (one press) and the weekly run. Headings, fields and figures only.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ActForm } from "@/ui/ActForm";
import { Button, ButtonLink, Field, Input, Select, Textarea } from "@/ui/prim";
import { setFactsAction, setBrandsAction, addPromptAction, editPromptAction, retirePromptAction, runAnswersAction, setWeeklyAction, createBrandProjectAction } from "@/app/_actions/seo";
import { SuggestPrompts } from "./SuggestPrompts";
import { CARD, CHIP, COUNT, Cells, EMPTY, H2, Info, ROWS, ROW_LI, SIDE, SIDE_H, TONE_CHIP, type Gate } from "./ai-ui";

type Brand = { id: string; name: string; is_target: boolean; aliases: string[]; domains: string[] };
type Prompt = { id: string; text: string; version: number; brand_class: string; provenance: string; topic?: string | null; funnel?: string | null };
type Surface = { name: string; label: string };
export const FUNNEL_WORDS: Record<string, string> = { awareness: "Awareness", discovery: "Discovery", consideration: "Consideration", comparison: "Comparison", purchase: "Purchase", post_purchase: "After purchase" };
export const CLASS: Record<string, string> = { branded: "Names you", unbranded: "Category", competitor_branded: "Names a rival" };
const TIMES = [["1", "Once"], ["2", "Twice"], ["3", "Three times"]] as const;
const timesWord = (n: number) => (n === 1 ? "once" : n === 2 ? "twice" : "three times");

function PromptRow({ p, gate }: { p: Prompt; gate: Gate }) {
  return (
    <li className={ROW_LI}>
      <details className="group">
        <summary className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 md:px-5 py-3.5 cursor-pointer list-none [&::-webkit-details-marker]:hidden transition-colors hover:bg-[color:var(--tint-brand)] motion-reduce:transition-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink">
          <span className="grid gap-1.5 min-w-0">
            <span className="text-[14.5px] font-semibold text-ink break-words">{p.text}</span>
            <span className="flex flex-wrap gap-1.5">
              <span className={`${CHIP} ${p.brand_class === "unbranded" ? TONE_CHIP.plain : TONE_CHIP.brand}`}>{CLASS[p.brand_class] ?? p.brand_class}</span>
              {p.topic && <span className={`${CHIP} ${TONE_CHIP.plain}`}>{p.topic}</span>}
              {p.funnel && <span className={`${CHIP} ${TONE_CHIP.plain}`}>{FUNNEL_WORDS[p.funnel] ?? p.funnel}</span>}
              {p.provenance === "ai_suggested" && <span className={`${CHIP} ${TONE_CHIP.plain}`}>Pantara AI</span>}
              {p.version > 1 && <span className={`${CHIP} ${TONE_CHIP.plain} tabular-nums`}>Version {p.version}</span>}
            </span>
          </span>
          <span aria-hidden className="grid place-items-center size-7 rounded-full bg-sunk text-ink-2 motion-safe:transition-transform group-open:rotate-180">
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M3 4.5 6 7.5l3-3" /></svg>
          </span>
        </summary>
        <div className="ai-open grid gap-2 px-4 md:px-5 pb-4">
          <ActForm action={editPromptAction} submit="Save as next version" tone="line" gate={gate} className="grid gap-0"><input type="hidden" name="promptId" value={p.id} /><Input name="text" defaultValue={p.text} required minLength={3} maxLength={500} aria-label="New wording" /></ActForm>
          <ActForm action={retirePromptAction} submit="Stop asking this" tone="quiet" gate={gate} className="[&>div]:mt-0"><input type="hidden" name="promptId" value={p.id} /></ActForm>
        </div>
      </details>
    </li>
  );
}

export function AiSetup({ brands, prompts, surfaces, each, suggest = 0, weekly, gate, included, planName, projectId, facts }: { /** credits a round of suggested questions costs; none said at 0 */ suggest?: number; /** the brand project these forms work in */ projectId?: string | null; /** the business's own facts (G8) */ facts?: string | null; brands: Brand[]; prompts: Prompt[]; surfaces: Surface[]; each: number; /** asked again every week, and when next */ weekly?: { repeats: number; next: Date } | null; gate: Gate; included: boolean; planName: string }) {
  const target = brands.find((b) => b.is_target);
  const rivals = brands.filter((b) => !b.is_target);
  const pid = <input type="hidden" name="projectId" value={projectId ?? ""} />;
  return (
    <div className="grid gap-7 xl:grid-cols-[minmax(0,1fr)_360px] items-start min-w-0">
      <div className="grid gap-9 content-start min-w-0">
        <section aria-labelledby="ai-prompts" className="arrive grid gap-3.5 min-w-0">
          <h2 id="ai-prompts" className={H2}>What people ask <span className={COUNT}>{prompts.length} of 25</span></h2>
          {prompts.length === 0 ? <p className={EMPTY}>No prompts yet</p> : <ul className={ROWS}>{prompts.map((p) => <PromptRow key={p.id} p={p} gate={gate} />)}</ul>}
          <div className={`${CARD} grid gap-4 p-4 md:p-5`}>
            <ActForm action={addPromptAction} submit="Add prompt" gate={gate} className="grid gap-3">{pid}
              <Field label="New prompt"><Input name="text" required minLength={3} maxLength={500} placeholder="Best independent coffee shops in Shoreditch" /></Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Topic (optional)"><Input name="topic" maxLength={60} placeholder="Coffee shops" /></Field>
                <Field label="Buying stage (optional)"><Select name="funnel" defaultValue=""><option value="">Not set</option>{Object.entries(FUNNEL_WORDS).map(([k, w]) => <option key={k} value={k}>{w}</option>)}</Select></Field>
              </div>
            </ActForm>
            {projectId && target && <div className="border-t border-line pt-4"><SuggestPrompts projectId={projectId} gate={gate} price={suggest} /></div>}
          </div>
        </section>

        <section aria-labelledby="ai-brands" className="arrive grid gap-3.5 min-w-0" style={{ "--delay": "60ms" } as React.CSSProperties}>
          <h2 id="ai-brands" className={H2}>Your business <span className={COUNT}>{rivals.length ? `${rivals.length} ${rivals.length === 1 ? "rival" : "rivals"}` : ""}</span></h2>
          <div className={`${CARD} p-4 md:p-5`}>
            <ActForm action={setBrandsAction} submit="Save" gate={gate} className="grid gap-3">{pid}
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Business name"><Input name="name" required maxLength={80} defaultValue={target?.name ?? ""} placeholder="Bean & Co" /></Field>
                <Field label="Websites"><Input name="domains" defaultValue={target?.domains.join(", ") ?? ""} placeholder="beanandco.com, beanandco.co.uk" /></Field>
              </div>
              <Field label="Other names"><Input name="aliases" defaultValue={target?.aliases.join(", ") ?? ""} placeholder="Bean and Co, B&C" /></Field>
              <Field label="Competitors"><Textarea name="competitors" rows={4} maxLength={2000} defaultValue={rivals.map((r) => [r.name, ...r.domains].join(", ")).join("\n")} placeholder={"Grind, grind.co.uk\nFormative Coffee"} className="!min-h-[112px]" /></Field>
            </ActForm>
          </div>
        </section>

        <section aria-labelledby="ai-facts" className="arrive grid gap-3.5 min-w-0" style={{ "--delay": "120ms" } as React.CSSProperties}>
          <h2 id="ai-facts" className={`${H2} flex items-center gap-2`}>Your facts <Info about="your facts">Each run checks what AI says about you against these.</Info></h2>
          <div className={`${CARD} p-4 md:p-5`}>
            <ActForm action={setFactsAction} submit="Save facts" gate={gate} className="grid gap-0">{pid}
              <Textarea name="facts" defaultValue={facts ?? ""} maxLength={4000} rows={4} placeholder={"Open 7am to 6pm every day.\nFlat white £3.40.\nSingle-origin beans roasted in Bermondsey since 2015."} aria-label="Your facts" />
            </ActForm>
          </div>
        </section>
      </div>

      <aside aria-label="Runs" className="grid gap-4 content-start min-w-0 max-xl:order-first">
        <section id="ai-run" aria-labelledby="ai-run-h" className={`${SIDE} arrive scroll-mt-24`}>
          <h2 id="ai-run-h" className={`${SIDE_H} flex items-center gap-2`}>New run
            <Info about="how answers are asked" align="right">Each engine is asked through its API with a web search, not through its app, and from no country unless the prompt names one. A failed answer gives its credit back.</Info>
          </h2>
          {surfaces.length > 0 && <ul className="flex flex-wrap gap-1.5">{surfaces.map((s) => <li key={s.name} className={`${CHIP} ${TONE_CHIP.plain}`}>{s.label}</li>)}</ul>}
          {!included ? (
            <div className="grid gap-3 justify-items-start">
              <span className={`${CHIP} ${TONE_CHIP.warn}`}>Not on {planName}</span>
              <ButtonLink href="/premium#plan-house" tone="line" size="sm">See House</ButtonLink>
            </div>
          ) : (
            <ActForm action={runAnswersAction} submit="Ask the engines" gate={gate} busy="Starting the run" className="grid gap-3">{pid}
              <Cells cells={[{ n: prompts.length, label: prompts.length === 1 ? "Prompt" : "Prompts" }, { n: surfaces.length, label: surfaces.length === 1 ? "Engine" : "Engines" }, { n: each, label: each === 1 ? "Credit an answer" : "Credits an answer" }]} />
              <Field label="Each prompt asked"><Select name="repeats" defaultValue="1">{TIMES.map(([v, w]) => <option key={v} value={v}>{w}</option>)}</Select></Field>
            </ActForm>
          )}
        </section>

        {included && (
          // asked again every week (seo.setWeekly): charged as a run each time, skipped with a notice when it cannot run
          <section aria-labelledby="ai-week-h" className={`${SIDE} arrive`} style={{ "--delay": "60ms" } as React.CSSProperties}>
            <div className="flex items-center justify-between gap-2">
              <h2 id="ai-week-h" className={`${SIDE_H} flex items-center gap-2`}>Every week
                <Info about="the weekly run" align="right">Charged as a run. A week without the credits is skipped, and you are told.</Info>
              </h2>
              <span className={`${CHIP} ${weekly ? TONE_CHIP.good : TONE_CHIP.plain}`}>{weekly ? "On" : "Off"}</span>
            </div>
            {weekly ? (
              <ActForm action={setWeeklyAction} submit="Stop the weekly run" tone="line" gate={gate} busy="Stopping" className="grid gap-0">{pid}
                <input type="hidden" name="on" value="0" />
                <Cells cells={[{ n: new Date(weekly.next).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }), label: `Next, ${timesWord(weekly.repeats)}` }, { n: prompts.length * surfaces.length * weekly.repeats * each, label: "Credits a week, at most" }]} />
              </ActForm>
            ) : (
              <ActForm action={setWeeklyAction} submit="Ask every week" tone="line" gate={gate} busy="Setting it up" className="grid gap-0">{pid}
                <input type="hidden" name="on" value="1" />
                <Field label="Each prompt asked"><Select name="repeats" defaultValue="1">{TIMES.map(([v, w]) => <option key={v} value={v}>{w}</option>)}</Select></Field>
              </ActForm>
            )}
          </section>
        )}
      </aside>
    </div>
  );
}

const SEG = "shrink-0 inline-flex items-center h-8 px-3.5 rounded-full text-[13px] font-semibold whitespace-nowrap transition-[background-color,color,box-shadow] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink";

/** The company's brands as one row of choices (as the Societies finder), and Track a brand in a small panel under its button. */
export function BrandProjects({ projects, at, gate }: { projects: { id: string; name: string }[]; at: string | null; gate: Gate }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", away); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", esc); };
  }, [open]);
  return (
    <div className="flex flex-wrap items-center gap-2 min-w-0">
      {projects.length > 1 && (
        <nav aria-label="Brands" className="flex gap-1 rounded-full bg-sunk p-1 max-w-full overflow-x-auto max-sm:flex-wrap max-sm:rounded-[22px]">
          {projects.map((p) => <Link key={p.id} href={`/seo/ai?p=${p.id}`} aria-current={p.id === at ? "page" : undefined} className={`${SEG} ${p.id === at ? "bg-surface text-ink shadow-[0_6px_16px_-10px_rgba(29,19,32,0.45)]" : "text-ink-2 hover:text-ink"}`}>{p.name}</Link>)}
        </nav>
      )}
      <div ref={box} className="relative">
        <Button type="button" tone="line" size="sm" aria-expanded={open} onClick={() => setOpen((o) => !o)}><span aria-hidden className="text-[16px] leading-none">+</span>Track a brand</Button>
        {open && (
          <div className="ai-note absolute right-0 z-30 mt-2 w-[min(22rem,calc(100vw-32px))] rounded-[18px] bg-surface p-4 shadow-[0_12px_32px_-12px_rgba(20,13,28,0.35),inset_0_0_0_1px_var(--color-line)]">
            <ActForm action={createBrandProjectAction} submit="Track it" gate={gate} className="grid gap-3">
              <Field label="Brand name"><Input name="name" required maxLength={80} placeholder="Kiln Coffee" /></Field>
              <Field label="Country (optional)"><Input name="market" maxLength={2} placeholder="GB" /></Field>
            </ActForm>
          </div>
        )}
      </div>
    </div>
  );
}
