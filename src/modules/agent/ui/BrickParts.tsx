// The plan's brick, in pieces, so the canvas and a card in the thread draw a job the same way (design/29 §Job cards).
import { ChainLock } from "@/ui/ChainLock";
import { RAISE_FEE } from "@/modules/studio/raise-fee";
import Link from "next/link";
import { fmt, toInputString } from "@/core/money";
import { PHASES } from "@/core/engine/cut";
import type { FieldHue } from "@/modules/studio/studio-queries";
import { Icon } from "@/ui/icons";
import { InlineEdit, type EditCtx } from "./board/InlineEdit";
import { DoneChecks } from "./board/DoneChecks";
import { FieldChip, PhasePick, ScopeEdit, TimeChip, WaitsChip } from "./board/PropEdit";
import { AiSwitch } from "./board/AiSwitch";
import { PriceNote } from "./board/PriceNote";
import { RunAiWorkButton } from "@/modules/studio/ui/AiWork";
import { Mark } from "@/ui/Mark";
import type { PlanCard } from "@/core/agent/turns";

// studio-queries' QUIET_HUE, copied: that module reaches the db, and this one is drawn in the client thread too
const QUIET_HUE = { solid: "var(--color-mute)", room: "var(--color-mute-room)", deep: "var(--color-mute-deep)" };

export const eyebrow = "text-[10.5px] uppercase tracking-[0.14em] font-semibold text-ink-3";

export type BrickData = { seq: number; title: string; price: bigint | null; currency: string; fieldId: string; scope?: string | null; criteria: string[]; phase?: string | null; typeCode?: string | null; postedJobId?: string | null; weeks?: number; weeksFrom?: "settled" | "default" | "member" } & Pick<PlanCard, "ai" | "capital" | "suggested" | "priceFrom" | "priceSource" | "raise" | "from">;
export type Ref = { seq: number; title: string };

export const hueOf = (hue?: FieldHue) => hue?.hue ?? QUIET_HUE;
// a capital brick reads as money whatever field it sits in (client call 2026-11-07, P13)
const CAPITAL_HUE = { solid: "var(--color-gold)", room: "var(--color-d-cp-room)", deep: "var(--color-gold-ink)" };
/** A stored price source worth naming: L3 writes "estimate" when there is none (QA 2026-11-07). */
export const sourceOf = (s?: string | null) => (s && s.trim().toLowerCase() !== "estimate" ? s.trim() : null);
const safeUrl = (s?: string | null) => { try { const u = new URL(s ?? ""); return u.protocol === "https:" || u.protocol === "http:" ? u.href : null; } catch { return null; } };

/** Where a brick's price came from (client call 2026-11-07): an estimate says so with its source; settled work says how many jobs. */
export function PriceFrom({ r }: { r: Pick<BrickData, "price" | "priceFrom" | "priceSource" | "suggested"> }) {
  if (!r.price) return null;
  const tag = "inline-flex items-center h-5 px-1.5 rounded-full text-[10.5px] font-semibold whitespace-nowrap";
  if (r.priceFrom === "settled") return <span className={`${tag} bg-verified-room text-verified-deep`}>typical{r.suggested?.n ? ` · ${r.suggested.n} settled job${r.suggested.n === 1 ? "" : "s"}` : ""}</span>;
  if (r.priceFrom !== "estimate") return null;
  // the source itself is in the opened brick (PriceNote), so nothing here toggles the <summary>
  return <span title={sourceOf(r.priceSource) ? `Estimate, from ${sourceOf(r.priceSource)}` : "An estimate: no finished job like this to price it from yet"} className={`${tag} bg-delivered-room text-delivered-deep`}>estimate</span>;
}
export { RAISE_FEE } from "@/modules/studio/raise-fee";
const CAPITAL_KIND = { equity: "Equity for cash", raise: "Raise / loan" } as const;

export function BrickShell({ id, hue, seq, grip, capital, children }: { id?: string; hue?: FieldHue; /** set with `grip`: the row a drag lands on */ seq?: number; /** the move grip, when the member may reorder */ grip?: React.ReactNode; capital?: PlanCard["capital"]; children: React.ReactNode }) {
  const h = capital ? CAPITAL_HUE : hueOf(hue);
  return (
    <li id={id} data-seq={seq} data-capital={capital ? (capital.locked ? "locked" : "open") : undefined} className={`${grip ? "pl-6 " : ""}${capital ? "brick-capital " : ""}relative scroll-mt-60 rounded-[18px] bg-surface border border-line transition-[box-shadow,translate] duration-200 hover:-translate-y-px motion-reduce:transition-none has-[details[open]]:shadow-[0_10px_30px_-14px_rgba(29,19,32,0.28)] target:border-(--hue) target:shadow-[0_0_0_3px_var(--room)]`} style={{ "--hue": h.solid, "--room": h.room } as React.CSSProperties}>
      <span aria-hidden className="pointer-events-none absolute inset-0 rounded-[17px]" style={{ boxShadow: `inset 4px 0 0 ${h.solid}` }} />
      {grip}
      <details className="group">
        {children}
      </details>
    </li>
  );
}

export function BrickHead({ r, hue, after, edit }: { r: BrickData; hue?: FieldHue; after: Ref[]; /** set on a row that is not posted: its price and title can be typed in place */ edit?: EditCtx }) {
  const h = r.capital ? CAPITAL_HUE : hueOf(hue);
  const mine = edit && !r.postedJobId ? edit : null;
  const weeks = r.weeks !== undefined && <span title={r.weeksFrom === "member" ? "The time you set" : r.weeksFrom === "settled" ? "About this long, from settled work like it" : "A rough guess for this kind of step; it firms up as similar work settles"}>≈ {Math.max(1, Math.round(r.weeks))} wk{r.weeksFrom === "default" ? " (rough)" : ""}</span>;
  const wrap = (field: "price" | "title" | "raise", value: string, node: React.ReactNode) => mine ? <InlineEdit ctx={mine} seq={r.seq} field={field} value={value} currency={r.currency}>{node}</InlineEdit> : node;
  return (
        <summary className="list-none [&::-webkit-details-marker]:hidden cursor-pointer px-3.5 py-3 grid grid-cols-[auto_minmax(0,1fr)_auto_auto] gap-x-3 gap-y-1 items-center rounded-[18px] hover:bg-paper/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
          <span className="size-6 grid place-items-center rounded-full font-mono text-[11px] font-bold" style={{ background: h.room, color: h.deep }}>{r.seq}</span>
          {wrap("title", r.title, <span className="font-semibold text-[14px] leading-[1.3] break-words">{r.title}</span>)}
          {r.capital ? wrap("raise", r.raise ? toInputString(r.raise.minor) : "", r.raise
            ? <span className="whitespace-nowrap text-right leading-none"><span className="block text-[10.5px] font-semibold text-gold-ink">Raising up to</span><span className="font-display font-[750] text-[17px] tracking-[-0.01em]">{fmt(BigInt(r.raise.minor), r.raise.currency)}</span></span>
            : <span className="text-[11px] font-semibold text-gold-ink rounded-full bg-d-cp-room px-2 py-0.5 whitespace-nowrap">Raise amount not set</span>)
          : wrap("price", r.price ? toInputString(r.price) : "", r.price ? <span className="font-display font-[750] text-[17px] leading-none tracking-[-0.01em] whitespace-nowrap">{fmt(r.price, r.currency)}</span>
            : <span className="text-[11px] font-semibold text-ink-3 rounded-full bg-sunk px-2 py-0.5 whitespace-nowrap">Unpriced</span>)}
          <span aria-hidden className="grid place-items-center size-7 rounded-full text-ink-3 group-hover:bg-sunk group-open:bg-sunk group-open:text-ink group-open:rotate-180 transition-[transform,background-color] motion-reduce:transition-none">
            <Icon name="arrow" size={14} className="rotate-90" />
          </span>
          <span />
          <span className="col-span-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-ink-3">
            {mine?.fields?.length ? <FieldChip ctx={mine} seq={r.seq} fieldId={r.fieldId} name={hue?.name ?? r.fieldId} dot={h.solid} />
              : <span className="inline-flex items-center gap-1.5"><span aria-hidden className="inline-block w-[3px] h-[11px] rounded-[2px] shrink-0" style={{ background: h.solid }} />{hue?.name ?? r.fieldId}</span>}
            <span className="inline-flex items-center gap-2"><span aria-hidden>·</span>{mine?.rows ? <WaitsChip ctx={mine} seq={r.seq} after={after.map((a) => a.seq)} /> : <span>{after.length ? `after ${after.map((a) => a.seq).join(", ")}` : "can start now"}</span>}</span>
            {r.weeks !== undefined && <span className="inline-flex items-center gap-2"><span aria-hidden>·</span>{mine ? <TimeChip ctx={mine} seq={r.seq} weeks={r.weeks} from={r.weeksFrom} face={weeks} /> : weeks}</span>}
            {r.criteria.length > 0 && <span className="inline-flex items-center gap-2"><span aria-hidden>·</span><span>{r.criteria.length} done check{r.criteria.length === 1 ? "" : "s"}</span></span>}
            <PriceFrom r={r} />
            {r.suggested && r.priceFrom !== "settled" && <span className="inline-flex items-center gap-2"><span aria-hidden>·</span><span title={`Typical from ${r.suggested.n} settled job${r.suggested.n === 1 ? "" : "s"}`}>typical {fmt(BigInt(r.suggested.price), r.suggested.currency)}</span></span>}
            {r.postedJobId && <span className="rounded-full bg-verified-room text-verified-deep px-2 py-0.5 text-[11px] font-semibold">Posted</span>}
            {r.ai?.can && !r.capital && <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft text-brand-ink px-2 py-0.5 text-[11px] font-semibold"><Mark size={12} />{r.ai.mode === "preview" ? "Preview by Pantara AI" : r.ai.by === "ai" ? "Pantara AI does this" : "Pantara AI can do this"}</span>}
            {r.capital && <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${r.capital.locked ? "bg-sunk text-ink-2" : "bg-d-cp-room text-gold-ink"}`}>{r.capital.locked && <ChainLock size={11} />}{CAPITAL_KIND[r.capital.kind]}{r.capital.locked && " · locked"}</span>}
          </span>
        </summary>
  );
}

export function BrickBody({ r, hue, type, after, unlocks, who, edit, children }: { r: BrickData; hue?: FieldHue; type?: string; after: Ref[]; unlocks: Ref[]; who?: React.ReactNode; /** an unposted row: its checks can be edited in place */ edit?: EditCtx; children?: React.ReactNode }) {
  const h = r.capital ? CAPITAL_HUE : hueOf(hue);
  const phase = r.phase ? PHASES.indexOf(r.phase as (typeof PHASES)[number]) : -1;
  const mine = edit && !r.postedJobId ? edit : null;
  return (
        <div className="arrive px-3.5 pb-4 grid gap-4 text-[12.5px] text-ink-2" style={{ "--rise": "6px" } as React.CSSProperties}>
          <div className="h-px bg-line-2" aria-hidden />
          {r.capital?.locked && (
            <p className="brick-chain flex gap-2.5 items-start rounded-[12px] border border-dashed border-[var(--color-gold)] bg-d-cp-room px-3 py-2.5 text-[12.5px] leading-snug text-ink">
              <ChainLock size={16} className="mt-0.5 shrink-0" /><span><b className="font-semibold">Locked until the investor check: shown in the plan, not posted yet.</b> {r.capital.why ?? "Only an accepted raiser can post a capital job."}</span>
            </p>
          )}
          {r.capital && <p className="text-[12px] text-ink-3">Listed at the amount it seeks; posting it costs Pantara&rsquo;s flat {fmt(RAISE_FEE.minor, RAISE_FEE.currency)} raise fee (House: two free for life) · investors&rsquo; money never passes through Pantara</p>}
          {r.priceFrom === "estimate" && r.price && !r.postedJobId && (
            <PriceNote seq={r.seq} source={sourceOf(r.priceSource)} href={safeUrl(sourceOf(r.priceSource))} edit={mine}
              settled={r.suggested && r.suggested.currency === r.currency && BigInt(r.suggested.price) !== r.price ? fmt(BigInt(r.suggested.price), r.suggested.currency) : null}
              settledValue={r.suggested ? toInputString(r.suggested.price) : null} />
          )}
          {r.ai?.can && !r.postedJobId && <AiSwitch ai={r.ai} seq={r.seq} planId={mine?.planId} quote={mine ? <RunAiWorkButton planId={mine.planId} seq={r.seq} mode={r.ai.mode} size="sm" /> : undefined} />}
          {(() => {
            const scope = <p className="text-[13px] leading-[1.55] text-ink break-words">{r.scope || <span className="text-ink-3">No scope written yet. Say what is in and out, and the Studio writes it.</span>}</p>;
            return mine ? <ScopeEdit ctx={mine} seq={r.seq} scope={r.scope ?? ""}>{scope}</ScopeEdit> : scope;
          })()}

          {r.from && r.from.length > 0 && (
            <section className="grid gap-1" aria-label="Why this job">
              <span className={eyebrow}>Why this job</span>
              <ul className="grid gap-1 text-[12.5px] leading-snug text-ink-2">{r.from.map((f, i) => <li key={i} className="flex gap-2"><span aria-hidden className="mt-[5px] inline-block w-[3px] h-[11px] rounded-[2px] shrink-0" style={{ background: f.source === "answer" ? h.solid : f.source === "assumption" ? "var(--color-ink-3)" : h.deep }} /><span>{f.text}{f.source === "assumption" && <span className="text-ink-3"> (assumed)</span>}</span></li>)}</ul>
            </section>
          )}
          <DoneChecks seq={r.seq} checks={r.criteria} room={h.room} deep={h.deep} edit={mine} />

          <dl className="grid grid-cols-2 gap-2">
            <div className="rounded-[12px] bg-paper border border-line-2 px-3 py-2.5 grid gap-1.5 content-start">
              <dt className={eyebrow}>Phase</dt>
              {mine ? <PhasePick ctx={mine} seq={r.seq} phase={phase} solid={h.solid} room={h.room} /> : phase >= 0 ? (
                <dd className="grid gap-1.5">
                  <span className="flex gap-1" aria-hidden>{PHASES.map((ph, i) => <span key={ph} className={`h-1.5 flex-1 rounded-full ${i <= phase ? "" : "bg-line"}`} style={i <= phase ? { background: i === phase ? h.solid : h.room } : undefined} />)}</span>
                  <span className="text-[12.5px] text-ink"><b className="capitalize font-semibold">{r.phase}</b> <span className="text-ink-3">· {phase + 1} of {PHASES.length}</span></span>
                </dd>
              ) : <dd className="text-ink-3">Not set</dd>}
            </div>
            <div className="rounded-[12px] bg-paper border border-line-2 px-3 py-2.5 grid gap-1 content-start min-w-0">
              <dt className={eyebrow}>Kind of work</dt>
              <dd className="text-[12.5px] text-ink font-semibold break-words">{type ?? hue?.name ?? "General"}</dd>
            </div>
            {who}
          </dl>

          {(after.length > 0 || unlocks.length > 0) && (
            <div className="grid gap-2">
              {([["Waits on", after], ["Unlocks", unlocks]] as [string, Ref[]][]).map(([k, list]) => list.length > 0 && (
                <div key={k} className="grid grid-cols-[72px_minmax(0,1fr)] items-start gap-1.5">
                  <span className={`${eyebrow} whitespace-nowrap leading-7`}>{k}</span>
                  <span className="flex flex-wrap gap-1.5 min-w-0">
                  {list.map((a) => (
                    <a key={a.seq} href={`#job-${a.seq}`} className="inline-flex items-center gap-1.5 max-w-[220px] h-7 px-2.5 rounded-full bg-sunk text-[12px] text-ink-2 hover:bg-line hover:text-ink">
                      <b className="font-mono text-[11px]">{a.seq}</b><span className="truncate">{a.title}</span>
                    </a>
                  ))}
                  </span>
                </div>
              ))}
            </div>
          )}

          {children}
        </div>
  );
}
