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
import { GateBlock } from "./board/GateBlock";
import { FieldChip, PhasePick, ScopeEdit, TimeChip, WaitsChip } from "./board/PropEdit";
import { AiSwitch } from "./board/AiSwitch";
import { PriceNote } from "./board/PriceNote";
import { RunAiWorkButton } from "@/modules/studio/ui/AiWork";
import { Mark } from "@/ui/Mark";
import type { PlanCard } from "@/core/agent/turns";

// studio-queries' QUIET_HUE, copied: that module reaches the db, and this one is drawn in the client thread too
const QUIET_HUE = { solid: "var(--color-mute)", room: "var(--color-mute-room)", deep: "var(--color-mute-deep)" };

export const eyebrow = "text-[12px] font-semibold text-ink-3";

export type BrickData = { /** who does it and why (Checklist 29) */ doer?: PlanCard["doer"]; seq: number; title: string; optional?: boolean; price: bigint | null; currency: string; fieldId: string; scope?: string | null; criteria: string[]; phase?: string | null; typeCode?: string | null; postedJobId?: string | null; weeks?: number; weeksFrom?: "settled" | "default" | "member" } & Pick<PlanCard, "ai" | "capital" | "suggested" | "priceFrom" | "priceSource" | "raise" | "from" | "gate" | "yours">;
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

// The brick, decluttered (user 2026-11-25: "cluttered once I break it down, make it very clear"): closed, it is a line to scan: its number, its
// title, what it pays, and one quiet line of where it sits (field, when it starts, how long), with at most one tag; opened, it holds the
// editing, laid out in order: what it is, its details as tiles, what done means, then the rest. The move grip and the pencils stand back
// until the brick is hovered or focused (always there on a touch screen). It deals onto the canvas in turn and opens with a smooth unfold.
export function BrickShell({ id, hue, seq, grip, capital, foot, children }: { id?: string; hue?: FieldHue; /** set with `grip`: the row a drag lands on */ seq?: number; /** the move grip, when the member may reorder */ grip?: React.ReactNode; capital?: PlanCard["capital"]; /** under the brick, open or closed: the piece Pantara AI made for it */ foot?: React.ReactNode; children: React.ReactNode }) {
  const h = capital ? CAPITAL_HUE : hueOf(hue);
  return (
    <li id={id} data-seq={seq} data-capital={capital ? (capital.locked ? "locked" : "open") : undefined} className={`brick group/brick ${grip ? "pl-7 " : ""}${capital ? "brick-capital " : ""}relative scroll-mt-60 rounded-[18px] bg-surface border border-line transition-[box-shadow,border-color] duration-200 hover:border-[color-mix(in_srgb,var(--hue)_35%,var(--color-line))] motion-reduce:transition-none has-[details[open]]:shadow-[0_14px_34px_-18px_rgba(29,19,32,0.32)] target:border-(--hue) target:shadow-[0_0_0_3px_var(--room)]`} style={{ "--hue": h.solid, "--room": h.room } as React.CSSProperties}>
      <span aria-hidden className="brick-bar pointer-events-none absolute left-0 top-3 bottom-3 w-[3px] rounded-r-full" style={{ background: h.solid }} />
      {grip}
      <details className="brick-details group">
        {children}
      </details>
      {foot}
    </li>
  );
}

export function BrickHead({ r, hue, after, edit }: { r: BrickData; hue?: FieldHue; after: Ref[]; /** set on a row that is not posted: its price and title can be typed in place */ edit?: EditCtx }) {
  const made = r.ai?.work?.state; // a piece Pantara AI already made never says it starts (owner 2026-12-03)
  const h = r.capital ? CAPITAL_HUE : hueOf(hue);
  const mine = edit && !r.postedJobId ? edit : null;
  // pinned at the top right, a circle shown on hover or focus (the brick has no arrow: the whole of it opens)
  const pencil = "absolute top-3.5 right-4 grid place-items-center size-7 rounded-full text-ink-3 transition-[opacity,background-color,color] [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/brick:opacity-100 group-hover/brick:bg-sunk group-hover/brick:text-ink hover:!bg-line focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-ink";
  const wrap = (field: "price" | "title" | "raise", value: string, node: React.ReactNode) => mine ? <InlineEdit ctx={mine} seq={r.seq} field={field} value={value} currency={r.currency} pencil={field === "title" ? pencil : undefined}>{node}</InlineEdit> : node;
  // the one tag a closed brick carries: posted, or capital, or Pantara AI; everything else is in the opened brick
  const tag = r.postedJobId ? <span className="inline-flex items-center h-6 px-2.5 rounded-full bg-verified-room text-verified-deep text-[11.5px] font-semibold">Posted</span>
    : r.yours ? <span className="inline-flex items-center h-6 px-2.5 rounded-full bg-held-room text-held-deep text-[11.5px] font-semibold">{r.yours.done ? "Done by you" : "Yours to do"}</span> /* the owner's own job (Checklist 23) */
    : r.capital && r.raise ? <span className={`inline-flex items-center gap-1 h-6 px-2.5 rounded-full text-[11.5px] font-semibold ${r.capital.locked ? "bg-sunk text-ink-2" : "bg-d-cp-room text-gold-ink"}`}>{r.capital.locked && <ChainLock size={11} />}{CAPITAL_KIND[r.capital.kind]}{r.capital.locked && " · locked"}</span>
    : r.ai?.can && !r.capital ? <span className="inline-flex items-center gap-1 h-6 px-2.5 rounded-full bg-brand-soft text-brand-ink text-[11.5px] font-semibold"><Mark size={12} />{r.ai.mode === "preview" ? "Preview by Pantara AI" : r.ai.by === "ai" ? "Pantara AI does this" : "Pantara AI can do this"}</span>
    : null;
  const note = r.capital ? null : r.price && r.priceFrom === "settled" ? `typical${r.suggested?.n ? ` · ${r.suggested.n} settled` : ""}` : r.price && r.priceFrom === "estimate" ? "estimate" : null;
  return (
        // closed (2026-11-25, fourth pass): the number and the title on one top line, the title running to the right edge (the whole brick opens it,
        // no arrow; the title's pencil pinned at the top right on hover); under the title its field and the one tag; at the foot, when it starts
        // (a clock and the start, the length is in the opened brick) and what it pays at the bottom right with where the figure came from
        <summary className="relative list-none [&::-webkit-details-marker]:hidden cursor-pointer px-4 py-3.5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-2 items-start rounded-[18px] transition-colors hover:bg-[color-mix(in_srgb,var(--color-sunk)_45%,transparent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
          <span className="brick-seq size-7 grid place-items-center rounded-[9px] text-[12.5px] font-semibold tabular-nums" style={{ background: h.room, color: h.deep }}>{r.seq}</span>
          <span className={`min-w-0 ${mine ? "pr-8" : ""}`}>{wrap("title", r.title, <span className="block font-semibold text-[15px] leading-[1.35] text-ink break-words">{r.title}</span>)}</span>
          {/* its field and when it starts, side by side (user 2026-11-25: the time beside the work type) */}
          <span className="col-start-2 flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0 -mt-0.5">
            <span className="inline-flex items-center gap-1.5 min-w-0 text-[12.5px] font-medium text-ink-2"><span aria-hidden className="inline-block w-[3px] h-[11px] rounded-[2px] shrink-0" style={{ background: h.solid }} /><span className="truncate">{hue?.name ?? r.fieldId}</span></span>
            <span className="inline-flex items-center gap-1 text-[12.5px] text-ink-3 whitespace-nowrap" title={made === "done" || made === "running" ? undefined : after.length ? `Starts once job${after.length === 1 ? "" : "s"} ${after.map((a) => a.seq).join(", ")} ${after.length === 1 ? "closes" : "close"}` : "Nothing comes first: it can start now"}>
              <svg aria-hidden width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></svg>
              {made === "done" ? "Made" : made === "running" ? "Being made" : after.length ? `Starts after ${after.map((a) => a.seq).join(", ")}` : "Starts now"}
            </span>
          </span>
          {/* a row Pantara AI makes is paid in credits: a money price saved on it before (prod 2026-12-01, £232,342 on a coffee shop website) is never shown */}
          {/* the foot: the one tag at the left (hidden once opened: the brick says it in full below), what it pays at the right */}
          <span className="col-start-2 flex flex-wrap items-end justify-between gap-x-3 gap-y-2 min-w-0 pt-1">{/* on a tight brick the price wraps under the pill, still at the right */}
            {tag || r.optional ? <span className="flex gap-1.5 group-open:hidden">{tag}{r.optional && <span title="Good to have, not needed for the goal now" className="inline-flex items-center h-6 px-2.5 rounded-full bg-sunk text-ink-2 text-[11.5px] font-semibold">Optional</span>}</span> : <span />}
            <span className="ml-auto shrink-0 grid justify-items-end gap-1 text-right">
              {r.yours ? <span className="text-[11.5px] font-semibold text-ink-3 rounded-full bg-sunk px-2.5 py-0.5 whitespace-nowrap">Never posted</span>
              : r.capital ? (r.raise
                ? <><span className="text-[11.5px] font-semibold text-gold-ink leading-none">Raising up to</span>{wrap("raise", toInputString(r.raise.minor), <span className="font-display font-[750] text-[19px] leading-none tracking-[-0.01em] whitespace-nowrap">{fmt(BigInt(r.raise.minor), r.raise.currency)}</span>)}</>
                : wrap("raise", "", <span className="text-[11.5px] font-semibold text-gold-ink rounded-full bg-d-cp-room px-2.5 py-0.5 whitespace-nowrap">Raise amount not set</span>))
              : r.price && r.ai?.by !== "ai" ? <><span className="font-display font-[750] text-[19px] leading-none tracking-[-0.01em] whitespace-nowrap">{fmt(r.price, r.currency)}</span>{note && <span className="text-[11.5px] leading-none text-ink-3 whitespace-nowrap" title={note === "estimate" ? (sourceOf(r.priceSource) ? `Estimate, from ${sourceOf(r.priceSource)}` : "An estimate: no finished job like this to price it from yet") : undefined}>{note}</span>}</>
                : <span className="text-[11.5px] font-semibold text-ink-3 rounded-full bg-sunk px-2.5 py-0.5 whitespace-nowrap">{r.ai?.by === "ai" ? (r.ai.credits ? `${r.ai.quoted ? "" : "up to "}${r.ai.credits} credits` : "In credits") : "Unpriced"}</span>}
            </span>
          </span>
        </summary>
  );
}

export function BrickBody({ r, hue, type, after, unlocks, who, edit, beside, children }: { r: BrickData; hue?: FieldHue; type?: string; after: Ref[]; unlocks: Ref[]; who?: React.ReactNode; /** an unposted row: its checks can be edited in place */ edit?: EditCtx; /** the brick's piece card shows its piece: no link here (owner 2026-12-05) */ beside?: boolean; children?: React.ReactNode }) {
  const h = r.capital ? CAPITAL_HUE : hueOf(hue);
  const phase = r.phase ? PHASES.indexOf(r.phase as (typeof PHASES)[number]) : -1;
  const mine = edit && !r.postedJobId ? edit : null;
  const weeks = r.weeks !== undefined && <span title={r.weeksFrom === "member" ? "The time you set" : r.weeksFrom === "settled" ? "About this long, from settled work like it" : "A rough guess for this kind of step; it firms up as similar work settles"}>≈ {Math.max(1, Math.round(r.weeks))} wk{r.weeksFrom === "default" ? " (rough)" : ""}</span>;
  const tile = "bg-surface px-3.5 py-3 grid gap-1.5 content-start min-w-0";
  return (
        // opened, in order (2026-11-25): what it is, its details as tiles cut by hairlines (each changed where it stands), what done means, the
        // price's source and who does it, why this job, what it waits on and unlocks, then the price and the asks; each part rises in turn
        <div className="brick-body px-4 pb-4 grid gap-4 text-[12.5px] text-ink-2">
          <div className="h-px bg-line" aria-hidden />
          {r.capital?.locked && (
            <p className="brick-chain flex gap-2.5 items-start rounded-[12px] border border-dashed border-[var(--color-gold)] bg-d-cp-room px-3 py-2.5 text-[12.5px] leading-snug text-ink">
              <ChainLock size={16} className="mt-0.5 shrink-0" /><span><b className="font-semibold">Locked until the raiser check: shown in the plan, not posted yet.</b> {r.capital.why ?? "Only an accepted raiser can post a capital job."}</span>
            </p>
          )}
          {(() => {
            const scope = <p className="text-[13.5px] leading-[1.55] text-ink break-words">{r.scope || <span className="text-ink-3">No scope written yet. Say what is in and out, and the Studio writes it.</span>}</p>;
            return mine ? <ScopeEdit ctx={mine} seq={r.seq} scope={r.scope ?? ""}>{scope}</ScopeEdit> : scope;
          })()}

          <dl className="grid grid-cols-2 gap-px rounded-[14px] overflow-hidden bg-line shadow-[0_0_0_1px_var(--color-line)]">
            <div className={tile}>
              <dt className={eyebrow}>Field</dt>
              <dd className="text-[13px] text-ink font-semibold min-w-0">{mine?.fields?.length ? <FieldChip ctx={mine} seq={r.seq} fieldId={r.fieldId} name={hue?.name ?? r.fieldId} dot={h.solid} />
                : hue?.name ?? r.fieldId}</dd>
            </div>
            <div className={tile}>
              <dt className={eyebrow}>Starts</dt>
              <dd className="text-[13px] text-ink font-semibold">{mine?.rows ? <WaitsChip ctx={mine} seq={r.seq} after={after.map((a) => a.seq)} /> : after.length ? `After ${after.map((a) => a.seq).join(", ")}` : "Now"}</dd>
            </div>
            {r.weeks !== undefined && (
              <div className={tile}>
                <dt className={eyebrow}>Takes</dt>
                <dd className="text-[13px] text-ink font-semibold">{mine ? <TimeChip ctx={mine} seq={r.seq} weeks={r.weeks} from={r.weeksFrom} face={weeks} /> : weeks}</dd>
              </div>
            )}
            <div className={tile}>
              <dt className={eyebrow}>Phase</dt>
              {mine ? <PhasePick ctx={mine} seq={r.seq} phase={phase} solid={h.solid} room={h.room} /> : phase >= 0 ? (
                <dd className="grid gap-1.5">
                  <span className="flex gap-1" aria-hidden>{PHASES.map((ph, i) => <span key={ph} className={`h-1.5 flex-1 rounded-full ${i <= phase ? "" : "bg-line"}`} style={i <= phase ? { background: i === phase ? h.solid : h.room } : undefined} />)}</span>
                  <span className="text-[12.5px] text-ink"><b className="capitalize font-semibold">{r.phase}</b> <span className="text-ink-3">· {phase + 1} of {PHASES.length}</span></span>
                </dd>
              ) : <dd className="text-ink-3">Not set</dd>}
            </div>
            <div className={`${tile} ${r.weeks !== undefined ? "col-span-2" : ""}`}>
              <dt className={eyebrow}>Kind of work</dt>
              <dd className="text-[13px] text-ink font-semibold break-words">{type ?? hue?.name ?? "General"}</dd>
            </div>
            {/* who does it, said once: where Pantara AI can make it, the tile is the switch between it and the market */}
            {r.ai?.can && r.ai.mode !== "preview" && !r.postedJobId ? (
              <div className={`${tile} col-span-2`}>
                <dt className={eyebrow}>Who does it</dt>
                <dd><AiSwitch bare beside={beside} ai={r.ai} seq={r.seq} planId={mine?.planId} quote={mine ? <RunAiWorkButton planId={mine.planId} seq={r.seq} mode={r.ai.mode} size="sm" oneTap /> : undefined} /></dd>
                {r.doer && <dd className="mt-1.5 text-[11.5px] leading-snug text-ink-3">{r.doer.why}</dd>}
              </div>
            ) : who ?? (r.doer && (
              <div className={`${tile} col-span-2`}>
                <dt className={eyebrow}>Who does it</dt>
                <dd className="text-[13px] text-ink font-semibold">{r.doer.label}</dd>
                <dd className="text-[11.5px] leading-snug text-ink-3">{r.doer.why}</dd>
              </div>
            ))}
          </dl>

          <DoneChecks seq={r.seq} checks={r.criteria} room={h.room} deep={h.deep} edit={mine} />
          {r.gate && <GateBlock gate={r.gate} seq={r.seq} planId={mine?.planId} unlocks={unlocks?.length ?? 0} />}

          {!mine && r.suggested && r.priceFrom !== "settled" && r.priceFrom !== "estimate" && <p className="text-[12.5px] text-ink-3">Typical {fmt(BigInt(r.suggested.price), r.suggested.currency)}, from {r.suggested.n} settled job{r.suggested.n === 1 ? "" : "s"}</p>}
          {r.ai?.can && r.ai.mode === "preview" && !r.postedJobId && <AiSwitch beside={beside} ai={r.ai} seq={r.seq} planId={mine?.planId} quote={mine ? <RunAiWorkButton planId={mine.planId} seq={r.seq} mode={r.ai.mode} size="sm" oneTap /> : undefined} />}
          {r.capital && <p className="text-[12px] text-ink-3">Listed at the amount it seeks; posting it costs Pantara&rsquo;s flat {fmt(RAISE_FEE.minor, RAISE_FEE.currency)} raise fee (House: two free for life) · investors&rsquo; money never passes through Pantara</p>}

          {r.from && r.from.length > 0 && (
            <section className="grid gap-1.5" aria-label="Why this job">
              <span className={eyebrow}>Why this job</span>
              <ul className="grid gap-1 text-[12.5px] leading-snug text-ink-2">{r.from.map((f, i) => <li key={i} className="flex gap-2"><span aria-hidden className="mt-[5px] inline-block w-[3px] h-[11px] rounded-[2px] shrink-0" style={{ background: f.source === "answer" ? h.solid : f.source === "assumption" ? "var(--color-ink-3)" : h.deep }} /><span>{f.text}{f.source === "assumption" && <span className="text-ink-3"> (assumed)</span>}</span></li>)}</ul>
            </section>
          )}

          {/* what it waits on and what it unlocks, each a list cut by hairlines: the step's number, its title, the way to it */}
          {(after.length > 0 || unlocks.length > 0) && (
            <div className="grid gap-3">
              {([["Waits on", after], ["Unlocks", unlocks]] as [string, Ref[]][]).map(([k, list]) => list.length > 0 && (
                <section key={k} className="grid gap-1.5" aria-label={k}>
                  <span className={eyebrow}>{k}</span>
                  <ul className="grid gap-px rounded-[14px] overflow-hidden bg-line shadow-[0_0_0_1px_var(--color-line)]">
                    {list.map((a) => (
                      <li key={a.seq}>
                        <a href={`#job-${a.seq}`} className="group flex items-center gap-2.5 bg-surface px-3 py-2 transition-colors hover:bg-sunk">
                          <span className="grid place-items-center min-w-6 h-6 px-1 shrink-0 rounded-[7px] bg-sunk text-[11.5px] font-semibold tabular-nums text-ink-2">{a.seq}</span>
                          <span className="flex-1 min-w-0 truncate text-[12.5px] text-ink">{a.title}</span>
                          <Icon name="chevron" size={12} className="shrink-0 text-ink-3 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none" />
                        </a>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}

          {/* the price's note sits by the price: settled work's figure, and in a thread card where the estimate came from */}
          {r.priceFrom === "estimate" && r.price && !r.postedJobId && (
            <PriceNote seq={r.seq} source={sourceOf(r.priceSource)} href={safeUrl(sourceOf(r.priceSource))} edit={mine}
              settled={r.suggested && r.suggested.currency === r.currency && BigInt(r.suggested.price) !== r.price ? fmt(BigInt(r.suggested.price), r.suggested.currency) : null}
              settledValue={r.suggested ? toInputString(r.suggested.price) : null} />
          )}
          {children}
        </div>
  );
}
