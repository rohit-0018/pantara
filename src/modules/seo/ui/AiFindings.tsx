"use client";
// What a run found to act on (2026-12-08 restyle): the claims the answers make about the business, the worst first, each with its quote
// and a chip for how it checks against the facts; and what to do about it, one card per step, the step and its score first, the way to
// do it at its foot. How a step's score is made sits behind its "i".
import { ActForm } from "@/ui/ActForm";
import { Button, ButtonLink } from "@/ui/prim";
import { Icon } from "@/ui/icons";
import { markDoneAction } from "@/app/_actions/seo";
import { CARD, CHIP, COUNT, H2, Info, ROWS, ROW_LI, TONE_CHIP, unmarked } from "./ai-ui";
import type { Filter, Opportunity, RunView } from "./ai-types";

const ACC: Record<string, string> = { incorrect: "Incorrect", outdated: "Out of date", incomplete: "Incomplete", unsupported: "Not in your facts", accurate: "Accurate", subjective: "Opinion", cannot_verify: "Can't verify" };
const ACC_ORDER = ["incorrect", "outdated", "incomplete", "unsupported", "cannot_verify", "subjective", "accurate"];
const accChip = (a: string) => (a === "incorrect" || a === "outdated" ? TONE_CHIP.bad : a === "incomplete" || a === "unsupported" ? TONE_CHIP.warn : a === "accurate" ? TONE_CHIP.good : TONE_CHIP.plain);

export function Claims({ claims }: { claims: NonNullable<RunView["claims"]> }) {
  const sorted = [...claims].sort((a, b) => ACC_ORDER.indexOf(a.accuracy) - ACC_ORDER.indexOf(b.accuracy));
  const tally = ACC_ORDER.map((k) => [k, claims.filter((c) => c.accuracy === k).length] as const).filter(([, n]) => n > 0);
  return (
    <section aria-labelledby="ai-claims" className="grid gap-3.5 min-w-0">
      <h2 id="ai-claims" className={H2}>What AI says about you <span className={COUNT}>{claims.length}</span></h2>
      <div className={`${ROWS}`}>
        <div className="flex flex-wrap gap-1.5 px-4 md:px-5 py-3.5 border-b border-line">
          {tally.map(([k, n]) => <span key={k} className={`${CHIP} gap-1.5 ${accChip(k)}`}>{ACC[k] ?? k}<b className="font-[800] tabular-nums">{n}</b></span>)}
        </div>
        <ul className="grid">{sorted.slice(0, 12).map((c, i) => (
          <li key={i} className={`${ROW_LI} grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 gap-y-1 px-4 md:px-5 py-3.5`}>
            <span className="grid gap-1 min-w-0">
              <b className="text-[14px] font-semibold text-ink">{c.claim}</b>
              <q className="text-[12.5px] leading-[1.5] text-ink-2">{unmarked(c.evidence)}</q>
            </span>
            <span className="grid justify-items-end gap-1">
              <span className={`${CHIP} ${accChip(c.accuracy)}`}>{ACC[c.accuracy] ?? c.accuracy}</span>
              <span className="text-[12px] text-ink-3">{c.topic}</span>
            </span>
          </li>
        ))}</ul>
      </div>
    </section>
  );
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function Step({ o, runId, done, focus, i }: { o: Opportunity; runId: string; done: boolean; focus: (p: Partial<Filter>) => void; i: number }) {
  return (
    <li className={`${CARD} arrive grid gap-3.5 p-4 md:p-5`} style={{ "--delay": `${i * 50}ms` } as React.CSSProperties}>
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3">
        <span aria-hidden className="grid place-items-center size-10 rounded-[12px] bg-sunk text-ink"><Icon name={o.by === "ai" ? "bolt" : "work"} size={17} /></span>
        <span className="grid gap-1 min-w-0">
          <b className="text-[15px] font-semibold leading-snug text-ink">{o.title}</b>
          <span className="text-[13px] leading-[1.45] text-ink-2 line-clamp-2">{o.why}</span>
        </span>
        <span className="grid justify-items-end gap-0.5">
          <b className="font-display font-[800] text-[22px] leading-none tracking-[-0.03em] tabular-nums text-ink">{o.score}</b>
          <span className="text-[12px] text-ink-3">Score</span>
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <span className={`${CHIP} ${o.confidence === "high" ? TONE_CHIP.good : o.confidence === "low" ? TONE_CHIP.warn : TONE_CHIP.plain}`}>{cap(o.confidence)} confidence</span>
        <span className={`${CHIP} ${TONE_CHIP.plain}`}>Aims at {o.target.toLowerCase()}</span>
        <span className={`${CHIP} ${TONE_CHIP.plain}`}>{o.by === "ai" ? "Pantara AI" : "A specialist"}</span>
        <Info about={`the score of ${o.title}`}>
          <span>{o.mechanism}</span>
          <span className="tabular-nums">{o.components.map((c) => `${c.label} ${c.value}`).join(" · ")}</span>
        </Info>
      </div>
      <div className="flex flex-wrap items-center gap-2 pt-3.5 border-t border-line">
        <ButtonLink href={`/studio?new=1&ask=${encodeURIComponent(o.ask)}`}>{o.by === "ai" ? "Have Pantara AI make it" : "Plan it as a job"}</ButtonLink>
        {done && (
          <ActForm action={markDoneAction} submit="I've done this" tone="line" gate={{ ok: true }} className="[&>div]:mt-0">
            <input type="hidden" name="runId" value={runId} /><input type="hidden" name="key" value={o.key} /><input type="hidden" name="title" value={o.title} />
            {(o.prompts ?? []).map((pr) => <input key={pr} type="hidden" name="prompt" value={pr} />)}
          </ActForm>
        )}
        {o.ids.length > 0 && (
          <Button type="button" tone="quiet" className="ml-auto" onClick={() => focus({ metric: { key: `opp:${o.key}`, label: o.title, ids: o.ids, value: null, num: o.ids.length, den: o.ids.length, failed: 0, untested: 0, rule: o.why, type: "measured", low: null, high: null } })}>
            {o.ids.length} {o.ids.length === 1 ? "answer" : "answers"}
          </Button>
        )}
      </div>
    </li>
  );
}

export function Steps({ list, runId, done, focus }: { list: Opportunity[]; runId: string; /** the run is finished, so a step can be marked done */ done: boolean; focus: (p: Partial<Filter>) => void }) {
  return (
    <section aria-labelledby="ai-opps" className="grid gap-3.5 min-w-0">
      <h2 id="ai-opps" className={H2}>What to do about it <span className={COUNT}>{list.length}</span></h2>
      <ol className="grid gap-3">{list.map((o, i) => <Step key={o.key} o={o} runId={runId} done={done} focus={focus} i={i} />)}</ol>
    </section>
  );
}
