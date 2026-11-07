// The plan's brick, in pieces, so the canvas and a card in the thread draw a job the same way (design/29 §Job cards).
import Link from "next/link";
import { fmt, toDecimalString } from "@/core/money";
import { PHASES } from "@/core/engine/cut";
import type { FieldHue } from "@/modules/studio/studio-queries";
import { Icon } from "@/ui/icons";
import { InlineEdit, type EditCtx } from "./board/InlineEdit";
import { DoneChecks } from "./board/DoneChecks";
import { FieldChip, PhasePick, ScopeEdit, TimeChip, WaitsChip } from "./board/PropEdit";

// studio-queries' QUIET_HUE, copied: that module reaches the db, and this one is drawn in the client thread too
const QUIET_HUE = { solid: "var(--color-mute)", room: "var(--color-mute-room)", deep: "var(--color-mute-deep)" };

export const eyebrow = "text-[10.5px] uppercase tracking-[0.14em] font-semibold text-ink-3";

export type BrickData = { seq: number; title: string; price: bigint | null; currency: string; fieldId: string; scope?: string | null; criteria: string[]; phase?: string | null; typeCode?: string | null; postedJobId?: string | null; weeks?: number; weeksFrom?: "settled" | "default" | "member" };
export type Ref = { seq: number; title: string };

export const hueOf = (hue?: FieldHue) => hue?.hue ?? QUIET_HUE;

export function BrickShell({ id, hue, seq, grip, children }: { id?: string; hue?: FieldHue; /** set with `grip`: the row a drag lands on */ seq?: number; /** the move grip, when the member may reorder */ grip?: React.ReactNode; children: React.ReactNode }) {
  const h = hueOf(hue);
  return (
    <li id={id} data-seq={seq} className={`${grip ? "pl-6 " : ""}relative scroll-mt-60 rounded-[18px] bg-surface border border-line transition-[box-shadow,translate] duration-200 hover:-translate-y-px motion-reduce:transition-none has-[details[open]]:shadow-[0_10px_30px_-14px_rgba(29,19,32,0.28)] target:border-(--hue) target:shadow-[0_0_0_3px_var(--room)]`} style={{ "--hue": h.solid, "--room": h.room } as React.CSSProperties}>
      <span aria-hidden className="pointer-events-none absolute inset-0 rounded-[17px]" style={{ boxShadow: `inset 4px 0 0 ${h.solid}` }} />
      {grip}
      <details className="group">
        {children}
      </details>
    </li>
  );
}

export function BrickHead({ r, hue, after, edit }: { r: BrickData; hue?: FieldHue; after: Ref[]; /** set on a row that is not posted: its price and title can be typed in place */ edit?: EditCtx }) {
  const h = hueOf(hue);
  const mine = edit && !r.postedJobId ? edit : null;
  const weeks = r.weeks !== undefined && <span title={r.weeksFrom === "member" ? "The time you set" : r.weeksFrom === "settled" ? "About this long, from settled work like it" : "A rough guess for this kind of step; it firms up as similar work settles"}>≈ {Math.max(1, Math.round(r.weeks))} wk{r.weeksFrom === "default" ? " (rough)" : ""}</span>;
  const wrap = (field: "price" | "title", value: string, node: React.ReactNode) => mine ? <InlineEdit ctx={mine} seq={r.seq} field={field} value={value} currency={r.currency}>{node}</InlineEdit> : node;
  return (
        <summary className="list-none [&::-webkit-details-marker]:hidden cursor-pointer px-3.5 py-3 grid grid-cols-[auto_minmax(0,1fr)_auto_auto] gap-x-3 gap-y-1 items-center rounded-[18px] hover:bg-paper/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
          <span className="size-6 grid place-items-center rounded-full font-mono text-[11px] font-bold" style={{ background: h.room, color: h.deep }}>{r.seq}</span>
          {wrap("title", r.title, <span className="font-semibold text-[14px] leading-[1.3] break-words">{r.title}</span>)}
          {wrap("price", r.price ? toDecimalString(r.price) : "", r.price ? <span className="font-mono text-[13px] font-semibold whitespace-nowrap">{fmt(r.price, r.currency)}</span>
            : <span className="text-[11px] font-semibold text-ink-3 rounded-full bg-sunk px-2 py-0.5 whitespace-nowrap">Unpriced</span>)}
          <span aria-hidden className="grid place-items-center size-7 rounded-full text-ink-3 group-hover:bg-sunk group-open:bg-sunk group-open:text-ink group-open:rotate-180 transition-[transform,background-color] motion-reduce:transition-none">
            <Icon name="arrow" size={14} className="rotate-90" />
          </span>
          <span />
          <span className="col-span-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-ink-3">
            {mine?.fields?.length ? <FieldChip ctx={mine} seq={r.seq} fieldId={r.fieldId} name={hue?.name ?? r.fieldId} dot={h.solid} />
              : <span className="inline-flex items-center gap-1.5"><span aria-hidden className="size-1.5 rounded-full" style={{ background: h.solid }} />{hue?.name ?? r.fieldId}</span>}
            <span className="inline-flex items-center gap-2"><span aria-hidden>·</span>{mine?.rows ? <WaitsChip ctx={mine} seq={r.seq} after={after.map((a) => a.seq)} /> : <span>{after.length ? `after ${after.map((a) => a.seq).join(", ")}` : "can start now"}</span>}</span>
            {r.weeks !== undefined && <span className="inline-flex items-center gap-2"><span aria-hidden>·</span>{mine ? <TimeChip ctx={mine} seq={r.seq} weeks={r.weeks} from={r.weeksFrom} face={weeks} /> : weeks}</span>}
            {r.criteria.length > 0 && <span className="inline-flex items-center gap-2"><span aria-hidden>·</span><span>{r.criteria.length} done check{r.criteria.length === 1 ? "" : "s"}</span></span>}
            {r.postedJobId && <span className="rounded-full bg-verified-room text-verified-deep px-2 py-0.5 text-[11px] font-semibold">Posted</span>}
          </span>
        </summary>
  );
}

export function BrickBody({ r, hue, type, after, unlocks, who, edit, children }: { r: BrickData; hue?: FieldHue; type?: string; after: Ref[]; unlocks: Ref[]; who?: React.ReactNode; /** an unposted row: its checks can be edited in place */ edit?: EditCtx; children?: React.ReactNode }) {
  const h = hueOf(hue);
  const phase = r.phase ? PHASES.indexOf(r.phase as (typeof PHASES)[number]) : -1;
  const mine = edit && !r.postedJobId ? edit : null;
  return (
        <div className="arrive px-3.5 pb-4 grid gap-4 text-[12.5px] text-ink-2" style={{ "--rise": "6px" } as React.CSSProperties}>
          <div className="h-px bg-line-2" aria-hidden />
          {(() => {
            const scope = <p className="text-[13px] leading-[1.55] text-ink break-words">{r.scope || <span className="text-ink-3">No scope written yet. Say what is in and out, and the Studio writes it.</span>}</p>;
            return mine ? <ScopeEdit ctx={mine} seq={r.seq} scope={r.scope ?? ""}>{scope}</ScopeEdit> : scope;
          })()}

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
              {r.typeCode && <dd className="font-mono text-[10.5px] text-ink-3 truncate" title={r.typeCode}>{r.typeCode}</dd>}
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
